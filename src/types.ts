export type UserRole = 'customer' | 'organiser' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  phone?: string;
}

export type SeatCategoryCode = 'VIP' | 'PREMIUM' | 'STANDARD' | 'ACCESSIBLE';

export interface SeatCategory {
  code: SeatCategoryCode;
  name: string;
  color: string;
  badgeColor: string;
  description: string;
  priceMultiplier: number;
}

export interface Seat {
  id: string;
  row: string;
  col: number;
  label: string; // e.g. "A1", "C12"
  categoryCode: SeatCategoryCode;
  price: number;
  status: 'available' | 'held' | 'booked' | 'offered';
  heldBy?: string; // userId
  heldByName?: string;
  heldExpiresAt?: number; // timestamp ms
  bookedBy?: string; // userId
  bookedByName?: string;
  bookingRef?: string;
  offeredTo?: string; // userId
  offeredToName?: string;
  offerExpiresAt?: number;
}

export interface VenueLayout {
  rows: number; // e.g. 8 (A to H)
  cols: number; // e.g. 14
  aisles: number[]; // col indices after which aisle gap appears, e.g. [4, 10]
  categoryMap: Record<string, SeatCategoryCode>; // key: "row-col" e.g. "A-1" -> "VIP"
}

export interface Venue {
  id: string;
  name: string;
  city: string;
  state?: string;
  address: string;
  type: 'cinema' | 'concert_hall' | 'stadium' | 'theater';
  totalCapacity: number;
  layout: VenueLayout;
}

export type EventType = 'movie' | 'concert' | 'standup' | 'sports';

export interface EventListing {
  id: string;
  title: string;
  type: EventType;
  tagline: string;
  description: string;
  bannerUrl: string;
  venueId: string;
  venueName: string;
  city?: string;
  state?: string;
  isStreamedOnline?: boolean;
  streamPlatform?: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  durationMinutes: number;
  rating?: string; // "PG-13", "R", "All Ages", "U/A", "18+"
  genre: string[];
  categoryPricing: Record<SeatCategoryCode, number>;
  currency?: string; // default "INR" (₹)
  status: 'active' | 'sold_out' | 'completed' | 'cancelled';
  organiserId: string;
  organiserName: string;
  holdTtlSeconds: number; // default 600 (10 min) or configurable
  totalSeats: number;
  availableSeatsCount: number;
  heldSeatsCount: number;
  bookedSeatsCount: number;
  waitlistCounts: Record<SeatCategoryCode, number>;
}

export interface Booking {
  id: string;
  bookingRef: string; // e.g. "BK-8942-XF"
  eventId: string;
  eventTitle: string;
  eventType: EventType;
  eventDate: string;
  eventTime: string;
  eventBannerUrl: string;
  venueName: string;
  seats: {
    seatId: string;
    label: string;
    row: string;
    col: number;
    categoryCode: SeatCategoryCode;
    price: number;
  }[];
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  subtotal: number;
  serviceFee: number;
  tax: number;
  totalAmount: number;
  status: 'confirmed' | 'cancelled' | 'attended';
  qrCodeDataUrl: string;
  verificationToken: string;
  createdAt: number;
  checkedInAt?: number;
}

export interface WaitlistEntry {
  id: string;
  eventId: string;
  eventTitle: string;
  categoryCode: SeatCategoryCode;
  customerId: string;
  customerName: string;
  customerEmail: string;
  position: number;
  status: 'waiting' | 'offered' | 'claimed' | 'expired' | 'cancelled';
  offeredSeatId?: string;
  offeredSeatLabel?: string;
  offeredAt?: number;
  offerExpiresAt?: number;
  claimToken?: string;
  createdAt: number;
}

export interface EmailNotification {
  id: string;
  recipientEmail: string;
  recipientName: string;
  subject: string;
  type: 'booking_confirmation' | 'waitlist_offer' | 'hold_expired' | 'cancellation_confirmed' | 'waitlist_joined';
  contentHtml: string;
  qrCodeDataUrl?: string;
  claimUrl?: string;
  claimToken?: string;
  eventId?: string;
  bookingRef?: string;
  sentAt: number;
  read: boolean;
}

export interface ConcurrencySimulationResult {
  runId: string;
  eventId: string;
  seatId: string;
  seatLabel: string;
  timestamp: number;
  participants: {
    userId: string;
    userName: string;
    requestedAt: number;
    responseTimeMs: number;
    status: 'acquired' | 'rejected_conflict' | 'error';
    httpStatus: number;
    message: string;
  }[];
  winnerUserId?: string;
  summary: string;
}

export interface EmailTemplateVariable {
  key: string;
  label: string;
  sampleValue: string;
  description: string;
}

export interface EmailTemplate {
  id: 'booking_confirmation' | 'waitlist_offer' | 'cancellation_confirmed' | 'hold_expired';
  name: string;
  type: string;
  subject: string;
  description: string;
  bodyHtml: string;
  variables: EmailTemplateVariable[];
  lastUpdated?: number;
  updatedBy?: string;
  category?: 'booking' | 'waitlist' | 'cancellation' | 'system';
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'booking_confirmed' | 'ticket_sent' | 'waitlist_offer' | 'hold_expiring' | 'cancellation_refund' | 'info';
  data?: {
    bookingRef?: string;
    eventId?: string;
    eventTitle?: string;
    qrCodeDataUrl?: string;
    venueName?: string;
    eventDate?: string;
    eventTime?: string;
    seats?: string[];
    totalAmount?: number;
    email?: string;
  };
  createdAt: number;
  read: boolean;
}

export interface DateOption {
  date: string; // YYYY-MM-DD
  label: string; // e.g. "Today" / "Tomorrow" / "Day 3"
  dayOfWeek: string; // e.g. "Saturday"
  displayDate: string; // e.g. "Aug 29, 2026"
  dayOffset: number;
  dayName?: string;
  dayOfMonth?: string;
  monthName?: string;
  offsetDays?: number;
}

export interface SystemConfig {
  defaultHoldTtlSeconds: number;
  waitlistOfferWindowSeconds: number;
  enableSimulatedDelay: boolean;
  simulatedNetworkLatencyMs: number;
  autoExpireIntervalMs: number;
}
