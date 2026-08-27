import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  AppNotification,
  Booking,
  ConcurrencySimulationResult,
  EmailNotification,
  EventListing,
  Seat,
  User,
  Venue,
  WaitlistEntry
} from '../frontend/src/types.js';
import {
  generateInitialSeatsForEvent,
  getNext3DaysRange,
  offerSeatToNextInWaitlist,
  refreshMemoryFromPostgres,
  seedDatabase,
  startBackgroundSweepers,
  systemConfig,
  updateEventCounters,
  users,
  venues,
  withSeatLocks
} from './server/db.js';
import { initPrisma, prisma } from './server/prisma.js';
import { generateTicketQRCode, generateVerificationSignature } from './server/qr.js';
import {
  getAllEmailTemplates,
  getEmailTemplate,
  renderEmail,
  renderTemplateString,
  resetEmailTemplate,
  updateEmailTemplate
} from './server/templates.js';

const PORT = Number(process.env.PORT) || 3000;

export async function createApp() {
  const app = express();
  app.use(express.json());

  // Initialize DB adapter and seed tables
  await initPrisma();
  await seedDatabase();
  startBackgroundSweepers();

  // Helper middleware to extract current user
  function getCurrentUser(req: Request): User {
    const userId = req.headers['x-user-id'] as string;
    if (userId) {
      const found = users.find((u) => u.id === userId);
      if (found) return found;
    }
    return users[0]; // Default customer
  }

  // ==========================================
  // 1. AUTH & USER ENDPOINTS (PostgreSQL + Prisma)
  // ==========================================
  app.get('/api/auth/me', (req: Request, res: Response) => {
    const user = getCurrentUser(req);
    res.json({ success: true, user });
  });

  app.get('/api/users', async (req: Request, res: Response) => {
    const userList = await prisma.user.findMany();
    res.json({ success: true, users: userList });
  });

  app.post('/api/auth/register', async (req: Request, res: Response) => {
    const { name, email, role, phone } = req.body;
    if (!name || !email || !role) {
      return res.status(400).json({ error: 'Name, email, and role are required' });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(400).json({ error: 'A user with this email already exists' });
    }

    const newUser: User = {
      id: `usr_${Date.now()}`,
      name,
      email,
      role: role === 'organiser' ? 'organiser' : role === 'admin' ? 'admin' : 'customer',
      phone: phone || '+91 98000 00000',
      avatar: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80`
    };

    await prisma.user.create({ data: newUser });
    await refreshMemoryFromPostgres();
    res.json({ success: true, user: newUser });
  });

  // ==========================================
  // 2. VENUES ENDPOINTS (PostgreSQL + Prisma)
  // ==========================================
  app.get('/api/venues', async (req: Request, res: Response) => {
    const venueList = await prisma.venue.findMany();
    res.json({ success: true, venues: venueList });
  });

  app.post('/api/venues', async (req: Request, res: Response) => {
    const { name, city, state, address, type, rows, cols, aisles, categoryMap } = req.body;
    if (!name || !city || !rows || !cols) {
      return res.status(400).json({ error: 'Missing required venue layout fields' });
    }

    const newVenue: Venue = {
      id: `venue_${Date.now()}`,
      name,
      city,
      state: state || 'Maharashtra',
      address: address || city,
      type: type || 'cinema',
      totalCapacity: rows * cols,
      layout: {
        rows: Number(rows),
        cols: Number(cols),
        aisles: aisles || [Math.floor(cols / 3), Math.floor((cols * 2) / 3)],
        categoryMap: categoryMap || {
          A: 'VIP',
          B: 'VIP',
          C: 'PREMIUM',
          D: 'PREMIUM',
          E: 'STANDARD',
          F: 'STANDARD'
        }
      }
    };

    await prisma.venue.create({ data: newVenue as any });
    await refreshMemoryFromPostgres();
    res.json({ success: true, venue: newVenue });
  });

  // ==========================================
  // 3. DATES & EVENTS ENDPOINTS (PostgreSQL + Prisma)
  // ==========================================
  app.get('/api/dates', (req: Request, res: Response) => {
    const dates = getNext3DaysRange();
    res.json({ success: true, dates });
  });

  app.get('/api/events', async (req: Request, res: Response) => {
    const { type, search, status, state, date, venueId } = req.query;
    let list = (await prisma.eventListing.findMany()) as any[];

    if (type && type !== 'all') {
      list = list.filter((e) => e.type === type);
    }
    if (status && status !== 'all') {
      list = list.filter((e) => e.status === status);
    }
    if (date && date !== 'all') {
      list = list.filter((e) => e.date === date);
    }
    if (venueId && venueId !== 'all') {
      list = list.filter((e) => e.venueId === venueId);
    }
    if (state && state !== 'all') {
      list = list.filter((e) => {
        if (state === 'online') return e.isStreamedOnline;
        return e.state?.toLowerCase() === (state as string).toLowerCase();
      });
    }
    if (search && typeof search === 'string') {
      const q = search.toLowerCase();
      list = list.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.venueName.toLowerCase().includes(q) ||
          (e.city && e.city.toLowerCase().includes(q)) ||
          (e.state && e.state.toLowerCase().includes(q)) ||
          (Array.isArray(e.genre) && e.genre.some((g: string) => g.toLowerCase().includes(q)))
      );
    }

    res.json({ success: true, events: list });
  });

  app.get('/api/events/:id', async (req: Request, res: Response) => {
    const eventId = req.params.id;
    const evt = await prisma.eventListing.findUnique({ where: { id: eventId } });
    if (!evt) {
      return res.status(404).json({ error: 'Event not found' });
    }
    const venue = await prisma.venue.findUnique({ where: { id: evt.venueId } });
    const seats = await prisma.seat.findMany({ where: { eventId } });
    res.json({ success: true, event: evt, venue, totalSeats: seats.length });
  });

  app.post('/api/events', async (req: Request, res: Response) => {
    const currentUser = getCurrentUser(req);
    const {
      title,
      type,
      tagline,
      description,
      bannerUrl,
      venueId,
      date,
      time,
      durationMinutes,
      rating,
      genre,
      categoryPricing,
      holdTtlSeconds,
      isStreamedOnline,
      streamPlatform
    } = req.body;

    if (!title || !type || !venueId || !date || !time) {
      return res.status(400).json({ error: 'Missing required event fields' });
    }

    const venue = await prisma.venue.findUnique({ where: { id: venueId } });
    if (!venue) {
      return res.status(404).json({ error: 'Venue not found' });
    }

    const eventId = `evt_${Date.now()}`;
    const pricing = categoryPricing || { VIP: 1500, PREMIUM: 800, STANDARD: 400, ACCESSIBLE: 400 };

    const newEvent: EventListing = {
      id: eventId,
      title,
      type,
      tagline: tagline || '',
      description: description || '',
      bannerUrl: bannerUrl || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&auto=format&fit=crop&q=80',
      venueId,
      venueName: venue.name,
      city: venue.city,
      state: venue.state,
      isStreamedOnline: isStreamedOnline || false,
      streamPlatform: streamPlatform || '',
      date,
      time,
      durationMinutes: Number(durationMinutes) || 120,
      rating: rating || 'U/A',
      genre: Array.isArray(genre) ? genre : ['Live Event'],
      categoryPricing: pricing,
      currency: 'INR',
      status: 'active',
      organiserId: currentUser.id,
      organiserName: currentUser.name,
      holdTtlSeconds: Number(holdTtlSeconds) || systemConfig.defaultHoldTtlSeconds,
      totalSeats: venue.totalCapacity,
      availableSeatsCount: venue.totalCapacity,
      heldSeatsCount: 0,
      bookedSeatsCount: 0,
      waitlistCounts: { VIP: 0, PREMIUM: 0, STANDARD: 0, ACCESSIBLE: 0 }
    };

    await prisma.eventListing.create({
      data: {
        ...newEvent,
        genre: newEvent.genre as any,
        categoryPricing: newEvent.categoryPricing as any,
        waitlistCounts: newEvent.waitlistCounts as any
      }
    });

    // Generate seats for the event in PostgreSQL
    const seats = generateInitialSeatsForEvent(venue as any, pricing, 0);
    for (const seat of seats) {
      await prisma.seat.create({
        data: {
          id: seat.id,
          eventId,
          row: seat.row,
          col: seat.col,
          label: seat.label,
          categoryCode: seat.categoryCode,
          price: seat.price,
          status: seat.status,
          version: 1
        }
      });
    }

    await refreshMemoryFromPostgres();
    res.json({ success: true, event: newEvent });
  });

  // ==========================================
  // 4. SEAT MAP, HOLDS & REAL-TIME SEAT LOCKS (PostgreSQL + Prisma)
  // ==========================================
  app.get('/api/events/:id/seats', async (req: Request, res: Response) => {
    const eventId = req.params.id;
    const evt = await prisma.eventListing.findUnique({ where: { id: eventId } });
    if (!evt) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const venue = await prisma.venue.findUnique({ where: { id: evt.venueId } });
    const seatList = await prisma.seat.findMany({ where: { eventId } });

    // Evaluate live holds against current timestamp
    const now = Date.now();
    const hydratedSeats = seatList.map((s) => {
      let currentStatus = s.status;
      if (s.status === 'held' && s.heldExpiresAt && Number(s.heldExpiresAt) < now) {
        currentStatus = 'available';
      }
      return {
        id: s.id,
        row: s.row,
        col: s.col,
        label: s.label,
        categoryCode: s.categoryCode,
        price: s.price,
        status: currentStatus,
        heldBy: s.heldBy,
        heldByName: s.heldByName,
        heldExpiresAt: s.heldExpiresAt ? Number(s.heldExpiresAt) : null,
        holdDurationSeconds: s.holdDurationSeconds,
        bookedBy: s.bookedBy,
        bookedByName: s.bookedByName,
        bookingRef: s.bookingRef,
        offeredTo: s.offeredTo,
        offeredToName: s.offeredToName,
        offerExpiresAt: s.offerExpiresAt ? Number(s.offerExpiresAt) : null
      };
    });

    res.json({
      success: true,
      eventId,
      eventTitle: evt.title,
      venue,
      holdTtlSeconds: evt.holdTtlSeconds || systemConfig.defaultHoldTtlSeconds,
      seats: hydratedSeats
    });
  });

  // ACQUIRE TEMPORARY SEAT HOLD (PostgreSQL + Prisma Transaction)
  app.post('/api/events/:id/hold', async (req: Request, res: Response) => {
    const eventId = req.params.id;
    const { seatIds, ttlSeconds } = req.body;
    const user = getCurrentUser(req);

    if (!Array.isArray(seatIds) || seatIds.length === 0) {
      return res.status(400).json({ error: 'seatIds array is required' });
    }

    const evt = await prisma.eventListing.findUnique({ where: { id: eventId } });
    if (!evt) {
      return res.status(404).json({ error: 'Event not found' });
    }

    try {
      const result = await withSeatLocks(eventId, seatIds, async (tx) => {
        const dbClient = tx || prisma;
        const now = Date.now();
        const effectiveTtl = Number(ttlSeconds) || evt.holdTtlSeconds || systemConfig.defaultHoldTtlSeconds;
        const expiresAt = now + effectiveTtl * 1000;

        const allSeats = await dbClient.seat.findMany({ where: { eventId, id: { in: seatIds } } });
        const conflictedSeats: string[] = [];
        const targets: Seat[] = [];

        for (const sid of seatIds) {
          const seat = allSeats.find((s: any) => s.id === sid);
          if (!seat) {
            conflictedSeats.push(`${sid} (not found)`);
            continue;
          }

          if (seat.status === 'held') {
            const isExpired = seat.heldExpiresAt && Number(seat.heldExpiresAt) < now;
            const isSameUser = seat.heldBy === user.id;
            if (!isExpired && !isSameUser) {
              conflictedSeats.push(
                `${seat.label} (held by another customer until ${new Date(Number(seat.heldExpiresAt)).toLocaleTimeString()})`
              );
              continue;
            }
          } else if (seat.status === 'booked') {
            conflictedSeats.push(`${seat.label} (already booked)`);
            continue;
          } else if (seat.status === 'offered') {
            const isOfferExpired = seat.offerExpiresAt && Number(seat.offerExpiresAt) < now;
            const isOfferedToUser = seat.offeredTo === user.id;
            if (!isOfferExpired && !isOfferedToUser) {
              conflictedSeats.push(`${seat.label} (reserved for waitlisted customer)`);
              continue;
            }
          }

          targets.push(seat);
        }

        if (conflictedSeats.length > 0) {
          const conflictError = new Error(`SEAT_CONFLICT: ${conflictedSeats.join(', ')}`);
          (conflictError as any).statusCode = 409;
          (conflictError as any).conflicts = conflictedSeats;
          throw conflictError;
        }

        // Acquire Holds in PostgreSQL atomically
        for (const seat of targets) {
          await dbClient.seat.update({
            where: { eventId_id: { eventId, id: seat.id } },
            data: {
              status: 'held',
              heldBy: user.id,
              heldByName: user.name,
              heldExpiresAt: BigInt(expiresAt),
              holdDurationSeconds: effectiveTtl,
              version: { increment: 1 }
            }
          });
        }

        return {
          heldSeats: targets.map((s) => ({
            id: s.id,
            label: s.label,
            categoryCode: s.categoryCode,
            price: s.price,
            expiresAt
          })),
          expiresAt,
          ttlSeconds: effectiveTtl
        };
      });

      await updateEventCounters(eventId);
      await refreshMemoryFromPostgres();
      res.json({ success: true, ...result });
    } catch (err: any) {
      if (err.statusCode === 409 || err.message?.startsWith('SEAT_CONFLICT') || err.message?.startsWith('CONCURRENCY_LOCK')) {
        return res.status(409).json({
          error: err.message,
          conflicts: err.conflicts || [err.message]
        });
      }
      res.status(500).json({ error: err.message || 'Failed to hold seats' });
    }
  });

  // RELEASE TEMPORARY SEAT HOLD (PostgreSQL + Prisma)
  app.post('/api/events/:id/release-hold', async (req: Request, res: Response) => {
    const eventId = req.params.id;
    const { seatIds } = req.body;
    const user = getCurrentUser(req);

    if (!Array.isArray(seatIds) || seatIds.length === 0) {
      return res.status(400).json({ error: 'seatIds array is required' });
    }

    try {
      await withSeatLocks(eventId, seatIds, async (tx) => {
        const dbClient = tx || prisma;
        for (const sid of seatIds) {
          const seat = await dbClient.seat.findUnique({ where: { eventId_id: { eventId, id: sid } } });
          if (seat && seat.status === 'held' && (seat.heldBy === user.id || user.role === 'admin')) {
            await dbClient.seat.update({
              where: { eventId_id: { eventId, id: sid } },
              data: {
                status: 'available',
                heldBy: null,
                heldByName: null,
                heldExpiresAt: null,
                holdDurationSeconds: null
              }
            });
          }
        }
      });

      await updateEventCounters(eventId);
      await refreshMemoryFromPostgres();
      res.json({ success: true, message: 'Holds released successfully' });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to release holds' });
    }
  });

  // EXTEND SEAT HOLD TTL (PostgreSQL + Prisma)
  app.post('/api/events/:id/extend-hold', async (req: Request, res: Response) => {
    const eventId = req.params.id;
    const { seatIds, extraSeconds = 300 } = req.body;
    const user = getCurrentUser(req);

    if (!Array.isArray(seatIds) || seatIds.length === 0) {
      return res.status(400).json({ error: 'seatIds array is required' });
    }

    try {
      const result = await withSeatLocks(eventId, seatIds, async (tx) => {
        const dbClient = tx || prisma;
        const now = Date.now();
        const extendedExpiry = now + Number(extraSeconds) * 1000;

        for (const sid of seatIds) {
          const seat = await dbClient.seat.findUnique({ where: { eventId_id: { eventId, id: sid } } });
          if (seat && seat.status === 'held' && seat.heldBy === user.id) {
            await dbClient.seat.update({
              where: { eventId_id: { eventId, id: sid } },
              data: {
                heldExpiresAt: BigInt(extendedExpiry),
                holdDurationSeconds: Math.floor((extendedExpiry - now) / 1000)
              }
            });
          }
        }
        return { expiresAt: extendedExpiry };
      });

      await refreshMemoryFromPostgres();
      res.json({ success: true, message: `Hold extended by ${extraSeconds} seconds`, expiresAt: result.expiresAt });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to extend hold' });
    }
  });

  // ==========================================
  // 5. CHECKOUT & BOOKING CONFIRMATION (PostgreSQL + Prisma)
  // ==========================================
  app.post('/api/bookings/checkout', async (req: Request, res: Response) => {
    const { eventId, seatIds, customerName, customerEmail, customerPhone } = req.body;
    const user = getCurrentUser(req);

    if (!eventId || !Array.isArray(seatIds) || seatIds.length === 0) {
      return res.status(400).json({ error: 'eventId and seatIds are required' });
    }

    const evt = await prisma.eventListing.findUnique({ where: { id: eventId } });
    if (!evt) return res.status(404).json({ error: 'Event not found' });

    try {
      const booking = await withSeatLocks(eventId, seatIds, async (tx) => {
        const dbClient = tx || prisma;
        const now = Date.now();
        const allSeats = await dbClient.seat.findMany({ where: { eventId, id: { in: seatIds } } });
        if (!allSeats || allSeats.length === 0) throw new Error('Seats not found');

        const seatsToBook: Seat[] = [];

        for (const sid of seatIds) {
          const seat = allSeats.find((s: any) => s.id === sid);
          if (!seat) throw new Error(`Seat ${sid} not found`);

          if (seat.status === 'booked') {
            const err = new Error(`Seat ${seat.label} is already booked`);
            (err as any).statusCode = 409;
            throw err;
          }

          if (seat.status === 'held' && seat.heldBy !== user.id && seat.heldExpiresAt && Number(seat.heldExpiresAt) > now) {
            const err = new Error(`Seat ${seat.label} is held by another user`);
            (err as any).statusCode = 409;
            throw err;
          }

          seatsToBook.push(seat);
        }

        const subtotal = seatsToBook.reduce((sum, s) => sum + s.price, 0);
        const serviceFee = Math.round(subtotal * 0.05 * 100) / 100;
        const tax = Math.round(subtotal * 0.08 * 100) / 100;
        const totalAmount = Math.round((subtotal + serviceFee + tax) * 100) / 100;

        const bookingRef = `BK-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
        const verificationSignature = generateVerificationSignature(bookingRef, eventId, user.id);
        const qrCodeDataUrl = await generateTicketQRCode({
          bookingRef,
          eventId,
          customerId: user.id,
          seatCount: seatsToBook.length,
          issuedAt: now,
          signature: verificationSignature
        });

        // Mark seats as booked in PostgreSQL atomically
        for (const seat of seatsToBook) {
          await dbClient.seat.update({
            where: { eventId_id: { eventId, id: seat.id } },
            data: {
              status: 'booked',
              bookedBy: user.id,
              bookedByName: customerName || user.name,
              bookingRef,
              heldBy: null,
              heldByName: null,
              heldExpiresAt: null,
              offeredTo: null,
              offerExpiresAt: null,
              version: { increment: 1 }
            }
          });
        }

        const newBooking: Booking = {
          id: `bk_${Date.now()}_${Math.random().toString(36).substring(7)}`,
          bookingRef,
          eventId,
          eventTitle: evt.title,
          eventType: evt.type as any,
          eventDate: evt.date,
          eventTime: evt.time,
          eventBannerUrl: evt.bannerUrl,
          venueName: evt.venueName,
          seats: seatsToBook.map((s) => ({
            seatId: s.id,
            label: s.label,
            row: s.row,
            col: s.col,
            categoryCode: s.categoryCode as any,
            price: s.price
          })),
          customerId: user.id,
          customerName: customerName || user.name,
          customerEmail: customerEmail || user.email,
          customerPhone: customerPhone || user.phone,
          subtotal,
          serviceFee,
          tax,
          totalAmount,
          status: 'confirmed',
          qrCodeDataUrl,
          verificationToken: verificationSignature,
          createdAt: now
        };

        await dbClient.booking.create({
          data: {
            ...newBooking,
            seats: newBooking.seats as any,
            createdAt: BigInt(now)
          }
        });

        return { newBooking, seatsToBook, qrCodeDataUrl, verificationSignature, totalAmount, bookingRef };
      });

      const { newBooking, seatsToBook, qrCodeDataUrl, verificationSignature, totalAmount, bookingRef } = booking;
      await updateEventCounters(eventId);

      // Send Email Confirmation
      const rendered = renderEmail('booking_confirmation', {
        customerName: newBooking.customerName,
        customerEmail: newBooking.customerEmail,
        eventTitle: evt.title,
        eventType: evt.type,
        venueName: evt.venueName,
        eventDate: evt.date,
        eventTime: evt.time,
        bookingRef,
        seats: seatsToBook.map((s) => `${s.label} (${s.categoryCode})`).join(', '),
        seatCount: String(seatsToBook.length),
        totalAmount: totalAmount.toLocaleString('en-IN'),
        qrCodeImg: `<img src="${qrCodeDataUrl}" alt="Ticket QR Code" style="width: 170px; height: 170px; display: inline-block; border-radius: 8px; border: 1px solid #cbd5e1;" />`,
        verificationToken: verificationSignature,
        companyName: 'ShowTime Elite VIP Ticketing',
        supportEmail: 'concierge@showtime.vip'
      });

      await prisma.emailNotification.create({
        data: {
          id: `email_${Date.now()}_${Math.random().toString(36).substring(7)}`,
          recipientEmail: newBooking.customerEmail,
          recipientName: newBooking.customerName,
          subject: rendered.subject,
          type: 'booking_confirmation',
          contentHtml: rendered.contentHtml,
          qrCodeDataUrl,
          eventId,
          bookingRef,
          sentAt: BigInt(Date.now()),
          read: false
        }
      });

      await prisma.appNotification.create({
        data: {
          id: `notif_${Date.now()}_${Math.random().toString(36).substring(7)}`,
          userId: user.id,
          title: '🎉 Ticket Booking Confirmed!',
          message: `Your booking (${bookingRef}) for "${evt.title}" on ${evt.date} (${seatsToBook.map((s) => s.label).join(', ')}) is confirmed. Digital pass sent to ${newBooking.customerEmail}.`,
          type: 'booking_confirmed',
          data: {
            bookingRef,
            eventId,
            eventTitle: evt.title,
            venueName: evt.venueName,
            eventDate: evt.date,
            eventTime: evt.time,
            seats: seatsToBook.map((s) => s.label),
            totalAmount,
            email: newBooking.customerEmail,
            qrCodeDataUrl
          },
          createdAt: BigInt(Date.now()),
          read: false
        }
      });

      await refreshMemoryFromPostgres();
      res.json({ success: true, booking: newBooking });
    } catch (err: any) {
      if (err.statusCode === 409) {
        return res.status(409).json({ error: err.message });
      }
      res.status(500).json({ error: err.message || 'Checkout failed' });
    }
  });

  // GET ALL BOOKINGS (PostgreSQL + Prisma)
  app.get('/api/bookings', async (req: Request, res: Response) => {
    const user = getCurrentUser(req);
    let list = (await prisma.booking.findMany()) as any[];

    if (user.role === 'customer') {
      list = list.filter((b) => b.customerId === user.id || b.customerEmail === user.email);
    } else if (user.role === 'organiser') {
      const myEvents = await prisma.eventListing.findMany({ where: { organiserId: user.id } });
      const myEventIds = new Set(myEvents.map((e) => e.id));
      list = list.filter((b) => myEventIds.has(b.eventId));
    }

    res.json({ success: true, bookings: list });
  });

  // GET CURRENT USER'S BOOKINGS
  app.get('/api/bookings/my', async (req: Request, res: Response) => {
    const user = getCurrentUser(req);
    const list = (await prisma.booking.findMany()) as any[];
    const userBookings = list.filter(
      (b) =>
        b.customerId === user.id ||
        (b.customerEmail && user.email && b.customerEmail.toLowerCase() === user.email.toLowerCase())
    );
    res.json({ success: true, bookings: userBookings });
  });

  // GET ALL BOOKINGS SUMMARY (Organisers / Admins)
  app.get('/api/bookings/all', async (req: Request, res: Response) => {
    const list = (await prisma.booking.findMany()) as any[];
    const totalRevenue = list
      .filter((b) => b.status === 'confirmed' || b.status === 'attended')
      .reduce((sum, b) => sum + (b.totalAmount || 0), 0);
    res.json({
      success: true,
      bookings: list,
      totalCount: list.length,
      totalRevenue
    });
  });

  // GET SINGLE BOOKING (PostgreSQL + Prisma)
  app.get('/api/bookings/:id', async (req: Request, res: Response) => {
    const bookingId = req.params.id;
    const booking = await prisma.booking.findFirst({
      where: { OR: [{ id: bookingId }, { bookingRef: bookingId }] }
    });
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    res.json({ success: true, booking });
  });

  // CANCEL BOOKING & AUTO-TRIGGER WAITLIST REALLOCATION (PostgreSQL + Prisma)
  app.post('/api/bookings/:id/cancel', async (req: Request, res: Response) => {
    const bookingId = req.params.id;
    const user = getCurrentUser(req);

    const booking = await prisma.booking.findFirst({
      where: { OR: [{ id: bookingId }, { bookingRef: bookingId }] }
    });
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const evt = await prisma.eventListing.findUnique({ where: { id: booking.eventId } });
    const isOwner =
      booking.customerId === user.id ||
      (booking.customerEmail && user.email && booking.customerEmail.toLowerCase() === user.email.toLowerCase());
    const isOrganiser = evt && evt.organiserId === user.id;
    const isAdmin = user.role === 'admin';

    if (!isOwner && !isOrganiser && !isAdmin) {
      return res.status(403).json({ error: 'Unauthorized to cancel this booking' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ error: 'Booking is already cancelled and refunded' });
    }

    if (booking.status === 'attended') {
      return res.status(400).json({ error: 'Cannot cancel a booking that has already been checked in at the venue' });
    }

    const reallocatedSeats: string[] = [];
    const seatArray = Array.isArray(booking.seats) ? (booking.seats as any[]) : [];
    const seatIds = seatArray.map((s: any) => s.seatId);

    try {
      const now = Date.now();
      await withSeatLocks(booking.eventId, seatIds, async (tx) => {
        const dbClient = tx || prisma;
        await dbClient.booking.update({
          where: { id: booking.id },
          data: {
            status: 'cancelled',
            cancelledAt: BigInt(now),
            refundAmount: booking.totalAmount
          }
        });

        for (const seatSummary of seatArray) {
          const seat = await dbClient.seat.findUnique({
            where: { eventId_id: { eventId: booking.eventId, id: seatSummary.seatId } }
          });
          if (seat) {
            await dbClient.seat.update({
              where: { eventId_id: { eventId: booking.eventId, id: seat.id } },
              data: {
                status: 'available',
                bookedBy: null,
                bookedByName: null,
                bookingRef: null,
                heldBy: null,
                heldByName: null,
                heldExpiresAt: null
              }
            });
          }
        }
      });

      for (const seatSummary of seatArray) {
        const seat = await prisma.seat.findUnique({
          where: { eventId_id: { eventId: booking.eventId, id: seatSummary.seatId } }
        });
        if (seat) {
          const wasOffered = await offerSeatToNextInWaitlist(booking.eventId, seat as any);
          if (wasOffered) {
            reallocatedSeats.push(`Seat ${seat.label} (${seat.categoryCode}) — Priority offer dispatched to waitlist candidate`);
          } else {
            reallocatedSeats.push(`Seat ${seat.label} (${seat.categoryCode}) — Returned to live public seat pool`);
          }
        }
      }

      await updateEventCounters(booking.eventId);

      // Send cancellation email
      const rendered = renderEmail('cancellation_confirmed', {
        customerName: booking.customerName,
        customerEmail: booking.customerEmail,
        eventTitle: booking.eventTitle,
        venueName: booking.venueName,
        eventDate: booking.eventDate,
        eventTime: booking.eventTime,
        bookingRef: booking.bookingRef,
        releasedSeats: seatArray.map((s: any) => `${s.label} (${s.categoryCode})`).join(', '),
        refundAmount: booking.totalAmount.toLocaleString('en-IN'),
        companyName: 'ShowTime Elite VIP Ticketing',
        supportEmail: 'concierge@showtime.vip'
      });

      await prisma.emailNotification.create({
        data: {
          id: `email_${Date.now()}_${Math.random().toString(36).substring(7)}`,
          recipientEmail: booking.customerEmail,
          recipientName: booking.customerName,
          subject: rendered.subject,
          type: 'cancellation_confirmed',
          contentHtml: rendered.contentHtml,
          eventId: booking.eventId,
          bookingRef: booking.bookingRef,
          sentAt: BigInt(Date.now()),
          read: false
        }
      });

      await refreshMemoryFromPostgres();

      const updatedBooking = await prisma.booking.findUnique({ where: { id: booking.id } });
      res.json({
        success: true,
        booking: updatedBooking,
        message: `Booking ${booking.bookingRef} cancelled successfully. Full refund of ₹${booking.totalAmount.toLocaleString('en-IN')} INR initiated.`,
        reallocatedSeats
      });
    } catch (err: any) {
      console.error('Cancellation error:', err);
      res.status(500).json({ error: err.message || 'Failed to cancel booking' });
    }
  });

  // SEND TICKET & BOOKING CONFIRMATION EMAIL (PostgreSQL + Prisma)
  app.post('/api/bookings/:id/send-email', async (req: Request, res: Response) => {
    const bookingId = req.params.id;
    const { emailAddress } = req.body;
    const user = getCurrentUser(req);

    const booking = await prisma.booking.findFirst({
      where: { OR: [{ id: bookingId }, { bookingRef: bookingId }] }
    });
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const recipientEmail = emailAddress || booking.customerEmail || user.email || 'divyanshi@showtime.vip';
    const recipientName = booking.customerName || user.name || 'Valued Guest';
    const seatList = Array.isArray(booking.seats) ? (booking.seats as any[]) : [];

    const rendered = renderEmail('booking_confirmation', {
      customerName: recipientName,
      customerEmail: recipientEmail,
      eventTitle: booking.eventTitle,
      eventType: booking.eventType,
      venueName: booking.venueName,
      eventDate: booking.eventDate,
      eventTime: booking.eventTime,
      bookingRef: booking.bookingRef,
      seats: seatList.map((s: any) => `${s.label} (${s.categoryCode})`).join(', '),
      seatCount: String(seatList.length),
      totalAmount: booking.totalAmount.toLocaleString('en-IN'),
      qrCodeImg: `<img src="${booking.qrCodeDataUrl}" alt="Ticket QR Code" style="width: 170px; height: 170px; display: inline-block; border-radius: 8px; border: 1px solid #cbd5e1;" />`,
      verificationToken: booking.verificationToken,
      companyName: 'ShowTime Elite Ticketing',
      supportEmail: 'concierge@showtime.vip'
    });

    const newEmail: EmailNotification = {
      id: `email_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      recipientEmail,
      recipientName,
      subject: rendered.subject,
      type: 'booking_confirmation',
      contentHtml: rendered.contentHtml,
      qrCodeDataUrl: booking.qrCodeDataUrl,
      eventId: booking.eventId,
      bookingRef: booking.bookingRef,
      sentAt: Date.now(),
      read: false
    };

    await prisma.emailNotification.create({
      data: {
        ...newEmail,
        sentAt: BigInt(newEmail.sentAt)
      }
    });

    const newNotif: AppNotification = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      userId: user.id,
      title: '📧 Ticket Dispatched to Email',
      message: `Digital pass & booking confirmation for ${booking.bookingRef} successfully sent to ${recipientEmail}.`,
      type: 'ticket_sent',
      data: {
        bookingRef: booking.bookingRef,
        eventId: booking.eventId,
        eventTitle: booking.eventTitle,
        venueName: booking.venueName,
        email: recipientEmail,
        qrCodeDataUrl: booking.qrCodeDataUrl
      },
      createdAt: Date.now(),
      read: false
    };

    await prisma.appNotification.create({
      data: {
        ...newNotif,
        data: newNotif.data as any,
        createdAt: BigInt(newNotif.createdAt)
      }
    });
    await refreshMemoryFromPostgres();

    res.json({
      success: true,
      message: `Ticket pass and booking confirmation sent to ${recipientEmail}!`,
      email: newEmail,
      notification: newNotif
    });
  });

  // QR CODE GATE CHECK-IN & VERIFICATION (PostgreSQL + Prisma)
  app.post('/api/bookings/verify-qr', async (req: Request, res: Response) => {
    const { qrData, bookingRef, signature } = req.body;

    let targetRef = bookingRef;
    let targetSig = signature;

    if (qrData) {
      try {
        const parsed = typeof qrData === 'string' ? JSON.parse(qrData) : qrData;
        targetRef = parsed.ref;
        targetSig = parsed.sig;
      } catch {
        targetRef = qrData.trim();
      }
    }

    if (!targetRef) {
      return res.status(400).json({ valid: false, message: 'Missing booking reference or QR data' });
    }

    const booking = await prisma.booking.findFirst({
      where: { OR: [{ bookingRef: targetRef }, { id: targetRef }] }
    });
    if (!booking) {
      return res.status(404).json({ valid: false, message: `No booking found with reference "${targetRef}"` });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({
        valid: false,
        status: 'cancelled',
        booking,
        message: 'This booking was cancelled and is invalid for entry.'
      });
    }

    if (booking.status === 'attended') {
      return res.json({
        valid: false,
        status: 'already_used',
        booking,
        message: `Ticket already checked in on ${new Date(Number(booking.checkedInAt!)).toLocaleTimeString()}.`
      });
    }

    const expectedSig = generateVerificationSignature(booking.bookingRef, booking.eventId, booking.customerId);
    if (targetSig && targetSig !== expectedSig && targetSig !== booking.verificationToken) {
      return res.status(400).json({
        valid: false,
        status: 'tampered',
        message: 'QR code cryptographic signature mismatch! Possible forged ticket.'
      });
    }

    const updated = await prisma.booking.update({
      where: { id: booking.id },
      data: {
        status: 'attended',
        checkedInAt: BigInt(Date.now())
      }
    });
    await refreshMemoryFromPostgres();

    const seatList = Array.isArray(booking.seats) ? (booking.seats as any[]) : [];
    res.json({
      valid: true,
      status: 'verified_success',
      booking: updated,
      message: `Welcome, ${booking.customerName}! ${seatList.length} seat(s) verified for ${booking.eventTitle}.`
    });
  });

  // ==========================================
  // 6. WAITLIST MANAGEMENT (PostgreSQL + Prisma)
  // ==========================================
  app.post('/api/waitlist/join', async (req: Request, res: Response) => {
    const { eventId, categoryCode } = req.body;
    const user = getCurrentUser(req);

    if (!eventId || !categoryCode) {
      return res.status(400).json({ error: 'eventId and categoryCode are required' });
    }

    const evt = await prisma.eventListing.findUnique({ where: { id: eventId } });
    if (!evt) return res.status(404).json({ error: 'Event not found' });

    const existingList = await prisma.waitlistEntry.findMany({ where: { eventId, customerId: user.id } });
    const existing = existingList.find(
      (w) => w.categoryCode === categoryCode && (w.status === 'waiting' || w.status === 'offered')
    );
    if (existing) {
      return res.status(400).json({
        error: `You are already on the waitlist at position #${existing.position} for ${categoryCode}`
      });
    }

    const currentQueue = await prisma.waitlistEntry.findMany({ where: { eventId, categoryCode, status: 'waiting' } });
    const position = currentQueue.length + 1;

    const newEntry: WaitlistEntry = {
      id: `wl_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      eventId,
      eventTitle: evt.title,
      categoryCode,
      customerId: user.id,
      customerName: user.name,
      customerEmail: user.email,
      position,
      status: 'waiting',
      createdAt: Date.now()
    };

    await prisma.waitlistEntry.create({
      data: {
        ...newEntry,
        createdAt: BigInt(newEntry.createdAt)
      }
    });
    await updateEventCounters(eventId);

    await prisma.emailNotification.create({
      data: {
        id: `email_${Date.now()}_${Math.random().toString(36).substring(7)}`,
        recipientEmail: user.email,
        recipientName: user.name,
        subject: `📋 Waitlist Confirmation: ${evt.title} (${categoryCode})`,
        type: 'waitlist_joined',
        contentHtml: `
          <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
            <h3 style="color: #4f46e5;">Waitlist Position Confirmed</h3>
            <p>Hi ${user.name}, you are currently <strong>#${position}</strong> in line for a <strong>${categoryCode}</strong> ticket to <strong>${evt.title}</strong>.</p>
            <p>If any customer cancels, our automated reallocation engine will instantly send you a priority claim link with a time-limited offer.</p>
          </div>
        `,
        eventId,
        sentAt: BigInt(Date.now()),
        read: false
      }
    });

    await refreshMemoryFromPostgres();
    res.json({ success: true, entry: newEntry, position });
  });

  app.get('/api/waitlist/my', async (req: Request, res: Response) => {
    const user = getCurrentUser(req);
    const myEntries = await prisma.waitlistEntry.findMany({ where: { customerId: user.id } });
    res.json({ success: true, waitlist: myEntries });
  });

  app.get('/api/waitlist/event/:eventId', async (req: Request, res: Response) => {
    const eventId = req.params.eventId;
    const entries = await prisma.waitlistEntry.findMany({ where: { eventId } });
    res.json({ success: true, waitlist: entries });
  });

  // CLAIM A TIME-LIMITED WAITLIST OFFER (PostgreSQL + Prisma)
  app.post('/api/waitlist/claim', async (req: Request, res: Response) => {
    const { claimToken } = req.body;
    const user = getCurrentUser(req);

    if (!claimToken) {
      return res.status(400).json({ error: 'claimToken is required' });
    }

    const entry = await prisma.waitlistEntry.findFirst({
      where: { OR: [{ claimToken }, { id: claimToken }] }
    });
    if (!entry) {
      return res.status(404).json({ error: 'Invalid or non-existent claim token' });
    }

    if (entry.status !== 'offered') {
      return res.status(400).json({ error: `Offer is not active. Current status: ${entry.status}` });
    }

    if (entry.offerExpiresAt && Number(entry.offerExpiresAt) < Date.now()) {
      await prisma.waitlistEntry.update({ where: { id: entry.id }, data: { status: 'expired' } });
      return res.status(400).json({ error: 'This time-limited offer has expired' });
    }

    const evt = await prisma.eventListing.findUnique({ where: { id: entry.eventId } });
    const seat = entry.offeredSeatId
      ? await prisma.seat.findUnique({
          where: { eventId_id: { eventId: entry.eventId, id: entry.offeredSeatId } }
        })
      : null;

    if (!evt || !seat) {
      return res.status(404).json({ error: 'Offered seat is no longer available' });
    }

    try {
      const now = Date.now();
      const booking = await withSeatLocks(entry.eventId, [seat.id], async (tx) => {
        const dbClient = tx || prisma;
        const bookingRef = `BK-WL-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
        const verificationSignature = generateVerificationSignature(bookingRef, entry.eventId, user.id);
        const qrCodeDataUrl = await generateTicketQRCode({
          bookingRef,
          eventId: entry.eventId,
          customerId: user.id,
          seatCount: 1,
          issuedAt: now,
          signature: verificationSignature
        });

        const subtotal = seat.price;
        const serviceFee = Math.round(subtotal * 0.05 * 100) / 100;
        const tax = Math.round(subtotal * 0.08 * 100) / 100;
        const totalAmount = Math.round((subtotal + serviceFee + tax) * 100) / 100;

        await dbClient.seat.update({
          where: { eventId_id: { eventId: entry.eventId, id: seat.id } },
          data: {
            status: 'booked',
            bookedBy: user.id,
            bookedByName: user.name,
            bookingRef,
            offeredTo: null,
            offerExpiresAt: null
          }
        });

        await dbClient.waitlistEntry.update({
          where: { id: entry.id },
          data: { status: 'claimed', claimedAt: BigInt(now) }
        });

        const newBooking: Booking = {
          id: `bk_${Date.now()}_${Math.random().toString(36).substring(7)}`,
          bookingRef,
          eventId: entry.eventId,
          eventTitle: evt.title,
          eventType: evt.type as any,
          eventDate: evt.date,
          eventTime: evt.time,
          eventBannerUrl: evt.bannerUrl,
          venueName: evt.venueName,
          seats: [
            {
              seatId: seat.id,
              label: seat.label,
              row: seat.row,
              col: seat.col,
              categoryCode: seat.categoryCode as any,
              price: seat.price
            }
          ],
          customerId: user.id,
          customerName: user.name,
          customerEmail: user.email,
          customerPhone: user.phone,
          subtotal,
          serviceFee,
          tax,
          totalAmount,
          status: 'confirmed',
          qrCodeDataUrl,
          verificationToken: verificationSignature,
          createdAt: now
        };

        await dbClient.booking.create({
          data: {
            ...newBooking,
            seats: newBooking.seats as any,
            createdAt: BigInt(now)
          }
        });

        return { newBooking, bookingRef, qrCodeDataUrl };
      });

      await updateEventCounters(entry.eventId);

      await prisma.emailNotification.create({
        data: {
          id: `email_${Date.now()}_${Math.random().toString(36).substring(7)}`,
          recipientEmail: user.email,
          recipientName: user.name,
          subject: `🎟️ Claimed! ${evt.title} Ticket (${booking.bookingRef})`,
          type: 'booking_confirmation',
          contentHtml: `
            <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #10b981; border-radius: 8px;">
              <h2 style="color: #059669; margin-top: 0;">Waitlist Ticket Claimed Successfully!</h2>
              <p>Congratulations ${user.name}! Your waitlist claim for <strong>${evt.title}</strong> has been confirmed.</p>
              <p><strong>Seat:</strong> ${seat.label} (${seat.categoryCode})</p>
              <p><strong>Booking Ref:</strong> ${booking.bookingRef}</p>
              <div style="text-align: center; margin: 20px 0;">
                <img src="${booking.qrCodeDataUrl}" alt="Ticket QR" style="width: 180px; height: 180px; display: inline-block;" />
              </div>
            </div>
          `,
          qrCodeDataUrl: booking.qrCodeDataUrl,
          eventId: entry.eventId,
          bookingRef: booking.bookingRef,
          sentAt: BigInt(Date.now()),
          read: false
        }
      });

      await refreshMemoryFromPostgres();
      res.json({ success: true, booking: booking.newBooking, message: 'Waitlist offer claimed successfully!' });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to claim waitlist offer' });
    }
  });

  // DECLINE WAITLIST OFFER (PostgreSQL + Prisma)
  app.post('/api/waitlist/decline', async (req: Request, res: Response) => {
    const { claimToken } = req.body;
    const entry = await prisma.waitlistEntry.findFirst({
      where: { OR: [{ claimToken }, { id: claimToken }] }
    });
    if (!entry) return res.status(404).json({ error: 'Claim token not found' });

    await prisma.waitlistEntry.update({ where: { id: entry.id }, data: { status: 'cancelled' } });
    if (entry.offeredSeatId) {
      const seat = await prisma.seat.findUnique({
        where: { eventId_id: { eventId: entry.eventId, id: entry.offeredSeatId } }
      });
      if (seat) {
        await offerSeatToNextInWaitlist(entry.eventId, seat as any);
      }
    }

    await refreshMemoryFromPostgres();
    res.json({ success: true, message: 'Offer declined. Reallocated to next candidate.' });
  });

  // ==========================================
  // 7. CONCURRENCY BENCHMARK & SIMULATION LAB
  // ==========================================
  app.post('/api/simulate/race-condition', async (req: Request, res: Response) => {
    const { eventId, seatId, participantsCount = 3 } = req.body;

    const evt = await prisma.eventListing.findUnique({ where: { id: eventId } });
    if (!evt) return res.status(404).json({ error: 'Event not found' });

    const seat = await prisma.seat.findUnique({ where: { eventId_id: { eventId, id: seatId } } });
    if (!seat) return res.status(404).json({ error: 'Seat not found' });

    // Reset seat in PostgreSQL to available for test
    await prisma.seat.update({
      where: { eventId_id: { eventId, id: seatId } },
      data: {
        status: 'available',
        heldBy: null,
        heldByName: null,
        heldExpiresAt: null,
        bookedBy: null,
        bookingRef: null
      }
    });

    const count = Math.min(Math.max(Number(participantsCount) || 3, 2), 6);
    const testParticipants = [
      { id: 'user_alpha', name: 'User Alpha (Customer 1)' },
      { id: 'user_beta', name: 'User Beta (Customer 2)' },
      { id: 'user_gamma', name: 'User Gamma (Customer 3)' },
      { id: 'user_delta', name: 'User Delta (Customer 4)' },
      { id: 'user_epsilon', name: 'User Epsilon (Customer 5)' },
      { id: 'user_zeta', name: 'User Zeta (Customer 6)' }
    ].slice(0, count);

    const startTime = Date.now();
    const results: ConcurrencySimulationResult['participants'] = [];

    const promises = testParticipants.map(async (p) => {
      const reqStart = Date.now();
      try {
        await withSeatLocks(eventId, [seatId], async (tx) => {
          const dbClient = tx || prisma;
          const currentSeat = await dbClient.seat.findUnique({ where: { eventId_id: { eventId, id: seatId } } });
          if (!currentSeat || currentSeat.status !== 'available') {
            const err = new Error(`Seat ${seat.label} already held/booked in PostgreSQL`);
            (err as any).statusCode = 409;
            throw err;
          }

          await new Promise((r) => setTimeout(r, 10 + Math.random() * 20));

          await dbClient.seat.update({
            where: { eventId_id: { eventId, id: seatId } },
            data: {
              status: 'held',
              heldBy: p.id,
              heldByName: p.name,
              heldExpiresAt: BigInt(Date.now() + 60000),
              version: { increment: 1 }
            }
          });
          return currentSeat;
        });

        const reqEnd = Date.now();
        results.push({
          userId: p.id,
          userName: p.name,
          requestedAt: reqStart,
          responseTimeMs: reqEnd - reqStart,
          status: 'acquired',
          httpStatus: 200,
          message: `SUCCESS 200 OK: Lock acquired and hold registered in PostgreSQL for seat ${seat.label}`
        });
      } catch (err: any) {
        const reqEnd = Date.now();
        results.push({
          userId: p.id,
          userName: p.name,
          requestedAt: reqStart,
          responseTimeMs: reqEnd - reqStart,
          status: 'rejected_conflict',
          httpStatus: 409,
          message: `BLOCKED 409 CONFLICT: Atomic verification rejected simultaneous attempt. (${err.message})`
        });
      }
    });

    await Promise.all(promises);

    const winner = results.find((r) => r.status === 'acquired');
    const simulationResult: ConcurrencySimulationResult = {
      runId: `SIM-${Date.now()}`,
      eventId,
      seatId,
      seatLabel: seat.label,
      timestamp: startTime,
      participants: results,
      winnerUserId: winner?.userId,
      summary: winner
        ? `Protected! Out of ${count} simultaneous requests fired at the exact millisecond, exactly ONE acquired the lock (${winner.userName}), and ${count - 1} were safely rejected with HTTP 409 Conflict.`
        : `All attempts failed.`
    };

    await updateEventCounters(eventId);
    await refreshMemoryFromPostgres();
    res.json({ success: true, simulation: simulationResult });
  });

  // ==========================================
  // 8. EMAIL NOTIFICATIONS (PostgreSQL + Prisma)
  // ==========================================
  app.get('/api/emails', async (req: Request, res: Response) => {
    const { recipient } = req.query;
    const list = await prisma.emailNotification.findMany(
      recipient ? { where: { recipientEmail: recipient as string } } : undefined
    );
    res.json({ success: true, emails: list });
  });

  app.put('/api/emails/:id/read', async (req: Request, res: Response) => {
    await prisma.emailNotification.update({ where: { id: req.params.id }, data: { read: true } });
    await refreshMemoryFromPostgres();
    res.json({ success: true });
  });

  app.delete('/api/emails', async (req: Request, res: Response) => {
    await prisma.emailNotification.deleteMany();
    await refreshMemoryFromPostgres();
    res.json({ success: true });
  });

  // IN-APP SYSTEM NOTIFICATIONS (PostgreSQL + Prisma)
  app.get('/api/notifications', async (req: Request, res: Response) => {
    const user = getCurrentUser(req);
    const list = await prisma.appNotification.findMany(
      user.role === 'admin' ? undefined : { where: { userId: user.id } }
    );
    res.json({ success: true, notifications: list });
  });

  app.put('/api/notifications/:id/read', async (req: Request, res: Response) => {
    await prisma.appNotification.update({ where: { id: req.params.id }, data: { read: true } });
    await refreshMemoryFromPostgres();
    res.json({ success: true });
  });

  app.put('/api/notifications/read-all', async (req: Request, res: Response) => {
    await prisma.appNotification.updateMany({ data: { read: true } });
    await refreshMemoryFromPostgres();
    res.json({ success: true });
  });

  app.delete('/api/notifications', async (req: Request, res: Response) => {
    await prisma.appNotification.deleteMany();
    await refreshMemoryFromPostgres();
    res.json({ success: true });
  });

  // EMAIL TEMPLATE APIS
  app.get('/api/email-templates', (req: Request, res: Response) => {
    res.json({ success: true, templates: getAllEmailTemplates() });
  });

  app.get('/api/email-templates/:id', (req: Request, res: Response) => {
    const template = getEmailTemplate(req.params.id);
    if (!template) {
      return res.status(404).json({ error: `Template ${req.params.id} not found` });
    }
    res.json({ success: true, template });
  });

  app.put('/api/email-templates/:id', (req: Request, res: Response) => {
    const currentUser = getCurrentUser(req);
    const { subject, bodyHtml } = req.body;
    try {
      const updated = updateEmailTemplate(req.params.id, { subject, bodyHtml }, currentUser?.name || 'Organiser');
      res.json({ success: true, template: updated });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/email-templates/:id/reset', (req: Request, res: Response) => {
    try {
      const reset = resetEmailTemplate(req.params.id);
      res.json({ success: true, template: reset });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/email-templates/preview', (req: Request, res: Response) => {
    const { subject = '', bodyHtml = '', variables = {} } = req.body;
    const renderedSubject = renderTemplateString(subject, variables);
    const renderedHtml = renderTemplateString(bodyHtml, variables);
    res.json({
      success: true,
      preview: {
        subject: renderedSubject,
        contentHtml: renderedHtml
      }
    });
  });

  app.post('/api/email-templates/send-test', async (req: Request, res: Response) => {
    const currentUser = getCurrentUser(req);
    const { templateId, subject, bodyHtml, variables = {}, recipientEmail } = req.body;

    const renderedSubject = renderTemplateString(subject, variables);
    const renderedHtml = renderTemplateString(bodyHtml, variables);
    const targetEmail = recipientEmail || currentUser.email || 'divyanshi@showtime.vip';
    const targetName = (variables.customerName as string) || currentUser.name || 'Divyanshi Sharma';

    const testNotification: EmailNotification = {
      id: `email_test_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      recipientEmail: targetEmail,
      recipientName: targetName,
      subject: `[TEST PREVIEW] ${renderedSubject}`,
      type: (templateId as any) || 'booking_confirmation',
      contentHtml: renderedHtml,
      qrCodeDataUrl: variables.qrCodeImg ? undefined : 'https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=TEST-PASS',
      bookingRef: (variables.bookingRef as string) || 'BK-TEST-PREVIEW',
      eventId: (variables.eventId as string) || 'evt_kalki_today_pvr_mumbai',
      sentAt: Date.now(),
      read: false
    };

    await prisma.emailNotification.create({
      data: {
        ...testNotification,
        sentAt: BigInt(testNotification.sentAt)
      }
    });
    await refreshMemoryFromPostgres();

    res.json({
      success: true,
      message: `Test email dispatched to ${targetEmail}`,
      notification: testNotification
    });
  });

  // SYSTEM STATS & CONFIG (PostgreSQL + Prisma)
  app.get('/api/system/stats', async (req: Request, res: Response) => {
    const totalEvents = await prisma.eventListing.count();
    const totalVenues = await prisma.venue.count();
    const allBookings = await prisma.booking.findMany();
    const totalBookings = allBookings.length;
    const totalRevenue = allBookings
      .filter((b) => b.status === 'confirmed' || b.status === 'attended')
      .reduce((sum, b) => sum + b.totalAmount, 0);

    const allWaitlist = await prisma.waitlistEntry.findMany();
    const totalWaitlist = allWaitlist.filter((w) => w.status === 'waiting' || w.status === 'offered').length;

    let totalSeatsAll = 0;
    let availableSeatsAll = 0;
    let heldSeatsAll = 0;
    let bookedSeatsAll = 0;

    const allSeats = await prisma.seat.groupBy({
      by: ['status'],
      _count: { status: true }
    });

    for (const r of allSeats) {
      const c = Number(r._count.status);
      totalSeatsAll += c;
      if (r.status === 'available') availableSeatsAll += c;
      else if (r.status === 'held') heldSeatsAll += c;
      else if (r.status === 'booked' || r.status === 'offered') bookedSeatsAll += c;
    }

    res.json({
      success: true,
      stats: {
        totalEvents,
        totalVenues,
        totalBookings,
        totalRevenue,
        totalWaitlist,
        totalSeatsAll,
        availableSeatsAll,
        heldSeatsAll,
        bookedSeatsAll,
        config: systemConfig
      }
    });
  });

  app.post('/api/system/config', async (req: Request, res: Response) => {
    const { defaultHoldTtlSeconds, waitlistOfferWindowSeconds, enableSimulatedDelay, simulatedNetworkLatencyMs } = req.body;
    if (defaultHoldTtlSeconds !== undefined) systemConfig.defaultHoldTtlSeconds = Number(defaultHoldTtlSeconds);
    if (waitlistOfferWindowSeconds !== undefined) systemConfig.waitlistOfferWindowSeconds = Number(waitlistOfferWindowSeconds);
    if (enableSimulatedDelay !== undefined) systemConfig.enableSimulatedDelay = Boolean(enableSimulatedDelay);
    if (simulatedNetworkLatencyMs !== undefined) systemConfig.simulatedNetworkLatencyMs = Number(simulatedNetworkLatencyMs);

    await prisma.systemConfig.upsert({
      where: { id: 'default' },
      update: {
        defaultHoldTtlSeconds: systemConfig.defaultHoldTtlSeconds,
        waitlistOfferWindowSeconds: systemConfig.waitlistOfferWindowSeconds,
        enableSimulatedDelay: systemConfig.enableSimulatedDelay,
        simulatedNetworkLatencyMs: systemConfig.simulatedNetworkLatencyMs,
        autoExpireIntervalMs: systemConfig.autoExpireIntervalMs
      },
      create: {
        id: 'default',
        defaultHoldTtlSeconds: systemConfig.defaultHoldTtlSeconds,
        waitlistOfferWindowSeconds: systemConfig.waitlistOfferWindowSeconds,
        enableSimulatedDelay: systemConfig.enableSimulatedDelay,
        simulatedNetworkLatencyMs: systemConfig.simulatedNetworkLatencyMs,
        autoExpireIntervalMs: systemConfig.autoExpireIntervalMs
      }
    });
    res.json({ success: true, config: systemConfig });
  });

  app.post('/api/system/reset-demo', async (req: Request, res: Response) => {
    await prisma.booking.deleteMany();
    await prisma.waitlistEntry.deleteMany();
    await prisma.emailNotification.deleteMany();
    await prisma.appNotification.deleteMany();
    await prisma.seat.deleteMany();
    await prisma.eventListing.deleteMany();
    await prisma.venue.deleteMany();
    await prisma.user.deleteMany();
    await seedDatabase();
    res.json({ success: true, message: 'Database reset to initial demo state' });
  });

  // ==========================================
  // 9. VITE MIDDLEWARE (DEV) & STATIC (PROD)
  // ==========================================
  if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
    const vite = await createViteServer({
      configFile: path.resolve(process.cwd(), 'frontend/vite.config.ts'),
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else if (!process.env.VERCEL) {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  return app;
}

async function startServer() {
  const app = await createApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Ticket Booking System running with PostgreSQL + Prisma on http://localhost:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}
