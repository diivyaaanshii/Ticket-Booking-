import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle2,
  Ticket,
  Calendar,
  MapPin,
  QrCode,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  Copy,
  Check,
  Download,
  Mail,
  Zap
} from 'lucide-react';
import { Booking } from '../types.js';

interface TicketIssuedAnimationProps {
  booking: Booking;
  onViewFullPass: () => void;
  onClose: () => void;
}

export const TicketIssuedAnimation: React.FC<TicketIssuedAnimationProps> = ({
  booking,
  onViewFullPass,
  onClose
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyRef = () => {
    navigator.clipboard.writeText(booking.bookingRef);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      id="ticket-issued-animation-container"
      initial={{ opacity: 0, scale: 0.94, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: -10 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="p-6 sm:p-8 space-y-6 text-[#D1D1D1]"
    >
      {/* 1. Header Success Announcement */}
      <div className="text-center space-y-2">
        {/* Animated Checkmark Circle */}
        <div className="relative inline-flex items-center justify-center mb-1">
          {/* Pulsing Aura Rings */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: [1, 1.4, 1], opacity: [0.3, 0.7, 0.3] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 rounded-full bg-[#C5A059]/25 blur-md"
          />

          <motion.div
            initial={{ scale: 0, rotate: -45 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 350, damping: 18 }}
            className="relative w-16 h-16 rounded-full bg-gradient-to-tr from-[#A88438] via-[#C5A059] to-[#E5C378] text-[#0A0A0B] flex items-center justify-center shadow-xl shadow-[#C5A059]/25 border-2 border-white/20"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 400, damping: 15 }}
            >
              <CheckCircle2 className="w-9 h-9 stroke-[2.5]" />
            </motion.div>
          </motion.div>
        </div>

        {/* Title & Subtitle */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.4 }}
        >
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/60 text-emerald-300 border border-emerald-800/60 text-[11px] font-bold uppercase tracking-wider mb-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Booking Confirmed & Seat Lock Verified</span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-light italic text-white tracking-tight">
            Ticket Issued Successfully!
          </h2>
          <p className="text-xs text-zinc-400 max-w-md mx-auto mt-1">
            Your seats have been securely reserved and an authentic Turnstile QR pass has been generated.
          </p>
        </motion.div>
      </div>

      {/* 2. Interactive Holographic Ticket Pass Card with Micro-Interactions */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 0.35, duration: 0.5, type: 'spring', stiffness: 260, damping: 20 }}
        className="relative rounded-2xl bg-gradient-to-b from-[#141417] to-[#0A0A0B] border border-[#C5A059]/40 overflow-hidden shadow-2xl shadow-black/80"
      >
        {/* Holographic Sheen Sweep Animation */}
        <motion.div
          initial={{ x: '-120%', opacity: 0 }}
          animate={{ x: '220%', opacity: [0, 0.6, 0] }}
          transition={{ duration: 1.6, delay: 0.6, ease: 'easeInOut' }}
          className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/15 to-transparent skew-x-12 pointer-events-none z-20"
        />

        {/* Stamped 'TICKET ISSUED' Badge with Spring Impact */}
        <motion.div
          initial={{ scale: 2.2, opacity: 0, rotate: -25 }}
          animate={{ scale: 1, opacity: 1, rotate: -8 }}
          transition={{ delay: 0.55, type: 'spring', stiffness: 450, damping: 14 }}
          className="absolute right-4 top-4 z-20 pointer-events-none"
        >
          <div className="px-3 py-1 rounded-md border-2 border-emerald-400 bg-emerald-950/80 backdrop-blur-sm text-emerald-300 font-mono font-black text-[11px] tracking-widest uppercase shadow-lg shadow-emerald-950/60">
            ✓ TICKET ISSUED
          </div>
        </motion.div>

        {/* Ticket Header */}
        <div className="p-5 sm:p-6 border-b border-dashed border-white/15 relative">
          {/* Perforated Notches (Left & Right Cutouts) */}
          <div className="absolute -left-3 -bottom-3 w-6 h-6 rounded-full bg-[#0F0F11] border border-white/10" />
          <div className="absolute -right-3 -bottom-3 w-6 h-6 rounded-full bg-[#0F0F11] border border-white/10" />

          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#C5A059]/15 text-[#C5A059] border border-[#C5A059]/30">
              {booking.eventType}
            </span>
            <button
              onClick={handleCopyRef}
              className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-400 hover:text-white bg-black/40 px-2 py-0.5 rounded border border-white/10 transition-colors cursor-pointer"
              title="Copy Booking Reference"
            >
              <span>Ref: {booking.bookingRef}</span>
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-zinc-500" />}
            </button>
          </div>

          <h3 className="font-serif text-xl sm:text-2xl font-light italic text-white leading-snug">
            {booking.eventTitle}
          </h3>

          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-zinc-300">
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-[#C5A059] shrink-0" />
              <span>{booking.eventDate} • {booking.eventTime}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#C5A059] shrink-0" />
              <span className="truncate">{booking.venueName}</span>
            </div>
          </div>
        </div>

        {/* Ticket Body: Seats & Laser Scanning QR Preview */}
        <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
          {/* Seats Info */}
          <div className="sm:col-span-7 space-y-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block mb-1.5">
                Allocated Reserved Seats ({booking.seats.length})
              </span>
              <div className="flex flex-wrap gap-2">
                {booking.seats.map((seat, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.65 + idx * 0.08, type: 'spring', stiffness: 350, damping: 15 }}
                    className="px-3 py-1.5 rounded-lg bg-[#C5A059]/15 border border-[#C5A059]/40 text-[#C5A059] text-xs font-bold flex items-center gap-1.5 shadow-sm"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C5A059]"></span>
                    <span>Seat {seat.label}</span>
                    <span className="text-[10px] opacity-75 font-mono">({seat.categoryCode})</span>
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10 text-xs">
              <div>
                <span className="text-[10px] font-semibold text-zinc-500 block">Attendee</span>
                <span className="font-bold text-zinc-200 truncate block">{booking.customerName}</span>
              </div>
              <div>
                <span className="text-[10px] font-semibold text-zinc-500 block">Amount Paid</span>
                <span className="font-serif font-bold text-[#C5A059] font-mono">
                  ₹{booking.totalAmount.toLocaleString('en-IN')} INR
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-zinc-400 bg-white/5 p-2 rounded-lg border border-white/5">
              <Mail className="w-3.5 h-3.5 text-[#C5A059] shrink-0" />
              <span className="truncate">Digital pass copy dispatched to <strong>{booking.customerEmail}</strong></span>
            </div>
          </div>

          {/* Animated Laser Scanning QR Code Preview */}
          <div className="sm:col-span-5 flex flex-col items-center justify-center p-3 rounded-xl bg-white text-slate-950 relative overflow-hidden shadow-md">
            {/* Laser Line Scanning Animation */}
            <motion.div
              initial={{ top: '5%' }}
              animate={{ top: ['5%', '92%', '5%'] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-[#C5A059] to-transparent shadow-[0_0_8px_#C5A059] z-10 pointer-events-none"
            />

            <div className="text-[9px] font-mono font-bold uppercase tracking-wider text-zinc-500 mb-1 flex items-center gap-1">
              <Zap className="w-3 h-3 text-[#C5A059]" />
              <span>Turnstile Ready</span>
            </div>

            {booking.qrCodeDataUrl ? (
              <img
                src={booking.qrCodeDataUrl}
                alt="Ticket QR Code"
                className="w-28 h-28 object-contain"
              />
            ) : (
              <div className="w-28 h-28 bg-zinc-100 flex items-center justify-center rounded">
                <QrCode className="w-16 h-16 text-zinc-400" />
              </div>
            )}

            <span className="font-mono text-[10px] font-bold tracking-wider text-zinc-800 mt-1">
              {booking.bookingRef}
            </span>
          </div>
        </div>
      </motion.div>

      {/* 3. Next Step Action Controls */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.75, duration: 0.4 }}
        className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2"
      >
        <button
          id="btn-ticket-issued-done"
          type="button"
          onClick={onClose}
          className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#141416] hover:bg-white/10 text-zinc-300 text-xs font-semibold transition-colors border border-white/10 cursor-pointer"
        >
          Return to Events
        </button>

        <button
          id="btn-ticket-issued-view-pass"
          type="button"
          onClick={onViewFullPass}
          className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B] font-bold text-xs shadow-md shadow-[#C5A059]/20 flex items-center justify-center gap-2 transition-all cursor-pointer hover:scale-[1.02]"
        >
          <span>View Full Digital Pass & QR</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </motion.div>
    </motion.div>
  );
};
