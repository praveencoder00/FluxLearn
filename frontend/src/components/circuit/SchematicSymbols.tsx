import React from 'react';
import { SymbolType } from '../../core/models/circuit';
import { LogicGateType } from '../../simulator/services/digitalSimulator';
import { getResistorColorCode, parseResistanceOhms } from '../../utils/resistorColorCode';

/* ============================================================================
 * Reusable SVG Schematic Component Widgets (centered at x, y)
 * ========================================================================== */

interface PositionedProps {
  x: number;
  y: number;
  rotation?: number;
  label?: string;
  valueText?: string;
  labelOffsetX?: number;
  labelOffsetY?: number;
}

/**
 * Tinkercad-inspired component burst effect (red/orange starburst, hot amber core,
 * rising smoke puffs, scorch crack, and clear BURST! indicator badge).
 */
export const BurstOverlay: React.FC<{ scale?: number; badgeY?: number }> = ({
  scale = 1,
  badgeY = -30,
}) => (
  <g className="burst-pop pointer-events-none" transform={`scale(${scale})`}>
    {/* Rising charcoal smoke plumes */}
    <circle cx="-8" cy="-14" r="6" className="fill-slate-600/55 dark:fill-slate-400/45 burst-smoke-1" />
    <circle cx="6" cy="-18" r="7.5" className="fill-slate-500/45 dark:fill-slate-300/40 burst-smoke-2" />
    <circle cx="-1" cy="-22" r="5.5" className="fill-slate-700/45 dark:fill-slate-400/35 burst-smoke-3" />

    {/* Outer jagged crimson/orange explosion starburst */}
    <g className="burst-spark">
      <polygon
        points="0,-24 5,-10 18,-17 11,-4 25,2 10,7 16,20 4,11 -2,24 -7,10 -20,16 -12,3 -25,-3 -10,-8 -16,-19 -4,-11"
        fill="#ef4444"
        stroke="#991b1b"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Mid orange flare */}
      <polygon
        points="0,-16 4,-7 13,-11 7,-2 16,2 6,5 10,13 2,7 -2,16 -5,6 -14,10 -8,2 -16,-2 -6,-5 -11,-13 -3,-7"
        fill="#f97316"
      />
      {/* Bright incandescent yellow/white center */}
      <circle cx="0" cy="0" r="5.5" fill="#fef08a" stroke="#f59e0b" strokeWidth="1.2" />
    </g>

    {/* Scorch X over blown junction */}
    <path d="M -6,-6 L 6,6 M 6,-6 L -6,6" stroke="#450a0a" strokeWidth="1.8" strokeLinecap="round" />

    {/* Explicit BURST! callout badge (accessible dual-coded text) */}
    <g transform={`translate(0, ${badgeY})`}>
      <rect x="-26" y="-9" width="52" height="17" rx="4" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
      <text
        x="0"
        y="3"
        textAnchor="middle"
        className="fill-white text-[9.5px] font-bold font-mono tracking-wider"
      >
        BURST!
      </text>
    </g>
  </g>
);

export const ResistorWidget: React.FC<PositionedProps & { ohms?: number }> = ({
  x,
  y,
  rotation = 0,
  label,
  valueText,
  ohms,
  labelOffsetX = 0,
  labelOffsetY = -26,
}) => {
  const parsedOhms = parseResistanceOhms(valueText, ohms) ?? 330;
  const colorCode = getResistorColorCode(parsedOhms);
  const [b1, b2, b3, b4] = colorCode.bands;

  // Classic sculpted axial resistor peanut silhouette (width 44, end-caps height 20, waist 16)
  const bodyPath =
    'M -22,-8 C -22,-10 -14,-10 -11,-8 L 11,-8 C 14,-10 22,-10 22,-8 L 22,8 C 22,10 14,10 11,8 L -11,8 C -14,10 -22,10 -22,8 Z';

  return (
    <g transform={`translate(${x}, ${y})`}>
      <title>{`${valueText ?? `${parsedOhms} Ω`} — ${colorCode.label}`}</title>
      <g transform={`rotate(${rotation})`}>
        {/* Metallic tinned-copper axial leads */}
        <line x1="-36" y1="0" x2="-21" y2="0" stroke="#94a3b8" strokeWidth="3.2" strokeLinecap="round" />
        <line x1="-35" y1="-0.8" x2="-21" y2="-0.8" stroke="#e2e8f0" strokeWidth="1" strokeLinecap="round" />
        <line x1="21" y1="0" x2="36" y2="0" stroke="#94a3b8" strokeWidth="3.2" strokeLinecap="round" />
        <line x1="21" y1="-0.8" x2="35" y2="-0.8" stroke="#e2e8f0" strokeWidth="1" strokeLinecap="round" />

        {/* Ceramic body base */}
        <path d={bodyPath} fill="#e6c794" stroke="#8c6d43" strokeWidth="1.25" strokeLinejoin="round" />
        {/* Bottom cylindrical shading */}
        <path
          d="M -21.5,3 L -11,3 L 11,3 L 21.5,3 L 21.5,7.5 C 21.5,9.3 14,9.3 11,7.5 L -11,7.5 C -14,9.3 -21.5,9.3 -21.5,7.5 Z"
          fill="#be9b63"
          opacity="0.65"
        />

        {/* Exact IEC 60062 4-Band Color Rings */}
        {/* Band 1: 1st significant digit (left end-cap) */}
        <rect
          x="-18"
          y="-9.1"
          width="4.5"
          height="18.2"
          rx="0.8"
          fill={b1.hex}
          stroke={b1.borderHex ?? 'none'}
          strokeWidth={b1.borderHex ? '0.5' : '0'}
        />
        {/* Band 2: 2nd significant digit */}
        <rect
          x="-9.5"
          y="-7.9"
          width="4.2"
          height="15.8"
          rx="0.6"
          fill={b2.hex}
          stroke={b2.borderHex ?? 'none'}
          strokeWidth={b2.borderHex ? '0.5' : '0'}
        />
        {/* Band 3: Multiplier */}
        <rect
          x="-1.5"
          y="-7.9"
          width="4.2"
          height="15.8"
          rx="0.6"
          fill={b3.hex}
          stroke={b3.borderHex ?? 'none'}
          strokeWidth={b3.borderHex ? '0.5' : '0'}
        />
        {/* Band 4: Tolerance (Gold ±5%, right end-cap with classic wider gap) */}
        <rect
          x="12.5"
          y="-9.1"
          width="4.5"
          height="18.2"
          rx="0.8"
          fill={b4.hex}
          stroke={b4.borderHex ?? 'none'}
          strokeWidth="0.5"
        />

        {/* Specular highlight ridge across ceramic body & painted bands */}
        <rect x="-20" y="-6.2" width="40" height="3.1" rx="1.5" fill="#ffffff" opacity="0.34" />
        {/* Crisp outer rim re-stroke */}
        <path d={bodyPath} fill="none" stroke="#8c6d43" strokeWidth="1.2" strokeLinejoin="round" />
      </g>

      {(label || valueText) && (
        <g transform={`translate(${labelOffsetX}, ${labelOffsetY})`} textAnchor="middle">
          {label && (
            <text className="fill-slate-800 dark:fill-slate-200 text-[11px] font-semibold">
              {label}
            </text>
          )}
          {valueText && (
            <text y={label ? 13 : 0} className="fill-slate-500 dark:fill-slate-400 text-[10.5px] font-mono">
              {valueText}
            </text>
          )}
        </g>
      )}
    </g>
  );
};

interface LedWidgetProps extends PositionedProps {
  on: boolean;
  brightness?: number;
  color?: 'emerald' | 'amber' | 'red' | 'sky';
  burst?: boolean;
}

const LED_COLORS = {
  emerald: {
    bodyOff: '#15803d',
    bodyOn: '#22c55e',
    coreOn: '#bbf7d0',
    glow: '#34d399',
    rim: '#166534',
  },
  amber: {
    bodyOff: '#b45309',
    bodyOn: '#f59e0b',
    coreOn: '#fef08a',
    glow: '#fbbf24',
    rim: '#92400e',
  },
  red: {
    bodyOff: '#b91c1c',
    bodyOn: '#ef4444',
    coreOn: '#fecaca',
    glow: '#f87171',
    rim: '#7f1d1d',
  },
  sky: {
    bodyOff: '#0369a1',
    bodyOn: '#0ea5e9',
    coreOn: '#bae6fd',
    glow: '#38bdf8',
    rim: '#075985',
  },
};

export const LedWidget: React.FC<LedWidgetProps> = ({
  x,
  y,
  rotation = 0,
  on,
  brightness = 0.85,
  color = 'emerald',
  burst = false,
  label,
  valueText,
  labelOffsetX = 0,
  labelOffsetY = 30,
}) => {
  const palette = LED_COLORS[color];
  const lit = on && !burst;
  const glowOpacity = lit ? Math.max(0.24, Math.min(0.65, brightness * 0.58)) : 0;

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Outer radiant optical bloom when lit */}
      {lit && (
        <>
          <circle
            cx="0"
            cy="0"
            r={24 + brightness * 8}
            fill={palette.glow}
            opacity={glowOpacity * 0.55}
            className="transition-opacity duration-200"
          />
          <circle
            cx="0"
            cy="0"
            r={16 + brightness * 4}
            fill={palette.bodyOn}
            opacity={glowOpacity * 0.75}
            className="transition-opacity duration-200"
          />
        </>
      )}

      <g transform={`rotate(${rotation})`}>
        {/* Metallic leads: Anode (-) side at x=-26 (longer bent pin feel), Cathode at x=+26 (flat rim side) */}
        <line x1="-26" y1="0" x2="-13" y2="0" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
        <line x1="-25" y1="-0.7" x2="-13" y2="-0.7" stroke="#e2e8f0" strokeWidth="0.9" strokeLinecap="round" />
        <line x1="12" y1="0" x2="26" y2="0" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
        <line x1="12" y1="-0.7" x2="25" y2="-0.7" stroke="#e2e8f0" strokeWidth="0.9" strokeLinecap="round" />

        {/* 5mm LED Translucent Epoxy Dome Capsule (dome on left/anode side -> flat flanged cathode base on right) */}
        <path
          d="M -2,-11 C -11,-11 -15,-6 -15,0 C -15,6 -11,11 -2,11 L 10,11 L 10,-11 Z"
          fill={burst ? '#334155' : lit ? palette.bodyOn : palette.bodyOff}
          fillOpacity={burst ? 0.95 : lit ? 0.94 : 0.78}
          stroke={burst ? '#dc2626' : palette.rim}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />

        {/* Flat Cathode Collar Rim (authentic Tinkercad 5mm LED flange) */}
        <rect
          x="9"
          y="-13"
          width="4"
          height="26"
          rx="1.4"
          fill={burst ? '#1e293b' : lit ? palette.bodyOn : palette.rim}
          stroke={burst ? '#dc2626' : palette.rim}
          strokeWidth="1.1"
        />

        {/* Internal Metallic Anode Post & Cathode Reflector Cup visible inside translucent epoxy */}
        {!burst && (
          <g opacity={lit ? 0.55 : 0.75}>
            <line x1="-11" y1="-2.8" x2="-2" y2="-2.8" stroke="#cbd5e1" strokeWidth="1.6" strokeLinecap="round" />
            <polygon points="-1,-5 7,-5 7,4 2,4 -1,0" fill="#94a3b8" />
            {/* Tiny glowing semiconductor die core when ON */}
            {lit && <circle cx="-2" cy="0" r={4.2 + brightness * 1.4} fill={palette.coreOn} opacity="0.92" />}
          </g>
        )}

        {/* Glossy White Specular Dome Reflection Crescent */}
        {!burst && (
          <path
            d="M -11,-3 C -10,-7.5 -5,-8.5 3,-8.2"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.1"
            strokeLinecap="round"
            opacity={lit ? 0.85 : 0.52}
          />
        )}

        {/* Subtle polarity indicator ticks (+ anode, - cathode) */}
        <text
          x="-19"
          y="-6"
          textAnchor="middle"
          className="fill-red-500/80 text-[8px] font-mono font-bold"
        >
          +
        </text>
      </g>

      {burst && <BurstOverlay scale={1.05} badgeY={-32} />}

      <g transform={`translate(${labelOffsetX}, ${labelOffsetY})`} textAnchor="middle">
        {label && (
          <text className={burst ? 'fill-red-600 dark:fill-red-400 text-[11px] font-bold' : 'fill-slate-800 dark:fill-slate-200 text-[11px] font-semibold'}>
            {label} {burst ? '(BURST)' : lit ? '(ON)' : '(OFF)'}
          </text>
        )}
        {valueText && (
          <text y={label ? 13 : 0} className={burst ? 'fill-red-600 dark:fill-red-400 text-[10px] font-mono font-semibold' : 'fill-slate-500 dark:fill-slate-400 text-[10px] font-mono'}>
            {valueText}
          </text>
        )}
      </g>
    </g>
  );
};

export const BatteryWidget: React.FC<
  PositionedProps & { voltage?: string; labelSide?: 'left' | 'right' }
> = ({ x, y, label = 'DC Supply', voltage = '9.0 V', labelSide = 'left' }) => {
  const isRight = labelSide === 'right';
  const textX = isRight ? 26 : -26;
  const anchor = isRight ? 'start' : 'end';

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Wire leads connecting to circuit rails */}
      <line x1="0" y1="-34" x2="0" y2="-26" className="stroke-red-600 dark:stroke-red-500" strokeWidth="2.8" />
      <line x1="0" y1="26" x2="0" y2="34" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="2.8" />

      {/* Metallic Positive Button Terminal Cap */}
      <rect x="-6.5" y="-27.5" width="13" height="4.5" rx="1.4" fill="#cbd5e1" stroke="#64748b" strokeWidth="1" />
      {/* Subtle Negative Bottom Contact Plate */}
      <rect x="-8" y="23.5" width="16" height="3" rx="1" fill="#94a3b8" stroke="#475569" strokeWidth="0.9" />

      {/* Main Rectangular Industrial 9V / Cell Casing */}
      <rect x="-18" y="-23" width="36" height="47" rx="4.5" fill="#0f172a" stroke="#334155" strokeWidth="1.4" />

      {/* Signature Metallic Copper/Amber Positive Top Band (Tinkercad / Duracell feel) */}
      <path
        d="M -17.3,-18.5 C -17.3,-21 -15.5,-22.3 -13.5,-22.3 L 13.5,-22.3 C 15.5,-22.3 17.3,-21 17.3,-18.5 L 17.3,-8 L -17.3,-8 Z"
        fill="#d97706"
      />
      {/* Copper highlight band */}
      <rect x="-14" y="-20.8" width="5" height="11.5" rx="1" fill="#fbbf24" opacity="0.45" />
      {/* Matte charcoal subtle side sheen */}
      <rect x="-14" y="-6.5" width="4.5" height="28" rx="1" fill="#ffffff" opacity="0.09" />

      {/* Embossed + and - Polarity Symbols on Casing */}
      <text x="0" y="-12" textAnchor="middle" className="fill-white text-[10px] font-bold font-mono">
        +
      </text>
      <text x="0" y="7" textAnchor="middle" className="fill-amber-300 text-[8.5px] font-bold font-mono">
        {voltage.replace(/\s+/g, '')}
      </text>
      <text x="0" y="20" textAnchor="middle" className="fill-slate-400 text-[10px] font-bold font-mono">
        −
      </text>

      {/* External Component Label */}
      <text x={textX} y="-2" textAnchor={anchor} className="fill-slate-800 dark:fill-slate-200 text-[11px] font-semibold">
        {label}
      </text>
      <text x={textX} y="12" textAnchor={anchor} className="fill-slate-500 dark:fill-slate-400 text-[10.5px] font-mono">
        {voltage}
      </text>
    </g>
  );
};

export const VoltageSourceWidget: React.FC<PositionedProps & { voltage?: string }> = ({
  x,
  y,
  label = 'AC Source',
  voltage = '10 Vp',
}) => (
  <g transform={`translate(${x}, ${y})`}>
    <line x1="0" y1="-34" x2="0" y2="-20" className="stroke-red-600 dark:stroke-red-500" strokeWidth="2.5" />
    <line x1="0" y1="20" x2="0" y2="34" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="2.5" />
    <circle
      cx="0"
      cy="0"
      r="20"
      className="fill-white dark:fill-slate-900 stroke-slate-800 dark:stroke-slate-200"
      strokeWidth="2.2"
    />
    <path
      d="M -10,0 Q -5,-10 0,0 T 10,0"
      fill="none"
      className="stroke-sky-600 dark:stroke-sky-400"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <text x="0" y="-28" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-semibold">
      {label}
    </text>
    <text x="28" y="4" className="fill-slate-600 dark:fill-slate-400 text-[10.5px] font-mono">
      {voltage}
    </text>
  </g>
);

export const GroundWidget: React.FC<{ x: number; y: number; label?: string }> = ({ x, y, label }) => (
  <g transform={`translate(${x}, ${y})`}>
    <line x1="0" y1="-10" x2="0" y2="0" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="2.4" />
    <line x1="-14" y1="0" x2="14" y2="0" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.4" />
    <line x1="-9" y1="5" x2="9" y2="5" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.2" />
    <line x1="-4" y1="10" x2="4" y2="10" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2" />
    {label && (
      <text x="0" y="23" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">
        {label}
      </text>
    )}
  </g>
);

export const DiodeWidget: React.FC<PositionedProps & { active?: boolean; isZener?: boolean; burst?: boolean }> = ({
  x,
  y,
  rotation = 0,
  active = false,
  isZener = false,
  burst = false,
  label,
  valueText,
  labelOffsetX = 0,
  labelOffsetY = -20,
}) => (
  <g transform={`translate(${x}, ${y})`}>
    <g transform={`rotate(${rotation})`}>
      <line x1="-26" y1="0" x2="-10" y2="0" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.4" />
      <line x1="10" y1="0" x2="26" y2="0" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.4" />
      <polygon
        points="-10,-10 -10,10 10,0"
        className={
          burst
            ? 'fill-slate-700 stroke-red-600'
            : active
              ? 'fill-sky-500/25 stroke-sky-600 dark:stroke-sky-400'
              : 'fill-white dark:fill-slate-900 stroke-slate-800 dark:stroke-slate-200'
        }
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {isZener ? (
        <polyline
          points="6,-12 10,-10 10,10 14,12"
          fill="none"
          className={burst ? 'stroke-red-600' : active ? 'stroke-sky-600 dark:stroke-sky-400' : 'stroke-slate-800 dark:stroke-slate-200'}
          strokeWidth="2.4"
        />
      ) : (
        <line
          x1="10"
          y1="-10"
          x2="10"
          y2="10"
          className={burst ? 'stroke-red-600' : active ? 'stroke-sky-600 dark:stroke-sky-400' : 'stroke-slate-800 dark:stroke-slate-200'}
          strokeWidth="2.4"
        />
      )}
    </g>
    {burst && <BurstOverlay scale={1.05} badgeY={-34} />}
    {(label || valueText) && (
      <g transform={`translate(${labelOffsetX}, ${labelOffsetY})`} textAnchor="middle">
        {label && (
          <text className={burst ? 'fill-red-600 dark:fill-red-400 text-[11px] font-bold' : 'fill-slate-800 dark:fill-slate-200 text-[11px] font-semibold'}>
            {label} {burst ? '(BURST)' : ''}
          </text>
        )}
        {valueText && (
          <text y={label ? 12 : 0} className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">
            {valueText}
          </text>
        )}
      </g>
    )}
  </g>
);

export const CapacitorWidget: React.FC<PositionedProps> = ({
  x,
  y,
  rotation = 0,
  label,
  valueText,
  labelOffsetX = 0,
  labelOffsetY = -22,
}) => (
  <g transform={`translate(${x}, ${y})`}>
    <g transform={`rotate(${rotation})`}>
      <line x1="-26" y1="0" x2="-5" y2="0" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.4" />
      <line x1="-5" y1="-14" x2="-5" y2="14" className="stroke-slate-900 dark:stroke-slate-100" strokeWidth="2.8" />
      <line x1="5" y1="-14" x2="5" y2="14" className="stroke-slate-900 dark:stroke-slate-100" strokeWidth="2.8" />
      <line x1="5" y1="0" x2="26" y2="0" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.4" />
    </g>
    {(label || valueText) && (
      <g transform={`translate(${labelOffsetX}, ${labelOffsetY})`} textAnchor="middle">
        {label && <text className="fill-slate-800 dark:fill-slate-200 text-[11px] font-semibold">{label}</text>}
        {valueText && (
          <text y={label ? 12 : 0} className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">
            {valueText}
          </text>
        )}
      </g>
    )}
  </g>
);

export const TransistorWidget: React.FC<
  PositionedProps & { conducting: boolean; labelPosition?: 'right' | 'top'; burst?: boolean }
> = ({ x, y, conducting, label = 'Q1 (NPN)', labelPosition = 'right', burst = false }) => (
  <g transform={`translate(${x}, ${y})`}>
    <circle
      cx="0"
      cy="0"
      r="22"
      className={
        burst
          ? 'fill-red-500/20 stroke-red-600 dark:stroke-red-500'
          : conducting
            ? 'fill-emerald-500/15 stroke-emerald-600 dark:stroke-emerald-400'
            : 'fill-white dark:fill-slate-900 stroke-slate-700 dark:stroke-slate-300'
      }
      strokeWidth="2"
    />
    {/* Base bar */}
    <line x1="-24" y1="0" x2="-7" y2="0" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2.4" />
    <line x1="-7" y1="-12" x2="-7" y2="12" className="stroke-slate-900 dark:stroke-slate-100" strokeWidth="3" />
    {/* Collector */}
    <line x1="-7" y1="-5" x2="10" y2="-16" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2.4" />
    <line x1="10" y1="-16" x2="10" y2="-28" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2.4" />
    {/* Emitter with outward arrow */}
    <line x1="-7" y1="5" x2="10" y2="16" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2.4" />
    <line x1="10" y1="16" x2="10" y2="28" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2.4" />
    <polygon points="8,14 1,13 5,8" className="fill-slate-900 dark:fill-slate-100" />
    {burst && <BurstOverlay scale={1.05} badgeY={-34} />}

    {labelPosition === 'top' ? (
      <g transform="translate(0, -28)" textAnchor="middle">
        <text className="fill-slate-800 dark:fill-slate-200 text-[10.5px] font-semibold">
          {label} ·{' '}
          <tspan className={burst ? 'fill-red-600 font-mono font-bold' : conducting ? 'fill-emerald-600 dark:fill-emerald-400 font-mono' : 'fill-slate-500 dark:fill-slate-400 font-mono'}>
            {burst ? 'BURST' : conducting ? 'ON' : 'OFF'}
          </tspan>
        </text>
      </g>
    ) : (
      <>
        <text x="28" y="-3" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-semibold">
          {label}
        </text>
        <text
          x="28"
          y="10"
          className={`text-[10px] font-mono ${burst ? 'fill-red-600 dark:fill-red-400 font-bold' : conducting ? 'fill-emerald-600 dark:fill-emerald-400' : 'fill-slate-500 dark:fill-slate-400'}`}
        >
          {burst ? 'BURST!' : conducting ? 'SATURATED' : 'CUTOFF'}
        </text>
      </>
    )}
  </g>
);

export const SwitchWidget: React.FC<{
  x: number;
  y: number;
  closed: boolean;
  label?: string;
  onToggle?: () => void;
}> = ({ x, y, closed, label = 'Switch', onToggle }) => (
  <g
    transform={`translate(${x}, ${y})`}
    onClick={onToggle}
    className={onToggle ? 'cursor-pointer' : undefined}
    role={onToggle ? 'button' : undefined}
    tabIndex={onToggle ? 0 : undefined}
    aria-label={onToggle ? `Toggle ${label}, currently ${closed ? 'closed' : 'open'}` : undefined}
    onKeyDown={(e) => {
      if (onToggle && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        onToggle();
      }
    }}
  >
    <rect x="-28" y="-22" width="56" height="40" fill="transparent" />
    <circle cx="-18" cy="0" r="3.5" className="fill-slate-800 dark:fill-slate-200" />
    <circle cx="18" cy="0" r="3.5" className="fill-slate-800 dark:fill-slate-200" />
    <line
      x1="-18"
      y1="0"
      x2={closed ? '18' : '15'}
      y2={closed ? '0' : '-16'}
      className={closed ? 'stroke-emerald-600 dark:stroke-emerald-400' : 'stroke-slate-700 dark:stroke-slate-300'}
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <text x="0" y="20" textAnchor="middle" className="fill-slate-700 dark:fill-slate-300 text-[10.5px] font-medium">
      {label}: {closed ? 'CLOSED' : 'OPEN'}
    </text>
  </g>
);

export const LogicGateWidget: React.FC<{
  x: number;
  y: number;
  gate: LogicGateType;
  outputHigh?: boolean;
  scale?: number;
  label?: string;
  burst?: boolean;
}> = ({ x, y, gate, outputHigh = false, scale = 1, label, burst = false }) => {
  const strokeCls = burst
    ? 'stroke-red-600 dark:stroke-red-500 fill-slate-800/80 dark:fill-slate-950'
    : outputHigh
      ? 'stroke-emerald-600 dark:stroke-emerald-400 fill-emerald-500/10'
      : 'stroke-slate-800 dark:stroke-slate-200 fill-white dark:fill-slate-900';

  const hasBubble = gate === 'NOT' || gate === 'NAND' || gate === 'NOR' || gate === 'XNOR';

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {gate === 'NOT' && (
        <polygon points="-24,-20 -24,20 18,0" className={strokeCls} strokeWidth="2.4" strokeLinejoin="round" />
      )}
      {(gate === 'AND' || gate === 'NAND') && (
        <path
          d="M -26,-22 L 0,-22 A 22,22 0 0,1 0,22 L -26,22 Z"
          className={strokeCls}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      )}
      {(gate === 'OR' || gate === 'NOR') && (
        <path
          d="M -28,-22 Q -12,0 -28,22 L -4,22 Q 16,22 24,0 Q 16,-22 -4,-22 Z"
          className={strokeCls}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      )}
      {(gate === 'XOR' || gate === 'XNOR') && (
        <>
          <path
            d="M -34,-22 Q -18,0 -34,22"
            fill="none"
            className={burst ? 'stroke-red-600' : outputHigh ? 'stroke-emerald-600 dark:stroke-emerald-400' : 'stroke-slate-800 dark:stroke-slate-200'}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M -26,-22 Q -10,0 -26,22 L -2,22 Q 16,22 24,0 Q 16,-22 -2,-22 Z"
            className={strokeCls}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </>
      )}
      {hasBubble && (
        <circle
          cx={gate === 'NOT' ? 23 : 29}
          cy="0"
          r="5"
          className={strokeCls}
          strokeWidth="2.2"
        />
      )}
      <text
        x={gate === 'NOT' ? -8 : -4}
        y="4"
        textAnchor="middle"
        className={burst ? 'fill-red-200 text-[10px] font-bold font-mono' : 'fill-slate-800 dark:fill-slate-200 text-[10px] font-bold font-mono'}
      >
        {label ?? gate}
      </text>
      {burst && <BurstOverlay scale={1.1} badgeY={-34} />}
    </g>
  );
};

export const TransformerWidget: React.FC<{ x: number; y: number; ratioLabel: string }> = ({ x, y, ratioLabel }) => (
  <g transform={`translate(${x}, ${y})`}>
    <rect
      x="-36"
      y="-42"
      width="72"
      height="84"
      rx="6"
      className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700"
      strokeWidth="1.5"
    />
    {/* Primary coil */}
    <path
      d="M -26,-28 C -14,-28 -14,-14 -26,-14 C -14,-14 -14,0 -26,0 C -14,0 -14,14 -26,14 C -14,14 -14,28 -26,28"
      fill="none"
      className="stroke-red-600 dark:stroke-red-400"
      strokeWidth="2.2"
    />
    {/* Iron core */}
    <line x1="-4" y1="-30" x2="-4" y2="30" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.2" />
    <line x1="4" y1="-30" x2="4" y2="30" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.2" />
    {/* Secondary coil */}
    <path
      d="M 26,-24 C 14,-24 14,-8 26,-8 C 14,-8 14,8 26,8 C 14,8 14,24 26,24"
      fill="none"
      className="stroke-sky-600 dark:stroke-sky-400"
      strokeWidth="2.2"
    />
    <text x="0" y="-48" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-semibold">
      Transformer
    </text>
    <text x="0" y="56" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">
      {ratioLabel}
    </text>
  </g>
);

export const RegulatorWidget: React.FC<{ x: number; y: number; ic: string; active: boolean; burst?: boolean }> = ({
  x,
  y,
  ic,
  active,
  burst = false,
}) => (
  <g transform={`translate(${x}, ${y})`}>
    <rect
      x="-34"
      y="-24"
      width="68"
      height="48"
      rx="6"
      className={
        burst
          ? 'fill-slate-800/90 dark:fill-slate-950 stroke-red-600 dark:stroke-red-500'
          : active
            ? 'fill-emerald-500/10 stroke-emerald-600 dark:stroke-emerald-400'
            : 'fill-amber-500/10 stroke-amber-600 dark:stroke-amber-400'
      }
      strokeWidth="2.2"
    />
    <text x="0" y="-3" textAnchor="middle" className={burst ? 'fill-red-200 text-[11px] font-bold font-mono' : 'fill-slate-900 dark:fill-slate-100 text-[11px] font-bold font-mono'}>
      LM{ic}
    </text>
    <text x="0" y="12" textAnchor="middle" className={burst ? 'fill-red-300 text-[9.5px] font-mono font-bold' : 'fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono'}>
      {burst ? 'IC BURST!' : 'IN · GND · OUT'}
    </text>
    {burst && <BurstOverlay scale={1.15} badgeY={-36} />}
  </g>
);

/**
 * Realistic Copper Coil Inductor Schematic Widget
 */
export const InductorWidget: React.FC<{
  x: number;
  y: number;
  rotation?: number;
  label?: string;
  valueText?: string;
  labelOffsetX?: number;
  labelOffsetY?: number;
}> = ({ x, y, rotation = 0, label, valueText, labelOffsetX = 0, labelOffsetY = -22 }) => (
  <g transform={`translate(${x}, ${y})`}>
    <g transform={`rotate(${rotation})`}>
      <line x1="-34" y1="0" x2="-24" y2="0" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="24" y1="0" x2="34" y2="0" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M -24,0 C -24,-13 -12,-13 -12,0 C -12,-13 0,-13 0,0 C 0,-13 12,-13 12,0 C 12,-13 24,-13 24,0"
        fill="none"
        stroke="#f59e0b"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <line x1="-22" y1="-14" x2="22" y2="-14" stroke="#64748b" strokeWidth="1.4" strokeDasharray="3 2" opacity="0.65" />
    </g>
    {label && (
      <text
        x={labelOffsetX}
        y={labelOffsetY}
        textAnchor="middle"
        className="fill-slate-900 dark:fill-slate-100 text-[11px] font-semibold"
      >
        {label}
      </text>
    )}
    {valueText && (
      <text
        x={labelOffsetX}
        y={labelOffsetY + 13}
        textAnchor="middle"
        className="fill-amber-700 dark:fill-amber-300 text-[10px] font-mono font-medium"
      >
        {valueText}
      </text>
    )}
  </g>
);

/**
 * Compact schematic symbol thumbnail for Stage 2 Component Lists
 */
export const ComponentSymbolBadge: React.FC<{ symbol: SymbolType }> = ({ symbol }) => {
  return (
    <div className="w-12 h-12 rounded-xl border border-slate-300/60 dark:border-white/12 bg-slate-100/75 dark:bg-[#060c1a]/75 flex items-center justify-center shrink-0 shadow-inner">
      <svg viewBox="0 0 64 48" className="w-10 h-8" aria-hidden="true">
        {symbol === 'resistor' && (
          <g>
            <line x1="4" y1="24" x2="14" y2="24" stroke="#94a3b8" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="50" y1="24" x2="60" y2="24" stroke="#94a3b8" strokeWidth="2.6" strokeLinecap="round" />
            <rect x="14" y="15" width="36" height="18" rx="5" fill="#e6c794" stroke="#8c6d43" strokeWidth="1.2" />
            <rect x="19" y="15.5" width="4" height="17" fill="#f97316" />
            <rect x="26" y="15.5" width="4" height="17" fill="#f97316" />
            <rect x="33" y="15.5" width="4" height="17" fill="#7c3f1d" />
            <rect x="43" y="15.5" width="4" height="17" fill="#d4af37" />
            <rect x="16" y="17.5" width="32" height="2.6" rx="1.2" fill="#ffffff" opacity="0.35" />
          </g>
        )}
        {symbol === 'led' && (
          <g>
            <line x1="27" y1="30" x2="27" y2="44" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="37" y1="30" x2="37" y2="41" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M 21,29 L 21,17 C 21,9 26,6 32,6 C 38,6 43,9 43,17 L 43,29 Z" fill="#22c55e" stroke="#166534" strokeWidth="1.3" />
            <rect x="19" y="28" width="26" height="4" rx="1.5" fill="#16a34a" stroke="#166534" strokeWidth="1" />
            <path d="M 25,17 C 25,12 28,10 31,10" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
          </g>
        )}
        {symbol === 'battery' && (
          <g>
            <rect x="26" y="4" width="12" height="4" rx="1" fill="#cbd5e1" stroke="#64748b" strokeWidth="1" />
            <rect x="19" y="8" width="26" height="34" rx="4" fill="#0f172a" stroke="#334155" strokeWidth="1.2" />
            <path d="M 19.6,12 C 19.6,9.5 21,8.6 23,8.6 L 41,8.6 C 43,8.6 44.4,9.5 44.4,12 L 44.4,20 L 19.6,20 Z" fill="#d97706" />
            <text x="32" y="17" textAnchor="middle" className="fill-white text-[8px] font-bold font-mono">+</text>
            <text x="32" y="34" textAnchor="middle" className="fill-amber-300 text-[8px] font-bold font-mono">9V</text>
          </g>
        )}
        {symbol === 'ac-source' && (
          <g>
            <circle cx="32" cy="24" r="14" fill="none" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2.2" />
            <path d="M 24,24 Q 28,15 32,24 T 40,24" fill="none" className="stroke-sky-600 dark:stroke-sky-400" strokeWidth="2.2" />
          </g>
        )}
        {(symbol === 'diode' || symbol === 'zener') && (
          <g>
            <line x1="8" y1="24" x2="22" y2="24" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.2" />
            <polygon points="22,14 22,34 40,24" fill="none" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2.2" />
            {symbol === 'zener' ? (
              <polyline points="36,12 40,14 40,34 44,36" fill="none" className="stroke-sky-600 dark:stroke-sky-400" strokeWidth="2.4" />
            ) : (
              <line x1="40" y1="14" x2="40" y2="34" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2.4" />
            )}
            <line x1="40" y1="24" x2="56" y2="24" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.2" />
          </g>
        )}
        {symbol === 'capacitor' && (
          <g>
            <line x1="8" y1="24" x2="27" y2="24" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.2" />
            <line x1="27" y1="11" x2="27" y2="37" className="stroke-slate-900 dark:stroke-slate-100" strokeWidth="2.6" />
            <line x1="37" y1="11" x2="37" y2="37" className="stroke-slate-900 dark:stroke-slate-100" strokeWidth="2.6" />
            <line x1="37" y1="24" x2="56" y2="24" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.2" />
          </g>
        )}
        {symbol === 'inductor' && (
          <g>
            <line x1="6" y1="26" x2="14" y2="26" stroke="#94a3b8" strokeWidth="2.2" />
            <path
              d="M 14,26 C 14,14 23,14 23,26 C 23,14 32,14 32,26 C 32,14 41,14 41,26 C 41,14 50,14 50,26"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <line x1="50" y1="26" x2="58" y2="26" stroke="#94a3b8" strokeWidth="2.2" />
          </g>
        )}
        {symbol === 'transistor-npn' && (
          <g>
            <circle cx="32" cy="24" r="15" fill="none" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="1.8" />
            <line x1="12" y1="24" x2="26" y2="24" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2.2" />
            <line x1="26" y1="15" x2="26" y2="33" className="stroke-slate-900 dark:stroke-slate-100" strokeWidth="2.6" />
            <line x1="26" y1="20" x2="39" y2="11" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2.2" />
            <line x1="26" y1="28" x2="39" y2="37" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2.2" />
          </g>
        )}
        {symbol === 'switch' && (
          <g>
            <line x1="8" y1="28" x2="22" y2="28" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.2" />
            <circle cx="22" cy="28" r="2.8" className="fill-slate-800 dark:fill-slate-200" />
            <circle cx="42" cy="28" r="2.8" className="fill-slate-800 dark:fill-slate-200" />
            <line x1="22" y1="28" x2="40" y2="15" className="stroke-sky-600 dark:stroke-sky-400" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="42" y1="28" x2="56" y2="28" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.2" />
          </g>
        )}
        {symbol === 'logic-gate' && (
          <g>
            <line x1="8" y1="18" x2="18" y2="18" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2" />
            <line x1="8" y1="30" x2="18" y2="30" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2" />
            <path d="M 18,12 L 32,12 A 12,12 0 0,1 32,36 L 18,36 Z" fill="none" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2.2" />
            <line x1="44" y1="24" x2="56" y2="24" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2" />
          </g>
        )}
        {symbol === 'transformer' && (
          <g>
            <path d="M 18,10 C 26,10 26,20 18,20 C 26,20 26,30 18,30 C 26,30 26,40 18,40" fill="none" className="stroke-red-600" strokeWidth="2" />
            <line x1="30" y1="10" x2="30" y2="40" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2" />
            <line x1="34" y1="10" x2="34" y2="40" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2" />
            <path d="M 46,12 C 38,12 38,24 46,24 C 38,24 38,36 46,36" fill="none" className="stroke-sky-600" strokeWidth="2" />
          </g>
        )}
        {(symbol === 'regulator' || symbol === 'buzzer' || symbol === 'ldr' || symbol === 'thermistor' || symbol === 'probe' || symbol === 'ground') && (
          <g>
            <rect x="14" y="12" width="36" height="24" rx="4" fill="none" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2.2" />
            <text x="32" y="28" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[9px] font-bold font-mono">
              {symbol === 'regulator'
                ? '78xx'
                : symbol === 'ldr'
                  ? 'LDR'
                  : symbol === 'thermistor'
                    ? 'NTC'
                    : symbol === 'buzzer'
                      ? 'BZ'
                      : symbol === 'probe'
                        ? 'PRB'
                        : 'GND'}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};

/**
 * Crisp miniature schematic illustration for Category Overview & Homepage cards
 */
export const CircuitPreviewGraphic: React.FC<{ kind: string }> = ({ kind }) => {
  return (
    <div className="w-full h-32 rounded-xl border border-slate-300/60 dark:border-white/10 bg-slate-100/75 dark:bg-[#060c1a]/75 flex items-center justify-center overflow-hidden shadow-inner">
      <svg viewBox="0 0 240 104" className="w-full h-full max-w-[240px]" aria-hidden="true">
        {kind === 'led-config' && (
          <g>
            <path d="M 38,78 L 38,26 L 86,26 M 136,26 L 196,26 L 196,78 L 38,78" fill="none" className="stroke-slate-500 dark:stroke-slate-400" strokeWidth="2" />
            <line x1="28" y1="48" x2="48" y2="48" className="stroke-red-600" strokeWidth="2.8" />
            <line x1="33" y1="56" x2="43" y2="56" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.2" />
            <polyline points="86,26 92,18 100,34 108,18 116,34 124,18 130,34 136,26" fill="none" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2.2" />
            <circle cx="196" cy="52" r="14" className="fill-emerald-500/20" />
            <polygon points="187,44 205,44 196,60" className="fill-emerald-500 stroke-emerald-600" strokeWidth="1.8" />
            <line x1="187" y1="60" x2="205" y2="60" className="stroke-emerald-600" strokeWidth="2" />
          </g>
        )}
        {kind === 'wheatstone' && (
          <g>
            <polygon points="120,14 180,52 120,90 60,52" fill="none" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2" />
            <line x1="60" y1="52" x2="180" y2="52" className="stroke-amber-600 dark:stroke-amber-400" strokeWidth="2" strokeDasharray="4 3" />
            <circle cx="120" cy="14" r="3.5" className="fill-red-600" />
            <circle cx="120" cy="90" r="3.5" className="fill-slate-700 dark:fill-slate-300" />
            <circle cx="60" cy="52" r="3.5" className="fill-sky-600" />
            <circle cx="180" cy="52" r="3.5" className="fill-sky-600" />
            <circle cx="120" cy="52" r="9" className="fill-white dark:fill-slate-900 stroke-emerald-600" strokeWidth="2" />
            <text x="120" y="55" textAnchor="middle" className="fill-emerald-600 text-[8px] font-bold">LED</text>
          </g>
        )}
        {(kind === 'clipper' || kind === 'clamper' || kind === 'multiplier' || kind === 'power-supply') && (
          <g>
            <line x1="20" y1="56" x2="220" y2="56" className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" strokeDasharray="3 3" />
            <path
              d="M 24,56 Q 48,16 72,56 T 120,56 T 168,56 T 216,56"
              fill="none"
              className="stroke-sky-500/60"
              strokeWidth="2"
            />
            {kind === 'clipper' && (
              <path
                d="M 24,56 L 34,36 L 62,36 L 72,56 Q 96,96 120,56 L 130,36 L 158,36 L 168,56 Q 192,96 216,56"
                fill="none"
                className="stroke-amber-600 dark:stroke-amber-400"
                strokeWidth="2.4"
              />
            )}
            {kind === 'clamper' && (
              <path
                d="M 24,36 Q 48,4 72,36 T 120,36 T 168,36 T 216,36"
                fill="none"
                className="stroke-emerald-600 dark:stroke-emerald-400"
                strokeWidth="2.4"
              />
            )}
            {kind === 'multiplier' && (
              <path
                d="M 24,26 L 72,32 L 76,24 L 124,30 L 128,22 L 176,28 L 180,22 L 216,26"
                fill="none"
                className="stroke-emerald-600 dark:stroke-emerald-400"
                strokeWidth="2.4"
              />
            )}
            {kind === 'power-supply' && (
              <line x1="24" y1="26" x2="216" y2="26" className="stroke-emerald-600 dark:stroke-emerald-400" strokeWidth="2.8" />
            )}
          </g>
        )}
        {kind === 'zener' && (
          <g>
            <path d="M 30,30 L 170,30 L 170,78 L 30,78" fill="none" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="2" />
            <line x1="120" y1="30" x2="120" y2="78" className="stroke-sky-600 dark:stroke-sky-400" strokeWidth="2" />
            <polygon points="112,62 128,62 120,46" className="fill-sky-500/20 stroke-sky-600 dark:stroke-sky-400" strokeWidth="2" />
            <polyline points="110,44 114,46 126,46 130,48" fill="none" className="stroke-sky-600 dark:stroke-sky-400" strokeWidth="2" />
            <rect x="52" y="24" width="34" height="12" rx="2" className="fill-white dark:fill-slate-900 stroke-slate-700 dark:stroke-slate-300" strokeWidth="1.8" />
            <text x="195" y="56" textAnchor="middle" className="fill-emerald-600 dark:fill-emerald-400 text-[10px] font-mono font-semibold">5.1V</text>
          </g>
        )}
        {(kind === 'logic-gates' || kind === 'universal') && (
          <g>
            <line x1="40" y1="36" x2="88" y2="36" className="stroke-sky-600" strokeWidth="2.2" />
            <line x1="40" y1="68" x2="88" y2="68" className="stroke-slate-500" strokeWidth="2.2" />
            <path d="M 88,24 L 122,24 A 28,28 0 0,1 122,80 L 88,80 Z" className="fill-white dark:fill-slate-900 stroke-slate-800 dark:stroke-slate-200" strokeWidth="2.4" />
            {kind === 'universal' && (
              <circle cx="156" cy="52" r="5" className="fill-white dark:fill-slate-900 stroke-slate-800 dark:stroke-slate-200" strokeWidth="2.2" />
            )}
            <line x1={kind === 'universal' ? 161 : 150} y1="52" x2="198" y2="52" className="stroke-emerald-600" strokeWidth="2.4" />
            <circle cx="204" cy="52" r="7" className="fill-emerald-500" />
          </g>
        )}
        {kind === 'transistor-gates' && (
          <g>
            <circle cx="120" cy="52" r="22" className="fill-emerald-500/10 stroke-emerald-600 dark:stroke-emerald-400" strokeWidth="2" />
            <line x1="52" y1="52" x2="112" y2="52" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.2" />
            <line x1="112" y1="38" x2="112" y2="66" className="stroke-slate-900 dark:stroke-slate-100" strokeWidth="2.8" />
            <line x1="112" y1="45" x2="132" y2="32" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2.2" />
            <line x1="132" y1="32" x2="132" y2="14" className="stroke-red-600" strokeWidth="2.2" />
            <line x1="112" y1="59" x2="132" y2="72" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2.2" />
            <line x1="132" y1="72" x2="132" y2="90" className="stroke-slate-600" strokeWidth="2.2" />
          </g>
        )}
        {kind === 'kmap' && (
          <g transform="translate(56, 16)">
            {[0, 1, 2, 3].map((c) =>
              [0, 1].map((r) => (
                <rect
                  key={`${r}-${c}`}
                  x={c * 32}
                  y={r * 34}
                  width="32"
                  height="34"
                  className={
                    (c === 1 || c === 2) && r === 0
                      ? 'fill-sky-500/20 stroke-sky-600 dark:stroke-sky-400'
                      : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700'
                  }
                  strokeWidth="1.5"
                />
              ))
            )}
            <rect x="35" y="4" width="58" height="26" rx="6" fill="none" className="stroke-sky-600 dark:stroke-sky-400" strokeWidth="2" />
            <text x="48" y="21" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[12px] font-mono font-bold">1</text>
            <text x="80" y="21" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[12px] font-mono font-bold">1</text>
            <text x="16" y="21" textAnchor="middle" className="fill-slate-400 text-[11px] font-mono">0</text>
            <text x="112" y="21" textAnchor="middle" className="fill-slate-400 text-[11px] font-mono">0</text>
          </g>
        )}
        {kind === 'water-level' && (
          <g>
            <rect x="44" y="18" width="76" height="68" rx="4" fill="none" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.2" />
            <rect x="46" y="44" width="72" height="40" rx="2" className="fill-sky-500/30" />
            <line x1="68" y1="12" x2="68" y2="72" className="stroke-emerald-600" strokeWidth="2" />
            <line x1="86" y1="12" x2="86" y2="52" className="stroke-amber-500" strokeWidth="2" />
            <line x1="104" y1="12" x2="104" y2="30" className="stroke-red-500" strokeWidth="2" />
            <circle cx="164" cy="34" r="6" className="fill-slate-300 dark:fill-slate-700" />
            <circle cx="164" cy="54" r="6" className="fill-amber-500" />
            <circle cx="164" cy="74" r="6" className="fill-emerald-500" />
          </g>
        )}
        {kind === 'street-light' && (
          <g>
            <circle cx="62" cy="36" r="14" className="fill-amber-400/30 stroke-amber-500" strokeWidth="2" />
            <path d="M 134,84 L 134,26 L 176,26" fill="none" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="3" strokeLinecap="round" />
            <polygon points="164,34 188,34 198,84 154,84" className="fill-amber-400/20" />
            <rect x="166" y="24" width="20" height="8" rx="3" className="fill-amber-500" />
          </g>
        )}
        {kind === 'temp-monitor' && (
          <g>
            <rect x="64" y="20" width="14" height="54" rx="7" className="fill-white dark:fill-slate-900 stroke-slate-700 dark:stroke-slate-300" strokeWidth="2" />
            <circle cx="71" cy="74" r="11" className="fill-red-500" />
            <rect x="68" y="38" width="6" height="32" className="fill-red-500" />
            <path d="M 110,64 L 132,64 L 146,34 L 164,52 L 196,52" fill="none" className="stroke-sky-600 dark:stroke-sky-400" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
        {kind === 'passive-filters' && (
          <g>
            <line x1="24" y1="80" x2="216" y2="80" className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
            <path d="M 28,28 L 110,28 Q 134,28 152,52 L 210,82" fill="none" className="stroke-cyan-500" strokeWidth="2.6" />
            <line x1="130" y1="18" x2="130" y2="86" stroke="#f43f5e" strokeWidth="1.4" strokeDasharray="3 3" />
            <text x="136" y="30" className="fill-rose-500 text-[9px] font-mono font-bold">fc (-3 dB)</text>
          </g>
        )}
        {kind === 'bjt-amplifier' && (
          <g>
            <path d="M 22,52 Q 38,38 54,52 T 86,52" fill="none" className="stroke-sky-500" strokeWidth="2" />
            <polygon points="104,28 104,76 146,52" className="fill-emerald-500/15 stroke-emerald-600 dark:stroke-emerald-400" strokeWidth="2" />
            <text x="118" y="55" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-300 text-[9px] font-mono font-bold">Av</text>
            <path d="M 156,52 Q 172,90 188,52 T 220,52" fill="none" className="stroke-amber-500" strokeWidth="2.4" />
          </g>
        )}
        {kind === 'digital-arith' && (
          <g>
            <rect x="64" y="20" width="112" height="64" rx="10" className="fill-cyan-500/10 stroke-cyan-600 dark:stroke-cyan-400" strokeWidth="2" />
            <line x1="30" y1="38" x2="64" y2="38" className="stroke-sky-500" strokeWidth="2.2" />
            <line x1="30" y1="66" x2="64" y2="66" className="stroke-sky-500" strokeWidth="2.2" />
            <line x1="176" y1="38" x2="210" y2="38" className="stroke-emerald-500" strokeWidth="2.2" />
            <line x1="176" y1="66" x2="210" y2="66" className="stroke-amber-500" strokeWidth="2.2" />
            <text x="120" y="48" textAnchor="middle" className="fill-slate-900 dark:fill-white text-[11px] font-mono font-bold">Σ / ALU</text>
            <text x="120" y="64" textAnchor="middle" className="fill-cyan-700 dark:fill-cyan-300 text-[9px] font-mono">1011 + 0101</text>
          </g>
        )}
        {kind === 'exam-hall' && (
          <g>
            {/* Dark 7-segment display bezel */}
            <rect x="26" y="18" width="66" height="44" rx="7" fill="#070d1a" stroke="#38bdf8" strokeWidth="1.8" />
            <text x="59" y="47" textAnchor="middle" fill="#38bdf8" fontFamily="monospace" fontSize="20" fontWeight="800">12</text>
            <text x="59" y="75" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[8.5px] font-mono font-bold">OCCUPIED</text>

            {/* FSM Center Chip */}
            <rect x="103" y="26" width="38" height="28" rx="5" className="fill-amber-500/15 stroke-amber-500" strokeWidth="1.8" />
            <text x="122" y="43" textAnchor="middle" className="fill-amber-700 dark:fill-amber-300 text-[8.5px] font-mono font-bold">FSM</text>
            <line x1="92" y1="40" x2="103" y2="40" stroke="#38bdf8" strokeWidth="1.8" />
            <line x1="141" y1="40" x2="152" y2="40" stroke="#22c55e" strokeWidth="1.8" />

            {/* Available seats bezel */}
            <rect x="152" y="18" width="66" height="44" rx="7" fill="#070d1a" stroke="#22c55e" strokeWidth="1.8" />
            <text x="185" y="47" textAnchor="middle" fill="#4ade80" fontFamily="monospace" fontSize="20" fontWeight="800">18</text>
            <text x="185" y="75" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[8.5px] font-mono font-bold">AVAILABLE</text>

            {/* Status LED dots */}
            <circle cx="112" cy="74" r="4" fill="#22c55e" />
            <circle cx="122" cy="74" r="4" fill="#f59e0b" />
            <circle cx="132" cy="74" r="4" fill="#ef4444" />
          </g>
        )}
        {kind === 'audio-eq' && (
          <g>
            {/* 3 LED Equalizer Columns (Bass Cyan, Mid Emerald, Treble Amber — 3 of 6 lit) */}
            {[
              { x: 42, color: '#38bdf8', off: '#1e293b', label: 'BASS' },
              { x: 84, color: '#34d399', off: '#1e293b', label: 'MID' },
              { x: 126, color: '#fbbf24', off: '#1e293b', label: 'TREB' },
            ].map((col) => (
              <g key={col.label}>
                {[0, 1, 2, 3, 4, 5].map((row) => (
                  <rect
                    key={row}
                    x={col.x - 10}
                    y={66 - row * 9}
                    width="20"
                    height="6"
                    rx="2"
                    fill={row < 3 ? col.color : col.off}
                    opacity={row < 3 ? 0.95 : 0.45}
                  />
                ))}
                <text
                  x={col.x}
                  y="86"
                  textAnchor="middle"
                  className="fill-slate-600 dark:fill-slate-400 text-[8px] font-mono font-bold"
                >
                  {col.label}
                </text>
              </g>
            ))}

            {/* Animated EQ Curve */}
            <path
              d="M 28,50 C 48,30 72,56 96,42 C 118,28 134,34 150,46"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2.2"
              strokeLinecap="round"
            />

            {/* Mini 8 Ohm Speaker Cone */}
            <g transform="translate(192, 48)">
              <circle cx="0" cy="0" r="24" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.8" />
              <circle cx="0" cy="0" r="15" fill="#1e293b" stroke="#475569" strokeWidth="1.2" />
              <circle cx="0" cy="0" r="6" fill="#38bdf8" />
              <text x="0" y="38" textAnchor="middle" className="fill-cyan-700 dark:fill-cyan-300 text-[8px] font-mono font-bold">
                8 Ω SPK
              </text>
            </g>
          </g>
        )}
      </svg>
    </div>
  );
};
