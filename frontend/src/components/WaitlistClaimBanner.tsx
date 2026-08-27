import React, { useState, useEffect } from 'react';
import { Sparkles, Clock, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Booking, User, WaitlistEntry } from '../types.js';
import { api } from '../lib/api.js';

interface WaitlistClaimBannerProps {
  currentUser: User;
  onOfferClaimed: (booking: Booking) => void;
  onRefresh: () => void;
}

export const WaitlistClaimBanner: React.FC<WaitlistClaimBannerProps> = ({
  currentUser,
  onOfferClaimed,
  onRefresh
}) => {
  const [activeOffers, setActiveOffers] = useState<WaitlistEntry[]>([]);
  const [claiming, setClaiming] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  const fetchOffers = async () => {
    try {
      const res = await api.getMyWaitlist();
      const offered = res.waitlist?.filter(
        w => w.status === 'offered' && w.offerExpiresAt && w.offerExpiresAt > Date.now()
      ) || [];
      setActiveOffers(offered);
    } catch (err) {
      // Gracefully handle periodic polling error
    }
  };

  useEffect(() => {
    fetchOffers();
    const interval = setInterval(() => {
      fetchOffers();
      setNow(Date.now());
    }, 2000);
    return () => clearInterval(interval);
  }, [currentUser.id]);

  if (activeOffers.length === 0) return null;

  const handleClaim = async (entry: WaitlistEntry) => {
    if (!entry.claimToken) return;
    setClaiming(entry.id);
    try {
      const res = await api.claimWaitlistOffer(entry.claimToken);
      confetti({
        particleCount: 100,
        spread: 60,
        origin: { y: 0.5 }
      });
      onOfferClaimed(res.booking);
      fetchOffers();
    } catch (err: any) {
      alert(err.message || 'Failed to claim offer');
    } finally {
      setClaiming(null);
    }
  };

  const handleDecline = async (entry: WaitlistEntry) => {
    if (!entry.claimToken) return;
    if (!window.confirm('Are you sure you want to pass on this offer? It will be immediately offered to the next waitlisted customer.')) {
      return;
    }
    try {
      await api.declineWaitlistOffer(entry.claimToken);
      fetchOffers();
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed to decline offer');
    }
  };

  return (
    <div className="bg-[#0F0F11] border-b border-[#C5A059]/40 py-3 px-4 shadow-xl text-[#D1D1D1] animate-in slide-in-from-top duration-200">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        {activeOffers.map(offer => {
          const remainingSec = offer.offerExpiresAt
            ? Math.max(0, Math.ceil((offer.offerExpiresAt - now) / 1000))
            : 0;
          const mins = Math.floor(remainingSec / 60);
          const secs = remainingSec % 60;
          const timerStr = `${mins}:${secs < 10 ? '0' : ''}${secs}`;

          return (
            <React.Fragment key={offer.id}>
              <div className="flex items-center gap-3 text-center sm:text-left">
                <div className="p-2 rounded-lg bg-[#C5A059]/20 border border-[#C5A059]/40 text-[#C5A059] animate-bounce">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <span className="font-serif italic">A Reserved Seat Has Opened For You</span>
                    <span className="px-2 py-0.5 rounded bg-[#C5A059]/15 text-[#C5A059] border border-[#C5A059]/30 text-[11px]">
                      {offer.categoryCode} • Seat {offer.offeredSeatLabel || 'Reserved'}
                    </span>
                    <span className="font-mono bg-black/60 px-2 py-0.5 rounded text-[#C5A059] text-xs border border-[#C5A059]/30 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {timerStr} left to claim
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    {offer.eventTitle} — Claim now before offer passes to the next person in line.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDecline(offer)}
                  className="px-3 py-1.5 rounded-lg bg-[#141416] hover:bg-white/10 text-zinc-400 text-xs font-semibold transition-colors border border-white/10"
                >
                  Decline
                </button>
                <button
                  disabled={claiming === offer.id}
                  onClick={() => handleClaim(offer)}
                  className="px-4 py-1.5 rounded-lg bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B] font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all"
                >
                  {claiming === offer.id ? 'Claiming...' : 'Claim & Issue Ticket'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
