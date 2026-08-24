import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Clock,
  ShieldAlert,
  CheckCircle,
  Sparkles,
  AlertTriangle,
  RefreshCw,
  Info,
  X,
  CreditCard,
  User as UserIcon,
  ArrowRight,
  ShieldCheck,
  Zap,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { EventListing, Seat, SeatCategoryCode, User, Venue } from '../types.js';
import { api } from '../lib/api.js';
import { CurvedSeatSvgItem } from './CurvedSeatSvgItem.js';
import { WaitlistNotificationToast, WaitlistToastData } from './WaitlistNotificationToast.js';

interface SeatMapProps {
  event: EventListing;
  venue?: Venue;
  currentUser: User;
  onProceedToCheckout: (selectedSeats: Seat[], holdExpiresAt?: number) => void;
  onOpenWaitlist: (categoryCode: SeatCategoryCode) => void;
  onBack?: () => void;
}

export const SeatMap: React.FC<SeatMapProps> = ({
  event,
  venue,
  currentUser,
  onProceedToCheckout,
  onOpenWaitlist,
  onBack
}) => {
  const [seats, setSeats] = useState<(Seat & { remainingHoldSec?: number; remainingOfferSec?: number })[]>([]);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [holding, setHolding] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [autoReleaseNotice, setAutoReleaseNotice] = useState<string | null>(null);
  const [activeHoldExpiresAt, setActiveHoldExpiresAt] = useState<number | null>(null);
  const [holdTtlSeconds, setHoldTtlSeconds] = useState<number>(event.holdTtlSeconds || 600);
  const [now, setNow] = useState(Date.now());
  const [waitlistToast, setWaitlistToast] = useState<WaitlistToastData | null>(null);
  const [scale, setScale] = useState(1);

  const prevOfferedSeatsRef = useRef<Set<string>>(new Set());

  // Fetch seats and poll for real-time changes
  const fetchSeatStatus = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.getSeats(event.id);
      setSeats(res.seats);
      setHoldTtlSeconds(res.holdTtlSeconds);

      // Check for newly offered seats to trigger real-time waitlist notification toast
      const offeredSeats = res.seats.filter(s => s.status === 'offered');
      const newlyOffered = offeredSeats.find(s => !prevOfferedSeatsRef.current.has(s.id));
      if (newlyOffered && newlyOffered.offerExpiresAt && newlyOffered.offerExpiresAt > Date.now()) {
        setWaitlistToast({
          id: `toast-${newlyOffered.id}-${Date.now()}`,
          seatId: newlyOffered.id,
          seatLabel: newlyOffered.label,
          eventTitle: event.title,
          categoryCode: newlyOffered.categoryCode,
          offereeName: newlyOffered.offeredToName || 'Waitlisted Attendee',
          expiresAt: newlyOffered.offerExpiresAt
        });
      }
      prevOfferedSeatsRef.current = new Set(offeredSeats.map(s => s.id));

      // Check if current user has any active held seats
      const myHeldSeats = res.seats.filter(s => s.status === 'held' && s.heldBy === currentUser.id);
      if (myHeldSeats.length > 0) {
        setSelectedSeatIds(prev => Array.from(new Set([...prev, ...myHeldSeats.map(s => s.id)])));
        const latestExp = Math.max(...myHeldSeats.map(s => s.heldExpiresAt || 0));
        if (latestExp > Date.now()) {
          setActiveHoldExpiresAt(latestExp);
        }
      }
    } catch (err: any) {
      console.error('Failed to load seats:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [event.id, event.title, currentUser.id]);

  useEffect(() => {
    fetchSeatStatus();
    // Poll every 3 seconds for batched multi-user synchronization
    const pollInterval = setInterval(() => {
      fetchSeatStatus(true);
    }, 3000);

    // 1-second interval to drive real-time synchronized clock
    const clockInterval = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => {
      clearInterval(pollInterval);
      clearInterval(clockInterval);
    };
  }, [fetchSeatStatus]);

  // Synchronized countdown values
  const remainingHoldSeconds = activeHoldExpiresAt
    ? Math.max(0, Math.ceil((activeHoldExpiresAt - now) / 1000))
    : 0;

  // Auto-release logic when TTL expires
  useEffect(() => {
    if (activeHoldExpiresAt && remainingHoldSeconds === 0) {
      setSelectedSeatIds([]);
      setActiveHoldExpiresAt(null);
      setAutoReleaseNotice('Your temporary hold expired. Seats have been smoothly returned to the public pool.');
      fetchSeatStatus(true);
      const timer = setTimeout(() => setAutoReleaseNotice(null), 6000);
      return () => clearTimeout(timer);
    }
  }, [activeHoldExpiresAt, remainingHoldSeconds, fetchSeatStatus]);

  const totalHoldDuration = holdTtlSeconds || 600;
  const holdProgressRatio = Math.max(0, Math.min(1, remainingHoldSeconds / totalHoldDuration));

  const minutes = Math.floor(remainingHoldSeconds / 60);
  const seconds = remainingHoldSeconds % 60;
  const formattedTime = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;

  // Handle seat click selection
  const toggleSeatSelection = (seat: Seat) => {
    setErrorBanner(null);

    // Non-interactive states
    if (seat.status === 'booked') {
      return;
    }
    if (seat.status === 'held' && seat.heldBy !== currentUser.id) {
      const remaining = seat.heldExpiresAt ? Math.max(0, Math.ceil((seat.heldExpiresAt - now) / 1000)) : 0;
      setErrorBanner(`Seat ${seat.label} is currently held by another customer (${remaining}s remaining on hold TTL).`);
      return;
    }
    if (seat.status === 'offered' && seat.offeredTo !== currentUser.id) {
      setErrorBanner(`Seat ${seat.label} is reserved for a waitlisted customer.`);
      return;
    }

    if (selectedSeatIds.includes(seat.id)) {
      setSelectedSeatIds(prev => prev.filter(id => id !== seat.id));
    } else {
      if (selectedSeatIds.length >= 6) {
        setErrorBanner('You can select a maximum of 6 seats per booking.');
        return;
      }
      setSelectedSeatIds(prev => [...prev, seat.id]);
    }
  };

  // Place Atomic Hold on Selected Seats
  const handleAcquireHold = async () => {
    if (selectedSeatIds.length === 0) return;
    setHolding(true);
    setErrorBanner(null);

    try {
      const res = await api.holdSeats(event.id, selectedSeatIds, holdTtlSeconds);
      setActiveHoldExpiresAt(res.expiresAt);
      await fetchSeatStatus(true);
      const selectedSeatsList = seats.filter(s => selectedSeatIds.includes(s.id));
      onProceedToCheckout(selectedSeatsList, res.expiresAt);
    } catch (err: any) {
      console.error('Hold acquisition failed:', err);
      setErrorBanner(err.message || 'Seat conflict detected. Someone else may have selected this seat.');
      await fetchSeatStatus(true);
    } finally {
      setHolding(false);
    }
  };

  // Release Hold
  const handleReleaseHold = async () => {
    if (selectedSeatIds.length === 0) return;
    try {
      await api.releaseHold(event.id, selectedSeatIds);
      setSelectedSeatIds([]);
      setActiveHoldExpiresAt(null);
      await fetchSeatStatus(true);
    } catch (err: any) {
      console.error('Failed to release hold:', err);
    }
  };

  // Group seats by Row letter & sort columns
  const groupedRows = useMemo(() => {
    const rowsMap = new Map<string, (Seat & { remainingHoldSec?: number; remainingOfferSec?: number })[]>();
    for (const seat of seats) {
      const rowList = rowsMap.get(seat.row) || [];
      rowList.push(seat);
      rowsMap.set(seat.row, rowList);
    }
    for (const [row, list] of rowsMap.entries()) {
      list.sort((a, b) => a.col - b.col);
    }
    return Array.from(rowsMap.entries()).sort(([rowA], [rowB]) => rowA.localeCompare(rowB));
  }, [seats]);

  // Selected seats objects
  const selectedSeats = useMemo(() => {
    return seats.filter(s => selectedSeatIds.includes(s.id));
  }, [seats, selectedSeatIds]);

  const subtotal = selectedSeats.reduce((sum, s) => sum + s.price, 0);
  const serviceFee = Math.round(subtotal * 0.05 * 100) / 100;
  const tax = Math.round(subtotal * 0.08 * 100) / 100;
  const total = Math.round((subtotal + serviceFee + tax) * 100) / 100;

  const availableCount = seats.filter(s => s.status === 'available').length;
  const heldCount = seats.filter(s => s.status === 'held').length;
  const bookedCount = seats.filter(s => s.status === 'booked').length;

  // ==========================================
  // MATHEMATICAL CURVED SEAT MAP SVG CALCULATIONS
  // Parabolic offset: (seat_index - row_center)^2
  // Scaled by curveDepth constant (~8-10px)
  // ==========================================
  const svgMetrics = useMemo(() => {
    const maxCols = groupedRows.reduce((max, [, rSeats]) => Math.max(max, rSeats.length), 0) || 14;
    const numRows = groupedRows.length || 8;

    const seatSize = 26;
    const seatSpacingX = 36;
    const rowSpacingY = 44;
    const curveDepth = 9.5; // Curve depth constant (~8-10px)
    const aisleExtraGap = 16;

    const aisles = venue?.layout?.aisles || [4, 10];

    const startX = 70;
    const startY = 120;

    // Calculate maximum width & height needed
    const totalContentWidth = startX * 2 + maxCols * seatSpacingX + aisles.length * aisleExtraGap;
    const totalContentHeight = startY + numRows * rowSpacingY + 60;

    const viewBoxWidth = Math.max(820, totalContentWidth);
    const viewBoxHeight = totalContentHeight;
    const centerX = viewBoxWidth / 2;

    // Calculate pre-computed positions for all seats
    const computedSeats: {
      seat: Seat & { remainingHoldSec?: number; remainingOfferSec?: number };
      cx: number;
      cy: number;
      rotationDeg: number;
      rowChar: string;
    }[] = [];

    const rowArcLines: { rowChar: string; pathD: string; startLabel: { x: number; y: number }; endLabel: { x: number; y: number } }[] = [];

    groupedRows.forEach(([rowChar, rowSeats], rowIdx) => {
      const rowCenter = (rowSeats.length - 1) / 2;
      const baseRowY = startY + rowIdx * rowSpacingY;
      const rowWidth = (rowSeats.length - 1) * seatSpacingX;
      const rowStartX = centerX - rowWidth / 2;

      let firstPos: { x: number; y: number } | null = null;
      let lastPos: { x: number; y: number } | null = null;

      rowSeats.forEach((seat, seatIdx) => {
        // Calculate aisle gap offset
        let aisleOffset = 0;
        aisles.forEach(aisleCol => {
          if (seat.col > aisleCol) aisleOffset += aisleExtraGap;
        });

        // Exact Parabolic Curve Math:
        // normalizedOffset = ((seatIdx - rowCenter) / rowCenter)^2
        const distFromCenter = seatIdx - rowCenter;
        const normalizedOffset = rowCenter > 0 ? Math.pow(distFromCenter / rowCenter, 2) : 0;
        const curveOffsetY = normalizedOffset * curveDepth;

        const cx = rowStartX + seatIdx * seatSpacingX + aisleOffset;
        const cy = baseRowY + curveOffsetY;

        // Fanned seat angle facing toward stage center
        const rotationDeg = distFromCenter * 1.35;

        computedSeats.push({
          seat,
          cx,
          cy,
          rotationDeg,
          rowChar
        });

        if (seatIdx === 0) firstPos = { x: cx, y: cy };
        if (seatIdx === rowSeats.length - 1) lastPos = { x: cx, y: cy };
      });

      // Arc guide line behind the row
      if (firstPos && lastPos) {
        const midY = baseRowY;
        const pathD = `M ${firstPos.x - 22} ${firstPos.y} Q ${centerX} ${midY - 4} ${lastPos.x + 22} ${lastPos.y}`;
        rowArcLines.push({
          rowChar,
          pathD,
          startLabel: { x: firstPos.x - 36, y: firstPos.y },
          endLabel: { x: lastPos.x + 36, y: lastPos.y }
        });
      }
    });

    return {
      viewBoxWidth,
      viewBoxHeight,
      centerX,
      computedSeats,
      rowArcLines,
      seatSize
    };
  }, [groupedRows, venue?.layout?.aisles]);

  return (
    <div className="bg-[#0F0F11] rounded-2xl border border-white/10 p-4 sm:p-6 lg:p-8 shadow-2xl text-[#D1D1D1]">
      {/* Header with Event summary & Seat occupancy meter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          {onBack && (
            <button
              onClick={onBack}
              className="mb-2 text-xs text-zinc-400 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>← Back to all shows</span>
            </button>
          )}
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] uppercase tracking-[0.2em] font-bold px-2 py-0.5 rounded bg-[#C5A059]/10 text-[#C5A059] border border-[#C5A059]/30">
              {event.type}
            </span>
            <span className="text-xs text-zinc-400 font-medium">
              {event.date} • {event.time} ({event.durationMinutes} mins)
            </span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-light italic text-white tracking-tight">{event.title}</h2>
          <p className="text-xs text-zinc-400 mt-0.5">{venue?.name ? `${venue.name} • ${venue.city}` : event.venueName}</p>
        </div>

        {/* Live Counters */}
        <div className="flex items-center gap-2 sm:gap-3 bg-[#0A0A0B] p-2.5 rounded-xl border border-white/10 text-xs">
          <div className="px-3 py-1.5 rounded-lg bg-emerald-950/40 border border-emerald-800/40 text-center">
            <div className="font-serif font-bold text-emerald-400 text-sm">{availableCount}</div>
            <div className="text-[9px] text-zinc-400 uppercase tracking-wider">Available</div>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-amber-950/40 border border-amber-800/40 text-center">
            <div className="font-serif font-bold text-[#C5A059] text-sm">{heldCount}</div>
            <div className="text-[9px] text-zinc-400 uppercase tracking-wider">Held (TTL)</div>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-center">
            <div className="font-serif font-bold text-zinc-400 text-sm">{bookedCount}</div>
            <div className="text-[9px] text-zinc-500 uppercase tracking-wider">Booked</div>
          </div>
          <button
            onClick={() => fetchSeatStatus(false)}
            title="Refresh Live Seat Map"
            className="p-2 rounded-lg bg-[#18181B] hover:bg-white/10 text-zinc-300 transition-colors border border-white/10 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4 text-[#C5A059]" />
          </button>
        </div>
      </div>

      {/* Real-time Waitlist Toast */}
      <WaitlistNotificationToast toast={waitlistToast} onDismiss={() => setWaitlistToast(null)} />

      {/* Auto Release Notice Banner */}
      {autoReleaseNotice && (
        <div className="my-4 p-4 rounded-xl bg-amber-950/70 border border-amber-800 text-amber-200 text-xs flex items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{autoReleaseNotice}</span>
          </div>
          <button onClick={() => setAutoReleaseNotice(null)} className="text-amber-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Error / Conflict Alert Banner */}
      {errorBanner && (
        <div className="my-4 p-4 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-200 text-sm flex items-start gap-3 animate-in fade-in">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <div className="font-bold text-rose-300">Concurrency Conflict / Selection Notice</div>
            <div className="text-xs text-rose-200/90 mt-0.5">{errorBanner}</div>
          </div>
          <button onClick={() => setErrorBanner(null)} className="text-rose-400 hover:text-rose-200">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Active Hold Countdown Bar (Synchronized with Circular Seat Rings) */}
      {activeHoldExpiresAt && remainingHoldSeconds > 0 && (
        <div className="my-4 p-4 rounded-xl bg-gradient-to-r from-amber-950/30 via-[#C5A059]/15 to-amber-950/30 border border-[#C5A059]/40 text-[#D1D1D1] space-y-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#C5A059]/20 text-[#C5A059] flex items-center justify-center shrink-0 border border-[#C5A059]/40">
                <Clock className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <div className="font-bold text-white text-sm flex items-center gap-2">
                  <span>Seats Locked Under Temporary Hold</span>
                  <span className="font-mono bg-black/60 px-2 py-0.5 rounded text-[#C5A059] text-xs border border-[#C5A059]/40">
                    Held for {formattedTime}
                  </span>
                </div>
                <p className="text-xs text-zinc-400">
                  {selectedSeats.length} seat(s) reserved for you. Circular progress rings on the map count down in real-time.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={handleReleaseHold}
                className="px-3 py-1.5 rounded-lg bg-[#141416] hover:bg-white/10 text-zinc-300 text-xs font-semibold transition-colors border border-white/10 cursor-pointer"
              >
                Release Seats
              </button>
              <button
                onClick={handleAcquireHold}
                className="flex-1 sm:flex-initial px-4 py-1.5 rounded-lg bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B] font-bold text-xs shadow-md transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>Checkout Now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Real-time Linear Shrinking Progress Bar */}
          <div className="w-full bg-black/50 h-2 rounded-full overflow-hidden border border-white/10">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-[#C5A059] transition-all duration-1000 ease-linear rounded-full"
              style={{ width: `${holdProgressRatio * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Seat Category Legend & Status System */}
      <div className="my-6 flex flex-wrap items-center justify-between gap-4 bg-[#0A0A0B] p-4 rounded-xl border border-white/10">
        {/* Category Tints */}
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-sm bg-[#831843] border border-[#f43f5e] shadow-sm"></span>
            <span className="text-zinc-300 font-medium">VIP Warm Coral (₹{event.categoryPricing.VIP.toLocaleString('en-IN')})</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-sm bg-[#134e4a] border border-[#14b8a6] shadow-sm"></span>
            <span className="text-zinc-300 font-medium">Premium Teal (₹{event.categoryPricing.PREMIUM.toLocaleString('en-IN')})</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-sm bg-[#1e293b] border border-[#3b82f6] shadow-sm"></span>
            <span className="text-zinc-300 font-medium">Standard (₹{event.categoryPricing.STANDARD.toLocaleString('en-IN')})</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-sm bg-[#064e3b] border border-[#10b981] shadow-sm"></span>
            <span className="text-zinc-300 font-medium">Accessible (₹{event.categoryPricing.ACCESSIBLE.toLocaleString('en-IN')})</span>
          </div>
        </div>

        {/* Status Overrides */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-400 border-t sm:border-t-0 sm:border-l border-white/10 pt-2 sm:pt-0 sm:pl-4">
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-sm bg-[#8b5cf6] border border-[#c4b5fd]"></span>
            <span className="text-[#c4b5fd] font-bold">Selected</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-sm bg-[#78350f] border border-dashed border-[#f59e0b] animate-pulse"></span>
            <span>Held (Other)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-full border-2 border-[#f59e0b] bg-[#8b5cf6]"></span>
            <span>Held (You + TTL)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-sm bg-[#18181b] border border-[#27272a]"></span>
            <span className="text-zinc-600">Booked</span>
          </div>
        </div>
      </div>

      {/* SVG-BASED CURVED SEATING MAP RENDERER */}
      {loading ? (
        <div className="py-24 text-center text-zinc-400">
          <RefreshCw className="w-8 h-8 mx-auto mb-3 animate-spin text-[#C5A059]" />
          <p className="text-sm">Calculating parabolic curved seating matrix...</p>
        </div>
      ) : (
        <div className="relative rounded-2xl bg-[#09090b] border border-white/10 p-2 sm:p-4 overflow-hidden select-none">
          {/* Map Controls */}
          <div className="absolute right-4 top-4 z-20 flex items-center gap-1 bg-black/60 backdrop-blur-md p-1 rounded-lg border border-white/10">
            <button
              onClick={() => setScale(s => Math.min(1.4, s + 0.1))}
              className="p-1.5 hover:bg-white/10 text-zinc-300 rounded cursor-pointer transition-colors"
              title="Zoom in"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => setScale(1)}
              className="px-2 py-1 text-[10px] font-mono hover:bg-white/10 text-zinc-400 rounded cursor-pointer"
              title="Reset zoom"
            >
              {Math.round(scale * 100)}%
            </button>
            <button
              onClick={() => setScale(s => Math.max(0.7, s - 0.1))}
              className="p-1.5 hover:bg-white/10 text-zinc-300 rounded cursor-pointer transition-colors"
              title="Zoom out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
          </div>

          {/* SVG Viewport */}
          <div className="overflow-x-auto overflow-y-hidden py-4 flex justify-center">
            <div style={{ transform: `scale(${scale})`, transformOrigin: 'top center', transition: 'transform 0.15s ease-out' }}>
              <svg
                id="curved-seat-map-svg"
                viewBox={`0 0 ${svgMetrics.viewBoxWidth} ${svgMetrics.viewBoxHeight}`}
                width={svgMetrics.viewBoxWidth}
                height={svgMetrics.viewBoxHeight}
                className="overflow-visible"
              >
                {/* SVG Filter Definitions */}
                <defs>
                  <filter id="selectedGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                  <filter id="goldGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                  <linearGradient id="screenBeam" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#C5A059" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#C5A059" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="screenArcGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="transparent" />
                    <stop offset="25%" stopColor="#C5A059" stopOpacity="0.8" />
                    <stop offset="50%" stopColor="#FFF2D6" stopOpacity="1" />
                    <stop offset="75%" stopColor="#C5A059" stopOpacity="0.8" />
                    <stop offset="100%" stopColor="transparent" />
                  </linearGradient>
                </defs>

                {/* 1. CURVED SCREEN INDICATOR (SVG Arc + Label + Ambient Light Beam) */}
                <g id="screen-indicator-group">
                  {/* Projection Light Beam */}
                  <path
                    d={`M ${svgMetrics.centerX - 240} 40 L ${svgMetrics.centerX + 240} 40 L ${svgMetrics.centerX + 320} 115 L ${svgMetrics.centerX - 320} 115 Z`}
                    fill="url(#screenBeam)"
                    className="pointer-events-none"
                  />

                  {/* Curved Screen Arc */}
                  <path
                    d={`M ${svgMetrics.centerX - 260} 46 Q ${svgMetrics.centerX} 18 ${svgMetrics.centerX + 260} 46`}
                    fill="none"
                    stroke="url(#screenArcGradient)"
                    strokeWidth="4"
                    strokeLinecap="round"
                    filter="url(#goldGlow)"
                  />

                  {/* Screen Text & Direction Marker */}
                  <text
                    x={svgMetrics.centerX}
                    y="58"
                    textAnchor="middle"
                    fill="#C5A059"
                    fontSize="11px"
                    fontFamily="ui-sans-serif, system-ui, sans-serif"
                    fontWeight="700"
                    letterSpacing="0.25em"
                    className="select-none"
                  >
                    SCREEN THIS WAY
                  </text>

                  <text
                    x={svgMetrics.centerX}
                    y="72"
                    textAnchor="middle"
                    fill="#71717a"
                    fontSize="9px"
                    fontFamily="ui-sans-serif, system-ui, sans-serif"
                    letterSpacing="0.1em"
                    className="select-none"
                  >
                    {event.type === 'movie' ? 'IMAX Curved Laser Projection' : 'Main Stage & Performance Zone'}
                  </text>
                </g>

                {/* 2. ROW CURVED ARCS & LABELS */}
                <g id="row-guides-group" className="pointer-events-none opacity-40">
                  {svgMetrics.rowArcLines.map(line => (
                    <g key={line.rowChar}>
                      <path
                        d={line.pathD}
                        fill="none"
                        stroke="#3f3f46"
                        strokeWidth="1"
                        strokeDasharray="4 6"
                      />
                      {/* Left Row Label */}
                      <text
                        x={line.startLabel.x}
                        y={line.startLabel.y + 4}
                        textAnchor="middle"
                        fill="#71717a"
                        fontSize="11px"
                        fontFamily="ui-monospace, monospace"
                        fontWeight="700"
                      >
                        {line.rowChar}
                      </text>
                      {/* Right Row Label */}
                      <text
                        x={line.endLabel.x}
                        y={line.endLabel.y + 4}
                        textAnchor="middle"
                        fill="#71717a"
                        fontSize="11px"
                        fontFamily="ui-monospace, monospace"
                        fontWeight="700"
                      >
                        {line.rowChar}
                      </text>
                    </g>
                  ))}
                </g>

                {/* 3. PARABOLIC CURVED SEATS (200+ Seats without frame drops) */}
                <g id="seats-curved-matrix">
                  {svgMetrics.computedSeats.map(({ seat, cx, cy, rotationDeg }) => {
                    const isSelected = selectedSeatIds.includes(seat.id);
                    const isHeldByMe = seat.status === 'held' && seat.heldBy === currentUser.id;
                    const isHeldByOther = seat.status === 'held' && seat.heldBy !== currentUser.id;
                    const isBooked = seat.status === 'booked';
                    const isOfferedToOther = seat.status === 'offered' && seat.offeredTo !== currentUser.id;
                    const isOfferedToMe = seat.status === 'offered' && seat.offeredTo === currentUser.id;

                    return (
                      <CurvedSeatSvgItem
                        key={seat.id}
                        seat={seat}
                        cx={cx}
                        cy={cy}
                        rotationDeg={rotationDeg}
                        size={svgMetrics.seatSize}
                        isSelected={isSelected}
                        isHeldByMe={isHeldByMe}
                        isHeldByOther={isHeldByOther}
                        isBooked={isBooked}
                        isOfferedToMe={isOfferedToMe}
                        isOfferedToOther={isOfferedToOther}
                        remainingHoldRatio={holdProgressRatio}
                        onSelect={toggleSeatSelection}
                      />
                    );
                  })}
                </g>
              </svg>
            </div>
          </div>
        </div>
      )}

      {/* Sold Out / Waitlist Banner when availability is zero */}
      {availableCount === 0 && (
        <div className="mt-6 p-4 rounded-xl bg-[#C5A059]/10 border border-[#C5A059]/30 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-[#C5A059]/20 text-[#C5A059]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-serif font-bold text-white text-sm">This event is currently Sold Out</h4>
              <p className="text-xs text-zinc-400">
                Join the automated waitlist queue. When another customer cancels or abandons their hold, seats are offered in FIFO order.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onOpenWaitlist('VIP')}
              className="px-3 py-1.5 rounded-lg bg-[#C5A059]/20 border border-[#C5A059]/40 text-[#C5A059] text-xs font-bold hover:bg-[#C5A059] hover:text-[#0A0A0B] transition-colors cursor-pointer"
            >
              Waitlist VIP
            </button>
            <button
              onClick={() => onOpenWaitlist('PREMIUM')}
              className="px-3 py-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold hover:bg-zinc-300 hover:text-[#0A0A0B] transition-colors cursor-pointer"
            >
              Waitlist Premium
            </button>
            <button
              onClick={() => onOpenWaitlist('STANDARD')}
              className="px-3 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-zinc-300 text-xs font-bold hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              Waitlist Standard
            </button>
          </div>
        </div>
      )}

      {/* SELECTION CART DOCK / SIDEBAR CONTROLLER */}
      <div className="mt-8 pt-6 border-t border-white/10 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        {/* Selected Seats Chips */}
        <div className="flex-1">
          <div className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 flex items-center justify-between">
            <span>Your Selected Seats ({selectedSeats.length}/6 max)</span>
            {selectedSeats.length > 0 && (
              <button
                onClick={() => setSelectedSeatIds([])}
                className="text-[11px] text-zinc-500 hover:text-zinc-300 cursor-pointer"
              >
                Clear all
              </button>
            )}
          </div>
          {selectedSeats.length === 0 ? (
            <p className="text-sm text-zinc-500 italic">Click on curved seats on the map above to select your preferred viewing angle.</p>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {selectedSeats.map(s => (
                <div
                  key={s.id}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#8b5cf6]/20 border border-[#8b5cf6]/50 text-[#c4b5fd] text-xs font-bold"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#c4b5fd]"></span>
                  <span>Seat {s.label}</span>
                  <span className="text-[10px] px-1 py-0.2 rounded bg-black/40 text-white font-mono border border-white/10">
                    ₹{s.price.toLocaleString('en-IN')}
                  </span>
                  <button
                    onClick={() => toggleSeatSelection(s)}
                    className="hover:text-white ml-0.5 cursor-pointer"
                    title="Remove seat"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pricing Breakdown & Checkout Trigger */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-[#0A0A0B] p-4 rounded-xl border border-white/10">
          <div className="text-right sm:pr-4 sm:border-r border-white/10">
            <div className="text-xs text-zinc-400">Total (incl. GST & convenience fees)</div>
            <div className="text-2xl font-serif font-bold text-[#C5A059] tracking-tight">₹{total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <div className="text-[10px] text-zinc-500">
              ₹{subtotal.toLocaleString('en-IN')} + ₹{serviceFee.toLocaleString('en-IN')} fee + ₹{tax.toLocaleString('en-IN')} GST
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="btn-lock-checkout"
              disabled={selectedSeats.length === 0 || holding}
              onClick={handleAcquireHold}
              className={`w-full sm:w-auto px-6 py-3 rounded-lg font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer ${
                selectedSeats.length > 0
                  ? 'bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B] hover:scale-[1.02]'
                  : 'bg-zinc-900 text-zinc-600 border border-zinc-800 cursor-not-allowed'
              }`}
            >
              {holding ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Locking Holds...
                </>
              ) : (
                <>
                  Continue to Checkout
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
