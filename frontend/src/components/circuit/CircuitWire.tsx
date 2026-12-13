import React from 'react';
import { CurrentFlowMode } from '../../core/models/circuit';

export type WirePolarity = 'positive' | 'negative' | 'ground' | 'signal' | 'high';

interface CircuitWireProps {
  /** SVG path string traced along the direction of CONVENTIONAL current (+ to -) */
  d: string;
  polarity?: WirePolarity;
  active?: boolean;
  /** True for AC segments: renders oscillating drift instead of one-way travel */
  isAc?: boolean;
  /** Reverse flow direction dynamically (e.g., Wheatstone bridge B -> A) */
  reverseDirection?: boolean;
  flowMode: CurrentFlowMode;
  paused?: boolean;
  /** Relative current magnitude 0.3..2.0 for subtle pacing */
  intensity?: number;
  strokeWidth?: number;
}

const POLARITY_STROKE: Record<WirePolarity, string> = {
  positive: 'stroke-red-600 dark:stroke-red-500',
  negative: 'stroke-blue-600 dark:stroke-blue-400',
  ground: 'stroke-slate-600 dark:stroke-slate-400',
  signal: 'stroke-slate-500 dark:stroke-slate-400',
  high: 'stroke-emerald-600 dark:stroke-emerald-400',
};

/**
 * Reusable circuit wire with scientifically accurate dual current visualization:
 * - Conventional current (+ -> -): warm amber directional pulses along path
 * - Electron drift (- -> +): cerulean cyan beads moving opposite to conventional current
 * - AC wires: smooth back-and-forth oscillation rather than continuous one-way drift
 */
export const CircuitWire: React.FC<CircuitWireProps> = ({
  d,
  polarity = 'signal',
  active = false,
  isAc = false,
  reverseDirection = false,
  flowMode,
  paused = false,
  intensity = 1,
  strokeWidth = 3,
}) => {
  const showConventional = active && (flowMode === 'both' || flowMode === 'conventional');
  const showElectrons = active && (flowMode === 'both' || flowMode === 'electrons');

  // Keep speed gentle and educational (never implying physical electron speed)
  const durationSec = Math.max(0.85, Math.min(2.2, 1.5 / Math.max(0.4, intensity)));
  const animStyle = { '--flow-duration': `${durationSec}s` } as React.CSSProperties;

  const conventionalAnimClass = isAc
    ? 'wire-flow-ac'
    : reverseDirection
      ? 'wire-flow-reverse'
      : 'wire-flow-forward';

  // Electrons always drift opposite to conventional current in metallic conductors
  const electronAnimClass = isAc
    ? 'wire-flow-ac'
    : reverseDirection
      ? 'wire-flow-forward'
      : 'wire-flow-reverse';

  return (
    <g>
      {/* Base conductor wire */}
      <path
        d={d}
        fill="none"
        className={`${POLARITY_STROKE[polarity]} transition-colors duration-200`}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={active ? 0.92 : 0.45}
      />

      {/* Conventional Current (+ -> -) overlay: warm amber directional dashes */}
      {showConventional && (
        <path
          d={d}
          fill="none"
          stroke="#d97706"
          className={`${conventionalAnimClass} ${paused ? 'wire-flow-paused' : ''}`}
          style={animStyle}
          strokeWidth={2.4}
          strokeDasharray="6 22"
          strokeLinecap="round"
          strokeLinejoin="round"
          markerMid={isAc ? undefined : reverseDirection ? 'url(#conv-arrow-rev)' : 'url(#conv-arrow)'}
        />
      )}

      {/* Electron Movement (- -> +) overlay: cerulean cyan circular drift dots */}
      {showElectrons && (
        <path
          d={d}
          fill="none"
          stroke="#0284c7"
          className={`${electronAnimClass} ${paused ? 'wire-flow-paused' : ''} dark:stroke-sky-400`}
          style={animStyle}
          strokeWidth={4.2}
          strokeDasharray="0.5 27.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </g>
  );
};
