import {
  AppNotification,
  Booking,
  ConcurrencySimulationResult,
  DateOption,
  EmailNotification,
  EmailTemplate,
  EventListing,
  Seat,
  SeatCategoryCode,
  SystemConfig,
  User,
  Venue,
  WaitlistEntry
} from '../types.js';

let currentUserId: string = 'cust_1'; // Default: Alice Johnson

export function setCurrentUser(userId: string) {
  currentUserId = userId;
  localStorage.setItem('active_user_id', userId);
}

export function getStoredUserId(): string {
  return localStorage.getItem('active_user_id') || 'cust_1';
}

async function request<T>(path: string, options: RequestInit = {}, retries = 2): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');
  headers.set('x-user-id', currentUserId || getStoredUserId());

  try {
    const response = await fetch(path, {
      ...options,
      headers
    });

    let data: any;
    const text = await response.text();
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text || `HTTP ${response.status}` };
    }

    if (!response.ok) {
      const errorMsg = data.error || data.message || `Request failed with status ${response.status}`;
      const err = new Error(errorMsg);
      (err as any).status = response.status;
      (err as any).data = data;
      throw err;
    }

    return data as T;
  } catch (err: any) {
    if (retries > 0 && (!err.status || err.status >= 500 || err.name === 'TypeError')) {
      await new Promise(resolve => setTimeout(resolve, 400));
      return request<T>(path, options, retries - 1);
    }
    throw err;
  }
}

export const api = {
  // Auth & Users
  getMe: () => request<{ success: boolean; user: User }>('/api/auth/me'),
  getUsers: () => request<{ success: boolean; users: User[] }>('/api/users'),
  switchUser: (userId: string) => {
    setCurrentUser(userId);
    return Promise.resolve({ success: true, userId });
  },
  registerUser: (payload: { name: string; email: string; role: string; phone?: string }) =>
    request<{ success: boolean; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  // Dates & Events
  getDates: () => request<{ success: boolean; dates: DateOption[] }>('/api/dates'),
  getEvents: (params?: { type?: string; search?: string; status?: string; state?: string; date?: string; venueId?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.type) searchParams.set('type', params.type);
    if (params?.search) searchParams.set('search', params.search);
    if (params?.status) searchParams.set('status', params.status);
    if (params?.state) searchParams.set('state', params.state);
    if (params?.date) searchParams.set('date', params.date);
    if (params?.venueId) searchParams.set('venueId', params.venueId);
    return request<{ success: boolean; events: EventListing[] }>(`/api/events?${searchParams.toString()}`);
  },
  getEvent: (id: string) => request<{ success: boolean; event: EventListing; venue: Venue; totalSeats: number }>(`/api/events/${id}`),
  createEvent: (payload: Partial<EventListing>) =>
    request<{ success: boolean; event: EventListing }>('/api/events', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  // Venues
  getVenues: () => request<{ success: boolean; venues: Venue[] }>('/api/venues'),
  createVenue: (payload: Partial<Venue> & { rows: number; cols: number; aisles?: number[] }) =>
    request<{ success: boolean; venue: Venue }>('/api/venues', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  // Seats & Real-time Holds
  getSeats: (eventId: string) =>
    request<{ success: boolean; eventId: string; holdTtlSeconds: number; seats: (Seat & { remainingHoldSec: number; remainingOfferSec: number })[] }>(
      `/api/events/${eventId}/seats`
    ),
  holdSeats: (eventId: string, seatIds: string[], ttlSeconds?: number) =>
    request<{ success: boolean; heldSeats: Seat[]; expiresAt: number; ttlSeconds: number }>(`/api/events/${eventId}/hold`, {
      method: 'POST',
      body: JSON.stringify({ seatIds, ttlSeconds })
    }),
  releaseHold: (eventId: string, seatIds: string[]) =>
    request<{ success: boolean; released: string[] }>(`/api/events/${eventId}/release-hold`, {
      method: 'POST',
      body: JSON.stringify({ seatIds })
    }),

  // Bookings & Checkout
  checkout: (payload: {
    eventId: string;
    seatIds: string[];
    customerName?: string;
    customerEmail?: string;
    customerPhone?: string;
  }) =>
    request<{ success: boolean; booking: Booking }>('/api/bookings/checkout', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  getMyBookings: () => request<{ success: boolean; bookings: Booking[] }>('/api/bookings/my'),
  getAllBookings: () =>
    request<{ success: boolean; bookings: Booking[]; totalCount: number; totalRevenue: number }>('/api/bookings/all'),
  cancelBooking: (bookingId: string) =>
    request<{ success: boolean; booking: Booking; message: string; reallocatedSeats: string[] }>(
      `/api/bookings/${bookingId}/cancel`,
      {
        method: 'POST'
      }
    ),
  sendTicketEmail: (bookingId: string, emailAddress?: string) =>
    request<{
      success: boolean;
      message: string;
      email: EmailNotification;
      notification: AppNotification;
    }>(`/api/bookings/${bookingId}/send-email`, {
      method: 'POST',
      body: JSON.stringify({ emailAddress })
    }),
  verifyQR: (payload: { qrData?: string; bookingRef?: string; signature?: string }) =>
    request<{ valid: boolean; status: string; booking?: Booking; message: string }>('/api/bookings/verify-qr', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  // Waitlist
  joinWaitlist: (payload: { eventId: string; categoryCode: SeatCategoryCode }) =>
    request<{ success: boolean; entry: WaitlistEntry; position: number }>('/api/waitlist/join', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  getMyWaitlist: () => request<{ success: boolean; waitlist: WaitlistEntry[] }>('/api/waitlist/my'),
  getEventWaitlist: (eventId: string) =>
    request<{ success: boolean; waitlist: WaitlistEntry[] }>(`/api/waitlist/event/${eventId}`),
  claimWaitlistOffer: (claimToken: string) =>
    request<{ success: boolean; booking: Booking; message: string }>('/api/waitlist/claim', {
      method: 'POST',
      body: JSON.stringify({ claimToken })
    }),
  declineWaitlistOffer: (claimToken: string) =>
    request<{ success: boolean; message: string }>('/api/waitlist/decline', {
      method: 'POST',
      body: JSON.stringify({ claimToken })
    }),

  // Concurrency Simulation Lab
  simulateRaceCondition: (payload: { eventId: string; seatId: string; participantsCount?: number }) =>
    request<{ success: boolean; simulation: ConcurrencySimulationResult }>('/api/simulate/race-condition', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  // Email Templates Studio & Preview API
  getEmailTemplates: () => request<{ success: boolean; templates: EmailTemplate[] }>('/api/email-templates'),
  getEmailTemplate: (id: string) => request<{ success: boolean; template: EmailTemplate }>(`/api/email-templates/${id}`),
  updateEmailTemplate: (id: string, updates: { subject?: string; bodyHtml?: string }) =>
    request<{ success: boolean; template: EmailTemplate }>(`/api/email-templates/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    }),
  resetEmailTemplate: (id: string) =>
    request<{ success: boolean; template: EmailTemplate }>(`/api/email-templates/${id}/reset`, {
      method: 'POST'
    }),
  previewEmailTemplate: (payload: { templateId?: string; subject: string; bodyHtml: string; variables?: Record<string, any> }) =>
    request<{ success: boolean; preview: { subject: string; contentHtml: string } }>('/api/email-templates/preview', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  sendTestEmail: (payload: {
    templateId: string;
    subject: string;
    bodyHtml: string;
    variables?: Record<string, any>;
    recipientEmail?: string;
  }) =>
    request<{ success: boolean; message: string; notification: EmailNotification }>('/api/email-templates/send-test', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  // Emails
  getEmails: (recipient?: string) => {
    const url = recipient ? `/api/emails?recipient=${encodeURIComponent(recipient)}` : '/api/emails';
    return request<{ success: boolean; emails: EmailNotification[] }>(url);
  },
  markEmailRead: (emailId: string) =>
    request<{ success: boolean }>(`/api/emails/${emailId}/read`, {
      method: 'PUT'
    }),
  clearEmails: () => request<{ success: boolean }>('/api/emails', { method: 'DELETE' }),

  // In-App Notifications
  getNotifications: () => request<{ success: boolean; notifications: AppNotification[] }>('/api/notifications'),
  markNotificationRead: (id: string) =>
    request<{ success: boolean }>(`/api/notifications/${id}/read`, {
      method: 'PUT'
    }),
  markAllNotificationsRead: () => request<{ success: boolean }>('/api/notifications/read-all', { method: 'PUT' }),
  clearNotifications: () => request<{ success: boolean }>('/api/notifications', { method: 'DELETE' }),

  // System Stats & Settings
  getSystemStats: () =>
    request<{
      success: boolean;
      stats: {
        totalEvents: number;
        totalVenues: number;
        totalBookings: number;
        totalRevenue: number;
        totalWaitlist: number;
        totalSeatsAll: number;
        availableSeatsAll: number;
        heldSeatsAll: number;
        bookedSeatsAll: number;
        config: SystemConfig;
      };
    }>('/api/system/stats'),
  updateSystemConfig: (config: Partial<SystemConfig>) =>
    request<{ success: boolean; config: SystemConfig }>('/api/system/config', {
      method: 'POST',
      body: JSON.stringify(config)
    }),
  resetDemoDatabase: () => request<{ success: boolean; message: string }>('/api/system/reset-demo', { method: 'POST' })
};
