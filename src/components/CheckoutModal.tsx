import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Clock,
  ShieldCheck,
  CreditCard,
  User as UserIcon,
  Mail,
  Phone,
  Lock,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  X
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Booking, EventListing, Seat, User } from '../types.js';
import { api } from '../lib/api.js';
import { TicketIssuedAnimation } from './TicketIssuedAnimation.js';

interface CheckoutModalProps {
  event: EventListing;
  selectedSeats: Seat[];
  holdExpiresAt?: number;
  currentUser: User;
  onClose: () => void;
  onBookingConfirmed?: (booking: Booking) => void;
  onBookingSuccess?: (booking: Booking) => void;
  onHoldExpired?: () => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  event,
  selectedSeats,
  holdExpiresAt,
  currentUser,
  onClose,
  onBookingConfirmed,
  onBookingSuccess,
  onHoldExpired
}) => {
  const [customerName, setCustomerName] = useState(currentUser?.name || 'Aarav Sharma');
  const [customerEmail, setCustomerEmail] = useState(currentUser?.email || 'aarav.sharma@example.com');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone || '+91 98201 23456');
  const [paymentType, setPaymentType] = useState<'upi' | 'card'>('upi');
  const [upiId, setUpiId] = useState('aarav@okhdfcbank');
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvc, setCardCvc] = useState('888');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const [issuedBooking, setIssuedBooking] = useState<Booking | null>(null);

  // Safe fallback if holdExpiresAt was not provided
  const [expiryTimestamp] = useState<number>(() => {
    if (holdExpiresAt && holdExpiresAt > Date.now()) {
      return holdExpiresAt;
    }
    return Date.now() + (event.holdTtlSeconds || 600) * 1000;
  });

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const remainingSeconds = Math.max(0, Math.ceil((expiryTimestamp - now) / 1000));
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const formattedTime = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;

  const isExpired = remainingSeconds <= 0;

  const subtotal = selectedSeats.reduce((sum, s) => sum + s.price, 0);
  const serviceFee = Math.round(subtotal * 0.05);
  const tax = Math.round(subtotal * 0.08);
  const totalAmount = subtotal + serviceFee + tax;

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isExpired) {
      setErrorMsg('Your seat hold has expired. Please select your seats again.');
      if (onHoldExpired) onHoldExpired();
      return;
    }

    if (selectedSeats.length === 0) {
      setErrorMsg('No seats selected.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await api.checkout({
        eventId: event.id,
        seatIds: selectedSeats.map(s => s.id),
        customerName: customerName.trim() || currentUser?.name || 'Aarav Sharma',
        customerEmail: customerEmail.trim() || currentUser?.email || 'aarav.sharma@example.com',
        customerPhone: customerPhone.trim() || currentUser?.phone || '+91 98201 23456'
      });

      // Launch Confetti Celebration
      confetti({
        particleCount: 140,
        spread: 80,
        origin: { y: 0.6 }
      });

      // Switch to the 'Ticket Issued' micro-interaction animation view
      setIssuedBooking(res.booking);

      if (onBookingSuccess) {
        onBookingSuccess(res.booking);
      }
    } catch (err: any) {
      console.error('Checkout failed:', err);
      setErrorMsg(err.message || 'Payment or seat reservation failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAbandonHold = async () => {
    try {
      await api.releaseHold(event.id, selectedSeats.map(s => s.id));
    } catch (err) {
      console.error('Abandon error:', err);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#0F0F11] border border-white/10 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden text-[#D1D1D1] my-8">
        <AnimatePresence mode="wait">
          {issuedBooking ? (
            /* TICKET ISSUED VISUAL STATE WITH FRAMER-MOTION MICRO-INTERACTION */
            <TicketIssuedAnimation
              key="ticket-issued"
              booking={issuedBooking}
              onViewFullPass={() => {
                if (onBookingConfirmed) {
                  onBookingConfirmed(issuedBooking);
                }
              }}
              onClose={onClose}
            />
          ) : (
            /* CHECKOUT FORM VIEW */
            <motion.div
              key="checkout-form"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.25 }}
            >
              {/* Top Hold TTL Header */}
              <div
                className={`px-6 py-3.5 flex items-center justify-between text-xs font-bold ${
                  isExpired
                    ? 'bg-rose-950/80 border-b border-rose-800 text-rose-300'
                    : remainingSeconds < 120
                    ? 'bg-amber-950/80 border-b border-amber-800 text-amber-300 animate-pulse'
                    : 'bg-[#C5A059]/15 border-b border-[#C5A059]/30 text-[#C5A059]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#C5A059]" />
                  <span>
                    {isExpired ? 'Seat Hold Expired' : `Temporary Hold Active — Checkout Window`}
                  </span>
                </div>
                <div className="font-mono text-sm bg-black/60 px-2.5 py-0.5 rounded border border-white/10 text-[#C5A059]">
                  {isExpired ? '00:00' : formattedTime}
                </div>
              </div>

              <form onSubmit={handleCheckoutSubmit} className="p-6 sm:p-8 space-y-6">
                {/* Order Header Summary */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#C5A059]/10 text-[#C5A059] border border-[#C5A059]/30">
                      {event.type}
                    </span>
                    <h3 className="font-serif text-xl sm:text-2xl font-light italic text-white mt-1">{event.title}</h3>
                    <p className="text-xs text-zinc-400">{event.venueName} • {event.date} at {event.time}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-zinc-400">Total Payable</div>
                    <div className="font-serif text-2xl font-bold text-[#C5A059]">₹{totalAmount.toLocaleString('en-IN')}</div>
                  </div>
                </div>

                {/* Reserved Seats Pills */}
                <div>
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-2">
                    Reserved Seats ({selectedSeats.length})
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {selectedSeats.map(s => (
                      <div
                        key={s.id}
                        className="px-3 py-1.5 rounded-lg bg-[#0A0A0B] border border-white/10 text-xs font-bold flex items-center gap-2 text-zinc-200"
                      >
                        <span className="w-2 h-2 rounded-full bg-[#C5A059]"></span>
                        <span>Seat {s.label}</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#18181B] text-[#C5A059] border border-white/5">
                          {s.categoryCode} • ₹{s.price.toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Error Banner */}
                {errorMsg && (
                  <div className="p-3.5 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-200 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Customer Details */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                    <UserIcon className="w-3.5 h-3.5 text-[#C5A059]" />
                    Ticket Recipient Details
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-zinc-300 mb-1 font-medium">Full Name</label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={e => setCustomerName(e.target.value)}
                        className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-zinc-300 mb-1 font-medium">Email (QR Ticket will be sent here)</label>
                      <input
                        type="email"
                        required
                        value={customerEmail}
                        onChange={e => setCustomerEmail(e.target.value)}
                        className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs text-zinc-300 mb-1 font-medium">WhatsApp / Mobile Number (+91)</label>
                      <input
                        type="tel"
                        value={customerPhone}
                        onChange={e => setCustomerPhone(e.target.value)}
                        className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                      />
                    </div>
                  </div>
                </div>

                {/* Simulated Payment Method (UPI / NetBanking / Cards) */}
                <div className="space-y-3 bg-[#0A0A0B] p-4 rounded-xl border border-white/10">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-[#C5A059]" />
                      Payment Method (Instant Confirmation)
                    </h4>
                    <span className="text-[10px] text-[#C5A059] font-mono flex items-center gap-1">
                      <Lock className="w-3 h-3" /> RBI Compliant & 256-Bit Encrypted
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mb-2">
                    <button
                      type="button"
                      onClick={() => setPaymentType('upi')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        paymentType === 'upi'
                          ? 'bg-[#C5A059] text-[#0A0A0B]'
                          : 'bg-[#141416] text-zinc-400 border border-white/10 hover:text-white'
                      }`}
                    >
                      UPI (GPay / PhonePe / Paytm)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentType('card')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        paymentType === 'card'
                          ? 'bg-[#C5A059] text-[#0A0A0B]'
                          : 'bg-[#141416] text-zinc-400 border border-white/10 hover:text-white'
                      }`}
                    >
                      Credit / Debit Card
                    </button>
                  </div>

                  {paymentType === 'upi' ? (
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">Enter UPI ID / VPA</label>
                      <input
                        type="text"
                        value={upiId}
                        onChange={e => setUpiId(e.target.value)}
                        className="w-full bg-[#141416] border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-[#C5A059]"
                        placeholder="username@okhdfcbank"
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-3">
                      <div className="col-span-3 sm:col-span-2">
                        <input
                          type="text"
                          value={cardNumber}
                          onChange={e => setCardNumber(e.target.value)}
                          className="w-full bg-[#141416] border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-[#C5A059]"
                          placeholder="Card Number"
                        />
                      </div>
                      <div>
                        <input
                          type="text"
                          value={cardExpiry}
                          onChange={e => setCardExpiry(e.target.value)}
                          className="w-full bg-[#141416] border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white text-center focus:outline-none focus:border-[#C5A059]"
                          placeholder="MM/YY"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Price Breakdown Details */}
                <div className="bg-[#0A0A0B] p-4 rounded-xl border border-white/10 text-xs space-y-1.5">
                  <div className="flex justify-between text-zinc-400">
                    <span>Tickets Subtotal ({selectedSeats.length} seats)</span>
                    <span>₹{subtotal.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Convenience & Booking Fee (5%)</span>
                    <span>₹{serviceFee.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Integrated GST (8%)</span>
                    <span>₹{tax.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="pt-2 border-t border-white/10 flex justify-between font-bold text-sm text-white">
                    <span>Total Amount</span>
                    <span className="font-serif text-[#C5A059] font-mono">₹{totalAmount.toLocaleString('en-IN')} INR</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between gap-4 pt-2">
                  <button
                    type="button"
                    onClick={handleAbandonHold}
                    className="px-4 py-2.5 rounded-lg bg-[#141416] hover:bg-white/10 text-zinc-300 text-xs font-semibold flex items-center gap-1.5 transition-colors border border-white/10"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Abandon & Return
                  </button>

                  <button
                    type="submit"
                    disabled={submitting || isExpired}
                    className={`flex-1 sm:flex-initial px-8 py-3 rounded-lg font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all ${
                      isExpired
                        ? 'bg-zinc-900 text-zinc-600 border border-zinc-800 cursor-not-allowed'
                        : 'bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B] cursor-pointer'
                    }`}
                  >
                    {submitting ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Generating Tickets & QR...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Confirm & Pay ₹{totalAmount.toLocaleString('en-IN')}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
