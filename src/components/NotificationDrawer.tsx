import React, { useState } from 'react';
import {
  X,
  Bell,
  CheckCircle2,
  Mail,
  Ticket,
  Clock,
  Sparkles,
  Trash2,
  CheckCheck,
  ExternalLink,
  ShieldCheck,
  Calendar,
  MapPin,
  QrCode
} from 'lucide-react';
import { AppNotification } from '../types.js';
import { api } from '../lib/api.js';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  onRefreshNotifications: () => void;
  onViewBookingPass?: (bookingRef: string) => void;
  onOpenEmailInbox?: () => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
  notifications,
  onRefreshNotifications,
  onViewBookingPass,
  onOpenEmailInbox
}) => {
  const [filter, setFilter] = useState<'all' | 'booking' | 'ticket_sent'>('all');
  const [sendingEmailRef, setSendingEmailRef] = useState<string | null>(null);
  const [emailStatusMsg, setEmailStatusMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleMarkAsRead = async (notifId: string) => {
    try {
      await api.markNotificationRead(notifId);
      onRefreshNotifications();
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      onRefreshNotifications();
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  };

  const handleClearAll = async () => {
    if (window.confirm('Clear all in-app notifications?')) {
      try {
        await api.clearNotifications();
        onRefreshNotifications();
      } catch (err) {
        console.error('Failed to clear notifications:', err);
      }
    }
  };

  const handleResendTicketEmail = async (notif: AppNotification) => {
    const bookingRef = notif.data?.bookingRef;
    const email = notif.data?.email;
    if (!bookingRef) return;

    setSendingEmailRef(bookingRef);
    setEmailStatusMsg(null);

    try {
      const res = await api.sendTicketEmail(bookingRef, email);
      setEmailStatusMsg(`✓ Pass sent to ${email || 'customer email'}`);
      onRefreshNotifications();
      setTimeout(() => setEmailStatusMsg(null), 4000);
    } catch (err: any) {
      setEmailStatusMsg(`Failed: ${err.message || 'Could not send'}`);
    } finally {
      setSendingEmailRef(null);
    }
  };

  const filteredNotifs = notifications.filter(n => {
    if (filter === 'booking') return n.type === 'booking_confirmed';
    if (filter === 'ticket_sent') return n.type === 'ticket_sent';
    return true;
  });

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex justify-end">
      <div className="w-full max-w-lg bg-[#0F0F11] border-l border-white/10 h-full flex flex-col shadow-2xl text-[#D1D1D1] animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-white/10 bg-[#141416] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-[#C5A059]/15 border border-[#C5A059]/30 text-[#C5A059] relative">
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-[#C5A059] rounded-full animate-ping"></span>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif font-bold text-white text-base">In-App Notifications</h3>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[#C5A059] text-[#0A0A0B]">
                    {unreadCount} New
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-400">Live booking alerts, QR passes, and email dispatch status</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {notifications.length > 0 && (
              <>
                <button
                  id="btn-mark-all-read"
                  onClick={handleMarkAllRead}
                  title="Mark all as read"
                  className="p-2 rounded-lg bg-[#0A0A0B] hover:bg-white/10 text-zinc-400 hover:text-white border border-white/10 transition-colors cursor-pointer text-xs flex items-center gap-1"
                >
                  <CheckCheck className="w-4 h-4 text-[#C5A059]" />
                </button>
                <button
                  id="btn-clear-notifications"
                  onClick={handleClearAll}
                  title="Clear all notifications"
                  className="p-2 rounded-lg bg-[#0A0A0B] hover:bg-white/10 text-zinc-400 hover:text-rose-400 border border-white/10 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-[#0A0A0B] hover:bg-white/10 text-zinc-400 hover:text-white border border-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="px-4 py-2.5 bg-[#0A0A0B] border-b border-white/5 flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              filter === 'all'
                ? 'bg-[#C5A059] text-[#0A0A0B]'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            All ({notifications.length})
          </button>
          <button
            onClick={() => setFilter('booking')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              filter === 'booking'
                ? 'bg-[#C5A059] text-[#0A0A0B]'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            Bookings ({notifications.filter(n => n.type === 'booking_confirmed').length})
          </button>
          <button
            onClick={() => setFilter('ticket_sent')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              filter === 'ticket_sent'
                ? 'bg-[#C5A059] text-[#0A0A0B]'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            Dispatched Emails ({notifications.filter(n => n.type === 'ticket_sent').length})
          </button>
        </div>

        {/* Global Action Feedback */}
        {emailStatusMsg && (
          <div className="mx-4 mt-3 p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/60 text-emerald-300 text-xs font-medium flex items-center justify-between animate-in fade-in">
            <span>{emailStatusMsg}</span>
            {onOpenEmailInbox && (
              <button
                onClick={() => {
                  onClose();
                  onOpenEmailInbox();
                }}
                className="underline text-emerald-200 hover:text-white font-bold ml-2"
              >
                Open Inbox →
              </button>
            )}
          </div>
        )}

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filteredNotifs.length === 0 ? (
            <div className="py-20 text-center text-zinc-500">
              <Bell className="w-10 h-10 mx-auto mb-2 opacity-30 text-[#C5A059]" />
              <p className="text-sm font-medium text-zinc-400">No notifications in feed</p>
              <p className="text-xs text-zinc-600 mt-1">
                Booking confirmations, QR digital passes, and ticket emails will appear here.
              </p>
            </div>
          ) : (
            filteredNotifs.map(notif => {
              const isBooking = notif.type === 'booking_confirmed';
              const isTicketEmail = notif.type === 'ticket_sent';
              const isWaitlist = notif.type === 'waitlist_offer';

              return (
                <div
                  key={notif.id}
                  onClick={() => !notif.read && handleMarkAsRead(notif.id)}
                  className={`p-4 rounded-xl border transition-all relative group cursor-pointer ${
                    !notif.read
                      ? 'bg-[#141416] border-[#C5A059]/40 shadow-md ring-1 ring-[#C5A059]/20'
                      : 'bg-[#0A0A0B] border-white/10 hover:border-white/20'
                  }`}
                >
                  {/* Top line: Icon, Type Badge & Timestamp */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <div
                        className={`p-1.5 rounded-md ${
                          isBooking
                            ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/50'
                            : isTicketEmail
                            ? 'bg-[#C5A059]/20 text-[#C5A059] border border-[#C5A059]/40'
                            : 'bg-indigo-950/60 text-indigo-400 border border-indigo-800/50'
                        }`}
                      >
                        {isBooking ? (
                          <Ticket className="w-3.5 h-3.5" />
                        ) : isTicketEmail ? (
                          <Mail className="w-3.5 h-3.5" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                      </div>

                      <span className="font-serif font-bold text-white text-sm">
                        {notif.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {!notif.read && (
                        <span className="w-2 h-2 rounded-full bg-[#C5A059]"></span>
                      )}
                      <span className="text-[10px] text-zinc-500 font-mono">
                        {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>

                  {/* Message body */}
                  <p className="text-xs text-zinc-300 leading-relaxed mb-3">
                    {notif.message}
                  </p>

                  {/* Event & Ticket Details Mini Card if Available */}
                  {notif.data && (
                    <div className="bg-[#0A0A0B] p-3 rounded-lg border border-white/5 space-y-1.5 text-xs text-zinc-400 mb-3">
                      {notif.data.bookingRef && (
                        <div className="flex justify-between items-center">
                          <span>Booking Ref:</span>
                          <span className="font-mono font-bold text-[#C5A059]">
                            {notif.data.bookingRef}
                          </span>
                        </div>
                      )}
                      {notif.data.eventDate && (
                        <div className="flex justify-between items-center">
                          <span>Date & Time:</span>
                          <span className="text-zinc-200">
                            {notif.data.eventDate} {notif.data.eventTime ? `• ${notif.data.eventTime}` : ''}
                          </span>
                        </div>
                      )}
                      {notif.data.venueName && (
                        <div className="flex justify-between items-center">
                          <span>Venue:</span>
                          <span className="text-zinc-200 truncate max-w-[200px]">
                            {notif.data.venueName}
                          </span>
                        </div>
                      )}
                      {notif.data.seats && (
                        <div className="flex justify-between items-center">
                          <span>Seats:</span>
                          <span className="text-[#C5A059] font-semibold">
                            {Array.isArray(notif.data.seats) ? notif.data.seats.join(', ') : notif.data.seats}
                          </span>
                        </div>
                      )}
                      {notif.data.email && (
                        <div className="flex justify-between items-center pt-1 border-t border-white/5">
                          <span>Sent to Email:</span>
                          <span className="text-zinc-300 font-mono text-[11px]">
                            {notif.data.email}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 pt-1">
                    {notif.data?.bookingRef && onViewBookingPass && (
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          onViewBookingPass(notif.data!.bookingRef!);
                          onClose();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B] text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        View Pass
                      </button>
                    )}

                    {notif.data?.bookingRef && (
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          handleResendTicketEmail(notif);
                        }}
                        disabled={sendingEmailRef === notif.data.bookingRef}
                        className="px-3 py-1.5 rounded-lg bg-[#141416] hover:bg-white/10 text-zinc-300 hover:text-white border border-white/10 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#C5A059]" />
                        {sendingEmailRef === notif.data.bookingRef ? 'Sending...' : 'Resend Email'}
                      </button>
                    )}

                    {onOpenEmailInbox && (
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          onClose();
                          onOpenEmailInbox();
                        }}
                        className="text-xs text-zinc-400 hover:text-[#C5A059] ml-auto flex items-center gap-1 cursor-pointer"
                      >
                        Inbox <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
