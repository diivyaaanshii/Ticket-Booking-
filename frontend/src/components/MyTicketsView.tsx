import React, { useState } from 'react';
import {
  Ticket,
  Sparkles,
  Calendar,
  MapPin,
  Clock,
  QrCode,
  RotateCcw,
  CheckCircle2,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { Booking, User, WaitlistEntry } from '../types.js';

interface MyTicketsViewProps {
  currentUser: User;
  bookings: Booking[];
  waitlistEntries: WaitlistEntry[];
  onSelectBooking: (booking: Booking) => void;
  onRefresh: () => void;
}

export const MyTicketsView: React.FC<MyTicketsViewProps> = ({
  currentUser,
  bookings,
  waitlistEntries,
  onSelectBooking,
  onRefresh
}) => {
  const [activeTab, setActiveTab] = useState<'bookings' | 'waitlist'>('bookings');

  const myBookings = bookings.filter(b => b.customerId === currentUser.id);
  const myWaitlist = waitlistEntries.filter(w => w.customerId === currentUser.id);

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Header */}
      <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 sm:p-8 text-slate-100 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                <Ticket className="w-4 h-4" />
              </span>
              <span className="text-xs uppercase font-bold tracking-wider text-indigo-400">
                Personal Ticket Vault & Waitlist Status
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              My Passes & Active Queue Positions
            </h2>
            <p className="text-xs text-slate-400 mt-1">Logged in as {currentUser?.name || 'Customer'} ({currentUser?.email || ''})</p>
          </div>

          {/* Tab Selector */}
          <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
            <button
              onClick={() => setActiveTab('bookings')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'bookings'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Confirmed Bookings ({myBookings.length})
            </button>
            <button
              onClick={() => setActiveTab('waitlist')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'waitlist'
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Waitlist Queues ({myWaitlist.length})
            </button>
          </div>
        </div>
      </div>

      {/* 1. BOOKINGS LIST */}
      {activeTab === 'bookings' && (
        <div className="space-y-4">
          {myBookings.length === 0 ? (
            <div className="bg-slate-900 rounded-3xl border border-slate-800 p-12 text-center text-slate-400">
              <Ticket className="w-12 h-12 mx-auto mb-3 opacity-30 text-indigo-400" />
              <h4 className="text-lg font-bold text-white mb-1">No Tickets in Your Vault</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Explore our featured movies and live concerts to select your seats and book tickets.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {myBookings.map(b => (
                <div
                  key={b.id}
                  className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden shadow-xl text-slate-100 flex flex-col justify-between hover:border-slate-700 transition-all"
                >
                  <div className="p-6 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                            {b.eventType}
                          </span>
                          <span
                            className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                              b.status === 'confirmed'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : b.status === 'attended'
                                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                                : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            }`}
                          >
                            {b.status === 'confirmed'
                              ? 'Active Pass'
                              : b.status === 'attended'
                              ? 'Checked In'
                              : 'Cancelled'}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-white leading-snug">{b.eventTitle}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">{b.venueName}</p>
                      </div>

                      <span className="font-mono text-xs text-indigo-300 bg-indigo-950/60 px-2 py-1 rounded border border-indigo-800">
                        {b.bookingRef}
                      </span>
                    </div>

                    <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2 text-xs">
                      <div className="flex items-center justify-between text-slate-400">
                        <span>Date & Time:</span>
                        <span className="font-bold text-white">
                          {b.eventDate} at {b.eventTime}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-slate-400">
                        <span>Assigned Seats:</span>
                        <div className="flex flex-wrap gap-1">
                          {b.seats.map((s, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded bg-indigo-900/60 text-indigo-200 font-bold font-mono text-[11px]"
                            >
                              {s.label} ({s.categoryCode})
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-slate-400 pt-1 border-t border-slate-900">
                        <span>{b.status === 'cancelled' ? 'Refunded Amount:' : 'Total Paid:'}</span>
                        <span className={`font-black font-mono text-sm ${b.status === 'cancelled' ? 'text-rose-400' : 'text-emerald-400'}`}>
                          ₹{b.totalAmount.toLocaleString('en-IN')} INR
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between gap-3">
                    <button
                      onClick={() => onSelectBooking(b)}
                      className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <QrCode className="w-4 h-4" />
                      View QR Pass & Actions
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. WAITLIST QUEUES */}
      {activeTab === 'waitlist' && (
        <div className="space-y-4">
          {myWaitlist.length === 0 ? (
            <div className="bg-slate-900 rounded-3xl border border-slate-800 p-12 text-center text-slate-400">
              <Sparkles className="w-12 h-12 mx-auto mb-3 opacity-30 text-purple-400" />
              <h4 className="text-lg font-bold text-white mb-1">Not On Any Waitlists</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                When sold-out events occur, you can join category waitlists for automatic reservation offers on cancellations.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {myWaitlist.map(w => (
                <div
                  key={w.id}
                  className="bg-slate-900 rounded-3xl border border-slate-800 p-6 text-slate-100 space-y-4"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                        {w.categoryCode} Category
                      </span>
                      <h4 className="text-lg font-bold text-white mt-1">{w.eventTitle}</h4>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 uppercase font-semibold block">Position</span>
                      <span className="text-xl font-black text-indigo-400">#{w.position} in line</span>
                    </div>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Status:</span>
                      <span
                        className={`font-bold capitalize ${
                          w.status === 'offered'
                            ? 'text-purple-400 animate-pulse'
                            : w.status === 'claimed'
                            ? 'text-emerald-400'
                            : 'text-slate-300'
                        }`}
                      >
                        {w.status === 'offered' ? '🎉 Active Offer Available!' : w.status}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Registered Email:</span>
                      <span className="text-slate-200">{w.customerEmail}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Joined Queue:</span>
                      <span className="text-slate-400">{new Date(w.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400">
                    If an attendee cancels their {w.categoryCode} ticket, the seat will be automatically reserved for you with an instant email claim link.
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
