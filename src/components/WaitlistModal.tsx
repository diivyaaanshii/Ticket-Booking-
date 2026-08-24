import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Clock,
  Mail,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { EventListing, SeatCategoryCode, User, WaitlistEntry } from '../types.js';
import { api } from '../lib/api.js';

interface WaitlistModalProps {
  event: EventListing;
  categoryCode: SeatCategoryCode;
  currentUser: User;
  onClose: () => void;
  onJoined: (entry: WaitlistEntry, position: number) => void;
}

export const WaitlistModal: React.FC<WaitlistModalProps> = ({
  event,
  categoryCode,
  currentUser,
  onClose,
  onJoined
}) => {
  const [selectedCategory, setSelectedCategory] = useState<SeatCategoryCode>(categoryCode);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successResult, setSuccessResult] = useState<{ entry: WaitlistEntry; position: number } | null>(null);

  const handleJoin = async () => {
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await api.joinWaitlist({
        eventId: event.id,
        categoryCode: selectedCategory
      });
      setSuccessResult({ entry: res.entry, position: res.position });
      onJoined(res.entry, res.position);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to join waitlist');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#0F0F11] border border-white/10 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden text-[#D1D1D1] animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 bg-[#141416] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#C5A059]" />
            <h3 className="font-serif font-bold text-white text-base">Join Category Waitlist Queue</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#0A0A0B] text-zinc-400 hover:text-white border border-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {successResult ? (
            <div className="text-center py-4 space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#C5A059]/20 border border-[#C5A059]/40 text-[#C5A059] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="font-serif text-xl font-light italic text-white">You are on the Waitlist!</h4>
              <div className="bg-[#0A0A0B] p-4 rounded-xl border border-white/10 text-sm space-y-1">
                <p className="text-zinc-300">
                  Current Queue Position: <span className="font-serif font-bold text-[#C5A059] text-lg">#{successResult.position} in line</span>
                </p>
                <p className="text-xs text-zinc-400">
                  Target Category: <span className="font-semibold text-white">{successResult.entry.categoryCode}</span>
                </p>
                <p className="text-xs text-zinc-400">
                  Notification Email: <span className="font-semibold text-white">{currentUser.email}</span>
                </p>
              </div>
              <p className="text-xs text-zinc-400">
                A confirmation has been sent to your inbox. As soon as another customer cancels a ticket in this category, you will receive an automatic time-limited reservation link!
              </p>
              <button
                onClick={onClose}
                className="w-full py-2.5 rounded-lg bg-[#C5A059] hover:bg-[#D4B36D] font-bold text-sm text-[#0A0A0B] transition-colors shadow-md"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              <div>
                <p className="text-xs text-zinc-400 uppercase tracking-widest font-semibold">Event</p>
                <h4 className="font-serif text-lg font-bold text-white mt-0.5">{event.title}</h4>
                <p className="text-xs text-zinc-400">{event.venueName} • {event.date}</p>
              </div>

              {errorMsg && (
                <div className="p-3 bg-rose-950/80 border border-rose-800 text-rose-200 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Category selector */}
              <div>
                <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-2">
                  Select Desired Seat Category
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['VIP', 'PREMIUM', 'STANDARD', 'ACCESSIBLE'] as SeatCategoryCode[]).map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        selectedCategory === cat
                          ? 'bg-[#C5A059]/15 border-[#C5A059] text-white shadow-md'
                          : 'bg-[#0A0A0B] border-white/10 text-zinc-400 hover:border-white/20'
                      }`}
                    >
                      <div className="font-serif font-bold text-sm text-white">{cat}</div>
                      <div className="text-xs text-[#C5A059]">₹{event.categoryPricing[cat]?.toLocaleString('en-IN')} / seat</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* How it works pipeline */}
              <div className="bg-[#0A0A0B] p-4 rounded-xl border border-white/10 text-xs space-y-2">
                <div className="font-bold text-[#C5A059] uppercase tracking-wider text-[10px]">
                  How Automatic Reallocation Works:
                </div>
                <div className="flex items-start gap-2 text-zinc-400">
                  <span className="w-4 h-4 rounded-full bg-[#C5A059]/20 text-[#C5A059] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5 border border-[#C5A059]/40">1</span>
                  <span>When any booking is cancelled, the system locks the seat exclusively for the #1 person in queue.</span>
                </div>
                <div className="flex items-start gap-2 text-zinc-400">
                  <span className="w-4 h-4 rounded-full bg-[#C5A059]/20 text-[#C5A059] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5 border border-[#C5A059]/40">2</span>
                  <span>You receive an instant priority email notification with a 5-minute claim countdown window.</span>
                </div>
                <div className="flex items-start gap-2 text-zinc-400">
                  <span className="w-4 h-4 rounded-full bg-[#C5A059]/20 text-[#C5A059] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5 border border-[#C5A059]/40">3</span>
                  <span>If not claimed within the time limit, the seat automatically cascades to the next person in line.</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 rounded-lg bg-[#141416] hover:bg-white/10 text-zinc-300 text-xs font-semibold border border-white/10"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleJoin}
                  className="flex-1 py-2.5 rounded-lg bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B] font-bold text-xs shadow-md flex items-center justify-center gap-1.5 transition-colors"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Joining Queue...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Join {selectedCategory} Waitlist
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
