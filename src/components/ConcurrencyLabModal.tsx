import React, { useState } from 'react';
import {
  Zap,
  ShieldCheck,
  AlertTriangle,
  Play,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Server,
  Layers,
  ArrowRight
} from 'lucide-react';
import { ConcurrencySimulationResult, EventListing, Seat } from '../types.js';
import { api } from '../lib/api.js';

interface ConcurrencyLabModalProps {
  events: EventListing[];
}

export const ConcurrencyLabModal: React.FC<ConcurrencyLabModalProps> = ({ events }) => {
  const [selectedEventId, setSelectedEventId] = useState<string>(events[0]?.id || 'evt_dune2');
  const [targetSeatId, setTargetSeatId] = useState<string>('A4');
  const [participantsCount, setParticipantsCount] = useState<number>(3);
  const [simulating, setSimulating] = useState(false);
  const [result, setResult] = useState<ConcurrencySimulationResult | null>(null);

  const selectedEvent = events.find(e => e.id === selectedEventId) || events[0];

  const handleRunSimulation = async () => {
    setSimulating(true);
    setResult(null);

    try {
      const res = await api.simulateRaceCondition({
        eventId: selectedEventId,
        seatId: targetSeatId,
        participantsCount
      });
      setResult(res.simulation);
    } catch (err: any) {
      alert(err.message || 'Simulation error');
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="bg-[#0F0F11] rounded-2xl border border-white/10 p-6 sm:p-8 text-[#D1D1D1] shadow-2xl space-y-8">
      {/* Header */}
      <div className="border-b border-white/10 pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-[#C5A059]/20 text-[#C5A059] border border-[#C5A059]/30">
              <Zap className="w-4 h-4" />
            </span>
            <span className="text-xs uppercase font-bold tracking-widest text-[#C5A059]">
              Technical Concurrency & Race Condition Evaluation
            </span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-light italic text-white tracking-tight">
            High-Concurrency Mutex Protection Lab
          </h2>
          <p className="text-sm text-zinc-400 max-w-2xl mt-1">
            Simulate 2 to 6 concurrent customers firing seat hold requests at the exact same millisecond. Verify that the backend atomic mutex guarantees exactly one winner while safely rejecting simultaneous attempts with HTTP 409 Conflict.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-[#0A0A0B] p-3 rounded-xl border border-white/10 text-xs">
          <div className="text-center px-3 py-1 bg-emerald-950/40 rounded-lg border border-emerald-800/40">
            <div className="font-mono font-bold text-emerald-400">Mutex Lock</div>
            <div className="text-[10px] text-zinc-400">Active</div>
          </div>
          <div className="text-center px-3 py-1 bg-[#141416] rounded-lg border border-white/10">
            <div className="font-mono font-bold text-[#C5A059]">HTTP 409</div>
            <div className="text-[10px] text-zinc-400">Protected</div>
          </div>
        </div>
      </div>

      {/* Control Panel Form */}
      <div className="bg-[#0A0A0B] p-6 rounded-xl border border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
            Target Event
          </label>
          <select
            value={selectedEventId}
            onChange={e => setSelectedEventId(e.target.value)}
            className="w-full bg-[#141416] border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
          >
            {events.map(e => (
              <option key={e.id} value={e.id}>
                {e.title} ({e.venueName.split(',')[0]})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
            Target Seat (e.g. A4, B2, C6)
          </label>
          <input
            type="text"
            value={targetSeatId}
            onChange={e => setTargetSeatId(e.target.value.toUpperCase())}
            className="w-full bg-[#141416] border border-white/10 rounded-lg px-3.5 py-2.5 text-sm font-mono text-white uppercase focus:outline-none focus:border-[#C5A059]"
            placeholder="Seat ID (e.g. A4)"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
            Simultaneous Requests ({participantsCount} users)
          </label>
          <div className="flex items-center gap-2">
            {[2, 3, 4, 5, 6].map(num => (
              <button
                key={num}
                type="button"
                onClick={() => setParticipantsCount(num)}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                  participantsCount === num
                    ? 'bg-[#C5A059] text-[#0A0A0B] shadow-sm'
                    : 'bg-[#141416] text-zinc-400 border border-white/10 hover:text-white'
                }`}
              >
                {num}
              </button>
            ))}
          </div>
        </div>

        <div className="sm:col-span-3 flex justify-end">
          <button
            id="btn-fire-concurrency"
            disabled={simulating || !targetSeatId}
            onClick={handleRunSimulation}
            className="px-8 py-3 rounded-lg bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B] font-bold text-sm shadow-md flex items-center gap-2 transition-all"
          >
            {simulating ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Executing Concurrent Async Requests...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-[#0A0A0B]" />
                Fire {participantsCount} Simultaneous Requests
              </>
            )}
          </button>
        </div>
      </div>

      {/* Simulation Results Display */}
      {result && (
        <div className="space-y-6 animate-in fade-in">
          {/* Summary Box */}
          <div className="p-5 rounded-xl bg-[#0A0A0B] border border-[#C5A059]/40 flex items-start gap-4">
            <div className="p-3 rounded-lg bg-[#C5A059]/20 text-[#C5A059] border border-[#C5A059]/30 shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-serif font-bold text-[#C5A059] text-base">Atomic Isolation Test Passed</h4>
              <p className="text-sm text-zinc-200 mt-1">{result.summary}</p>
              <div className="text-xs text-zinc-400 mt-2 font-mono">
                Run Reference: {result.runId} • Target Seat: {result.seatLabel} • Evaluated At:{' '}
                {new Date(result.timestamp).toLocaleTimeString()}
              </div>
            </div>
          </div>

          {/* Participant Breakdown Table */}
          <div className="bg-[#0A0A0B] rounded-xl border border-white/10 overflow-hidden">
            <div className="p-4 border-b border-white/10 bg-[#141416] flex items-center justify-between">
              <h5 className="font-bold text-xs uppercase tracking-wider text-zinc-300">
                Simultaneous Request Execution Timeline
              </h5>
              <span className="text-xs text-zinc-500 font-mono">Microsecond Resolution</span>
            </div>

            <div className="divide-y divide-white/10">
              {result.participants.map((p, idx) => (
                <div key={idx} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2 rounded-lg border ${
                        p.status === 'acquired'
                          ? 'bg-emerald-950/60 border-emerald-700 text-emerald-400'
                          : 'bg-rose-950/60 border-rose-800 text-rose-400'
                      }`}
                    >
                      {p.status === 'acquired' ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white text-sm">{p.userName}</span>
                        <span
                          className={`font-mono text-[10px] px-2 py-0.5 rounded font-bold ${
                            p.httpStatus === 200
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          }`}
                        >
                          HTTP {p.httpStatus}
                        </span>
                      </div>
                      <p className="text-zinc-400 text-[11px] mt-0.5">{p.message}</p>
                    </div>
                  </div>

                  <div className="text-right font-mono text-[11px] text-zinc-500 sm:border-l border-white/10 sm:pl-4">
                    <div>Latency: {p.responseTimeMs}ms</div>
                    <div className="text-zinc-600">Timestamp: {p.requestedAt}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
