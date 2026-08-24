import React, { useState } from 'react';
import {
  Layers,
  Plus,
  DollarSign,
  TrendingUp,
  Users,
  Ticket,
  Calendar,
  Clock,
  Sparkles,
  CheckCircle2,
  RefreshCw,
  Mail
} from 'lucide-react';
import { Booking, EventListing, User, Venue } from '../types.js';
import { api } from '../lib/api.js';
import { EmailTemplateStudio } from './EmailTemplateStudio.js';

interface OrganiserPortalProps {
  currentUser: User;
  events: EventListing[];
  venues: Venue[];
  allBookings: Booking[];
  onEventCreated: () => void;
}

export const OrganiserPortal: React.FC<OrganiserPortalProps> = ({
  currentUser,
  events,
  venues,
  allBookings,
  onEventCreated
}) => {
  const [activeTab, setActiveTab] = useState<'events' | 'email-templates'>('events');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'movie' | 'concert' | 'standup' | 'sports'>('movie');
  const [venueId, setVenueId] = useState(venues[0]?.id || '');
  const [date, setDate] = useState('2026-09-25');
  const [time, setTime] = useState('19:00');
  const [durationMinutes, setDurationMinutes] = useState(130);
  const [vipPrice, setVipPrice] = useState(900);
  const [premiumPrice, setPremiumPrice] = useState(600);
  const [standardPrice, setStandardPrice] = useState(350);
  const [accessiblePrice, setAccessiblePrice] = useState(350);
  const [tagline, setTagline] = useState('');
  const [holdTtlSeconds, setHoldTtlSeconds] = useState(600);
  const [creating, setCreating] = useState(false);

  // Filter events created by this organiser
  const myEvents = events.filter(e => e.organiserId === currentUser.id || currentUser.role === 'admin');

  // Revenue calculation
  const totalRevenue = allBookings
    .filter(b => b.status === 'confirmed' || b.status === 'attended')
    .reduce((sum, b) => sum + b.totalAmount, 0);

  const totalSoldTickets = allBookings
    .filter(b => b.status === 'confirmed' || b.status === 'attended')
    .reduce((sum, b) => sum + b.seats.length, 0);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);

    try {
      await api.createEvent({
        title,
        type,
        tagline: tagline || `Exclusive show of ${title}`,
        venueId,
        date,
        time,
        durationMinutes: Number(durationMinutes),
        categoryPricing: {
          VIP: Number(vipPrice),
          PREMIUM: Number(premiumPrice),
          STANDARD: Number(standardPrice),
          ACCESSIBLE: Number(accessiblePrice)
        },
        holdTtlSeconds: Number(holdTtlSeconds)
      });

      setShowCreateModal(false);
      setTitle('');
      setTagline('');
      onEventCreated();
    } catch (err: any) {
      alert(err.message || 'Failed to create event');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Header & Metrics */}
      <div className="bg-[#0F0F11] rounded-2xl border border-white/10 p-6 sm:p-8 text-[#D1D1D1] shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 rounded-lg bg-[#C5A059]/20 text-[#C5A059] border border-[#C5A059]/30">
                <Layers className="w-4 h-4" />
              </span>
              <span className="text-xs uppercase font-bold tracking-widest text-[#C5A059]">
                Organiser Management Studio
              </span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-light italic text-white tracking-tight">
              Event Listings & Revenue Portal
            </h2>
            <p className="text-xs text-zinc-400 mt-1">Logged in as {currentUser?.name || 'Organiser'} ({currentUser?.email || ''})</p>
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            className="px-5 py-2.5 rounded-lg bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B] font-bold text-xs shadow-md flex items-center gap-2 transition-colors shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Event Listing
          </button>
        </div>

        {/* 3 Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6">
          <div className="bg-[#0A0A0B] p-5 rounded-xl border border-white/10 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-[#C5A059]/15 text-[#C5A059] border border-[#C5A059]/30">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs text-zinc-400 font-semibold uppercase">Total Sales Revenue</div>
              <div className="font-serif text-2xl font-bold text-[#C5A059]">₹{totalRevenue.toLocaleString('en-IN')}</div>
              <div className="text-[10px] text-zinc-400 font-medium mt-0.5">Across all confirmed bookings</div>
            </div>
          </div>

          <div className="bg-[#0A0A0B] p-5 rounded-xl border border-white/10 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-white/10 text-white border border-white/20">
              <Ticket className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs text-zinc-400 font-semibold uppercase">Tickets Issued</div>
              <div className="font-serif text-2xl font-bold text-white">{totalSoldTickets} Seats</div>
              <div className="text-[10px] text-zinc-400 font-medium mt-0.5">Checked-in & reserved</div>
            </div>
          </div>

          <div className="bg-[#0A0A0B] p-5 rounded-xl border border-white/10 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-[#C5A059]/15 text-[#C5A059] border border-[#C5A059]/30">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs text-zinc-400 font-semibold uppercase">Active Listings</div>
              <div className="font-serif text-2xl font-bold text-white">{myEvents.length} Shows</div>
              <div className="text-[10px] text-zinc-400 font-medium mt-0.5">Configured with tiered pricing</div>
            </div>
          </div>
        </div>

        {/* Organiser Navigation Tabs */}
        <div className="flex items-center gap-2 pt-6 border-t border-white/10 mt-6">
          <button
            id="organiser-tab-events"
            onClick={() => setActiveTab('events')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'events'
                ? 'bg-[#C5A059] text-[#0A0A0B]'
                : 'bg-[#0A0A0B] text-zinc-400 hover:text-white border border-white/10'
            }`}
          >
            Managed Shows & Listings ({myEvents.length})
          </button>
          <button
            id="organiser-tab-email-templates"
            onClick={() => setActiveTab('email-templates')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'email-templates'
                ? 'bg-[#C5A059] text-[#0A0A0B] shadow'
                : 'bg-[#0A0A0B] text-zinc-300 hover:text-white border border-white/10 hover:border-[#C5A059]/40'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Customize Email Templates</span>
          </button>
        </div>
      </div>

      {/* 1. EVENTS TAB */}
      {activeTab === 'events' && (
        <div className="bg-[#0F0F11] rounded-2xl border border-white/10 overflow-hidden shadow-xl text-[#D1D1D1]">
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <h3 className="font-serif font-bold text-base text-white">Your Managed Shows & Venues</h3>
          <span className="text-xs text-zinc-400">{myEvents.length} Events</span>
        </div>

        <div className="divide-y divide-white/10 overflow-x-auto">
          {myEvents.map(evt => {
            const occupancyPct = Math.round((evt.bookedSeatsCount / (evt.totalSeats || 1)) * 100);
            const evtRevenue = allBookings
              .filter(b => b.eventId === evt.id && (b.status === 'confirmed' || b.status === 'attended'))
              .reduce((sum, b) => sum + b.totalAmount, 0);

            return (
              <div key={evt.id} className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <img
                    src={evt.bannerUrl}
                    alt={evt.title}
                    className="w-20 h-20 rounded-xl object-cover border border-white/10 shrink-0"
                  />
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-[#C5A059]/15 text-[#C5A059] border border-[#C5A059]/30">
                        {evt.type}
                      </span>
                      <span
                        className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                          evt.status === 'sold_out'
                            ? 'bg-[#C5A059]/20 text-[#C5A059] border border-[#C5A059]/40'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        }`}
                      >
                        {evt.status === 'sold_out' ? 'Sold Out (Waitlist Active)' : 'Active'}
                      </span>
                    </div>
                    <h4 className="font-serif text-lg font-bold text-white">{evt.title}</h4>
                    <p className="text-xs text-zinc-400">{evt.venueName} • {evt.date} at {evt.time}</p>
                    <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-zinc-300">
                      <span className="px-2 py-0.5 rounded bg-[#0A0A0B] border border-white/10">
                        VIP: ₹{evt.categoryPricing.VIP}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#0A0A0B] border border-white/10">
                        Premium: ₹{evt.categoryPricing.PREMIUM}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#0A0A0B] border border-white/10">
                        Std: ₹{evt.categoryPricing.STANDARD}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Occupancy Progress */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-6 bg-[#0A0A0B] p-4 rounded-xl border border-white/10 text-xs">
                  <div>
                    <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                      <span>Seat Occupancy</span>
                      <span className="font-bold text-white">{occupancyPct}%</span>
                    </div>
                    <div className="w-40 h-2 bg-[#141416] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#C5A059] to-[#E6C987]"
                        style={{ width: `${occupancyPct}%` }}
                      ></div>
                    </div>
                    <div className="text-[10px] text-zinc-500 mt-1">
                      {evt.availableSeatsCount} open • {evt.heldSeatsCount} held • {evt.bookedSeatsCount} booked
                    </div>
                  </div>

                  <div className="text-right sm:border-l border-white/10 sm:pl-6">
                    <div className="text-[11px] text-zinc-400">Event Revenue</div>
                    <div className="font-serif text-lg font-bold text-[#C5A059]">₹{evtRevenue.toLocaleString('en-IN')}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      )}

      {/* 2. EMAIL TEMPLATES STUDIO TAB */}
      {activeTab === 'email-templates' && (
        <EmailTemplateStudio
          currentUser={currentUser}
          events={events}
          onNotificationSent={onEventCreated}
        />
      )}

      {/* CREATE EVENT LISTING MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#0F0F11] border border-white/10 w-full max-w-xl rounded-2xl shadow-2xl p-6 sm:p-8 text-[#D1D1D1] animate-in fade-in my-8">
            <h3 className="font-serif text-xl font-light italic text-white mb-1">Create New Show / Listing</h3>
            <p className="text-xs text-zinc-400 mb-6">Specify venue, showtimes, category pricing, and hold TTL duration.</p>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-zinc-300 mb-1">Event Title</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder="e.g. Interstellar Live Symphony"
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-300 mb-1">Category Type</label>
                  <select
                    value={type}
                    onChange={e => setType(e.target.value as any)}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                  >
                    <option value="movie">Movie / Cinema</option>
                    <option value="concert">Concert / Live Music</option>
                    <option value="standup">Standup Comedy</option>
                    <option value="sports">Sports Match</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-300 mb-1">Venue</label>
                  <select
                    value={venueId}
                    onChange={e => setVenueId(e.target.value)}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                  >
                    {venues.map(v => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.totalCapacity} seats)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-300 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={e => setDate(e.target.value)}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-300 mb-1">Time</label>
                  <input
                    type="time"
                    required
                    value={time}
                    onChange={e => setTime(e.target.value)}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                  />
                </div>
              </div>

              {/* Tiered Category Pricing */}
              <div className="pt-2">
                <label className="block text-xs font-bold uppercase text-zinc-300 mb-2">
                  Per-Category Pricing (₹ INR)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <span className="text-[10px] font-bold text-[#C5A059] block mb-1">VIP Tier</span>
                    <input
                      type="number"
                      required
                      min="50"
                      value={vipPrice}
                      onChange={e => setVipPrice(Number(e.target.value))}
                      className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-zinc-300 block mb-1">Premium Tier</span>
                    <input
                      type="number"
                      required
                      min="50"
                      value={premiumPrice}
                      onChange={e => setPremiumPrice(Number(e.target.value))}
                      className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-zinc-400 block mb-1">Standard Tier</span>
                    <input
                      type="number"
                      required
                      min="50"
                      value={standardPrice}
                      onChange={e => setStandardPrice(Number(e.target.value))}
                      className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-emerald-400 block mb-1">Accessible</span>
                    <input
                      type="number"
                      required
                      min="50"
                      value={accessiblePrice}
                      onChange={e => setAccessiblePrice(Number(e.target.value))}
                      className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                    />
                  </div>
                </div>
              </div>

              {/* Hold TTL Duration */}
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-300 mb-1">
                  Seat Hold TTL Duration (Seconds)
                </label>
                <select
                  value={holdTtlSeconds}
                  onChange={e => setHoldTtlSeconds(Number(e.target.value))}
                  className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                >
                  <option value={60}>60 Seconds (1 Minute - Fast Demo Expiry)</option>
                  <option value={300}>300 Seconds (5 Minutes)</option>
                  <option value={600}>600 Seconds (10 Minutes - Recommended Standard)</option>
                  <option value={900}>900 Seconds (15 Minutes)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 rounded-lg bg-[#141416] hover:bg-white/10 text-zinc-300 text-xs font-semibold border border-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-6 py-2.5 rounded-lg bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B] font-bold text-xs shadow-md flex items-center gap-1.5"
                >
                  {creating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  Publish Show Listing
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
