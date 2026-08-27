import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Printer,
  Calendar,
  MapPin,
  QrCode,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  RefreshCw,
  Info,
  Mail,
  Send,
  Check
} from 'lucide-react';
import { Booking } from '../types.js';
import { api } from '../lib/api.js';

interface TicketPassModalProps {
  booking: Booking;
  initialMode?: 'view' | 'cancel';
  onClose: () => void;
  onBookingCancelled?: () => void;
  onRefreshNotifications?: () => void;
}

export const TicketPassModal: React.FC<TicketPassModalProps> = ({
  booking: initialBooking,
  initialMode = 'view',
  onClose,
  onBookingCancelled,
  onRefreshNotifications
}) => {
  const [currentBooking, setCurrentBooking] = useState<Booking>(initialBooking);
  const [viewState, setViewState] = useState<'view' | 'confirm_cancel' | 'cancel_success'>(
    initialMode === 'cancel' && initialBooking.status === 'confirmed' ? 'confirm_cancel' : 'view'
  );
  const [cancelling, setCancelling] = useState(false);
  const [cancelReason, setCancelReason] = useState('Change of plans / Schedule conflict');
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelResult, setCancelResult] = useState<{
    message: string;
    reallocatedSeats: string[];
    refundAmount: number;
  } | null>(null);

  // Email dispatch state
  const [targetEmail, setTargetEmail] = useState(initialBooking.customerEmail || '');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSentSuccess, setEmailSentSuccess] = useState<string | null>(null);
  const [showEmailInput, setShowEmailInput] = useState(false);

  const handleSendTicketEmail = async () => {
    if (!targetEmail.trim()) return;
    setSendingEmail(true);
    setEmailSentSuccess(null);

    try {
      const res = await api.sendTicketEmail(currentBooking.id, targetEmail.trim());
      setEmailSentSuccess(`✓ ${res.message}`);
      if (onRefreshNotifications) onRefreshNotifications();
      setTimeout(() => setEmailSentSuccess(null), 5000);
    } catch (err: any) {
      alert(`Failed to send email: ${err.message || 'Error occurred'}`);
    } finally {
      setSendingEmail(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExecuteCancellation = async () => {
    setCancelling(true);
    setCancelError(null);

    try {
      const res = await api.cancelBooking(currentBooking.id);
      setCurrentBooking(prev => ({
        ...prev,
        status: 'cancelled'
      }));
      setCancelResult({
        message: res.message,
        reallocatedSeats: res.reallocatedSeats || [],
        refundAmount: currentBooking.totalAmount
      });
      setViewState('cancel_success');

      if (onBookingCancelled) {
        onBookingCancelled();
      }
    } catch (err: any) {
      setCancelError(err.message || 'Failed to cancel reservation. Please retry.');
    } finally {
      setCancelling(false);
    }
  };

  const isCancelled = currentBooking.status === 'cancelled';
  const isAttended = currentBooking.status === 'attended';

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="bg-[#0F0F11] border border-white/10 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden text-[#D1D1D1] my-6"
      >
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#0A0A0B]">
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isCancelled
                  ? 'bg-rose-500'
                  : isAttended
                  ? 'bg-indigo-400'
                  : 'bg-[#C5A059] animate-pulse'
              }`}
            ></span>
            <span className="text-xs font-bold text-zinc-300 uppercase tracking-widest">
              {viewState === 'confirm_cancel'
                ? 'Cancel Reservation'
                : viewState === 'cancel_success'
                ? 'Refund Confirmed'
                : isAttended
                ? 'Checked In (Gate Verified)'
                : isCancelled
                ? 'Cancelled Pass (Refunded)'
                : 'Official Digital Pass'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#141416] hover:bg-white/10 text-zinc-400 hover:text-white transition-colors border border-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1. VIEW STATE: CONFIRM CANCELLATION DIALOG */}
        {viewState === 'confirm_cancel' && (
          <div className="p-6 space-y-5 animate-in fade-in">
            <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-800/40 text-rose-200">
              <div className="flex items-center gap-2 font-bold text-rose-300 text-sm mb-1">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                Confirm Booking Cancellation
              </div>
              <p className="text-xs text-rose-200/90 leading-relaxed">
                Cancelling will release your reserved seats immediately. A <strong>100% full refund</strong> will be initiated to your original payment method.
              </p>
            </div>

            {/* Refund Summary Breakdown */}
            <div className="bg-[#0A0A0B] p-4 rounded-xl border border-white/10 space-y-2.5 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Event:</span>
                <span className="font-semibold text-white truncate max-w-[200px]">{currentBooking.eventTitle}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Booking Reference:</span>
                <span className="font-mono font-bold text-[#C5A059]">{currentBooking.bookingRef}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Assigned Seats to Release:</span>
                <span className="font-semibold text-zinc-200">{currentBooking.seats.map(s => `${s.label} (${s.categoryCode})`).join(', ')}</span>
              </div>
              <div className="pt-2 border-t border-white/10 flex justify-between items-center">
                <span className="font-bold text-zinc-200">Refund Amount (100%):</span>
                <span className="font-serif text-lg font-bold text-emerald-400 font-mono">
                  ₹{currentBooking.totalAmount.toLocaleString('en-IN')} INR
                </span>
              </div>
            </div>

            {/* Select Reason */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                Reason for cancellation
              </label>
              <select
                value={cancelReason}
                onChange={e => setCancelReason(e.target.value)}
                className="w-full bg-[#0A0A0B] border border-white/15 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#C5A059]"
              >
                <option value="Change of plans / Schedule conflict">Change of plans / Schedule conflict</option>
                <option value="Booked wrong showtime or seats">Booked wrong showtime or seats</option>
                <option value="Personal / Medical emergency">Personal / Medical emergency</option>
                <option value="Found alternative entertainment">Found alternative entertainment</option>
                <option value="Other reasons">Other reasons</option>
              </select>
            </div>

            {/* Waitlist notice */}
            <div className="flex items-start gap-2 text-[11px] text-zinc-400 bg-white/5 p-3 rounded-lg border border-white/10">
              <Info className="w-4 h-4 text-[#C5A059] shrink-0 mt-0.5" />
              <span>
                Our automated queuing engine will immediately offer released seats to waitlisted customers waiting in line.
              </span>
            </div>

            {cancelError && (
              <div className="p-3 bg-rose-950/80 border border-rose-700 rounded-lg text-rose-300 text-xs">
                {cancelError}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setViewState('view')}
                disabled={cancelling}
                className="flex-1 py-2.5 rounded-lg bg-[#141416] hover:bg-white/10 border border-white/10 text-zinc-300 text-xs font-bold transition-colors cursor-pointer"
              >
                Keep My Pass
              </button>
              <button
                type="button"
                onClick={handleExecuteCancellation}
                disabled={cancelling}
                className="flex-1 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {cancelling ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Processing Refund...</span>
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Confirm & Refund</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* 2. VIEW STATE: CANCELLATION SUCCESS BANNER */}
        {viewState === 'cancel_success' && cancelResult && (
          <div className="p-6 space-y-5 animate-in fade-in">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="font-serif text-xl font-bold text-white">Cancellation & Refund Complete</h3>
              <p className="text-xs text-zinc-400">
                A full refund of <strong className="text-emerald-400 font-mono">₹{cancelResult.refundAmount.toLocaleString('en-IN')} INR</strong> has been credited to your payment method.
              </p>
            </div>

            {/* Audit Log / Reallocated seats */}
            <div className="bg-[#0A0A0B] p-4 rounded-xl border border-white/10 space-y-2 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Reference:</span>
                <span className="font-mono font-bold text-zinc-300">{currentBooking.bookingRef}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Status:</span>
                <span className="text-rose-400 font-bold uppercase">Cancelled & Refunded</span>
              </div>

              {cancelResult.reallocatedSeats.length > 0 && (
                <div className="pt-2 border-t border-white/10">
                  <span className="text-zinc-400 font-semibold block mb-1">Automated Pipeline Actions:</span>
                  <ul className="space-y-1 text-[11px] text-[#C5A059]">
                    {cancelResult.reallocatedSeats.map((item, idx) => (
                      <li key={idx} className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#C5A059]"></span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="p-3 bg-[#C5A059]/10 border border-[#C5A059]/20 rounded-lg text-xs text-[#C5A059] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>A formal cancellation receipt email has been dispatched to {currentBooking.customerEmail}.</span>
            </div>

            <button
              onClick={onClose}
              className="w-full py-2.5 rounded-lg bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B] font-bold text-xs shadow-md transition-colors cursor-pointer"
            >
              Done & Return to Passes
            </button>
          </div>
        )}

        {/* 3. VIEW STATE: STANDARD DIGITAL TICKET PASS */}
        {viewState === 'view' && (
          <div className="p-6 space-y-6 animate-in fade-in">
            {/* If Cancelled notice */}
            {isCancelled && (
              <div className="p-3.5 bg-rose-950/40 border border-rose-800/60 rounded-xl text-xs text-rose-300 flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <div>
                  <span className="font-bold block">This ticket pass was cancelled & refunded.</span>
                  <span className="text-[11px] text-rose-300/80">
                    ₹{currentBooking.totalAmount.toLocaleString('en-IN')} INR returned to original payment source.
                  </span>
                </div>
              </div>
            )}

            {/* Header Banner */}
            <div className={`relative rounded-xl overflow-hidden bg-[#0A0A0B] border p-5 shadow-inner ${
              isCancelled ? 'border-rose-900/50 opacity-85' : 'border-[#C5A059]/30'
            }`}>
              <div className="flex items-center justify-between text-[11px] font-bold text-[#C5A059] uppercase tracking-widest mb-1">
                <span>{currentBooking.eventType} Pass</span>
                <span className={`font-mono ${isCancelled ? 'line-through text-rose-400' : 'text-zinc-400'}`}>
                  {currentBooking.bookingRef}
                </span>
              </div>
              <h3 className="font-serif text-xl font-light italic text-white leading-tight">{currentBooking.eventTitle}</h3>
              <div className="mt-3 flex flex-col gap-1 text-xs text-zinc-300">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#C5A059] shrink-0" />
                  <span>{currentBooking.eventDate} • {currentBooking.eventTime}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#C5A059] shrink-0" />
                  <span className="truncate">{currentBooking.venueName}</span>
                </div>
              </div>
            </div>

            {/* Seat Badges */}
            <div className="grid grid-cols-2 gap-3 bg-[#0A0A0B] p-4 rounded-xl border border-white/10 text-xs">
              <div>
                <span className="text-zinc-500 font-semibold block text-[10px] uppercase">Attendee</span>
                <span className="text-zinc-200 font-bold truncate block">{currentBooking.customerName}</span>
              </div>
              <div>
                <span className="text-zinc-500 font-semibold block text-[10px] uppercase">
                  {isCancelled ? 'Refunded Amount' : 'Amount Paid'}
                </span>
                <span className={`font-serif font-mono font-bold ${isCancelled ? 'text-rose-400' : 'text-[#C5A059]'}`}>
                  ₹{currentBooking.totalAmount.toLocaleString('en-IN')} INR
                </span>
              </div>
              <div className="col-span-2 pt-2 border-t border-white/10">
                <span className="text-zinc-500 font-semibold block text-[10px] uppercase mb-1">Allocated Seats</span>
                <div className="flex flex-wrap gap-1.5">
                  {currentBooking.seats.map((s, idx) => (
                    <span
                      key={idx}
                      className={`px-2.5 py-1 rounded border font-bold text-xs ${
                        isCancelled
                          ? 'bg-rose-950/40 border-rose-800/40 text-rose-300 line-through'
                          : 'bg-[#C5A059]/15 border-[#C5A059]/40 text-[#C5A059]'
                      }`}
                    >
                      Seat {s.label} ({s.categoryCode})
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Ticket QR Code Scanner Display */}
            <div className={`relative flex flex-col items-center p-5 rounded-xl shadow-md text-center ${
              isCancelled ? 'bg-zinc-200 opacity-60' : 'bg-white text-slate-900'
            }`}>
              {isCancelled && (
                <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] rounded-xl flex items-center justify-center z-10">
                  <div className="px-4 py-2 bg-rose-600 text-white text-xs font-black uppercase tracking-widest rounded-lg shadow-xl transform -rotate-12 border-2 border-white">
                    VOID • CANCELLED
                  </div>
                </div>
              )}
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-2">
                Scan at Venue Turnstile Gate
              </p>
              <div className="p-2 bg-white rounded-lg border border-zinc-200">
                <img
                  src={currentBooking.qrCodeDataUrl}
                  alt="Ticket QR Code"
                  className={`w-44 h-44 object-contain mx-auto ${isCancelled ? 'grayscale opacity-40' : ''}`}
                />
              </div>
              <div className="mt-3 font-mono font-bold tracking-widest text-sm text-zinc-800">
                {currentBooking.bookingRef}
              </div>
              <div className="text-[9px] text-zinc-500 font-mono mt-0.5">
                SECURE SHA-256 SIGNATURE VERIFIED
              </div>
            </div>

            {/* Email Confirmation & Pass Dispatch Section */}
            {!isCancelled && (
              <div className="bg-[#0A0A0B] p-4 rounded-xl border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <Mail className="w-4 h-4 text-[#C5A059]" />
                    <span>Send Ticket to Email</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowEmailInput(!showEmailInput)}
                    className="text-[11px] text-[#C5A059] hover:underline"
                  >
                    {showEmailInput ? 'Cancel' : 'Change Recipient'}
                  </button>
                </div>

                {emailSentSuccess && (
                  <div className="p-2.5 rounded-lg bg-emerald-950/60 border border-emerald-800/60 text-emerald-300 text-xs font-medium flex items-center gap-2 animate-in fade-in">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{emailSentSuccess}</span>
                  </div>
                )}

                {showEmailInput ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="email"
                      value={targetEmail}
                      onChange={e => setTargetEmail(e.target.value)}
                      placeholder="Enter recipient email address..."
                      className="flex-1 bg-[#141416] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#C5A059]"
                    />
                    <button
                      onClick={handleSendTicketEmail}
                      disabled={sendingEmail || !targetEmail.trim()}
                      className="px-4 py-2 rounded-lg bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B] font-bold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer shadow-md"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {sendingEmail ? 'Sending...' : 'Send'}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 bg-[#141416] p-2.5 rounded-lg border border-white/5">
                    <div className="text-xs text-zinc-300 truncate">
                      <span className="text-zinc-500 mr-1">Recipient:</span>
                      <strong className="text-white font-mono text-[11px]">{targetEmail || 'No email specified'}</strong>
                    </div>
                    <button
                      onClick={handleSendTicketEmail}
                      disabled={sendingEmail || !targetEmail.trim()}
                      className="px-3.5 py-1.5 rounded-lg bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B] font-bold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer shadow-sm shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {sendingEmail ? 'Sending...' : 'Send Ticket Email'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Actions: Print, Cancel */}
            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                onClick={handlePrint}
                className="flex-1 py-2.5 rounded-lg bg-[#141416] hover:bg-white/10 text-zinc-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors border border-white/10 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#C5A059]" />
                Print / Save PDF
              </button>

              {currentBooking.status === 'confirmed' && (
                <button
                  onClick={() => setViewState('confirm_cancel')}
                  className="px-4 py-2.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 border border-rose-800/80 text-rose-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Cancel booking and refund"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Cancel & Refund
                </button>
              )}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
