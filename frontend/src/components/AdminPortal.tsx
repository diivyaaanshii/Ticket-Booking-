import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Building,
  Plus,
  Clock,
  Settings,
  RotateCcw,
  Layers,
  CheckCircle2,
  Trash2,
  RefreshCw,
  Zap,
  Sliders,
  AlertTriangle,
  Mail
} from 'lucide-react';
import { EventListing, SystemConfig, User, Venue } from '../types.js';
import { api } from '../lib/api.js';
import { EmailTemplateStudio } from './EmailTemplateStudio.js';

interface AdminPortalProps {
  venues: Venue[];
  onVenuesUpdated: () => void;
  currentUser?: User;
  events?: EventListing[];
  onNotificationSent?: () => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({
  venues,
  onVenuesUpdated,
  currentUser,
  events = [],
  onNotificationSent
}) => {
  const [activeTab, setActiveTab] = useState<'venues' | 'settings' | 'system-monitor' | 'email-templates'>('venues');
  const [showVenueModal, setShowVenueModal] = useState(false);
  const [venueName, setVenueName] = useState('');
  const [city, setCity] = useState('Mumbai, Maharashtra');
  const [venueType, setVenueType] = useState<'cinema' | 'concert_hall' | 'stadium' | 'theater'>('cinema');
  const [rows, setRows] = useState(8);
  const [cols, setCols] = useState(12);
  const [creatingVenue, setCreatingVenue] = useState(false);

  // System Config State
  const [config, setConfig] = useState<SystemConfig>({
    defaultHoldTtlSeconds: 600,
    waitlistOfferWindowSeconds: 300,
    enableSimulatedDelay: false,
    simulatedNetworkLatencyMs: 50,
    autoExpireIntervalMs: 1000
  });

  const [savingConfig, setSavingConfig] = useState(false);
  const [resettingDb, setResettingDb] = useState(false);
  const [stats, setStats] = useState<any>(null);

  const fetchStats = async () => {
    try {
      const res = await api.getSystemStats();
      setStats(res.stats);
      if (res.stats.config) setConfig(res.stats.config);
    } catch (err) {
      console.error('Failed to fetch admin stats:', err);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleCreateVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingVenue(true);

    try {
      await api.createVenue({
        name: venueName,
        city,
        type: venueType,
        rows: Number(rows),
        cols: Number(cols),
        aisles: [Math.floor(cols / 3), Math.floor((cols * 2) / 3)]
      });

      setShowVenueModal(false);
      setVenueName('');
      onVenuesUpdated();
    } catch (err: any) {
      alert(err.message || 'Failed to create venue');
    } finally {
      setCreatingVenue(false);
    }
  };

  const handleSaveConfig = async () => {
    setSavingConfig(true);
    try {
      await api.updateSystemConfig(config);
      alert('System configuration updated successfully!');
      fetchStats();
    } catch (err: any) {
      alert(err.message || 'Failed to update configuration');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleResetDemo = async () => {
    if (
      !window.confirm(
        'Are you sure you want to reset the database? All custom bookings and waitlist entries will be reset to initial seed state.'
      )
    ) {
      return;
    }

    setResettingDb(true);
    try {
      await api.resetDemoDatabase();
      alert('Demo database reset successfully.');
      onVenuesUpdated();
      fetchStats();
    } catch (err: any) {
      alert(err.message || 'Failed to reset database');
    } finally {
      setResettingDb(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Header */}
      <div className="bg-[#0F0F11] rounded-2xl border border-white/10 p-6 sm:p-8 text-[#D1D1D1] shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 rounded-lg bg-[#C5A059]/20 text-[#C5A059] border border-[#C5A059]/30">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <span className="text-xs uppercase font-bold tracking-widest text-[#C5A059]">
                Super Admin Console
              </span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-light italic text-white tracking-tight">
              Venues Layout & TTL Engine Controls
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Configure seat matrices, aisle spacing, hold TTL expiration rules, and waitlist offer windows.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleResetDemo}
              disabled={resettingDb}
              className="px-4 py-2.5 rounded-lg bg-[#141416] hover:bg-white/10 text-zinc-300 text-xs font-semibold flex items-center gap-1.5 transition-colors border border-white/10"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#C5A059]" />
              {resettingDb ? 'Resetting...' : 'Reset Seed Data'}
            </button>
            <button
              onClick={() => setShowVenueModal(true)}
              className="px-5 py-2.5 rounded-lg bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B] font-bold text-xs shadow-md flex items-center gap-2 transition-colors shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Venue Layout
            </button>
          </div>
        </div>

        {/* Admin Navigation Tabs */}
        <div className="flex items-center gap-2 pt-6">
          <button
            onClick={() => setActiveTab('venues')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'venues' ? 'bg-[#C5A059] text-[#0A0A0B]' : 'bg-[#0A0A0B] text-zinc-400 hover:text-white border border-white/10'
            }`}
          >
            Venues & Seating Layouts
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'settings' ? 'bg-[#C5A059] text-[#0A0A0B]' : 'bg-[#0A0A0B] text-zinc-400 hover:text-white border border-white/10'
            }`}
          >
            TTL & Queue Config
          </button>
          <button
            id="admin-tab-system-monitor"
            onClick={() => setActiveTab('system-monitor')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'system-monitor' ? 'bg-[#C5A059] text-[#0A0A0B]' : 'bg-[#0A0A0B] text-zinc-400 hover:text-white border border-white/10'
            }`}
          >
            Real-Time Engine Monitor
          </button>
          <button
            id="admin-tab-email-templates"
            onClick={() => setActiveTab('email-templates')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'email-templates'
                ? 'bg-[#C5A059] text-[#0A0A0B] shadow'
                : 'bg-[#0A0A0B] text-zinc-300 hover:text-white border border-white/10 hover:border-[#C5A059]/40'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>HTML Email Templates Studio</span>
          </button>
        </div>
      </div>

      {/* 1. VENUES TAB */}
      {activeTab === 'venues' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {venues.map(v => (
            <div key={v.id} className="bg-[#0F0F11] rounded-xl border border-white/10 p-6 text-[#D1D1D1] space-y-4">
              <div className="flex items-start justify-between">
                <div className="p-3 rounded-lg bg-[#C5A059]/15 border border-[#C5A059]/30 text-[#C5A059]">
                  <Building className="w-6 h-6" />
                </div>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-[#0A0A0B] border border-white/10 text-zinc-400">
                  {v.type}
                </span>
              </div>

              <div>
                <h4 className="font-serif text-lg font-bold text-white">{v.name}</h4>
                <p className="text-xs text-zinc-400">{v.city}</p>
              </div>

              <div className="bg-[#0A0A0B] p-4 rounded-lg border border-white/10 space-y-1.5 text-xs">
                <div className="flex justify-between text-zinc-400">
                  <span>Total Seating Capacity:</span>
                  <span className="font-bold text-white">{v.totalCapacity} Seats</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Grid Matrix:</span>
                  <span className="font-bold text-white">
                    {v.layout.rows} Rows × {v.layout.cols} Columns
                  </span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Aisle Spacing:</span>
                  <span className="font-bold text-[#C5A059]">Cols {v.layout.aisles.join(', ')}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 2. CONFIG TAB */}
      {activeTab === 'settings' && (
        <div className="bg-[#0F0F11] rounded-2xl border border-white/10 p-6 sm:p-8 text-[#D1D1D1] shadow-xl max-w-3xl space-y-6">
          <h3 className="font-serif text-lg font-bold text-white flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[#C5A059]" />
            Global TTL & Waitlist Parameters
          </h3>

          <div className="space-y-4 bg-[#0A0A0B] p-6 rounded-xl border border-white/10">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1">
                Default Seat Hold TTL (Seconds)
              </label>
              <p className="text-xs text-zinc-500 mb-2">
                How long a seat remains exclusively locked during checkout before auto-releasing.
              </p>
              <input
                type="number"
                min="10"
                max="3600"
                value={config.defaultHoldTtlSeconds}
                onChange={e => setConfig({ ...config, defaultHoldTtlSeconds: Number(e.target.value) })}
                className="w-full bg-[#141416] border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
              />
            </div>

            <div className="pt-4 border-t border-white/10">
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1">
                Waitlist Offer Claim Window (Seconds)
              </label>
              <p className="text-xs text-zinc-500 mb-2">
                Time granted to a waitlisted customer to claim an opened seat before cascading to next in line.
              </p>
              <input
                type="number"
                min="10"
                max="3600"
                value={config.waitlistOfferWindowSeconds}
                onChange={e => setConfig({ ...config, waitlistOfferWindowSeconds: Number(e.target.value) })}
                className="w-full bg-[#141416] border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
              />
            </div>

            <div className="pt-4 border-t border-white/10 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 block">
                  Simulate Network Latency Delay
                </span>
                <p className="text-xs text-zinc-500">
                  Adds 50ms simulated database roundtrip delay to visualize mutex locking.
                </p>
              </div>
              <input
                type="checkbox"
                checked={config.enableSimulatedDelay}
                onChange={e => setConfig({ ...config, enableSimulatedDelay: e.target.checked })}
                className="w-5 h-5 accent-[#C5A059] rounded cursor-pointer"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleSaveConfig}
              disabled={savingConfig}
              className="px-6 py-2.5 rounded-lg bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B] font-bold text-xs shadow-md flex items-center gap-1.5 transition-colors"
            >
              {savingConfig ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Save Configuration
            </button>
          </div>
        </div>
      )}

      {/* 3. REAL-TIME MONITOR */}
      {activeTab === 'system-monitor' && stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#0F0F11] p-5 rounded-xl border border-white/10">
            <div className="text-xs font-semibold text-zinc-400 uppercase">Total Seats Across All Shows</div>
            <div className="font-serif text-3xl font-bold text-white mt-1">{stats.totalSeatsAll}</div>
            <div className="text-xs text-zinc-500 mt-1">{stats.availableSeatsAll} Available for purchase</div>
          </div>

          <div className="bg-[#0F0F11] p-5 rounded-xl border border-white/10">
            <div className="text-xs font-semibold text-[#C5A059] uppercase">Active Holds (TTL Engine)</div>
            <div className="font-serif text-3xl font-bold text-[#C5A059] mt-1">{stats.heldSeatsAll}</div>
            <div className="text-xs text-[#C5A059]/70 mt-1">Checked every 1,000ms</div>
          </div>

          <div className="bg-[#0F0F11] p-5 rounded-xl border border-white/10">
            <div className="text-xs font-semibold text-zinc-300 uppercase">Waitlist Candidates</div>
            <div className="font-serif text-3xl font-bold text-zinc-200 mt-1">{stats.totalWaitlist}</div>
            <div className="text-xs text-zinc-500 mt-1">Queued for cancellations</div>
          </div>

          <div className="bg-[#0F0F11] p-5 rounded-xl border border-white/10">
            <div className="text-xs font-semibold text-[#C5A059] uppercase">Gross Platform Bookings</div>
            <div className="font-serif text-3xl font-bold text-[#C5A059] mt-1">₹{stats.totalRevenue.toLocaleString('en-IN')}</div>
            <div className="text-xs text-zinc-400 mt-1">{stats.totalBookings} Completed orders</div>
          </div>
        </div>
      )}

      {/* 4. EMAIL TEMPLATES STUDIO TAB */}
      {activeTab === 'email-templates' && (
        <EmailTemplateStudio
          currentUser={currentUser}
          events={events}
          onNotificationSent={onNotificationSent}
        />
      )}

      {/* CREATE VENUE MODAL */}
      {showVenueModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#0F0F11] border border-white/10 w-full max-w-lg rounded-2xl shadow-2xl p-6 sm:p-8 text-[#D1D1D1] animate-in fade-in my-8">
            <h3 className="font-serif text-xl font-light italic text-white mb-1">Create Venue & Seat Grid</h3>
            <p className="text-xs text-zinc-400 mb-6">Define stadium/cinema dimensions, aisles, and total capacity.</p>

            <form onSubmit={handleCreateVenue} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-300 mb-1">Venue Name</label>
                <input
                  type="text"
                  required
                  value={venueName}
                  onChange={e => setVenueName(e.target.value)}
                  placeholder="e.g. Metro Palladium Theatre"
                  className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-300 mb-1">City / State</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={e => setCity(e.target.value)}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-300 mb-1">Venue Type</label>
                  <select
                    value={venueType}
                    onChange={e => setVenueType(e.target.value as any)}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                  >
                    <option value="cinema">Cinema / IMAX</option>
                    <option value="concert_hall">Concert Hall</option>
                    <option value="theater">Theater</option>
                    <option value="stadium">Stadium / Arena</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-300 mb-1">Number of Rows (A-Z)</label>
                  <input
                    type="number"
                    min="3"
                    max="15"
                    value={rows}
                    onChange={e => setRows(Number(e.target.value))}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-300 mb-1">Seats Per Row (Cols)</label>
                  <input
                    type="number"
                    min="4"
                    max="20"
                    value={cols}
                    onChange={e => setCols(Number(e.target.value))}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
              </div>

              <div className="bg-[#0A0A0B] p-3 rounded-lg border border-white/10 text-xs text-zinc-400">
                Calculated Capacity: <strong className="text-white">{rows * cols} seats</strong> with default category mapping (Rows A-B: VIP, Rows C-E: Premium, Rows F+: Standard).
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowVenueModal(false)}
                  className="px-4 py-2.5 rounded-lg bg-[#141416] hover:bg-white/10 text-zinc-300 text-xs font-semibold border border-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingVenue}
                  className="px-6 py-2.5 rounded-lg bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B] font-bold text-xs shadow-md flex items-center gap-1.5"
                >
                  {creatingVenue ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  Save Venue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
