import React, { useState } from 'react';
import {
  X,
  QrCode,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ShieldCheck,
  Search,
  ScanLine,
  UserCheck
} from 'lucide-react';
import { Booking } from '../types.js';
import { api } from '../lib/api.js';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  recentBookings: Booking[];
}

export const QRScannerModal: React.FC<QRScannerModalProps> = ({
  isOpen,
  onClose,
  recentBookings
}) => {
  const [inputData, setInputData] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<{
    valid: boolean;
    status: string;
    booking?: Booking;
    message: string;
  } | null>(null);

  if (!isOpen) return null;

  const handleVerify = async (val?: string) => {
    const target = val !== undefined ? val : inputData;
    if (!target.trim()) return;

    setVerifying(true);
    setResult(null);

    try {
      const res = await api.verifyQR({ qrData: target.trim() });
      setResult(res);
    } catch (err: any) {
      setResult({
        valid: false,
        status: 'error',
        message: err.message || 'Verification failed.'
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleQuickTest = (booking: Booking) => {
    setInputData(booking.bookingRef);
    handleVerify(booking.bookingRef);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#0F0F11] border border-white/10 w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden text-[#D1D1D1] animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 bg-[#141416] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-[#C5A059]/20 border border-[#C5A059]/30 text-[#C5A059]">
              <ScanLine className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-white text-base">Venue Entrance Gate Scanner</h3>
              <p className="text-xs text-zinc-400">Scan or verify customer ticket QR codes & cryptographic tokens</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#0A0A0B] hover:bg-white/10 text-zinc-400 hover:text-white border border-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Input verification form */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-2">
              Scan QR Payload or Enter Booking Reference
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={inputData}
                  onChange={e => setInputData(e.target.value)}
                  placeholder="e.g. BK-DUNE-8821 or full QR JSON payload"
                  className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-4 py-2.5 text-sm font-mono text-white placeholder-zinc-600 focus:outline-none focus:border-[#C5A059]"
                />
              </div>
              <button
                onClick={() => handleVerify()}
                disabled={verifying || !inputData.trim()}
                className="px-5 py-2.5 rounded-lg bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B] font-bold text-xs shadow-md transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                {verifying ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                Verify Pass
              </button>
            </div>
          </div>

          {/* Verification Result Display */}
          {result && (
            <div
              className={`p-5 rounded-xl border ${
                result.valid
                  ? 'bg-emerald-950/60 border-emerald-700/80 text-emerald-100'
                  : result.status === 'already_used'
                  ? 'bg-amber-950/60 border-amber-700/80 text-amber-100'
                  : 'bg-rose-950/60 border-rose-700/80 text-rose-100'
              } space-y-3 animate-in fade-in`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {result.valid ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-6 h-6 text-rose-400 shrink-0" />
                  )}
                  <div>
                    <h4 className="font-serif font-bold text-base">
                      {result.valid
                        ? 'PASS GRANTED — ADMIT ATTENDEE'
                        : result.status === 'already_used'
                        ? 'DUPLICATE SCAN — ALREADY CHECKED IN'
                        : 'ACCESS DENIED / INVALID PASS'}
                    </h4>
                    <p className="text-xs opacity-90">{result.message}</p>
                  </div>
                </div>
              </div>

              {result.booking && (
                <div className="bg-black/40 p-3.5 rounded-lg border border-white/10 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Attendee:</span>
                    <span className="font-bold text-white">{result.booking.customerName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Event:</span>
                    <span className="font-bold text-white">{result.booking.eventTitle}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Seats Verified:</span>
                    <span className="font-bold text-[#C5A059] font-mono">
                      {result.booking.seats.map(s => s.label).join(', ')} ({result.booking.seats.length} total)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Booking Ref:</span>
                    <span className="font-mono text-[#C5A059]">{result.booking.bookingRef}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Quick-test with active bookings */}
          <div className="pt-2">
            <p className="text-xs font-bold uppercase tracking-widest text-[#C5A059] mb-2">
              Quick Test: Active Bookings in Database
            </p>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {recentBookings.length === 0 ? (
                <p className="text-xs text-zinc-500 italic">No bookings found in database.</p>
              ) : (
                recentBookings.map(b => (
                  <div
                    key={b.id}
                    className="p-2.5 rounded-lg bg-[#0A0A0B] border border-white/10 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <span className="font-bold text-white">{b.customerName}</span>
                      <span className="text-zinc-500 ml-1 font-mono">({b.bookingRef})</span>
                      <div className="text-[11px] text-zinc-400">
                        {b.eventTitle} • {b.seats.map(s => s.label).join(', ')}
                      </div>
                    </div>
                    <button
                      onClick={() => handleQuickTest(b)}
                      className="px-3 py-1.5 rounded-lg bg-[#141416] hover:bg-white/10 text-[#C5A059] border border-white/10 text-xs font-semibold shrink-0 transition-colors"
                    >
                      Scan This
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
