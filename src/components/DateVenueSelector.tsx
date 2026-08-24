import React from 'react';
import { Calendar, MapPin, Building2, Sparkles, X, Check, Clock } from 'lucide-react';
import { DateOption, Venue } from '../types.js';

interface DateVenueSelectorProps {
  dates: DateOption[];
  venues: Venue[];
  selectedDate: string;
  selectedVenueId: string;
  onSelectDate: (date: string) => void;
  onSelectVenue: (venueId: string) => void;
  onResetFilters?: () => void;
  totalMatchingEvents?: number;
}

export const DateVenueSelector: React.FC<DateVenueSelectorProps> = ({
  dates,
  venues,
  selectedDate,
  selectedVenueId,
  onSelectDate,
  onSelectVenue,
  onResetFilters,
  totalMatchingEvents
}) => {
  const isFiltered = selectedDate !== 'all' || selectedVenueId !== 'all';
  const selectedVenue = venues.find(v => v.id === selectedVenueId);

  return (
    <div className="bg-[#0F0F11] rounded-2xl border border-white/10 p-4 sm:p-6 shadow-2xl space-y-5">
      {/* Top Header & Reset */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-[#C5A059]/15 border border-[#C5A059]/30 text-[#C5A059]">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-serif text-lg text-white font-medium flex items-center gap-2">
              Select Show Date & Venue
              {totalMatchingEvents !== undefined && (
                <span className="text-xs font-sans px-2.5 py-0.5 rounded-full bg-[#C5A059]/20 text-[#C5A059] border border-[#C5A059]/40 font-bold">
                  {totalMatchingEvents} {totalMatchingEvents === 1 ? 'Show' : 'Shows'} Available
                </span>
              )}
            </h3>
            <p className="text-xs text-zinc-400">
              Browse verified screen schedules across premier Indian cinema & concert amphitheaters (Next 3 Days Range)
            </p>
          </div>
        </div>

        {isFiltered && onResetFilters && (
          <button
            onClick={onResetFilters}
            className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#141416] hover:bg-white/10 text-zinc-400 hover:text-white border border-white/10 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Clear Date/Venue
          </button>
        )}
      </div>

      {/* 1. Next 3 Days Range Selector */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#C5A059]" />
            Show Date (Next 3 Days Schedule)
          </label>
          {selectedDate !== 'all' && (
            <span className="text-[11px] text-[#C5A059] font-mono font-medium">
              Filtered: {selectedDate}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {/* Option: All Dates */}
          <button
            id="date-filter-all"
            type="button"
            onClick={() => onSelectDate('all')}
            className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
              selectedDate === 'all'
                ? 'bg-[#C5A059] text-[#0A0A0B] border-[#C5A059] font-bold shadow-lg shadow-[#C5A059]/15 ring-2 ring-[#C5A059]/40'
                : 'bg-[#0A0A0B] text-zinc-300 border-white/10 hover:border-white/20 hover:bg-white/5'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-[10px] uppercase tracking-wider font-bold ${
                selectedDate === 'all' ? 'text-[#0A0A0B]/80' : 'text-zinc-500'
              }`}>
                Full Schedule
              </span>
              {selectedDate === 'all' && <Check className="w-3.5 h-3.5 text-[#0A0A0B]" />}
            </div>
            <div className="mt-1">
              <span className="font-serif text-base font-bold block">All Dates</span>
              <span className={`text-[11px] block ${selectedDate === 'all' ? 'text-[#0A0A0B]/80' : 'text-zinc-400'}`}>
                3-Day Window
              </span>
            </div>
          </button>

          {/* Dynamic Next 3 Days Range */}
          {dates.map((d, idx) => {
            const isSelected = selectedDate === d.date;
            return (
              <button
                key={d.date}
                id={`date-filter-${idx}`}
                type="button"
                onClick={() => onSelectDate(d.date)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between relative overflow-hidden ${
                  isSelected
                    ? 'bg-[#C5A059] text-[#0A0A0B] border-[#C5A059] font-bold shadow-lg shadow-[#C5A059]/15 ring-2 ring-[#C5A059]/40'
                    : 'bg-[#0A0A0B] text-zinc-300 border-white/10 hover:border-[#C5A059]/40 hover:bg-white/5'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[9px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded ${
                      isSelected
                        ? 'bg-[#0A0A0B]/20 text-[#0A0A0B]'
                        : d.dayOffset === 0
                        ? 'bg-[#C5A059]/20 text-[#C5A059] border border-[#C5A059]/30'
                        : 'bg-white/10 text-zinc-400'
                    }`}
                  >
                    {d.label}
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-[#0A0A0B]" />}
                </div>

                <div className="mt-1.5">
                  <span className="font-serif text-base font-bold block">
                    {d.dayOfWeek}
                  </span>
                  <span
                    className={`text-[11px] block font-mono ${
                      isSelected ? 'text-[#0A0A0B]/85 font-semibold' : 'text-zinc-400'
                    }`}
                  >
                    {d.displayDate}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Venue Selector (All Venues & Specific Venue Chips) */}
      <div className="space-y-2 pt-2 border-t border-white/5">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-[#C5A059]" />
            Select Venue / Cinema Hall
          </label>
          {selectedVenue && (
            <span className="text-[11px] text-[#C5A059] flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {selectedVenue.city}, {selectedVenue.state} ({selectedVenue.totalCapacity} seats)
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {/* All Venues Pill */}
          <button
            id="venue-filter-all"
            type="button"
            onClick={() => onSelectVenue('all')}
            className={`px-3.5 py-2 rounded-xl text-xs whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
              selectedVenueId === 'all'
                ? 'bg-[#C5A059] text-[#0A0A0B] font-bold shadow-md'
                : 'bg-[#0A0A0B] text-zinc-400 hover:text-white hover:bg-white/5 border border-white/10'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            All Venues
          </button>

          {/* Individual Venues */}
          {venues.map(v => {
            const isSelected = selectedVenueId === v.id;
            return (
              <button
                key={v.id}
                id={`venue-filter-${v.id}`}
                type="button"
                onClick={() => onSelectVenue(v.id)}
                className={`px-3.5 py-2 rounded-xl text-xs whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer border ${
                  isSelected
                    ? 'bg-[#C5A059] text-[#0A0A0B] font-bold border-[#C5A059] shadow-md'
                    : 'bg-[#0A0A0B] text-zinc-300 hover:text-white hover:bg-white/5 border-white/10 hover:border-[#C5A059]/40'
                }`}
              >
                <MapPin className={`w-3.5 h-3.5 ${isSelected ? 'text-[#0A0A0B]' : 'text-[#C5A059]'}`} />
                <span>{v.name}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                    isSelected ? 'bg-[#0A0A0B]/20 text-[#0A0A0B]' : 'bg-white/5 text-zinc-400'
                  }`}
                >
                  {v.city}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
