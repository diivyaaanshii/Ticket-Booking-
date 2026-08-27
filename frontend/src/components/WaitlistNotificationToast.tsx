import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, Clock, Sparkles, X, ArrowRight } from 'lucide-react';
import { api } from '../lib/api.js';

export interface WaitlistToastData {
  id: string;
  seatId: string;
  seatLabel: string;
  eventTitle: string;
  categoryCode: string;
  offereeName: string;
  expiresAt: number;
}

interface WaitlistNotificationToastProps {
  toast: WaitlistToastData | null;
  onDismiss: () => void;
}

export const WaitlistNotificationToast: React.FC<WaitlistNotificationToastProps> = ({
  toast,
  onDismiss
}) => {
  const [remainingSec, setRemainingSec] = useState(0);

  useEffect(() => {
    if (!toast) return;
    const updateCountdown = () => {
      const sec = Math.max(0, Math.ceil((toast.expiresAt - Date.now()) / 1000));
      setRemainingSec(sec);
      if (sec <= 0) {
        onDismiss();
      }
    };
    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [toast, onDismiss]);

  if (!toast || remainingSec <= 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        id="waitlist-realtime-toast"
        initial={{ opacity: 0, y: -20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -15, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 350, damping: 22 }}
        className="mb-4 p-3.5 rounded-xl bg-gradient-to-r from-[#1c1917] via-[#292524] to-[#1c1917] border border-[#C5A059]/40 text-[#D1D1D1] shadow-xl flex items-center justify-between gap-3 text-xs"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#C5A059]/20 text-[#C5A059] flex items-center justify-center shrink-0 border border-[#C5A059]/30">
            <Bell className="w-4 h-4 animate-bounce" />
          </div>
          <div>
            <div className="flex items-center gap-2 font-bold text-white">
              <span>Waitlist Allocation in Progress</span>
              <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono text-[10px] border border-amber-500/30">
                Seat {toast.seatLabel} ({toast.categoryCode})
              </span>
            </div>
            <p className="text-zinc-400 text-[11px] mt-0.5">
              Seat freed up & offered to <strong>{toast.offereeName}</strong> with a time-limited claim window.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5 bg-black/50 px-2.5 py-1 rounded-lg border border-white/10 text-[#C5A059] font-mono font-bold">
            <Clock className="w-3.5 h-3.5" />
            <span>{remainingSec}s</span>
          </div>
          <button
            onClick={onDismiss}
            className="text-zinc-500 hover:text-zinc-300 transition-colors p-1"
            title="Dismiss notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
