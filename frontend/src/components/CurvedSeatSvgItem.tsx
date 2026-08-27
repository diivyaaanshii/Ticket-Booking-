import React, { memo } from 'react';
import { Seat, SeatCategoryCode } from '../types.js';

interface CurvedSeatSvgItemProps {
  seat: Seat & { remainingHoldSec?: number; remainingOfferSec?: number };
  cx: number;
  cy: number;
  rotationDeg: number;
  size: number;
  isSelected: boolean;
  isHeldByMe: boolean;
  isHeldByOther: boolean;
  isBooked: boolean;
  isOfferedToMe: boolean;
  isOfferedToOther: boolean;
  remainingHoldRatio?: number; // 1.0 -> 0.0 for circular progress ring
  onSelect: (seat: Seat) => void;
}

export const CurvedSeatSvgItem: React.FC<CurvedSeatSvgItemProps> = memo(({
  seat,
  cx,
  cy,
  rotationDeg,
  size,
  isSelected,
  isHeldByMe,
  isHeldByOther,
  isBooked,
  isOfferedToMe,
  isOfferedToOther,
  remainingHoldRatio = 1.0,
  onSelect
}) => {
  const half = size / 2;
  const isInteractive = !isBooked && !isHeldByOther && !isOfferedToOther;

  // Determine fill, stroke, and classes based on two axes: category + status
  let fill = '#1e293b';
  let stroke = 'transparent';
  let strokeWidth = 1.5;
  let strokeDasharray: string | undefined = undefined;
  let textColor = '#94a3b8';
  let cursorClass = isInteractive ? 'cursor-pointer' : 'cursor-not-allowed';
  let filter: string | undefined = undefined;
  let className = 'transition-all duration-300 ease-out';

  if (isBooked) {
    fill = '#18181b';
    stroke = '#27272a';
    textColor = '#52525b';
  } else if (isSelected || isHeldByMe) {
    fill = '#8b5cf6'; // Distinct Accent Purple
    stroke = '#c4b5fd';
    strokeWidth = 2;
    textColor = '#ffffff';
    filter = 'url(#selectedGlow)';
  } else if (isHeldByOther) {
    fill = '#78350f'; // Muted amber
    stroke = '#f59e0b';
    strokeWidth = 1.8;
    strokeDasharray = '3 2';
    textColor = '#fde68a';
    className += ' animate-pulse';
  } else if (isOfferedToMe) {
    fill = '#c5a059';
    stroke = '#fef08a';
    strokeWidth = 2;
    textColor = '#0a0a0b';
    filter = 'url(#goldGlow)';
  } else if (isOfferedToOther) {
    fill = '#581c87';
    stroke = '#a855f7';
    strokeDasharray = '2 2';
    textColor = '#d8b4fe';
  } else {
    // Available seat tinted by Category
    if (seat.categoryCode === 'VIP') {
      fill = '#831843'; // Rose/Warm Coral Tint (VIP)
      stroke = '#f43f5e';
      strokeWidth = 1.2;
      textColor = '#fecdd3';
    } else if (seat.categoryCode === 'PREMIUM') {
      fill = '#134e4a'; // Teal Tint (Premium)
      stroke = '#14b8a6';
      strokeWidth = 1.2;
      textColor = '#99f6e4';
    } else if (seat.categoryCode === 'ACCESSIBLE') {
      fill = '#064e3b'; // Emerald Tint
      stroke = '#10b981';
      strokeWidth = 1.2;
      textColor = '#a7f3d0';
    } else {
      // Standard
      fill = '#1e293b'; // Slate Blue Tint
      stroke = '#3b82f6';
      strokeWidth = 1;
      textColor = '#bfdbfe';
    }
  }

  // Progress ring math for current user hold TTL
  const ringRadius = half + 4;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.max(0, Math.min(1, remainingHoldRatio)));

  const titleText = isBooked
    ? `Booked: Seat ${seat.label}`
    : isHeldByOther
    ? `Held by another attendee (Seat ${seat.label})`
    : isSelected || isHeldByMe
    ? `Selected: Seat ${seat.label} (${seat.categoryCode} • ₹${seat.price.toLocaleString('en-IN')})`
    : `Seat ${seat.label} • ${seat.categoryCode} (₹${seat.price.toLocaleString('en-IN')})`;

  return (
    <g
      id={`svg-seat-${seat.id}`}
      transform={`translate(${cx}, ${cy}) rotate(${rotationDeg})`}
      className={`${cursorClass} select-none group`}
      onClick={() => isInteractive && onSelect(seat)}
    >
      <title>{titleText}</title>

      {/* Held by current user - Circular countdown progress ring */}
      {isHeldByMe && (
        <circle
          cx="0"
          cy="0"
          r={ringRadius}
          fill="none"
          stroke="#f59e0b"
          strokeWidth="2.5"
          strokeDasharray={ringCircumference}
          strokeDashoffset={ringOffset}
          strokeLinecap="round"
          className="transition-all duration-1000 ease-linear"
        />
      )}

      {/* Cinema Seat Armrests */}
      <rect
        x={-half - 2.5}
        y={-half + 4}
        width={2.5}
        height={size - 7}
        rx={1}
        fill={stroke !== 'transparent' ? stroke : fill}
        opacity={0.65}
      />
      <rect
        x={half}
        y={-half + 4}
        width={2.5}
        height={size - 7}
        rx={1}
        fill={stroke !== 'transparent' ? stroke : fill}
        opacity={0.65}
      />

      {/* Main Seat Backrest & Cushion Path */}
      <rect
        x={-half}
        y={-half}
        width={size}
        height={size}
        rx={4}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeDasharray={strokeDasharray}
        filter={filter}
        className={className}
      />

      {/* Seat Headrest / Top Edge Arch */}
      <path
        d={`M ${-half + 2} ${-half + 3} Q 0 ${-half + 1} ${half - 2} ${-half + 3}`}
        stroke={stroke !== 'transparent' ? stroke : textColor}
        strokeWidth="1.2"
        fill="none"
        opacity={0.8}
      />

      {/* Seat Number Text */}
      <text
        x="0"
        y="3"
        textAnchor="middle"
        dominantBaseline="middle"
        fill={textColor}
        fontSize={size <= 24 ? "8.5px" : "10px"}
        fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
        fontWeight="700"
        className="pointer-events-none"
      >
        {seat.col}
      </text>

      {/* Hover outline for interactive seats */}
      {isInteractive && (
        <rect
          x={-half - 1.5}
          y={-half - 1.5}
          width={size + 3}
          height={size + 3}
          rx={5.5}
          fill="none"
          stroke="#c5a059"
          strokeWidth="1.5"
          opacity="0"
          className="group-hover:opacity-80 transition-opacity duration-150 pointer-events-none"
        />
      )}
    </g>
  );
});
