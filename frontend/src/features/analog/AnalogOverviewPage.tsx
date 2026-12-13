import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Activity, ArrowUpRight, Flame, Hammer, Zap } from 'lucide-react';
import { CategoryMeta } from '../../data/catalog';
import { CircuitDefinition, DifficultyLevel } from '../../core/models/circuit';
import { getResistorColorCode } from '../../utils/resistorColorCode';

interface AnalogOverviewPageProps {
  category: CategoryMeta;
  onNavigate: (route: string) => void;
}

const EASE_PREMIUM = [0.22, 1, 0.36, 1] as const;

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.12 as const },
  transition: { duration: 0.36, delay: Math.min(delay, 0.18), ease: EASE_PREMIUM },
});

const LAB_SIGNATURES: Record<
  string,
  { formula: string; focus: string; note?: string }
> = {
  'led-resistor-calculator': {
    formula: 'I = (Vs − Vf) / R',
    focus: 'Series & parallel DC networks · LED overcurrent burst',
  },
  'wheatstone-bridge': {
    formula: 'R1 / R2 = R3 / R4',
    focus: 'Null balance detection · Anti-parallel directional LEDs',
  },
  'clipper-circuits': {
    formula: 'Vclip = ±Vbias ± 0.7 V',
    focus: 'Series, shunt, +ve/−ve biased & dual diode limiters',
  },
  'clamper-circuits': {
    formula: 'Vout = Vin ± (Vp ± Vbias − Vf)',
    focus: 'Shunt positive/negative & ±biased DC level restorers',
  },
  'voltage-multiplier': {
    formula: 'Vout ≈ N · Vp − N · Vf',
    focus: 'Cockcroft–Walton 2× & 3× charge-pump ladder',
  },
  'zener-regulator': {
    formula: 'Iz = Is − IL · Pz ≤ 500 mW',
    focus: 'Reverse breakdown shunt clamp · Line regulation graph',
  },
  'dc-power-supply': {
    formula: '230 V AC → 5.0 V DC',
    focus: '5-stage transformer, bridge, filter & LM78xx regulator',
    note: 'Virtual mains model · Regulator IC burst physics',
  },
  'passive-filters': {
    formula: 'fc = 1/(2πRC) · f₀ = 1/(2π√LC)',
    focus: 'LPF, HPF, BPF & Band-Stop across RC, RL & RLC · Live Bode plot',
  },
  'bjt-amplifier': {
    formula: 'Av ≈ −RC / re′ · V_CEQ ≈ Vcc/2',
    focus: 'Common-Emitter voltage-divider bias · DC load line & clipping scope',
  },
  'bjt-street-light': {
    formula: 'V_B = Vcc·R_LDR/(R_pot+R_LDR)',
    focus: 'NPN Cutoff ↔ Saturation switching · Automatic night street light',
  },
};

const LEARNING_ARCS = [
  {
    phase: 'Phase I',
    title: 'DC & Wave Shaping',
    summary: 'Master Ohm’s law, bridge null balance, diode clippers, and DC-restoring clampers.',
    routes: [
      { num: '01', label: 'LED & Resistor Configurations', route: '/analog/led-resistor-calculator' },
      { num: '02', label: 'Wheatstone Bridge', route: '/analog/wheatstone-bridge' },
      { num: '03', label: 'Clipper Circuits', route: '/analog/clipper-circuits' },
      { num: '04', label: 'Clamper Circuits', route: '/analog/clamper-circuits' },
    ],
  },
  {
    phase: 'Phase II',
    title: 'Power & Regulation',
    summary: 'Step up AC peaks and stabilize fluctuating rails from Zener references to full linear supplies.',
    routes: [
      { num: '05', label: 'Voltage Multipliers', route: '/analog/voltage-multiplier' },
      { num: '06', label: 'Zener Diode Voltage Regulator', route: '/analog/zener-regulator' },
      { num: '07', label: 'AC-to-DC Regulated Power Supply', route: '/analog/dc-power-supply' },
    ],
  },
  {
    phase: 'Phase III',
    title: 'Filters & BJT Circuits',
    summary: 'Separate frequencies with RC/RL/RLC filters, bias linear BJT amplifiers, and build automatic transistor switches.',
    routes: [
      { num: '08', label: 'Passive Filters (RC, RL & RLC)', route: '/analog/passive-filters' },
      { num: '09', label: 'BJT Amplifier with Biasing', route: '/analog/bjt-amplifier' },
      { num: '10', label: 'BJT Switching: Automatic Street Light', route: '/analog/bjt-street-light' },
    ],
  },
];

const WORKBENCH_PILLARS = [
  {
    icon: Activity,
    title: 'Multi-Stage Oscilloscope',
    summary: 'Overlay AC inputs, clipped peaks, clamped baselines, and rectified ripple traces in real time.',
  },
  {
    icon: Flame,
    title: 'Safe Overvoltage Bursts',
    summary: 'Drive LEDs, Zener diodes, or LM78xx regulator ICs past safe ratings—then replace components in one click.',
  },
  {
    icon: Zap,
    title: 'Dual Current Polarity',
    summary: 'Switch seamlessly between physical electron drift (− → +) and conventional current (+ → −).',
  },
];

const DIFFICULTY_FILTERS: Array<'All' | DifficultyLevel> = [
  'All',
  'Beginner',
  'Foundational',
  'Intermediate',
];

/**
 * Reusable realistic axial resistor SVG fragment for Analog Overview Plates
 */
const MiniPhysicalResistor: React.FC<{
  x: number;
  y: number;
  ohms: number;
  rotation?: number;
  scale?: number;
}> = ({ x, y, ohms, rotation = 0, scale = 1 }) => {
  const [b1, b2, b3, b4] = getResistorColorCode(ohms).bands;
  const body =
    'M -22,-7.5 C -22,-9.5 -14,-9.5 -11,-7.5 L 11,-7.5 C 14,-9.5 22,-9.5 22,-7.5 L 22,7.5 C 22,9.5 14,9.5 11,7.5 L -11,7.5 C -14,9.5 -22,9.5 -22,7.5 Z';
  return (
    <g transform={`translate(${x}, ${y}) rotate(${rotation}) scale(${scale})`}>
      <line x1="-32" y1="0" x2="-21" y2="0" stroke="#94a3b8" strokeWidth="2.8" strokeLinecap="round" />
      <line x1="21" y1="0" x2="32" y2="0" stroke="#94a3b8" strokeWidth="2.8" strokeLinecap="round" />
      <path d={body} fill="#e6c794" stroke="#8c6d43" strokeWidth="1.2" />
      <rect x="-17.5" y="-8.5" width="4.4" height="17" rx="0.6" fill={b1.hex} />
      <rect x="-9.2" y="-7.4" width="4.1" height="14.8" rx="0.5" fill={b2.hex} />
      <rect x="-1.2" y="-7.4" width="4.1" height="14.8" rx="0.5" fill={b3.hex} />
      <rect x="12.2" y="-8.5" width="4.4" height="17" rx="0.6" fill={b4.hex} />
      <rect x="-19" y="-5.6" width="38" height="2.8" rx="1.4" fill="#ffffff" opacity="0.34" />
      <path d={body} fill="none" stroke="#8c6d43" strokeWidth="1.15" />
    </g>
  );
};

const MiniPhysicalLed: React.FC<{
  x: number;
  y: number;
  rotation?: number;
  scale?: number;
  lit?: boolean;
  color?: 'emerald' | 'amber';
}> = ({ x, y, rotation = 0, scale = 1, lit = true, color = 'emerald' }) => {
  const fill = color === 'amber' ? '#f59e0b' : '#22c55e';
  const rim = color === 'amber' ? '#92400e' : '#166534';
  const glow = color === 'amber' ? '#fbbf24' : '#34d399';
  return (
    <g transform={`translate(${x}, ${y}) rotate(${rotation}) scale(${scale})`}>
      {lit && <circle cx="0" cy="0" r="22" fill={glow} opacity="0.28" />}
      <line x1="-22" y1="0" x2="-12" y2="0" stroke="#94a3b8" strokeWidth="2.6" strokeLinecap="round" />
      <line x1="11" y1="0" x2="22" y2="0" stroke="#94a3b8" strokeWidth="2.6" strokeLinecap="round" />
      <path
        d="M -2,-10 C -10,-10 -14,-5.5 -14,0 C -14,5.5 -10,10 -2,10 L 9,10 L 9,-10 Z"
        fill={fill}
        fillOpacity={lit ? 0.94 : 0.65}
        stroke={rim}
        strokeWidth="1.3"
      />
      <rect x="8.5" y="-12" width="3.8" height="24" rx="1.2" fill={rim} />
      {lit && <circle cx="-2" cy="0" r="4.5" fill="#dcfce7" opacity="0.88" />}
      <path d="M -10,-2.8 C -9,-6.8 -4.5,-7.6 3,-7.4" fill="none" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" opacity="0.82" />
    </g>
  );
};

const MiniPhysicalBattery: React.FC<{ x: number; y: number; voltage: string; scale?: number }> = ({
  x,
  y,
  voltage,
  scale = 1,
}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    <rect x="-5.5" y="-23.5" width="11" height="3.8" rx="1" fill="#cbd5e1" stroke="#64748b" strokeWidth="0.9" />
    <rect x="-15" y="-20" width="30" height="40" rx="4" fill="#0f172a" stroke="#334155" strokeWidth="1.2" />
    <path
      d="M -14.4,-16 C -14.4,-18 -13,-19.4 -11,-19.4 L 11,-19.4 C 13,-19.4 14.4,-18 14.4,-16 L 14.4,-7 L -14.4,-7 Z"
      fill="#d97706"
    />
    <rect x="-11.5" y="-18" width="4" height="9.5" rx="0.8" fill="#fbbf24" opacity="0.45" />
    <text x="0" y="-10.5" textAnchor="middle" className="fill-white text-[8.5px] font-bold font-mono">+</text>
    <text x="0" y="6.5" textAnchor="middle" className="fill-amber-300 text-[8px] font-bold font-mono">{voltage}</text>
    <text x="0" y="17" textAnchor="middle" className="fill-slate-400 text-[8.5px] font-bold font-mono">−</text>
  </g>
);

const AnalogLabPlate: React.FC<{ kind: string }> = ({ kind }) => {
  return (
    <div className="relative w-full h-44 rounded-xl border border-slate-300/60 dark:border-white/10 bg-slate-100/75 dark:bg-[#060c1a]/75 overflow-hidden flex items-center justify-center shadow-inner">
      {/* Precision blueprint dot grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(#94a3b8_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:18px_18px] opacity-45 dark:opacity-70"
      />

      <svg
        viewBox="0 0 320 132"
        className="relative w-full h-full max-w-[320px] transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        aria-hidden="true"
      >
        {kind === 'led-config' && (
          <g>
            {/* Copper circuit loop */}
            <path
              d="M 60,44 L 60,30 L 256,30 L 256,104 L 60,104 L 60,88"
              fill="none"
              className="stroke-slate-400 dark:stroke-slate-600"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Realistic 9V Battery */}
            <MiniPhysicalBattery x={60} y={67} voltage="9V" scale={1.02} />
            {/* Realistic 330 Ω Resistor (Orange · Orange · Brown · Gold) */}
            <MiniPhysicalResistor x={158} y={30} ohms={330} scale={1.05} />
            <text x="158" y="14" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[9px] font-mono font-semibold">
              330 Ω · Org-Org-Brn-Gold
            </text>
            {/* Realistic 5mm Glowing Emerald LED */}
            <MiniPhysicalLed x={256} y={67} rotation={90} scale={1.05} lit color="emerald" />
            {/* Current dots */}
            <circle cx="105" cy="30" r="2.8" className="fill-sky-500" />
            <circle cx="212" cy="30" r="2.8" className="fill-sky-500" />
            <circle cx="158" cy="104" r="2.8" className="fill-sky-500" />
          </g>
        )}

        {kind === 'wheatstone' && (
          <g>
            {/* Bridge diamond wires */}
            <polygon
              points="160,14 252,66 160,118 68,66"
              fill="none"
              className="stroke-slate-400 dark:stroke-slate-600"
              strokeWidth="2"
            />
            {/* Center balance branch */}
            <line
              x1="68"
              y1="66"
              x2="252"
              y2="66"
              className="stroke-sky-600 dark:stroke-sky-400"
              strokeWidth="1.8"
              strokeDasharray="4 4"
            />
            {/* Four Realistic 1 kΩ Color-Coded Axial Resistors (Brown-Black-Red-Gold) */}
            <MiniPhysicalResistor x={114} y={40} ohms={1000} rotation={-30} scale={0.72} />
            <MiniPhysicalResistor x={206} y={40} ohms={1000} rotation={30} scale={0.72} />
            <MiniPhysicalResistor x={114} y={92} ohms={1000} rotation={30} scale={0.72} />
            <MiniPhysicalResistor x={206} y={92} ohms={1000} rotation={-30} scale={0.72} />
            {/* Node dots */}
            <circle cx="160" cy="14" r="3.6" className="fill-red-500" />
            <circle cx="160" cy="118" r="3.6" className="fill-slate-600 dark:fill-slate-400" />
            <circle cx="68" cy="66" r="4" className="fill-sky-600 dark:fill-sky-400" />
            <circle cx="252" cy="66" r="4" className="fill-sky-600 dark:fill-sky-400" />
            {/* Center 5mm indicator LED */}
            <MiniPhysicalLed x={160} y={66} rotation={0} scale={0.78} lit={false} color="emerald" />
            <text x="52" y="70" textAnchor="end" className="fill-sky-700 dark:fill-sky-400 text-[9.5px] font-mono font-semibold">VA</text>
            <text x="268" y="70" className="fill-sky-700 dark:fill-sky-400 text-[9.5px] font-mono font-semibold">VB</text>
          </g>
        )}

        {kind === 'clipper' && (
          <g>
            {/* Axis */}
            <line x1="26" y1="68" x2="294" y2="68" className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" strokeDasharray="3 3" />
            {/* Clip limit reference line */}
            <line x1="26" y1="42" x2="294" y2="42" className="stroke-amber-500/45" strokeWidth="1.2" strokeDasharray="4 3" />
            {/* Input sine */}
            <path
              d="M 32,68 Q 64,12 96,68 T 160,68 T 224,68 T 288,68"
              fill="none"
              className="stroke-sky-500/55"
              strokeWidth="2"
            />
            {/* Clipped output */}
            <path
              d="M 32,68 L 46,42 L 82,42 L 96,68 Q 128,124 160,68 L 174,42 L 210,42 L 224,68 Q 256,124 288,68"
              fill="none"
              className="stroke-amber-600 dark:stroke-amber-400"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <text x="288" y="35" textAnchor="end" className="fill-amber-600 dark:fill-amber-400 text-[9px] font-mono font-semibold">
              +Vclip
            </text>
            <text x="34" y="24" className="fill-sky-600 dark:fill-sky-400 text-[9px] font-mono">
              Vin (AC)
            </text>
          </g>
        )}

        {kind === 'clamper' && (
          <g>
            {/* 0V axis */}
            <line x1="26" y1="88" x2="294" y2="88" className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" strokeDasharray="3 3" />
            {/* Shifted DC baseline */}
            <line x1="26" y1="52" x2="294" y2="52" className="stroke-emerald-500/45" strokeWidth="1.2" strokeDasharray="4 3" />
            {/* Original Vin sine centered at y=88 */}
            <path
              d="M 32,88 Q 64,52 96,88 T 160,88 T 224,88 T 288,88"
              fill="none"
              className="stroke-sky-500/55"
              strokeWidth="2"
            />
            {/* Positively clamped sine centered at y=52 (trough locked at y=88) */}
            <path
              d="M 32,52 Q 64,16 96,52 T 160,52 T 224,52 T 288,52"
              fill="none"
              className="stroke-emerald-600 dark:stroke-emerald-400"
              strokeWidth="2.6"
            />
            <text x="288" y="45" textAnchor="end" className="fill-emerald-600 dark:fill-emerald-400 text-[9px] font-mono font-semibold">
              +DC Shift (V_C)
            </text>
            <text x="34" y="114" className="fill-sky-600 dark:fill-sky-400 text-[9px] font-mono">
              Vin (AC)
            </text>
          </g>
        )}

        {kind === 'multiplier' && (
          <g>
            <line x1="26" y1="92" x2="294" y2="92" className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" strokeDasharray="3 3" />
            {/* Input AC peak */}
            <path
              d="M 32,92 Q 64,58 96,92 T 160,92 T 224,92 T 288,92"
              fill="none"
              className="stroke-sky-500/55"
              strokeWidth="2"
            />
            {/* 2x stepped DC */}
            <path
              d="M 32,56 L 96,62 L 102,54 L 166,60 L 172,52 L 236,58 L 242,52 L 288,56"
              fill="none"
              className="stroke-sky-600 dark:stroke-sky-400"
              strokeWidth="2"
              strokeDasharray="5 3"
            />
            {/* 3x stepped DC */}
            <path
              d="M 32,26 L 96,33 L 102,24 L 166,31 L 172,22 L 236,29 L 242,22 L 288,26"
              fill="none"
              className="stroke-emerald-600 dark:stroke-emerald-400"
              strokeWidth="2.6"
            />
            <text x="288" y="18" textAnchor="end" className="fill-emerald-600 dark:fill-emerald-400 text-[9.5px] font-mono font-semibold">
              3× Vp DC
            </text>
            <text x="288" y="48" textAnchor="end" className="fill-sky-600 dark:fill-sky-400 text-[9px] font-mono">
              2× Vp
            </text>
          </g>
        )}

        {kind === 'zener' && (
          <g>
            {/* Rails */}
            <path d="M 52,44 L 52,32 L 254,32 L 254,100 L 52,100 L 52,88" fill="none" className="stroke-slate-400 dark:stroke-slate-600" strokeWidth="2" />
            {/* Realistic 12V Battery */}
            <MiniPhysicalBattery x={52} y={66} voltage="12V" scale={0.92} />
            {/* Realistic 220 Ω Series Resistor (Red · Red · Brown · Gold) */}
            <MiniPhysicalResistor x={126} y={32} ohms={220} scale={0.92} />
            <text x="126" y="16" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[8.5px] font-mono">220 Ω</text>
            {/* Reverse-biased Zener shunt */}
            <line x1="190" y1="32" x2="190" y2="100" className="stroke-sky-600 dark:stroke-sky-400" strokeWidth="2.2" />
            <polygon
              points="180,76 200,76 190,56"
              className="fill-sky-500/20 stroke-sky-600 dark:stroke-sky-400"
              strokeWidth="2.2"
            />
            <polyline
              points="177,52 182,56 198,56 203,60"
              fill="none"
              className="stroke-sky-600 dark:stroke-sky-400"
              strokeWidth="2.2"
            />
            {/* Realistic 500 Ω Load Resistor (Green · Black · Brown · Gold) */}
            <MiniPhysicalResistor x={254} y={66} ohms={500} rotation={90} scale={0.85} />
            <text x="292" y="70" textAnchor="middle" className="fill-emerald-600 dark:fill-emerald-400 text-[10px] font-mono font-bold">
              5.1V
            </text>
          </g>
        )}

        {kind === 'power-supply' && (
          <g>
            {/* Stage progression line */}
            <line x1="28" y1="66" x2="292" y2="66" className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.6" />
            {/* Stage 1: AC Sine */}
            <rect x="24" y="42" width="54" height="48" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" />
            <path d="M 33,66 Q 42,48 51,66 T 69,66" fill="none" className="stroke-red-500" strokeWidth="2" />
            <text x="51" y="106" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[8.5px] font-mono">AC 230V</text>

            {/* Stage 2: Rectified */}
            <rect x="96" y="42" width="54" height="48" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" />
            <path d="M 105,74 Q 114,48 123,74 Q 132,48 141,74" fill="none" className="stroke-amber-500" strokeWidth="2" />
            <text x="123" y="106" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[8.5px] font-mono">Bridge</text>

            {/* Stage 3: Filtered */}
            <rect x="168" y="42" width="54" height="48" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" />
            <path d="M 176,58 L 191,63 L 195,57 L 210,62 L 214,57" fill="none" className="stroke-sky-500" strokeWidth="2" />
            <text x="195" y="106" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[8.5px] font-mono">Filter</text>

            {/* Stage 4: Regulated 5V DC with real glowing 5mm indicator LED */}
            <rect x="240" y="42" width="56" height="48" rx="8" className="fill-emerald-500/10 stroke-emerald-600 dark:stroke-emerald-400" strokeWidth="1.8" />
            <MiniPhysicalLed x={268} y={62} rotation={0} scale={0.62} lit color="emerald" />
            <text x="268" y="83" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[8.5px] font-mono font-bold">5.0V DC</text>
            <text x="268" y="106" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[8.5px] font-mono">LM7805</text>
          </g>
        )}

        {kind === 'passive-filters' && (
          <g>
            {/* Bode axis & -3dB reference */}
            <line x1="34" y1="104" x2="290" y2="104" className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
            <line x1="34" y1="42" x2="290" y2="42" className="stroke-rose-500/45" strokeWidth="1.2" strokeDasharray="4 3" />
            {/* Low-pass curve */}
            <path d="M 36,34 L 132,34 Q 168,34 196,62 L 284,104" fill="none" className="stroke-cyan-500" strokeWidth="2.6" />
            {/* Band-pass resonant curve */}
            <path d="M 44,102 Q 124,96 156,34 Q 188,96 272,102" fill="none" className="stroke-amber-500" strokeWidth="2" strokeDasharray="5 3" />
            <line x1="156" y1="20" x2="156" y2="108" stroke="#f43f5e" strokeWidth="1.4" strokeDasharray="3 3" />
            <text x="164" y="28" className="fill-rose-500 text-[9px] font-mono font-bold">fc / f₀ (-3 dB)</text>
            <text x="38" y="26" className="fill-cyan-600 dark:fill-cyan-400 text-[9px] font-mono">RC · RL · RLC</text>
          </g>
        )}

        {kind === 'bjt-amplifier' && (
          <g>
            {/* Small AC Input */}
            <path d="M 22,66 Q 36,52 50,66 T 78,66" fill="none" className="stroke-sky-500" strokeWidth="2" />
            <text x="50" y="96" textAnchor="middle" className="fill-sky-600 dark:fill-sky-400 text-[8.5px] font-mono">40 mV in</text>
            {/* NPN Transistor Circle */}
            <circle cx="154" cy="66" r="26" className="fill-emerald-500/10 stroke-emerald-600 dark:stroke-emerald-400" strokeWidth="2" />
            <line x1="94" y1="66" x2="144" y2="66" className="stroke-slate-600 dark:stroke-slate-300" strokeWidth="2" />
            <line x1="144" y1="50" x2="144" y2="82" className="stroke-slate-900 dark:stroke-white" strokeWidth="3" />
            <line x1="144" y1="58" x2="168" y2="44" className="stroke-slate-700 dark:stroke-slate-200" strokeWidth="2" />
            <line x1="144" y1="74" x2="168" y2="88" className="stroke-slate-700 dark:stroke-slate-200" strokeWidth="2" />
            <text x="154" y="108" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-300 text-[9px] font-mono font-bold">Q-Point · CE</text>
            {/* Large Inverted AC Output */}
            <path d="M 196,66 Q 220,114 244,66 T 292,66" fill="none" className="stroke-amber-500" strokeWidth="2.6" />
            <text x="244" y="28" textAnchor="middle" className="fill-amber-600 dark:fill-amber-400 text-[9px] font-mono font-bold">180° Amplified</text>
          </g>
        )}

        {kind === 'street-light' && (
          <g>
            {/* Night Sky backdrop on right */}
            <rect x="190" y="18" width="106" height="96" rx="10" fill="#0f172a" stroke="#334155" strokeWidth="1.4" />
            <circle cx="212" cy="36" r="7" fill="#e2e8f0" />
            <path d="M 222,106 L 222,42 L 266,42" fill="none" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="256" y="40" width="18" height="7" rx="3" fill="#fbbf24" />
            <polygon points="258,47 272,47 288,106 242,106" fill="#fbbf24" opacity="0.28" />
            {/* LDR + BJT schematic fragment on left */}
            <circle cx="64" cy="66" r="18" className="fill-amber-500/15 stroke-amber-500" strokeWidth="1.8" />
            <text x="64" y="70" textAnchor="middle" className="fill-amber-600 dark:fill-amber-300 text-[9.5px] font-mono font-bold">LDR</text>
            <line x1="82" y1="66" x2="122" y2="66" className="stroke-emerald-500" strokeWidth="2.2" />
            <circle cx="144" cy="66" r="18" className="fill-emerald-500/15 stroke-emerald-500" strokeWidth="1.8" />
            <text x="144" y="70" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-300 text-[9.5px] font-mono font-bold">BJT</text>
            <line x1="162" y1="66" x2="190" y2="66" className="stroke-amber-500" strokeWidth="2.2" />
          </g>
        )}
      </svg>
    </div>
  );
};

export const AnalogOverviewPage: React.FC<AnalogOverviewPageProps> = ({
  category,
  onNavigate,
}) => {
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | DifficultyLevel>('All');

  const totalMinutes = useMemo(
    () => category.items.reduce((sum, item) => sum + item.estimatedMinutes, 0),
    [category.items]
  );

  const filteredItems: Array<{ item: CircuitDefinition; index: number }> = useMemo(() => {
    return category.items
      .map((item, idx) => ({ item, index: idx + 1 }))
      .filter(({ item }) => difficultyFilter === 'All' || item.difficulty === difficultyFilter);
  }, [category.items, difficultyFilter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 space-y-14 sm:space-y-20">
      {/* =====================================================================
       * FLOATING GLASS HERO PANEL — Subtle Sine-Wave Backdrop & Clean Controls
       * =================================================================== */}
      <section className="relative overflow-hidden rounded-3xl glass-panel px-6 py-9 sm:px-10 sm:py-12">
        {/* Soft emerald/cyan interior sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.16),transparent_70%)] dark:bg-[radial-gradient(circle,rgba(34,211,238,0.16),transparent_70%)] blur-2xl"
        />

        {/* Faint harmonic analog sine waves framing the glass header */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 360"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.09] dark:opacity-[0.16] text-emerald-600 dark:text-cyan-400"
        >
          <path
            d="M 0,180 C 150,70 300,290 450,180 C 600,70 750,290 900,180 C 1050,70 1125,240 1200,180"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M 0,210 C 180,120 320,300 500,210 C 680,120 820,300 1000,210 C 1090,165 1150,230 1200,200"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeDasharray="4 6"
          />
        </svg>

        <div className="relative">
          {/* Quiet Breadcrumb */}
          <motion.nav
            aria-label="Breadcrumb"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_PREMIUM }}
            className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400"
          >
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
              Analog Electronics
            </span>
          </motion.nav>

          {/* Editorial Title + Primary Action */}
          <div className="mt-7 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-2xl space-y-4">
              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.04, ease: EASE_PREMIUM }}
                className="text-xs font-semibold tracking-[0.16em] uppercase text-emerald-700 dark:text-emerald-300"
              >
                Continuous Signals Curriculum
              </motion.p>

              <motion.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.62, delay: 0.1, ease: EASE_PREMIUM }}
                className="text-4xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-[-0.04em] leading-[1.06] text-slate-950 dark:text-white [text-wrap:balance]"
              >
                Analog electronics,
                <span className="block bg-gradient-to-r from-emerald-600 via-cyan-600 to-sky-600 dark:from-emerald-300 dark:via-cyan-300 dark:to-sky-300 bg-clip-text text-transparent">
                  built from first principles.
                </span>
              </motion.h1>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.58, delay: 0.18, ease: EASE_PREMIUM }}
              className="flex flex-wrap items-center gap-3 shrink-0"
            >
              <a
                href="/analog/build-your-own"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/analog/build-your-own');
                }}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 text-sm font-bold hover:from-cyan-400 hover:to-emerald-400 transition-all hover:-translate-y-0.5 shadow-[0_10px_30px_-8px_rgba(34,211,238,0.55)] whitespace-nowrap shrink-0"
              >
                <Hammer className="w-4 h-4" />
                <span>Build with Electro-Ground</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </motion.div>
          </div>

          {/* Quiet Metric Strip + Interactive Filter Bar */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.28, ease: EASE_PREMIUM }}
            className="mt-10 pt-7 border-t border-slate-300/50 dark:border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-6"
          >
            {/* Unboxed Architectural Metrics */}
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm">
              <div className="flex items-baseline gap-2">
                <span className="font-mono font-bold text-lg tabular-nums text-cyan-700 dark:text-cyan-300">
                  {String(category.items.length).padStart(2, '0')}
                </span>
                <span className="text-xs text-slate-600 dark:text-slate-400">
                  Interactive Labs
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono font-bold text-lg tabular-nums text-emerald-700 dark:text-emerald-300">
                  {totalMinutes}m
                </span>
                <span className="text-xs text-slate-600 dark:text-slate-400">
                  Guided Study Time
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono font-bold text-lg tabular-nums text-slate-950 dark:text-white">
                  05
                </span>
                <span className="text-xs text-slate-600 dark:text-slate-400">
                  Stages per Circuit
                </span>
              </div>
            </div>

            {/* Frosted Difficulty Filter */}
            <div
              role="group"
              aria-label="Filter analog labs by difficulty"
              className="inline-flex items-center gap-1 p-1 rounded-xl glass-subpanel self-start md:self-auto"
            >
              {DIFFICULTY_FILTERS.map((level) => {
                const active = difficultyFilter === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setDifficultyFilter(level)}
                    aria-pressed={active}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-cyan-500/20 dark:bg-cyan-400/20 text-cyan-900 dark:text-cyan-200 border border-cyan-500/35 shadow-[0_0_14px_rgba(34,211,238,0.18)]'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white border border-transparent'
                    }`}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
          </motion.div>
        </div>
      </section>

      {/* =====================================================================
       * SECTION 1 — Curated 2-Column Analog Laboratory Glass Gallery
       * =================================================================== */}
      <section>
        {filteredItems.length === 0 ? (
          <div className="rounded-2xl glass-panel p-12 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              No analog labs match the “{difficultyFilter}” filter.
            </p>
            <button
              type="button"
              onClick={() => setDifficultyFilter('All')}
              className="text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:underline cursor-pointer"
            >
              Show all {category.items.length} analog labs
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            {filteredItems.map(({ item, index }, renderIdx) => {
              const sig = LAB_SIGNATURES[item.id];
              const numStr = String(index).padStart(2, '0');

              return (
                <motion.article
                  key={item.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.32,
                    delay: Math.min(renderIdx * 0.035, 0.22),
                    ease: EASE_PREMIUM,
                  }}
                  className="group hover-lift rounded-2xl glass-panel p-6 flex flex-col justify-between gap-6 hover:border-emerald-400/50 dark:hover:border-emerald-400/40 hover:shadow-[0_24px_56px_-22px_rgba(16,185,129,0.28)]"
                >
                  <a
                    href={item.route}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(item.route);
                    }}
                    className="flex flex-col flex-1 justify-between gap-6"
                  >
                    <div className="space-y-5">
                      <AnalogLabPlate kind={item.previewKind} />

                      <div className="space-y-2.5 px-0.5">
                        {/* Clean Zero-Pill Editorial Metadata */}
                        <div className="flex items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                            <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                              {numStr}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{item.difficulty}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{item.estimatedMinutes} min</span>
                          </div>
                          {sig?.formula && (
                            <span className="hidden sm:inline font-mono text-[11px] text-cyan-700/80 dark:text-cyan-300/80 truncate">
                              {sig.formula}
                            </span>
                          )}
                        </div>

                        <h2 className="text-xl font-bold tracking-[-0.02em] text-slate-950 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors">
                          {item.title}
                        </h2>

                        <p className="text-sm text-slate-600 dark:text-slate-300/90 leading-relaxed">
                          {item.shortDescription}
                        </p>

                        {sig?.focus && (
                          <p className="pt-1 text-xs text-slate-500 dark:text-slate-400">
                            {sig.focus}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-0.5 pt-4 border-t border-slate-300/45 dark:border-white/10 flex items-center justify-between gap-4">
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        Enter Laboratory
                      </span>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>5 Stages</span>
                        <ArrowUpRight className="w-4 h-4 text-emerald-600 dark:text-emerald-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </div>
                    </div>
                  </a>
                </motion.article>
              );
            })}

            {/* Build with Electro-Ground Freeform Analog Sandbox Card */}
            <motion.article
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.25, ease: EASE_PREMIUM }}
              className="group md:col-span-2 rounded-2xl glass-panel p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6 border border-emerald-500/35 dark:border-emerald-400/30 hover:border-emerald-400/70 transition-all duration-300 hover:-translate-y-0.5"
            >
              <div className="space-y-2 max-w-2xl">
                <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
                  <Hammer className="w-4 h-4" />
                  <span>Electro-Ground</span>
                  <span aria-hidden="true">·</span>
                  <span>Analog Electronics</span>
                </div>
                <h2 className="text-xl font-bold tracking-[-0.02em] text-slate-950 dark:text-white">
                  Build with Electro-Ground
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300/90 leading-relaxed">
                  Assemble batteries, variable power supplies, resistors, potentiometers, LEDs, Zener diodes, capacitors, transistors, breadboards, and oscilloscopes—and save your projects anytime.
                </p>
              </div>
              <a
                href="/analog/build-your-own"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/analog/build-your-own');
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 text-sm font-bold hover:from-emerald-400 hover:to-cyan-400 shadow-[0_10px_28px_-8px_rgba(16,185,129,0.5)] whitespace-nowrap shrink-0 self-start sm:self-center"
              >
                <span>Build with Electro-Ground</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </motion.article>
          </div>
        )}
      </section>

      {/* =====================================================================
       * SECTION 2 — Recommended Mastery Progression (Frosted 3-Phase Cards)
       * =================================================================== */}
      <section className="space-y-8">
        <motion.div {...fadeUp(0)} className="max-w-xl space-y-2">
          <p className="text-xs font-semibold tracking-[0.16em] uppercase text-cyan-700 dark:text-cyan-300">
            Recommended Sequence
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-slate-950 dark:text-white">
            Three phases to analog fluency.
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {LEARNING_ARCS.map((arc, idx) => (
            <motion.div
              key={arc.phase}
              {...fadeUp(idx * 0.09)}
              className="rounded-2xl glass-panel p-6 space-y-4"
            >
              <div className="space-y-1.5">
                <span className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                  {arc.phase}
                </span>
                <h3 className="text-lg font-bold tracking-tight text-slate-950 dark:text-white">
                  {arc.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300/90 leading-relaxed">
                  {arc.summary}
                </p>
              </div>

              <ul className="space-y-1.5 pt-2 border-t border-slate-300/40 dark:border-white/10">
                {arc.routes.map((entry) => (
                  <li key={entry.route}>
                    <a
                      href={entry.route}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(entry.route);
                      }}
                      className="group/link flex items-center justify-between py-1.5 text-sm text-slate-700 dark:text-slate-200 hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors"
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <span className="font-mono text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                          {entry.num}
                        </span>
                        <span className="truncate font-medium">{entry.label}</span>
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover/link:text-cyan-600 dark:group-hover/link:text-cyan-300 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
                    </a>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </section>

      {/* =====================================================================
       * SECTION 3 — Signature Frosted Glass Workbench Band
       * =================================================================== */}
      <section>
        <motion.div
          {...fadeUp(0)}
          className="relative overflow-hidden rounded-3xl glass-panel px-7 py-10 sm:px-11 sm:py-12 space-y-9"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -left-24 w-96 h-96 rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.16),transparent_70%)] blur-2xl"
          />

          <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-6 pb-7 border-b border-slate-300/45 dark:border-white/10">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-semibold tracking-[0.16em] uppercase text-cyan-700 dark:text-cyan-300">
                Inside Every Analog Lab
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-slate-950 dark:text-white">
                Built like a real benchtop instrument.
              </h2>
            </div>

            <a
              href="/electro-ground"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/electro-ground');
              }}
              className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              <span>Open Electro-Ground Library</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-7">
            {WORKBENCH_PILLARS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  {...fadeUp(0.06 + idx * 0.08)}
                  className="rounded-2xl glass-subpanel p-5 space-y-3.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-700 dark:text-cyan-300">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold tracking-tight text-slate-950 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300/90 leading-relaxed">
                    {item.summary}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </section>
    </div>
  );
};
