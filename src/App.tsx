import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Ticket,
  Calendar,
  MapPin,
  Clock,
  Search,
  Filter,
  Layers,
  Zap,
  BookOpen,
  Download,
  ScanLine,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Users,
  AlertCircle,
  RotateCcw
} from 'lucide-react';
import {
  Booking,
  EmailNotification,
  EventListing,
  Seat,
  SeatCategoryCode,
  User,
  Venue,
  WaitlistEntry,
  AppNotification,
  DateOption
} from './types.js';
import { api } from './lib/api.js';
import { Navbar } from './components/Navbar.js';
import { SeatMap } from './components/SeatMap.js';
import { CheckoutModal } from './components/CheckoutModal.js';
import { TicketPassModal } from './components/TicketPassModal.js';
import { WaitlistModal } from './components/WaitlistModal.js';
import { WaitlistClaimBanner } from './components/WaitlistClaimBanner.js';
import { EmailInboxDrawer } from './components/EmailInboxDrawer.js';
import { NotificationDrawer } from './components/NotificationDrawer.js';
import { DateVenueSelector } from './components/DateVenueSelector.js';
import { QRScannerModal } from './components/QRScannerModal.js';
import { ConcurrencyLabModal } from './components/ConcurrencyLabModal.js';
import { SystemDesignModal } from './components/SystemDesignModal.js';
import { OrganiserPortal } from './components/OrganiserPortal.js';
import { AdminPortal } from './components/AdminPortal.js';
import { SourceCodeZipModal } from './components/SourceCodeZipModal.js';

export function App() {
  // Navigation & User State
  const [currentView, setCurrentView] = useState<string>('explore');
  const [currentUser, setCurrentUser] = useState<User>({
    id: 'cust_1',
    name: 'Aarav Sharma (Customer)',
    email: 'aarav.sharma@example.com',
    role: 'customer',
    phone: '+91 98201 23456'
  });

  // Core Data State
  const [events, setEvents] = useState<EventListing[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [dates, setDates] = useState<DateOption[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [waitlistEntries, setWaitlistEntries] = useState<WaitlistEntry[]>([]);
  const [emails, setEmails] = useState<EmailNotification[]>([]);
  const [unreadEmailCount, setUnreadEmailCount] = useState<number>(0);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  // Date & Venue Filter State
  const [selectedDate, setSelectedDate] = useState<string>('all');
  const [selectedVenueId, setSelectedVenueId] = useState<string>('all');

  // Selected Item States for Flows
  const [selectedEvent, setSelectedEvent] = useState<EventListing | null>(null);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [checkoutSeats, setCheckoutSeats] = useState<Seat[]>([]);
  const [checkoutHoldExpiresAt, setCheckoutHoldExpiresAt] = useState<number>(Date.now() + 600 * 1000);
  const [ticketPassModalOpen, setTicketPassModalOpen] = useState(false);
  const [ticketPassModalMode, setTicketPassModalMode] = useState<'view' | 'cancel'>('view');
  const [selectedPassBooking, setSelectedPassBooking] = useState<Booking | null>(null);

  // Waitlist Modal State
  const [waitlistModalOpen, setWaitlistModalOpen] = useState(false);
  const [waitlistCategory, setWaitlistCategory] = useState<SeatCategoryCode>('VIP');

  // Drawers & Modals
  const [emailDrawerOpen, setEmailDrawerOpen] = useState(false);
  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState(false);
  const [scannerModalOpen, setScannerModalOpen] = useState(false);
  const [zipModalOpen, setZipModalOpen] = useState(false);

  // Filter & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'movie' | 'concert' | 'standup' | 'sports'>('all');
  const [stateFilter, setStateFilter] = useState<string>('all');

  // Load initial data
  const fetchData = async () => {
    try {
      const [eventsRes, venuesRes, datesRes, bookingsRes, waitlistRes, emailsRes, notifsRes, usersRes] = await Promise.all([
        api.getEvents(),
        api.getVenues(),
        api.getDates(),
        api.getMyBookings(),
        api.getMyWaitlist(),
        api.getEmails(),
        api.getNotifications(),
        api.getUsers().catch(() => ({ success: true, users: [] }))
      ]);

      if (eventsRes?.events) setEvents(eventsRes.events);
      if (venuesRes?.venues) setVenues(venuesRes.venues);
      if (datesRes?.dates) setDates(datesRes.dates);
      if (bookingsRes?.bookings) setBookings(bookingsRes.bookings);
      if (waitlistRes?.waitlist) setWaitlistEntries(waitlistRes.waitlist);
      if (emailsRes?.emails) {
        setEmails(emailsRes.emails);
        setUnreadEmailCount(emailsRes.emails.filter(e => !e.read).length);
      }
      if (notifsRes?.notifications) {
        setNotifications(notifsRes.notifications);
        setUnreadNotificationCount(notifsRes.notifications.filter(n => !n.read).length);
      }
      if (usersRes?.users?.length) {
        setAllUsers(usersRes.users);
      }
    } catch (err) {
      console.error('Error loading application data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Poll data updates every 5 seconds
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [currentUser.id]);

  // Handle User switch
  const handleUserChange = async (user: User) => {
    setCurrentUser(user);
    try {
      await api.switchUser(user.id);
      fetchData();
    } catch (err) {
      console.error('Failed to switch user session:', err);
    }
  };

  // Open Seat Map for an Event
  const handleSelectEventForBooking = (event: EventListing) => {
    setSelectedEvent(event);
    setCurrentView('seat-map');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Proceed from Seat Map to Checkout
  const handleProceedToCheckout = (seats: Seat[], expiresAt?: number) => {
    setCheckoutSeats(seats);
    setCheckoutHoldExpiresAt(expiresAt || (Date.now() + 600 * 1000));
    setCheckoutModalOpen(true);
  };

  // Completed Booking Callback
  const handleBookingCompleted = (booking: Booking) => {
    setCheckoutModalOpen(false);
    setSelectedPassBooking(booking);
    setTicketPassModalOpen(true);
    fetchData();
  };

  // Open Waitlist Modal
  const handleOpenWaitlist = (categoryCode: SeatCategoryCode) => {
    setWaitlistCategory(categoryCode);
    setWaitlistModalOpen(true);
  };

  // Claim from Waitlist banner or Email
  const handleClaimFromEmail = async (claimToken: string) => {
    try {
      const res = await api.claimWaitlistOffer(claimToken);
      setSelectedPassBooking(res.booking);
      setTicketPassModalOpen(true);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to claim waitlist ticket');
    }
  };

  // Filtered Events
  const filteredEvents = events.filter(evt => {
    const matchesSearch =
      evt.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      evt.venueName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (evt.city && evt.city.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (evt.state && evt.state.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = categoryFilter === 'all' || evt.type === categoryFilter;
    const matchesState =
      stateFilter === 'all' ||
      (stateFilter === 'online' ? evt.isStreamedOnline : evt.state?.toLowerCase() === stateFilter.toLowerCase());
    const matchesDate = selectedDate === 'all' || evt.date === selectedDate;
    const matchesVenue = selectedVenueId === 'all' || evt.venueId === selectedVenueId;
    return matchesSearch && matchesCategory && matchesState && matchesDate && matchesVenue;
  });

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#D1D1D1] flex flex-col font-sans selection:bg-[#C5A059] selection:text-[#0A0A0B]">
      {/* 1. Global Navigation Bar */}
      <Navbar
        currentUser={currentUser}
        allUsers={allUsers}
        onUserChange={handleUserChange}
        currentView={currentView}
        onNavigate={view => {
          setCurrentView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        unreadEmailCount={unreadEmailCount}
        unreadNotificationCount={unreadNotificationCount}
        onOpenEmailInbox={() => setEmailDrawerOpen(true)}
        onOpenNotifications={() => setNotificationDrawerOpen(true)}
        onOpenScanner={() => setScannerModalOpen(true)}
        onOpenZipExport={() => setZipModalOpen(true)}
        onOpenSystemDesign={() => {
          setCurrentView('system-design');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenConcurrencyLab={() => {
          setCurrentView('concurrency-lab');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* 2. Waitlist Auto-Reallocation Active Offer Banner */}
      <WaitlistClaimBanner
        currentUser={currentUser}
        onOfferClaimed={booking => {
          setSelectedPassBooking(booking);
          setTicketPassModalOpen(true);
          fetchData();
        }}
        onRefresh={fetchData}
      />

      {/* 3. Main Application Workspace Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* VIEW: EXPLORE EVENTS */}
        {currentView === 'explore' && (
          <div className="space-y-8 animate-in fade-in">
            {/* Hero Banner with Feature Highlights */}
            <div className="relative rounded-2xl overflow-hidden bg-[#0F0F11] border border-white/10 p-6 sm:p-10 shadow-2xl">
              <div className="max-w-3xl space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-[#C5A059]/10 border border-[#C5A059]/30 text-[#C5A059] text-[10px] font-bold uppercase tracking-[0.2em]">
                  <Sparkles className="w-3.5 h-3.5" />
                  High-Concurrency TTL & Auto-Reallocation Engine
                </div>
                <h1 className="font-serif text-3xl sm:text-5xl font-light italic text-white tracking-tight leading-tight">
                  Premier Shows with Guaranteed Seat Locks
                </h1>
                <p className="text-sm sm:text-base text-[#D1D1D1] font-light leading-relaxed">
                  Interactive real-time visual seat map, temporary 10-minute TTL hold countdowns, race condition protection with atomic mutex isolation, and automated category waitlists on cancellations.
                </p>

                {/* Badges */}
                <div className="pt-2 flex flex-wrap items-center gap-3 text-xs font-medium text-zinc-300">
                  <div className="flex items-center gap-2 bg-[#141416] px-3.5 py-2 rounded-lg border border-white/10">
                    <CheckCircle2 className="w-4 h-4 text-[#C5A059]" />
                    <span>TTL Auto-Release Holds</span>
                  </div>
                  <div className="flex items-center gap-2 bg-[#141416] px-3.5 py-2 rounded-lg border border-white/10">
                    <ShieldCheck className="w-4 h-4 text-[#C5A059]" />
                    <span>Race Condition Safe (HTTP 409)</span>
                  </div>
                  <div className="flex items-center gap-2 bg-[#141416] px-3.5 py-2 rounded-lg border border-white/10">
                    <Zap className="w-4 h-4 text-emerald-400" />
                    <span>Auto-Reallocation Waitlists</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Date (Next 3 Days Range) & Venue Selection Hub */}
            <DateVenueSelector
              dates={dates}
              venues={venues}
              selectedDate={selectedDate}
              selectedVenueId={selectedVenueId}
              onSelectDate={date => setSelectedDate(date)}
              onSelectVenue={venueId => setSelectedVenueId(venueId)}
              onResetFilters={() => {
                setSelectedDate('all');
                setSelectedVenueId('all');
              }}
              totalMatchingEvents={filteredEvents.length}
            />

            {/* Search, State & Category Filter Toolbar */}
            <div className="bg-[#0F0F11] p-3 sm:p-4 rounded-xl border border-white/10 flex flex-col gap-3">
              <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
                {/* Category Tabs */}
                <div className="flex items-center gap-1.5 overflow-x-auto w-full lg:w-auto pb-1 lg:pb-0">
                  {(
                    [
                      { id: 'all', label: 'All Shows' },
                      { id: 'movie', label: 'Cinemas & PVR/INOX' },
                      { id: 'concert', label: 'Live Concerts' },
                      { id: 'standup', label: 'Stand-up Comedy' },
                      { id: 'sports', label: 'Sports' }
                    ] as const
                  ).map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs tracking-wide whitespace-nowrap transition-all ${
                        categoryFilter === cat.id
                          ? 'bg-[#C5A059] text-[#0A0A0B] font-bold shadow-sm'
                          : 'text-zinc-400 hover:text-white hover:bg-white/5 font-medium'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* State & Search Controls */}
                <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full lg:w-auto">
                  {/* State / Region Dropdown Filter */}
                  <div className="relative w-full sm:w-56">
                    <MapPin className="w-3.5 h-3.5 text-[#C5A059] absolute left-3 top-1/2 -translate-y-1/2" />
                    <select
                      value={stateFilter}
                      onChange={e => setStateFilter(e.target.value)}
                      className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg pl-8 pr-8 py-2 text-xs text-white focus:outline-none focus:border-[#C5A059] transition-colors appearance-none cursor-pointer"
                    >
                      <option value="all">📍 All States & Regions</option>
                      <option value="Maharashtra">Maharashtra (Mumbai, Pune)</option>
                      <option value="Delhi NCR">Delhi NCR (New Delhi)</option>
                      <option value="Karnataka">Karnataka (Bengaluru)</option>
                      <option value="Telangana">Telangana (Hyderabad)</option>
                      <option value="online">🔴 Online Live Streamed</option>
                    </select>
                    <Filter className="w-3 h-3 text-zinc-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  {/* Search Box */}
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="Search Indian movies, singers, comedians..."
                      className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg pl-10 pr-4 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#C5A059] transition-colors"
                    />
                  </div>
                </div>
              </div>

              {/* State Quick Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pt-2 border-t border-white/5 text-[11px]">
                <span className="text-zinc-500 uppercase tracking-wider font-semibold whitespace-nowrap">Quick Filter:</span>
                {[
                  { id: 'all', label: 'All India' },
                  { id: 'Maharashtra', label: 'Maharashtra' },
                  { id: 'Delhi NCR', label: 'Delhi NCR' },
                  { id: 'Karnataka', label: 'Karnataka' },
                  { id: 'Telangana', label: 'Telangana' },
                  { id: 'online', label: '🔴 Live Streamed Shows' }
                ].map(pill => (
                  <button
                    key={pill.id}
                    onClick={() => setStateFilter(pill.id)}
                    className={`px-2.5 py-1 rounded-md transition-all whitespace-nowrap cursor-pointer ${
                      stateFilter === pill.id
                        ? 'bg-[#C5A059]/20 text-[#C5A059] border border-[#C5A059]/40 font-semibold'
                        : 'text-zinc-400 hover:text-white bg-[#141416] border border-white/5'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Events Grid */}
            {filteredEvents.length === 0 ? (
              <div className="bg-[#0F0F11] rounded-2xl border border-white/10 p-12 text-center text-zinc-400">
                <AlertCircle className="w-10 h-10 mx-auto mb-2 text-zinc-600" />
                <p className="text-sm font-semibold text-white">No shows match your current search, date, or state filters.</p>
                <button
                  onClick={() => {
                    setCategoryFilter('all');
                    setStateFilter('all');
                    setSelectedDate('all');
                    setSelectedVenueId('all');
                    setSearchQuery('');
                  }}
                  className="mt-3 text-xs text-[#C5A059] hover:underline font-semibold cursor-pointer"
                >
                  Reset all filters & show all events
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredEvents.map(evt => (
                  <div
                    key={evt.id}
                    className="bg-[#0F0F11] rounded-xl border border-white/10 overflow-hidden shadow-2xl hover:border-[#C5A059]/40 transition-all flex flex-col group"
                  >
                    {/* Event Banner */}
                    <div className="relative h-48 overflow-hidden bg-[#0A0A0B]">
                      <img
                        src={evt.bannerUrl}
                        alt={evt.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0F0F11] via-transparent to-transparent"></div>
                      
                      {/* Left Top Badges */}
                      <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start">
                        <span className="px-2.5 py-1 rounded text-[10px] uppercase font-bold bg-[#0A0A0B]/90 backdrop-blur-md text-[#C5A059] border border-[#C5A059]/30">
                          {evt.type}
                        </span>
                        {evt.state && (
                          <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-[#141416]/90 backdrop-blur-md text-zinc-300 border border-white/10 flex items-center gap-1">
                            <MapPin className="w-2.5 h-2.5 text-[#C5A059]" />
                            {evt.state}
                          </span>
                        )}
                      </div>

                      {/* Right Top Badges */}
                      <div className="absolute top-3 right-3 flex flex-col gap-1.5 items-end">
                        <span
                          className={`px-2.5 py-1 rounded text-[10px] uppercase font-bold backdrop-blur-md border ${
                            evt.status === 'sold_out'
                              ? 'bg-purple-950/90 text-purple-300 border-purple-700/60'
                              : 'bg-emerald-950/90 text-emerald-300 border-emerald-700/60'
                          }`}
                        >
                          {evt.status === 'sold_out' ? 'Sold Out • Queue Active' : `${evt.availableSeatsCount} Open Seats`}
                        </span>
                        {evt.isStreamedOnline && (
                          <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-rose-950/90 text-rose-300 border border-rose-700/60 backdrop-blur-md flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping"></span>
                            Online Stream Available
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Event Details */}
                    <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                      <div>
                        <div className="flex flex-wrap gap-1 mb-2">
                          {evt.genre.slice(0, 3).map((g, idx) => (
                            <span key={idx} className="text-[10px] font-medium px-2 py-0.5 rounded bg-white/5 text-zinc-400 border border-white/5">
                              {g}
                            </span>
                          ))}
                        </div>

                        <h3 className="font-serif text-xl text-white leading-snug group-hover:text-[#C5A059] transition-colors">
                          {evt.title}
                        </h3>
                        <p className="text-xs text-zinc-400 mt-1 line-clamp-2">{evt.tagline}</p>

                        <div className="mt-4 space-y-1.5 text-xs text-zinc-300">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-[#C5A059] shrink-0" />
                            <span>{evt.date} • {evt.time}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-[#C5A059] shrink-0" />
                            <span className="truncate">{evt.venueName}</span>
                          </div>
                          {evt.streamPlatform && (
                            <div className="flex items-center gap-2 text-rose-300 text-[11px]">
                              <Zap className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                              <span>{evt.streamPlatform}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Tiered Price Tags & CTA */}
                      <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                        <div>
                          <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold block">From</span>
                          <span className="font-serif font-bold text-base text-[#C5A059]">
                            ₹{evt.categoryPricing.STANDARD.toLocaleString('en-IN')} INR
                          </span>
                        </div>

                        <button
                          onClick={() => handleSelectEventForBooking(evt)}
                          className="px-5 py-2.5 rounded-lg bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B] font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          {evt.status === 'sold_out' ? 'Waitlist & Map' : 'Select Seats'}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* VIEW: SEAT MAP */}
        {currentView === 'seat-map' && selectedEvent && (
          <SeatMap
            event={selectedEvent}
            venue={venues.find(v => v.id === selectedEvent.venueId)}
            currentUser={currentUser}
            onBack={() => setCurrentView('explore')}
            onProceedToCheckout={handleProceedToCheckout}
            onOpenWaitlist={handleOpenWaitlist}
          />
        )}

        {/* VIEW: MY TICKETS & WAITLIST */}
        {currentView === 'my-tickets' && (
          <div className="space-y-8 animate-in fade-in">
            {/* Render MyTickets sub-component */}
            <MyTicketsComponent
              currentUser={currentUser}
              bookings={bookings}
              waitlistEntries={waitlistEntries}
              onSelectBooking={b => {
                setSelectedPassBooking(b);
                setTicketPassModalMode('view');
                setTicketPassModalOpen(true);
              }}
              onCancelBooking={b => {
                setSelectedPassBooking(b);
                setTicketPassModalMode('cancel');
                setTicketPassModalOpen(true);
              }}
              onRefresh={fetchData}
            />
          </div>
        )}

        {/* VIEW: CONCURRENCY SIMULATION LAB */}
        {currentView === 'concurrency-lab' && <ConcurrencyLabModal events={events} />}

        {/* VIEW: 800-WORD SYSTEM DESIGN & API SPECS */}
        {currentView === 'system-design' && <SystemDesignModal />}

        {/* VIEW: ORGANISER HUB */}
        {currentView === 'organiser' && (
          <OrganiserPortal
            currentUser={currentUser}
            events={events}
            venues={venues}
            allBookings={bookings}
            onEventCreated={fetchData}
          />
        )}

        {/* VIEW: ADMIN CONSOLE */}
        {currentView === 'admin' && (
          <AdminPortal
            venues={venues}
            onVenuesUpdated={fetchData}
            currentUser={currentUser}
            events={events}
            onNotificationSent={fetchData}
          />
        )}
      </main>

      {/* 4. MODALS & POPUPS */}

      {/* Checkout Modal with TTL countdown */}
      {checkoutModalOpen && selectedEvent && (
        <CheckoutModal
          event={selectedEvent}
          selectedSeats={checkoutSeats}
          holdExpiresAt={checkoutHoldExpiresAt}
          currentUser={currentUser}
          onClose={() => setCheckoutModalOpen(false)}
          onBookingConfirmed={handleBookingCompleted}
          onBookingSuccess={handleBookingCompleted}
          onHoldExpired={() => {
            alert('Your seat hold has expired. Returning to seat map.');
            setCheckoutModalOpen(false);
          }}
        />
      )}

      {/* Ticket Pass with QR Code & Email Dispatch */}
      {ticketPassModalOpen && selectedPassBooking && (
        <TicketPassModal
          booking={selectedPassBooking}
          initialMode={ticketPassModalMode}
          onClose={() => setTicketPassModalOpen(false)}
          onBookingCancelled={() => {
            fetchData();
          }}
          onRefreshNotifications={() => {
            fetchData();
          }}
        />
      )}

      {/* Category Waitlist Signup Modal */}
      {waitlistModalOpen && selectedEvent && (
        <WaitlistModal
          event={selectedEvent}
          categoryCode={waitlistCategory}
          currentUser={currentUser}
          onClose={() => setWaitlistModalOpen(false)}
          onJoined={() => fetchData()}
        />
      )}

      {/* In-App System Notifications Drawer */}
      <NotificationDrawer
        isOpen={notificationDrawerOpen}
        onClose={() => setNotificationDrawerOpen(false)}
        notifications={notifications}
        onRefreshNotifications={fetchData}
        onViewBookingPass={bookingRef => {
          const matched = bookings.find(b => b.bookingRef === bookingRef || b.id === bookingRef);
          if (matched) {
            setSelectedPassBooking(matched);
            setTicketPassModalMode('view');
            setTicketPassModalOpen(true);
          } else {
            setCurrentView('my-tickets');
          }
        }}
        onOpenEmailInbox={() => setEmailDrawerOpen(true)}
      />

      {/* Email Inbox Drawer */}
      <EmailInboxDrawer
        isOpen={emailDrawerOpen}
        onClose={() => setEmailDrawerOpen(false)}
        emails={emails}
        onRefreshEmails={fetchData}
        onClaimFromEmail={handleClaimFromEmail}
      />

      {/* Gate Entrance QR Scanner */}
      <QRScannerModal
        isOpen={scannerModalOpen}
        onClose={() => setScannerModalOpen(false)}
        recentBookings={bookings}
      />

      {/* ZIP Deliverable Exporter */}
      <SourceCodeZipModal isOpen={zipModalOpen} onClose={() => setZipModalOpen(false)} />
    </div>
  );
}

// Sub-component for My Tickets
function MyTicketsComponent({
  currentUser,
  bookings,
  waitlistEntries,
  onSelectBooking,
  onCancelBooking,
  onRefresh
}: {
  currentUser: User;
  bookings: Booking[];
  waitlistEntries: WaitlistEntry[];
  onSelectBooking: (b: Booking) => void;
  onCancelBooking: (b: Booking) => void;
  onRefresh: () => void;
}) {
  const [tab, setTab] = useState<'passes' | 'queue'>('passes');
  const myBookings = bookings.filter(
    b =>
      b.customerId === currentUser.id ||
      (b.customerEmail && currentUser.email && b.customerEmail.toLowerCase() === currentUser.email.toLowerCase())
  );
  const myWaitlist = waitlistEntries.filter(
    w =>
      w.customerId === currentUser.id ||
      (w.customerEmail && currentUser.email && w.customerEmail.toLowerCase() === currentUser.email.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="bg-[#0F0F11] rounded-2xl border border-white/10 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded bg-[#C5A059]/10 text-[#C5A059] border border-[#C5A059]/30">
              <Ticket className="w-4 h-4" />
            </span>
            <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#C5A059]">
              Personal Vault
            </span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-normal text-white tracking-tight">
            My Passes & Active Queue Positions
          </h2>
          <p className="text-xs text-zinc-400 mt-1">Logged in as {currentUser?.name || 'Customer'} ({currentUser?.email || ''})</p>
        </div>

        <div className="flex items-center gap-2 bg-[#0A0A0B] p-1.5 rounded-xl border border-white/10">
          <button
            onClick={() => setTab('passes')}
            className={`px-4 py-2 rounded-lg text-xs tracking-wide transition-all cursor-pointer ${
              tab === 'passes' ? 'bg-[#C5A059] text-[#0A0A0B] font-bold shadow-sm' : 'text-zinc-400 hover:text-white font-medium'
            }`}
          >
            Digital Passes ({myBookings.length})
          </button>
          <button
            onClick={() => setTab('queue')}
            className={`px-4 py-2 rounded-lg text-xs tracking-wide transition-all cursor-pointer ${
              tab === 'queue' ? 'bg-[#C5A059] text-[#0A0A0B] font-bold shadow-sm' : 'text-zinc-400 hover:text-white font-medium'
            }`}
          >
            Waitlist Queues ({myWaitlist.length})
          </button>
        </div>
      </div>

      {tab === 'passes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {myBookings.length === 0 ? (
            <div className="col-span-2 bg-[#0F0F11] rounded-2xl border border-white/10 p-12 text-center text-zinc-500">
              <Ticket className="w-12 h-12 mx-auto mb-2 opacity-30 text-[#C5A059]" />
              <p className="text-sm font-semibold text-zinc-300">No active bookings found in vault.</p>
              <p className="text-xs text-zinc-500 mt-1">Choose a show from the catalog to pick your seats.</p>
            </div>
          ) : (
            myBookings.map(b => {
              const isCancelled = b.status === 'cancelled';
              const isAttended = b.status === 'attended';

              return (
                <div
                  key={b.id}
                  className={`bg-[#0F0F11] rounded-xl border overflow-hidden p-6 flex flex-col justify-between space-y-4 transition-all shadow-2xl ${
                    isCancelled
                      ? 'border-rose-900/40 opacity-80'
                      : isAttended
                      ? 'border-indigo-800/40 hover:border-indigo-600/60'
                      : 'border-white/10 hover:border-[#C5A059]/40'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase bg-[#C5A059]/10 text-[#C5A059] border border-[#C5A059]/30">
                        {b.eventType}
                      </span>
                      <span className={`font-mono text-xs ${isCancelled ? 'line-through text-rose-400' : 'text-zinc-400'}`}>
                        {b.bookingRef}
                      </span>
                    </div>
                    <h3 className="font-serif text-xl text-white">{b.eventTitle}</h3>
                    <p className="text-xs text-zinc-400">{b.venueName} • {b.eventDate} at {b.eventTime}</p>

                    <div className="mt-4 bg-[#0A0A0B] p-4 rounded-lg border border-white/10 text-xs space-y-1.5">
                      <div className="flex justify-between text-zinc-400">
                        <span>Assigned Seats:</span>
                        <span className={`font-mono font-bold ${isCancelled ? 'line-through text-rose-300' : 'text-[#C5A059]'}`}>
                          {b.seats.map(s => s.label).join(', ')}
                        </span>
                      </div>
                      <div className="flex justify-between text-zinc-400">
                        <span>{isCancelled ? 'Refunded Amount:' : 'Total Paid:'}</span>
                        <span className={`font-serif font-bold ${isCancelled ? 'text-rose-400' : 'text-[#C5A059]'}`}>
                          ₹{b.totalAmount.toLocaleString('en-IN')} INR
                        </span>
                      </div>
                      <div className="flex justify-between text-zinc-400">
                        <span>Status:</span>
                        <span
                          className={`font-bold capitalize px-2 py-0.5 rounded text-[10px] ${
                            isCancelled
                              ? 'bg-rose-950/60 text-rose-300 border border-rose-800/60'
                              : isAttended
                              ? 'bg-indigo-950/60 text-indigo-300 border border-indigo-800/60'
                              : 'bg-emerald-950/60 text-emerald-300 border border-emerald-800/60'
                          }`}
                        >
                          {isCancelled ? 'Cancelled & 100% Refunded' : isAttended ? 'Checked In' : 'Active Pass'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onSelectBooking(b)}
                      className={`flex-1 py-2.5 rounded-lg font-bold text-xs shadow-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                        isCancelled
                          ? 'bg-[#141416] hover:bg-white/10 text-zinc-300 border border-white/10'
                          : 'bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B]'
                      }`}
                    >
                      {isCancelled ? 'View Refund Receipt & Pass' : 'View QR Pass & Token'}
                    </button>

                    {b.status === 'confirmed' && (
                      <button
                        onClick={() => onCancelBooking(b)}
                        className="px-3.5 py-2.5 rounded-lg bg-rose-950/50 hover:bg-rose-900 border border-rose-800/70 text-rose-300 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                        title="Cancel booking and issue instant refund"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'queue' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {myWaitlist.length === 0 ? (
            <div className="col-span-2 bg-[#0F0F11] rounded-2xl border border-white/10 p-12 text-center text-zinc-500">
              <Sparkles className="w-12 h-12 mx-auto mb-2 opacity-30 text-[#C5A059]" />
              <p className="text-sm font-semibold text-zinc-300">You are not currently in any waitlists.</p>
            </div>
          ) : (
            myWaitlist.map(w => (
              <div key={w.id} className="bg-[#0F0F11] rounded-xl border border-white/10 p-6 space-y-4 shadow-2xl">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-[#C5A059]/10 text-[#C5A059] border border-[#C5A059]/30">
                      {w.categoryCode} Category
                    </span>
                    <h4 className="font-serif text-lg text-white mt-1">{w.eventTitle}</h4>
                  </div>
                  <div className="text-right font-serif font-bold text-[#C5A059] text-xl">#{w.position} in line</div>
                </div>

                <div className="bg-[#0A0A0B] p-4 rounded-lg border border-white/10 text-xs space-y-1">
                  <div className="flex justify-between text-zinc-400">
                    <span>Queue Status:</span>
                    <span className="font-bold text-white capitalize">{w.status}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Registered Email:</span>
                    <span className="text-zinc-300">{w.customerEmail}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
export default App;
