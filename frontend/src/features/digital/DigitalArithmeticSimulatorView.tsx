import React, { useState } from 'react';
import {
  Bit,
  bitsToInt,
  intToBits,
  evalHalfAdder,
  evalFullAdder,
  evalHalfSubtractor,
  evalFullSubtractor,
  evalParitySystem,
  eval4BitIncrementer,
  eval4BitDecrementer,
  eval1BitComparator,
  eval2BitMultiplier,
  eval2BitClaAdder,
  eval4BitRippleAdder,
  eval4BitRippleSubtractor,
  eval4BitAdderSubtractor,
  evalBcdAdder,
} from '../../simulator/services/digitalArithmeticSimulator';
import { CircuitCanvas } from '../../components/circuit/CircuitCanvas';
import { LogicGateWidget } from '../../components/circuit/SchematicSymbols';
import { ComponentControlPanel, StatusBanner } from '../../components/circuit/Instruments';
import { usePublishSimulationContext } from '../ai-tutor/AiTutorContext';

export const DIGITAL_ARITHMETIC_IDS = new Set([
  'half-adder',
  'full-adder',
  'half-subtractor',
  'full-subtractor',
  'parity-gen-checker',
  'incrementer-4bit',
  'decrementer-4bit',
  'magnitude-comparator-1bit',
  'multiplier-2bit',
  'cla-adder-2bit',
  'ripple-carry-adder',
  'ripple-carry-subtractor',
  'adder-subtractor',
  'bcd-adder',
]);

/* ============================================================================
 * Shared Interactive SVG Primitives
 * ========================================================================== */
const LogicWire: React.FC<{
  points: string;
  high: boolean;
  accent?: 'emerald' | 'sky' | 'amber' | 'rose';
  label?: string;
  labelX?: number;
  labelY?: number;
}> = ({ points, high, accent = 'emerald', label, labelX, labelY }) => {
  const activeStroke = {
    emerald: '#10b981',
    sky: '#38bdf8',
    amber: '#f59e0b',
    rose: '#f43f5e',
  }[accent];

  return (
    <g>
      {high && (
        <polyline
          points={points}
          fill="none"
          stroke={activeStroke}
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.22}
        />
      )}
      <polyline
        points={points}
        fill="none"
        stroke={high ? activeStroke : '#64748b'}
        strokeWidth={high ? 2.8 : 2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {label !== undefined && labelX !== undefined && labelY !== undefined && (
        <g transform={`translate(${labelX}, ${labelY})`}>
          <rect
            x={-11}
            y={-9}
            width={22}
            height={17}
            rx={5}
            fill={high ? activeStroke : '#1e293b'}
            stroke={high ? '#ffffff44' : '#475569'}
            strokeWidth={1}
          />
          <text
            x={0}
            y={3.5}
            textAnchor="middle"
            fontSize={10}
            fontWeight={700}
            fontFamily="IBM Plex Mono, monospace"
            fill="#ffffff"
          >
            {label}
          </text>
        </g>
      )}
    </g>
  );
};

const BitSwitchNode: React.FC<{
  x: number;
  y: number;
  label: string;
  value: Bit;
  onToggle: () => void;
  subLabel?: string;
}> = ({ x, y, label, value, onToggle, subLabel }) => {
  const high = value === 1;
  return (
    <g
      transform={`translate(${x}, ${y})`}
      onClick={onToggle}
      style={{ cursor: 'pointer' }}
      role="button"
      aria-label={`Toggle ${label}`}
    >
      <rect
        x={-26}
        y={-22}
        width={52}
        height={44}
        rx={11}
        fill={high ? '#059669' : '#1e293b'}
        stroke={high ? '#34d399' : '#475569'}
        strokeWidth={2}
      />
      <text
        x={0}
        y={-6}
        textAnchor="middle"
        fontSize={10}
        fontWeight={700}
        fontFamily="IBM Plex Mono, monospace"
        fill={high ? '#d1fae5' : '#94a3b8'}
      >
        {label}
      </text>
      <text
        x={0}
        y={14}
        textAnchor="middle"
        fontSize={17}
        fontWeight={800}
        fontFamily="IBM Plex Mono, monospace"
        fill="#ffffff"
      >
        {value}
      </text>
      {subLabel && (
        <text
          x={0}
          y={34}
          textAnchor="middle"
          fontSize={9}
          fontFamily="IBM Plex Mono, monospace"
          fill="#64748b"
        >
          {subLabel}
        </text>
      )}
    </g>
  );
};

const BitOutNode: React.FC<{
  x: number;
  y: number;
  label: string;
  value: Bit;
  accent?: 'emerald' | 'sky' | 'amber' | 'rose';
  subLabel?: string;
}> = ({ x, y, label, value, accent = 'emerald', subLabel }) => {
  const high = value === 1;
  const palette = {
    emerald: { fill: '#059669', stroke: '#34d399', glow: '#10b981' },
    sky: { fill: '#0284c7', stroke: '#38bdf8', glow: '#0ea5e9' },
    amber: { fill: '#d97706', stroke: '#fbbf24', glow: '#f59e0b' },
    rose: { fill: '#e11d48', stroke: '#fb7185', glow: '#f43f5e' },
  }[accent];

  return (
    <g transform={`translate(${x}, ${y})`}>
      {high && (
        <circle cx={0} cy={0} r={30} fill={palette.glow} opacity={0.18} />
      )}
      <rect
        x={-28}
        y={-22}
        width={56}
        height={44}
        rx={12}
        fill={high ? palette.fill : '#0f172a'}
        stroke={high ? palette.stroke : '#334155'}
        strokeWidth={2}
      />
      <text
        x={0}
        y={-6}
        textAnchor="middle"
        fontSize={9.5}
        fontWeight={700}
        fontFamily="IBM Plex Mono, monospace"
        fill={high ? '#ffffff' : '#94a3b8'}
      >
        {label}
      </text>
      <text
        x={0}
        y={14}
        textAnchor="middle"
        fontSize={17}
        fontWeight={800}
        fontFamily="IBM Plex Mono, monospace"
        fill={high ? '#ffffff' : '#64748b'}
      >
        {value}
      </text>
      {subLabel && (
        <text
          x={0}
          y={34}
          textAnchor="middle"
          fontSize={9}
          fontFamily="IBM Plex Mono, monospace"
          fill="#64748b"
        >
          {subLabel}
        </text>
      )}
    </g>
  );
};

/* Crisp 7-Segment SVG Display for BCD Adder */
const SEVEN_SEG_MAP: Record<number, [number, number, number, number, number, number, number]> = {
  // a, b, c, d, e, f, g
  0: [1, 1, 1, 1, 1, 1, 0],
  1: [0, 1, 1, 0, 0, 0, 0],
  2: [1, 1, 0, 1, 1, 0, 1],
  3: [1, 1, 1, 1, 0, 0, 1],
  4: [0, 1, 1, 0, 0, 1, 1],
  5: [1, 0, 1, 1, 0, 1, 1],
  6: [1, 0, 1, 1, 1, 1, 1],
  7: [1, 1, 1, 0, 0, 0, 0],
  8: [1, 1, 1, 1, 1, 1, 1],
  9: [1, 1, 1, 1, 0, 1, 1],
};

const SevenSegmentDigit: React.FC<{ x: number; y: number; digit: number; label: string }> = ({
  x,
  y,
  digit,
  label,
}) => {
  const seg = SEVEN_SEG_MAP[Math.max(0, Math.min(9, digit))] ?? SEVEN_SEG_MAP[0];
  const on = '#34d399';
  const off = '#1e293b';
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x={0} y={0} width={52} height={82} rx={10} fill="#090f1d" stroke="#334155" strokeWidth={1.6} />
      {/* a (top) */}
      <rect x={12} y={9} width={28} height={5} rx={2.5} fill={seg[0] ? on : off} />
      {/* b (top-right) */}
      <rect x={39} y={14} width={5} height={24} rx={2.5} fill={seg[1] ? on : off} />
      {/* c (bottom-right) */}
      <rect x={39} y={44} width={5} height={24} rx={2.5} fill={seg[2] ? on : off} />
      {/* d (bottom) */}
      <rect x={12} y={68} width={28} height={5} rx={2.5} fill={seg[3] ? on : off} />
      {/* e (bottom-left) */}
      <rect x={8} y={44} width={5} height={24} rx={2.5} fill={seg[4] ? on : off} />
      {/* f (top-left) */}
      <rect x={8} y={14} width={5} height={24} rx={2.5} fill={seg[5] ? on : off} />
      {/* g (middle) */}
      <rect x={12} y={38.5} width={28} height={5} rx={2.5} fill={seg[6] ? on : off} />
      <text
        x={26}
        y={96}
        textAnchor="middle"
        fontSize={10}
        fontWeight={700}
        fontFamily="IBM Plex Mono, monospace"
        fill="#94a3b8"
      >
        {label}
      </text>
    </g>
  );
};

/* Reusable Interactive Bit-Vector Control Panel */
const BitVectorControl: React.FC<{
  label: string;
  bits: Bit[];
  onChange: (next: Bit[]) => void;
  bitNames: string[];
  accent?: 'emerald' | 'indigo' | 'sky';
}> = ({ label, bits, onChange, bitNames, accent = 'indigo' }) => {
  const dec = bitsToInt(bits);
  const maxVal = (1 << bits.length) - 1;
  const activeBtn = {
    emerald: 'bg-emerald-600 border-emerald-500 text-white shadow-sm',
    indigo: 'bg-indigo-600 border-indigo-500 text-white shadow-sm',
    sky: 'bg-sky-600 border-sky-500 text-white shadow-sm',
  }[accent];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{label}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChange(intToBits(Math.max(0, dec - 1), bits.length))}
            className="w-6 h-6 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-white/10 cursor-pointer"
            aria-label={`Decrease ${label}`}
          >
            −
          </button>
          <span className="min-w-[4.5rem] text-center text-xs font-mono font-bold tabular-nums px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-300/60 dark:border-slate-700 text-slate-900 dark:text-cyan-200">
            {bits.join('')} ({dec})
          </span>
          <button
            type="button"
            onClick={() => onChange(intToBits(Math.min(maxVal, dec + 1), bits.length))}
            className="w-6 h-6 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-white/10 cursor-pointer"
            aria-label={`Increase ${label}`}
          >
            +
          </button>
        </div>
      </div>

      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${bits.length}, minmax(0, 1fr))` }}>
        {bits.map((b, idx) => (
          <button
            key={bitNames[idx]}
            type="button"
            onClick={() => {
              const next = [...bits];
              next[idx] = (b ^ 1) as Bit;
              onChange(next);
            }}
            className={`py-2 rounded-lg border text-center transition-all cursor-pointer ${
              b === 1
                ? activeBtn
                : 'border-slate-300/80 dark:border-slate-700 bg-white/60 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-500'
            }`}
          >
            <div className="text-[10px] font-mono opacity-80">{bitNames[idx]}</div>
            <div className="text-sm font-mono font-bold tabular-nums">{b}</div>
          </button>
        ))}
      </div>
    </div>
  );
};

/* Reusable Interactive Truth Table */
const InteractiveTruthTable: React.FC<{
  headers: string[];
  outputStartIndex: number;
  rows: Array<{ values: Array<number | string>; active: boolean; onSelect?: () => void }>;
  caption?: string;
}> = ({ headers, outputStartIndex, rows, caption }) => (
  <div className="rounded-2xl glass-panel p-4 space-y-2.5">
    <div className="flex items-center justify-between gap-2">
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
        Live Truth Table
      </h3>
      {caption && <span className="text-[11px] text-slate-500 dark:text-slate-400">{caption}</span>}
    </div>
    <div className="overflow-x-auto">
      <table className="w-full text-xs font-mono tabular-nums border-collapse">
        <thead>
          <tr className="border-b border-slate-300/60 dark:border-slate-700/80">
            {headers.map((h, i) => (
              <th
                key={h}
                className={`py-1.5 px-2 text-center font-bold ${
                  i >= outputStartIndex
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, rIdx) => (
            <tr
              key={rIdx}
              onClick={r.onSelect}
              className={`border-b border-slate-200/50 dark:border-white/5 transition-colors ${
                r.onSelect ? 'cursor-pointer' : ''
              } ${
                r.active
                  ? 'bg-emerald-500/18 dark:bg-emerald-500/20 text-slate-950 dark:text-white font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/40 dark:hover:bg-white/5'
              }`}
            >
              {r.values.map((v, cIdx) => (
                <td
                  key={cIdx}
                  className={`py-1.5 px-2 text-center ${
                    cIdx >= outputStartIndex && v === 1
                      ? 'text-emerald-700 dark:text-emerald-300 font-bold'
                      : ''
                  }`}
                >
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

/* ============================================================================
 * 1. Half Adder Simulator
 * ========================================================================== */
const HalfAdderSim: React.FC = () => {
  const [a, setA] = useState<Bit>(1);
  const [b, setB] = useState<Bit>(1);
  const res = evalHalfAdder(a, b);

  usePublishSimulationContext({
    simulation_state: { input_a: a, input_b: b },
    simulation_results: {
      sum: res.sum,
      carry: res.carry,
      binary_result: `${res.carry}${res.sum}`,
      decimal_total: res.decimalTotal,
    },
  });

  return (
    <div className="space-y-5">
      <StatusBanner
        status={{
          level: 'nominal',
          label: `Binary Sum: ${a} + ${b} = ${res.carry}${res.sum}₂ (Decimal ${res.decimalTotal})`,
          detail:
            res.carry === 1
              ? 'Both inputs are 1! 1 + 1 = 2 (binary 10): Sum bit resets to 0 and Carry jumps to 1.'
              : 'XOR computes the Sum bit (S = A ⊕ B), while AND watches if both inputs are 1 to generate a Carry (C = A · B).',
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <CircuitCanvas
            title="Half Adder Schematic (Click A or B to Toggle)"
            viewBox="0 0 660 300"
            flowMode="none"
            onFlowModeChange={() => {}}
            paused={false}
            onTogglePause={() => {}}
            onReset={() => {
              setA(0);
              setB(0);
            }}
            hideFlowControls
          >
            {/* Input wires to XOR & AND */}
            <LogicWire points="126,95 270,95" high={a === 1} />
            <LogicWire points="190,95 190,198 270,198" high={a === 1} />
            <circle cx={190} cy={95} r={4} fill={a === 1 ? '#10b981' : '#64748b'} />

            <LogicWire points="126,222 270,222" high={b === 1} />
            <LogicWire points="225,222 225,119 270,119" high={b === 1} />
            <circle cx={225} cy={222} r={4} fill={b === 1 ? '#10b981' : '#64748b'} />

            {/* Output wires */}
            <LogicWire points="355,107 520,107" high={res.sum === 1} label={String(res.sum)} labelX={445} labelY={107} />
            <LogicWire
              points="355,210 520,210"
              high={res.carry === 1}
              accent="sky"
              label={String(res.carry)}
              labelX={445}
              labelY={210}
            />

            {/* Inputs */}
            <BitSwitchNode x={96} y={95} label="A" value={a} onToggle={() => setA((a ^ 1) as Bit)} />
            <BitSwitchNode x={96} y={222} label="B" value={b} onToggle={() => setB((b ^ 1) as Bit)} />

            {/* Gates */}
            <LogicGateWidget x={312} y={107} gate="XOR" outputHigh={res.sum === 1} label="S = A ⊕ B" />
            <LogicGateWidget x={312} y={210} gate="AND" outputHigh={res.carry === 1} label="C = A · B" />

            {/* Outputs */}
            <BitOutNode x={552} y={107} label="SUM (S)" value={res.sum} accent="emerald" />
            <BitOutNode x={552} y={210} label="CARRY (C)" value={res.carry} accent="sky" />
          </CircuitCanvas>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <ComponentControlPanel title="Input Bits">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setA((a ^ 1) as Bit)}
                className={`py-2.5 rounded-xl border text-xs font-mono font-bold cursor-pointer ${
                  a === 1 ? 'bg-emerald-600 border-emerald-500 text-white' : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                Input A = {a}
              </button>
              <button
                type="button"
                onClick={() => setB((b ^ 1) as Bit)}
                className={`py-2.5 rounded-xl border text-xs font-mono font-bold cursor-pointer ${
                  b === 1 ? 'bg-emerald-600 border-emerald-500 text-white' : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                Input B = {b}
              </button>
            </div>
          </ComponentControlPanel>

          <InteractiveTruthTable
            headers={['A', 'B', 'SUM', 'CARRY']}
            outputStartIndex={2}
            caption="Click any row"
            rows={[
              [0, 0],
              [0, 1],
              [1, 0],
              [1, 1],
            ].map(([ra, rb]) => {
              const r = evalHalfAdder(ra as Bit, rb as Bit);
              return {
                values: [ra, rb, r.sum, r.carry],
                active: ra === a && rb === b,
                onSelect: () => {
                  setA(ra as Bit);
                  setB(rb as Bit);
                },
              };
            })}
          />
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. Full Adder Simulator
 * ========================================================================== */
const FullAdderSim: React.FC = () => {
  const [a, setA] = useState<Bit>(1);
  const [b, setB] = useState<Bit>(1);
  const [cin, setCin] = useState<Bit>(1);
  const res = evalFullAdder(a, b, cin);

  usePublishSimulationContext({
    simulation_state: { input_a: a, input_b: b, carry_in: cin },
    simulation_results: {
      propagate_xor1: res.xor1,
      generate_and1: res.and1,
      sum: res.sum,
      carry_out: res.cout,
      binary_result: `${res.cout}${res.sum}`,
      decimal_total: res.decimalTotal,
    },
  });

  return (
    <div className="space-y-5">
      <StatusBanner
        status={{
          level: 'nominal',
          label: `3-Bit Addition: ${a} + ${b} + Cin(${cin}) = ${res.cout}${res.sum}₂ (Decimal ${res.decimalTotal})`,
          detail: `Stage 1 computes P = A ⊕ B = ${res.xor1} and G = A · B = ${res.and1}. Stage 2 combines P with Cin to produce Sum = ${res.sum} and Cout = ${res.cout}.`,
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <CircuitCanvas
            title="Full Adder = 2 Half Adders + OR Gate"
            viewBox="0 0 700 340"
            flowMode="none"
            onFlowModeChange={() => {}}
            paused={false}
            onTogglePause={() => {}}
            onReset={() => {
              setA(0);
              setB(0);
              setCin(0);
            }}
            hideFlowControls
          >
            {/* A & B to XOR1 and AND1 */}
            <LogicWire points="96,75 200,75" high={a === 1} />
            <LogicWire points="145,75 145,250 200,250" high={a === 1} />
            <circle cx={145} cy={75} r={4} fill={a === 1 ? '#10b981' : '#64748b'} />

            <LogicWire points="96,155 168,155 168,99 200,99" high={b === 1} />
            <LogicWire points="168,155 168,274 200,274" high={b === 1} />
            <circle cx={168} cy={155} r={4} fill={b === 1 ? '#10b981' : '#64748b'} />

            {/* Cin to XOR2 and AND2 */}
            <LogicWire points="96,235 120,235 120,178 330,178 330,111 368,111" high={cin === 1} accent="sky" />
            <LogicWire points="330,178 368,178" high={cin === 1} accent="sky" />
            <circle cx={330} cy={178} r={4} fill={cin === 1 ? '#38bdf8' : '#64748b'} />

            {/* XOR1 out -> XOR2 and AND2 */}
            <LogicWire points="282,87 368,87" high={res.xor1 === 1} label={String(res.xor1)} labelX={324} labelY={68} />
            <LogicWire points="315,87 315,202 368,202" high={res.xor1 === 1} />
            <circle cx={315} cy={87} r={4} fill={res.xor1 === 1 ? '#10b981' : '#64748b'} />

            {/* AND2 & AND1 -> OR gate */}
            <LogicWire points="452,190 482,190 482,226 510,226" high={res.and2 === 1} accent="sky" />
            <LogicWire points="282,262 482,262 482,250 510,250" high={res.and1 === 1} accent="sky" />

            {/* Final Sum & Cout wires */}
            <LogicWire points="452,99 612,99" high={res.sum === 1} label={String(res.sum)} labelX={535} labelY={99} />
            <LogicWire points="592,238 612,238" high={res.cout === 1} accent="sky" />

            {/* Switches */}
            <BitSwitchNode x={68} y={75} label="A" value={a} onToggle={() => setA((a ^ 1) as Bit)} />
            <BitSwitchNode x={68} y={155} label="B" value={b} onToggle={() => setB((b ^ 1) as Bit)} />
            <BitSwitchNode x={68} y={235} label="Cin" value={cin} onToggle={() => setCin((cin ^ 1) as Bit)} />

            {/* Gates */}
            <LogicGateWidget x={242} y={87} gate="XOR" outputHigh={res.xor1 === 1} label="P = A⊕B" scale={0.92} />
            <LogicGateWidget x={410} y={99} gate="XOR" outputHigh={res.sum === 1} label="SUM" scale={0.92} />
            <LogicGateWidget x={410} y={190} gate="AND" outputHigh={res.and2 === 1} label="P·Cin" scale={0.92} />
            <LogicGateWidget x={242} y={262} gate="AND" outputHigh={res.and1 === 1} label="A·B" scale={0.92} />
            <LogicGateWidget x={552} y={238} gate="OR" outputHigh={res.cout === 1} label="Cout" scale={0.92} />

            {/* Outputs */}
            <BitOutNode x={644} y={99} label="SUM" value={res.sum} accent="emerald" />
            <BitOutNode x={644} y={238} label="COUT" value={res.cout} accent="sky" />
          </CircuitCanvas>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <ComponentControlPanel title="Inputs (A, B, Cin)">
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'A', val: a, toggle: () => setA((a ^ 1) as Bit) },
                { label: 'B', val: b, toggle: () => setB((b ^ 1) as Bit) },
                { label: 'Cin', val: cin, toggle: () => setCin((cin ^ 1) as Bit) },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.toggle}
                  className={`py-2.5 rounded-xl border text-xs font-mono font-bold cursor-pointer ${
                    item.val === 1
                      ? 'bg-emerald-600 border-emerald-500 text-white'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {item.label} = {item.val}
                </button>
              ))}
            </div>
          </ComponentControlPanel>

          <InteractiveTruthTable
            headers={['A', 'B', 'Cin', 'SUM', 'Cout']}
            outputStartIndex={3}
            caption="8 states"
            rows={[0, 1, 2, 3, 4, 5, 6, 7].map((n) => {
              const [ra, rb, rc] = intToBits(n, 3);
              const r = evalFullAdder(ra, rb, rc);
              return {
                values: [ra, rb, rc, r.sum, r.cout],
                active: ra === a && rb === b && rc === cin,
                onSelect: () => {
                  setA(ra);
                  setB(rb);
                  setCin(rc);
                },
              };
            })}
          />
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. Half Subtractor Simulator
 * ========================================================================== */
const HalfSubtractorSim: React.FC = () => {
  const [a, setA] = useState<Bit>(0);
  const [b, setB] = useState<Bit>(1);
  const res = evalHalfSubtractor(a, b);

  usePublishSimulationContext({
    simulation_state: { input_a: a, input_b: b },
    simulation_results: {
      difference: res.diff,
      borrow: res.borrow,
      signed_result: res.signedResult,
    },
  });

  return (
    <div className="space-y-5">
      <StatusBanner
        status={{
          level: res.borrow === 1 ? 'warning' : 'nominal',
          label: `Binary Subtraction: ${a} − ${b} → Diff = ${res.diff}, Borrow = ${res.borrow} (Signed: ${res.signedResult})`,
          detail:
            res.borrow === 1
              ? '0 − 1 cannot be done without borrowing 2 from the next higher bit! Borrow = 1 and Diff = 1.'
              : 'Difference uses XOR (A ⊕ B), and Borrow uses NOT(A) · B — active only when subtracting 1 from 0.',
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <CircuitCanvas
            title="Half Subtractor Schematic (D = A ⊕ B, Bout = A' · B)"
            viewBox="0 0 660 300"
            flowMode="none"
            onFlowModeChange={() => {}}
            paused={false}
            onTogglePause={() => {}}
            onReset={() => {
              setA(0);
              setB(0);
            }}
            hideFlowControls
          >
            <LogicWire points="122,95 310,95" high={a === 1} />
            <LogicWire points="170,95 170,198 205,198" high={a === 1} />
            <circle cx={170} cy={95} r={4} fill={a === 1 ? '#10b981' : '#64748b'} />

            <LogicWire points="274,198 310,198" high={res.notA === 1} accent="amber" label={String(res.notA)} labelX={292} labelY={180} />

            <LogicWire points="122,222 310,222" high={b === 1} />
            <LogicWire points="285,222 285,119 310,119" high={b === 1} />
            <circle cx={285} cy={222} r={4} fill={b === 1 ? '#10b981' : '#64748b'} />

            <LogicWire points="396,107 522,107" high={res.diff === 1} label={String(res.diff)} labelX={460} labelY={107} />
            <LogicWire points="396,210 522,210" high={res.borrow === 1} accent="amber" label={String(res.borrow)} labelX={460} labelY={210} />

            <BitSwitchNode x={92} y={95} label="A" value={a} onToggle={() => setA((a ^ 1) as Bit)} />
            <BitSwitchNode x={92} y={222} label="B" value={b} onToggle={() => setB((b ^ 1) as Bit)} />

            <LogicGateWidget x={238} y={198} gate="NOT" outputHigh={res.notA === 1} label="A'" scale={0.82} />
            <LogicGateWidget x={352} y={107} gate="XOR" outputHigh={res.diff === 1} label="D = A⊕B" />
            <LogicGateWidget x={352} y={210} gate="AND" outputHigh={res.borrow === 1} label="Bout = A'·B" />

            <BitOutNode x={556} y={107} label="DIFF (D)" value={res.diff} accent="emerald" />
            <BitOutNode x={556} y={210} label="BORROW" value={res.borrow} accent="amber" />
          </CircuitCanvas>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <ComponentControlPanel title="Input Bits">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setA((a ^ 1) as Bit)}
                className={`py-2.5 rounded-xl border text-xs font-mono font-bold cursor-pointer ${
                  a === 1 ? 'bg-emerald-600 border-emerald-500 text-white' : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                Minuend A = {a}
              </button>
              <button
                type="button"
                onClick={() => setB((b ^ 1) as Bit)}
                className={`py-2.5 rounded-xl border text-xs font-mono font-bold cursor-pointer ${
                  b === 1 ? 'bg-emerald-600 border-emerald-500 text-white' : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                Subtrahend B = {b}
              </button>
            </div>
          </ComponentControlPanel>

          <InteractiveTruthTable
            headers={['A', 'B', 'DIFF', 'BORROW']}
            outputStartIndex={2}
            caption="Click any row"
            rows={[
              [0, 0],
              [0, 1],
              [1, 0],
              [1, 1],
            ].map(([ra, rb]) => {
              const r = evalHalfSubtractor(ra as Bit, rb as Bit);
              return {
                values: [ra, rb, r.diff, r.borrow],
                active: ra === a && rb === b,
                onSelect: () => {
                  setA(ra as Bit);
                  setB(rb as Bit);
                },
              };
            })}
          />
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. Full Subtractor Simulator
 * ========================================================================== */
const FullSubtractorSim: React.FC = () => {
  const [a, setA] = useState<Bit>(0);
  const [b, setB] = useState<Bit>(1);
  const [bin, setBin] = useState<Bit>(1);
  const res = evalFullSubtractor(a, b, bin);

  usePublishSimulationContext({
    simulation_state: { input_a: a, input_b: b, borrow_in: bin },
    simulation_results: {
      difference: res.diff,
      borrow_out: res.bout,
      signed_result: res.signedResult,
    },
  });

  return (
    <div className="space-y-5">
      <StatusBanner
        status={{
          level: res.bout === 1 ? 'warning' : 'nominal',
          label: `3-Bit Subtraction: ${a} − ${b} − Bin(${bin}) → Diff = ${res.diff}, Bout = ${res.bout} (Signed: ${res.signedResult})`,
          detail: `Two cascaded Half Subtractors compute A − B first (borrow₁ = ${res.and1}), then subtract Bin (borrow₂ = ${res.and2}); OR combines both borrows.`,
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <CircuitCanvas
            title="Full Subtractor = 2 Half Subtractors + OR Gate"
            viewBox="0 0 700 340"
            flowMode="none"
            onFlowModeChange={() => {}}
            paused={false}
            onTogglePause={() => {}}
            onReset={() => {
              setA(0);
              setB(0);
              setBin(0);
            }}
            hideFlowControls
          >
            {/* Stage 1 block */}
            <rect x={162} y={56} width={150} height={116} rx={14} fill="#0f172a" fillOpacity={0.65} stroke="#475569" strokeDasharray="4 4" />
            <text x={237} y={74} textAnchor="middle" fontSize={10} fontWeight={700} fill="#94a3b8" fontFamily="IBM Plex Mono, monospace">
              HALF SUBTRACTOR 1
            </text>
            <text x={237} y={114} textAnchor="middle" fontSize={12} fontWeight={700} fill={res.xor1 ? '#34d399' : '#94a3b8'} fontFamily="IBM Plex Mono, monospace">
              D1 = A ⊕ B = {res.xor1}
            </text>
            <text x={237} y={146} textAnchor="middle" fontSize={12} fontWeight={700} fill={res.and1 ? '#fbbf24' : '#94a3b8'} fontFamily="IBM Plex Mono, monospace">
              B1 = A'·B = {res.and1}
            </text>

            {/* Stage 2 block */}
            <rect x={360} y={56} width={150} height={116} rx={14} fill="#0f172a" fillOpacity={0.65} stroke="#475569" strokeDasharray="4 4" />
            <text x={435} y={74} textAnchor="middle" fontSize={10} fontWeight={700} fill="#94a3b8" fontFamily="IBM Plex Mono, monospace">
              HALF SUBTRACTOR 2
            </text>
            <text x={435} y={114} textAnchor="middle" fontSize={12} fontWeight={700} fill={res.diff ? '#34d399' : '#94a3b8'} fontFamily="IBM Plex Mono, monospace">
              D = D1 ⊕ Bin = {res.diff}
            </text>
            <text x={435} y={146} textAnchor="middle" fontSize={12} fontWeight={700} fill={res.and2 ? '#fbbf24' : '#94a3b8'} fontFamily="IBM Plex Mono, monospace">
              B2 = D1'·Bin = {res.and2}
            </text>

            {/* Wires */}
            <LogicWire points="96,88 162,88" high={a === 1} />
            <LogicWire points="96,146 162,146" high={b === 1} />
            <LogicWire points="312,102 360,102" high={res.xor1 === 1} label={String(res.xor1)} labelX={336} labelY={102} />
            <LogicWire points="96,236 336,236 336,144 360,144" high={bin === 1} accent="amber" />

            {/* Borrows into OR */}
            <LogicWire points="237,172 237,264 474,264" high={res.and1 === 1} accent="amber" label={String(res.and1)} labelX={345} labelY={264} />
            <LogicWire points="435,172 435,240 474,240" high={res.and2 === 1} accent="amber" />

            {/* Final outputs */}
            <LogicWire points="510,102 612,102" high={res.diff === 1} />
            <LogicWire points="558,252 612,252" high={res.bout === 1} accent="amber" />

            <BitSwitchNode x={68} y={88} label="A" value={a} onToggle={() => setA((a ^ 1) as Bit)} />
            <BitSwitchNode x={68} y={146} label="B" value={b} onToggle={() => setB((b ^ 1) as Bit)} />
            <BitSwitchNode x={68} y={236} label="Bin" value={bin} onToggle={() => setBin((bin ^ 1) as Bit)} />

            <LogicGateWidget x={516} y={252} gate="OR" outputHigh={res.bout === 1} label="Bout" scale={0.92} />

            <BitOutNode x={644} y={102} label="DIFF" value={res.diff} accent="emerald" />
            <BitOutNode x={644} y={252} label="BOUT" value={res.bout} accent="amber" />
          </CircuitCanvas>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <ComponentControlPanel title="Inputs (A, B, Bin)">
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'A', val: a, toggle: () => setA((a ^ 1) as Bit) },
                { label: 'B', val: b, toggle: () => setB((b ^ 1) as Bit) },
                { label: 'Bin', val: bin, toggle: () => setBin((bin ^ 1) as Bit) },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.toggle}
                  className={`py-2.5 rounded-xl border text-xs font-mono font-bold cursor-pointer ${
                    item.val === 1
                      ? 'bg-emerald-600 border-emerald-500 text-white'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {item.label} = {item.val}
                </button>
              ))}
            </div>
          </ComponentControlPanel>

          <InteractiveTruthTable
            headers={['A', 'B', 'Bin', 'DIFF', 'Bout']}
            outputStartIndex={3}
            caption="8 states"
            rows={[0, 1, 2, 3, 4, 5, 6, 7].map((n) => {
              const [ra, rb, rbin] = intToBits(n, 3);
              const r = evalFullSubtractor(ra, rb, rbin);
              return {
                values: [ra, rb, rbin, r.diff, r.bout],
                active: ra === a && rb === b && rbin === bin,
                onSelect: () => {
                  setA(ra);
                  setB(rb);
                  setBin(rbin);
                },
              };
            })}
          />
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 5. Parity Generator & Checker Simulator
 * ========================================================================== */
const ParityGenCheckerSim: React.FC = () => {
  const [dataBits, setDataBits] = useState<[Bit, Bit, Bit]>([1, 0, 1]);
  const [parityType, setParityType] = useState<'even' | 'odd'>('even');
  const [flipBitIndex, setFlipBitIndex] = useState<number | null>(null);

  const res = evalParitySystem(dataBits, parityType, flipBitIndex);
  const bitLabels = ['D2', 'D1', 'D0', 'P'];

  usePublishSimulationContext({
    component_values: {
      parity_mode: parityType,
      data_bits: dataBits.join(''),
    },
    simulation_state: {
      injected_channel_error_bit: flipBitIndex === null ? 'None' : bitLabels[flipBitIndex],
      error_detected: res.errorDetected,
    },
    simulation_results: {
      generated_parity_bit: res.genParity,
      transmitted_word: res.txPacket.join(''),
      received_word: res.rxPacket.join(''),
      received_ones_count: res.rxOnes,
    },
  });

  return (
    <div className="space-y-5">
      <StatusBanner
        status={{
          level: res.errorDetected ? 'danger' : 'nominal',
          label: res.errorDetected
            ? `ERROR DETECTED! Bit ${bitLabels[flipBitIndex ?? 0]} flipped during transmission (Received ${res.rxOnes} ones)`
            : `Transmission Valid (${parityType.toUpperCase()} Parity OK — ${res.rxOnes} total 1s received)`,
          detail: `Sender appends P = ${res.genParity} so packet [${res.txPacket.join('')}] has ${
            parityType === 'even' ? 'an EVEN' : 'an ODD'
          } number of 1s. Click a channel bit below to simulate electrical noise flipping a wire!`,
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <CircuitCanvas
            title="Sender (Parity Generator) → Noisy Channel → Receiver (Parity Checker)"
            viewBox="0 0 720 320"
            flowMode="none"
            onFlowModeChange={() => {}}
            paused={false}
            onTogglePause={() => {}}
            onReset={() => {
              setDataBits([1, 0, 1]);
              setParityType('even');
              setFlipBitIndex(null);
            }}
            hideFlowControls
          >
            {/* Stage boxes */}
            <rect x={115} y={32} width={155} height={256} rx={14} fill="#0f172a" fillOpacity={0.55} stroke="#334155" />
            <text x={192} y={54} textAnchor="middle" fontSize={10} fontWeight={700} fill="#38bdf8" fontFamily="IBM Plex Mono, monospace">
              1. GENERATOR ({parityType.toUpperCase()})
            </text>

            <rect x={305} y={32} width={130} height={256} rx={14} fill={flipBitIndex !== null ? '#450a0a' : '#0f172a'} fillOpacity={0.5} stroke={flipBitIndex !== null ? '#f43f5e' : '#334155'} strokeDasharray="5 4" />
            <text x={370} y={54} textAnchor="middle" fontSize={10} fontWeight={700} fill={flipBitIndex !== null ? '#fda4af' : '#94a3b8'} fontFamily="IBM Plex Mono, monospace">
              2. CHANNEL NOISE
            </text>

            <rect x={470} y={32} width={135} height={256} rx={14} fill="#0f172a" fillOpacity={0.55} stroke="#334155" />
            <text x={537} y={54} textAnchor="middle" fontSize={10} fontWeight={700} fill="#34d399" fontFamily="IBM Plex Mono, monospace">
              3. CHECKER
            </text>

            {/* 4 transmission lanes */}
            {[0, 1, 2, 3].map((idx) => {
              const y = 96 + idx * 54;
              const txBit = res.txPacket[idx];
              const rxBit = res.rxPacket[idx];
              const isFlipped = flipBitIndex === idx;
              return (
                <g key={idx}>
                  {idx < 3 && <LogicWire points={`86,${y} 130,${y}`} high={txBit === 1} />}
                  <LogicWire points={`240,${y} 335,${y}`} high={txBit === 1} accent={idx === 3 ? 'sky' : 'emerald'} />
                  <LogicWire points={`405,${y} 505,${y}`} high={rxBit === 1} accent={isFlipped ? 'rose' : idx === 3 ? 'sky' : 'emerald'} />

                  {/* Clickable channel noise toggle */}
                  <g
                    transform={`translate(370, ${y})`}
                    onClick={() => setFlipBitIndex(isFlipped ? null : idx)}
                    style={{ cursor: 'pointer' }}
                  >
                    <rect
                      x={-36}
                      y={-15}
                      width={72}
                      height={30}
                      rx={8}
                      fill={isFlipped ? '#e11d48' : '#1e293b'}
                      stroke={isFlipped ? '#fda4af' : '#475569'}
                      strokeWidth={1.6}
                    />
                    <text x={0} y={4} textAnchor="middle" fontSize={10} fontWeight={700} fill="#ffffff" fontFamily="IBM Plex Mono, monospace">
                      {isFlipped ? `FLIP! ${txBit}→${rxBit}` : `${bitLabels[idx]} = ${rxBit}`}
                    </text>
                  </g>
                </g>
              );
            })}

            {/* Generator XOR summary */}
            <rect x={140} y={238} width={104} height={36} rx={9} fill="#0284c7" fillOpacity={0.25} stroke="#38bdf8" strokeWidth={1.5} />
            <text x={192} y={260} textAnchor="middle" fontSize={11} fontWeight={700} fill="#e0f2fe" fontFamily="IBM Plex Mono, monospace">
              P = {res.genParity} ({parityType})
            </text>

            {/* Checker XOR tree label */}
            <rect x={492} y={136} width={92} height={74} rx={10} fill={res.errorDetected ? '#881337' : '#064e3b'} stroke={res.errorDetected ? '#fb7185' : '#34d399'} strokeWidth={1.8} />
            <text x={538} y={166} textAnchor="middle" fontSize={10} fontWeight={700} fill="#ffffff" fontFamily="IBM Plex Mono, monospace">
              4-BIT XOR
            </text>
            <text x={538} y={184} textAnchor="middle" fontSize={11} fontWeight={700} fill="#ffffff" fontFamily="IBM Plex Mono, monospace">
              E = {res.errorFlag}
            </text>

            <LogicWire points="584,173 632,173" high={res.errorDetected} accent={res.errorDetected ? 'rose' : 'emerald'} />

            {/* Data switches */}
            {[0, 1, 2].map((i) => (
              <BitSwitchNode
                key={i}
                x={58}
                y={96 + i * 54}
                label={`D${2 - i}`}
                value={dataBits[i]}
                onToggle={() => {
                  const next = [...dataBits] as [Bit, Bit, Bit];
                  next[i] = (next[i] ^ 1) as Bit;
                  setDataBits(next);
                }}
              />
            ))}

            <BitOutNode
              x={666}
              y={173}
              label={res.errorDetected ? 'ERROR' : 'VALID'}
              value={res.errorFlag}
              accent={res.errorDetected ? 'rose' : 'emerald'}
            />
          </CircuitCanvas>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <ComponentControlPanel title="Parity Controls">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {(['even', 'odd'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setParityType(m)}
                    className={`py-2 rounded-xl border text-xs font-bold uppercase cursor-pointer ${
                      parityType === m
                        ? 'bg-indigo-600 border-indigo-500 text-white'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {m} Parity
                  </button>
                ))}
              </div>

              <BitVectorControl
                label="3-Bit Message Data"
                bits={dataBits}
                bitNames={['D2', 'D1', 'D0']}
                onChange={(next) => setDataBits(next as [Bit, Bit, Bit])}
              />

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Simulate Single-Bit Channel Error
                </span>
                <div className="grid grid-cols-5 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFlipBitIndex(null)}
                    className={`py-1.5 rounded-lg border text-[11px] font-mono font-bold cursor-pointer ${
                      flipBitIndex === null
                        ? 'bg-emerald-600 border-emerald-500 text-white'
                        : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Clean
                  </button>
                  {bitLabels.map((lbl, idx) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setFlipBitIndex(flipBitIndex === idx ? null : idx)}
                      className={`py-1.5 rounded-lg border text-[11px] font-mono font-bold cursor-pointer ${
                        flipBitIndex === idx
                          ? 'bg-rose-600 border-rose-500 text-white'
                          : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </ComponentControlPanel>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 6. 4-Bit Incrementer (A + 1) & 7. 4-Bit Decrementer (A - 1)
 * ========================================================================== */
const IncrementerOrDecrementerSim: React.FC<{ mode: 'inc' | 'dec' }> = ({ mode }) => {
  const [aBits, setABits] = useState<[Bit, Bit, Bit, Bit]>(
    mode === 'inc' ? [0, 1, 1, 1] : [1, 0, 0, 0]
  );

  const incRes = eval4BitIncrementer(aBits);
  const decRes = eval4BitDecrementer(aBits);
  const isInc = mode === 'inc';
  const resultBits = isInc ? incRes.resultBitsMsb : decRes.resultBitsMsb;
  const endFlag = isInc ? incRes.cout : decRes.borrowOut;

  usePublishSimulationContext({
    simulation_state: {
      operation: isInc ? '4-Bit Incrementer (+1)' : '4-Bit Decrementer (-1)',
      input_a_binary: aBits.join(''),
      input_a_decimal: bitsToInt(aBits),
    },
    simulation_results: {
      result_binary: resultBits.join(''),
      result_decimal: bitsToInt(resultBits),
      [isInc ? 'carry_out' : 'borrow_out']: endFlag,
    },
  });

  return (
    <div className="space-y-5">
      <StatusBanner
        status={{
          level: endFlag === 1 ? 'warning' : 'nominal',
          label: isInc
            ? `4-Bit Increment: ${aBits.join('')} (${incRes.aDec}) + 1 = ${incRes.resultBitsMsb.join('')} (${incRes.resDec}) · Cout = ${incRes.cout}`
            : `4-Bit Decrement: ${aBits.join('')} (${decRes.aDec}) − 1 = ${decRes.resultBitsMsb.join('')} (${decRes.resDec}) · Bout = ${decRes.borrowOut}`,
          detail: isInc
            ? incRes.cout === 1
              ? 'Rollover! 1111 (15) + 1 ripples a carry across all 4 Half Adders, wrapping Sum to 0000 and asserting Cout = 1 (16).'
              : 'Constant +1 enters HA0 on the right; the carry ripples left only while consecutive bits are 1.'
            : decRes.borrowOut === 1
              ? 'Underflow! 0000 (0) − 1 ripples a borrow across all 4 Half Subtractors, wrapping output to 1111 and asserting Bout = 1 (−1).'
              : 'Constant −1 enters HS0 on the right; borrow ripples left only across consecutive 0 bits.',
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <CircuitCanvas
            title={
              isInc
                ? '4-Bit Binary Incrementer (4 Cascaded Half Adders · MSB ← LSB)'
                : '4-Bit Binary Decrementer (4 Cascaded Half Subtractors · MSB ← LSB)'
            }
            viewBox="0 0 720 320"
            flowMode="none"
            onFlowModeChange={() => {}}
            paused={false}
            onTogglePause={() => {}}
            onReset={() => setABits(isInc ? [0, 1, 1, 1] : [1, 0, 0, 0])}
            hideFlowControls
          >
            {/* Constant +1 / -1 Tie-High on right */}
            <rect x={630} y={136} width={72} height={42} rx={10} fill="#0284c7" stroke="#38bdf8" strokeWidth={1.8} />
            <text x={666} y={154} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#e0f2fe" fontFamily="IBM Plex Mono, monospace">
              {isInc ? 'CONST +1' : 'CONST −1'}
            </text>
            <text x={666} y={170} textAnchor="middle" fontSize={13} fontWeight={800} fill="#ffffff" fontFamily="IBM Plex Mono, monospace">
              1
            </text>

            {/* 4 cascaded stages: visual left-to-right is bit 3 (MSB) to bit 0 (LSB) */}
            {[3, 2, 1, 0].map((bitIdx, col) => {
              const cx = 175 + col * 135;
              const stage = isInc ? incRes.stages[bitIdx] : decRes.stages[bitIdx];
              const cinOrBin = isInc
                ? (stage as (typeof incRes.stages)[number]).cin
                : (stage as (typeof decRes.stages)[number]).bin;
              const outBit = isInc
                ? (stage as (typeof incRes.stages)[number]).s
                : (stage as (typeof decRes.stages)[number]).d;
              const coutOrBout = isInc
                ? (stage as (typeof incRes.stages)[number]).cout
                : (stage as (typeof decRes.stages)[number]).bout;

              return (
                <g key={bitIdx}>
                  {/* Input wire from A_i */}
                  <LogicWire points={`${cx},78 ${cx},124`} high={stage.a === 1} />
                  {/* Output wire to S_i / D_i */}
                  <LogicWire points={`${cx},190 ${cx},246`} high={outBit === 1} />

                  {/* Carry/borrow wire into right side of block */}
                  <LogicWire
                    points={`${cx + 91},157 ${cx + 44},157`}
                    high={cinOrBin === 1}
                    accent={isInc ? 'sky' : 'amber'}
                    label={String(cinOrBin)}
                    labelX={cx + 68}
                    labelY={137}
                  />

                  {/* Final Cout/Bout wire from bit 3 leftwards */}
                  {bitIdx === 3 && (
                    <LogicWire
                      points={`${cx - 44},157 92,157`}
                      high={coutOrBout === 1}
                      accent={isInc ? 'sky' : 'amber'}
                    />
                  )}

                  {/* HA / HS Block */}
                  <rect
                    x={cx - 44}
                    y={124}
                    width={88}
                    height={66}
                    rx={12}
                    fill="#0f172a"
                    stroke={coutOrBout === 1 ? (isInc ? '#38bdf8' : '#f59e0b') : '#475569'}
                    strokeWidth={2}
                  />
                  <text x={cx} y={150} textAnchor="middle" fontSize={12} fontWeight={800} fill="#ffffff" fontFamily="IBM Plex Mono, monospace">
                    {isInc ? `HA${bitIdx}` : `HS${bitIdx}`}
                  </text>
                  <text x={cx} y={170} textAnchor="middle" fontSize={9.5} fill="#94a3b8" fontFamily="IBM Plex Mono, monospace">
                    {stage.a}{isInc ? '+' : '−'}{cinOrBin} → {outBit}
                  </text>

                  {/* Clickable Input Switch */}
                  <BitSwitchNode
                    x={cx}
                    y={52}
                    label={`A${bitIdx}`}
                    value={stage.a}
                    onToggle={() => {
                      const next = [...aBits] as [Bit, Bit, Bit, Bit];
                      next[3 - bitIdx] = (next[3 - bitIdx] ^ 1) as Bit;
                      setABits(next);
                    }}
                  />

                  {/* Output LED */}
                  <BitOutNode
                    x={cx}
                    y={270}
                    label={isInc ? `S${bitIdx}` : `D${bitIdx}`}
                    value={outBit}
                    accent="emerald"
                  />
                </g>
              );
            })}

            <BitOutNode
              x={60}
              y={157}
              label={isInc ? 'COUT' : 'BOUT'}
              value={endFlag}
              accent={isInc ? 'sky' : 'amber'}
            />
          </CircuitCanvas>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <ComponentControlPanel title="4-Bit Input & Quick Tests">
            <div className="space-y-4">
              <BitVectorControl
                label="Input Word A (A3 A2 A1 A0)"
                bits={aBits}
                bitNames={['A3', 'A2', 'A1', 'A0']}
                onChange={(next) => setABits(next as [Bit, Bit, Bit, Bit])}
              />

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Try Ripple Presets
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(isInc
                    ? [
                        { label: '0111 (7→8)', val: [0, 1, 1, 1] },
                        { label: '1111 (Rollover!)', val: [1, 1, 1, 1] },
                        { label: '0000 (0→1)', val: [0, 0, 0, 0] },
                        { label: '1010 (10→11)', val: [1, 0, 1, 0] },
                      ]
                    : [
                        { label: '1000 (8→7)', val: [1, 0, 0, 0] },
                        { label: '0000 (Underflow!)', val: [0, 0, 0, 0] },
                        { label: '1111 (15→14)', val: [1, 1, 1, 1] },
                        { label: '0100 (4→3)', val: [0, 1, 0, 0] },
                      ]
                  ).map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setABits(p.val as [Bit, Bit, Bit, Bit])}
                      className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-400 cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-slate-100/80 dark:bg-slate-900/80 border border-slate-300/60 dark:border-white/10 p-3 text-xs font-mono space-y-1">
                <div className="text-slate-500 dark:text-slate-400">Live Result</div>
                <div className="text-sm font-bold text-slate-950 dark:text-cyan-200 tabular-nums">
                  {aBits.join('')} {isInc ? '+ 0001' : '− 0001'} = {resultBits.join('')}
                </div>
              </div>
            </div>
          </ComponentControlPanel>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 8. 1-Bit Magnitude Comparator Simulator
 * ========================================================================== */
const MagnitudeComparator1BitSim: React.FC = () => {
  const [a, setA] = useState<Bit>(1);
  const [b, setB] = useState<Bit>(0);
  const res = eval1BitComparator(a, b);

  const verdict = res.aGtB ? 'A > B' : res.aEqB ? 'A = B' : 'A < B';

  usePublishSimulationContext({
    simulation_state: { input_a: a, input_b: b },
    simulation_results: {
      verdict,
      a_greater_than_b: res.aGtB,
      a_equals_b: res.aEqB,
      a_less_than_b: res.aLtB,
    },
  });

  return (
    <div className="space-y-5">
      <StatusBanner
        status={{
          level: 'nominal',
          label: `Comparison Result: ${verdict} (A = ${a}, B = ${b})`,
          detail: 'Exactly ONE of the three mutually exclusive outputs (A>B, A=B, A<B) is HIGH for every input combination.',
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <CircuitCanvas
            title="1-Bit Magnitude Comparator (A>B = A·B', A=B = A⊙B, A<B = A'·B)"
            viewBox="0 0 680 340"
            flowMode="none"
            onFlowModeChange={() => {}}
            paused={false}
            onTogglePause={() => {}}
            onReset={() => {
              setA(0);
              setB(0);
            }}
            hideFlowControls
          >
            {/* A distribution */}
            <LogicWire points="104,90 318,90" high={a === 1} />
            <LogicWire points="160,90 160,162 318,162" high={a === 1} />
            <LogicWire points="160,162 160,248 205,248" high={a === 1} />
            <circle cx={160} cy={90} r={4} fill={a === 1 ? '#10b981' : '#64748b'} />
            <circle cx={160} cy={162} r={4} fill={a === 1 ? '#10b981' : '#64748b'} />

            {/* B distribution */}
            <LogicWire points="104,272 318,272" high={b === 1} />
            <LogicWire points="186,272 186,186 318,186" high={b === 1} />
            <LogicWire points="186,186 186,114 205,114" high={b === 1} />
            <circle cx={186} cy={272} r={4} fill={b === 1 ? '#10b981' : '#64748b'} />
            <circle cx={186} cy={186} r={4} fill={b === 1 ? '#10b981' : '#64748b'} />

            {/* Inverted lines */}
            <LogicWire points="274,114 318,114" high={b === 0} accent="amber" />
            <LogicWire points="274,248 318,248" high={a === 0} accent="amber" />

            {/* Output lines */}
            <LogicWire points="402,102 536,102" high={res.aGtB === 1} accent="sky" />
            <LogicWire points="402,174 536,174" high={res.aEqB === 1} accent="emerald" />
            <LogicWire points="402,260 536,260" high={res.aLtB === 1} accent="amber" />

            <BitSwitchNode x={76} y={90} label="A" value={a} onToggle={() => setA((a ^ 1) as Bit)} />
            <BitSwitchNode x={76} y={272} label="B" value={b} onToggle={() => setB((b ^ 1) as Bit)} />

            <LogicGateWidget x={238} y={114} gate="NOT" outputHigh={b === 0} label="B'" scale={0.78} />
            <LogicGateWidget x={238} y={248} gate="NOT" outputHigh={a === 0} label="A'" scale={0.78} />

            <LogicGateWidget x={360} y={102} gate="AND" outputHigh={res.aGtB === 1} label="A·B'" scale={0.9} />
            <LogicGateWidget x={360} y={174} gate="XNOR" outputHigh={res.aEqB === 1} label="A⊙B" scale={0.9} />
            <LogicGateWidget x={360} y={260} gate="AND" outputHigh={res.aLtB === 1} label="A'·B" scale={0.9} />

            <BitOutNode x={574} y={102} label="A > B" value={res.aGtB} accent="sky" />
            <BitOutNode x={574} y={174} label="A = B" value={res.aEqB} accent="emerald" />
            <BitOutNode x={574} y={260} label="A < B" value={res.aLtB} accent="amber" />
          </CircuitCanvas>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <ComponentControlPanel title="Input Bits">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setA((a ^ 1) as Bit)}
                className={`py-2.5 rounded-xl border text-xs font-mono font-bold cursor-pointer ${
                  a === 1 ? 'bg-emerald-600 border-emerald-500 text-white' : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                Input A = {a}
              </button>
              <button
                type="button"
                onClick={() => setB((b ^ 1) as Bit)}
                className={`py-2.5 rounded-xl border text-xs font-mono font-bold cursor-pointer ${
                  b === 1 ? 'bg-emerald-600 border-emerald-500 text-white' : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                Input B = {b}
              </button>
            </div>
          </ComponentControlPanel>

          <InteractiveTruthTable
            headers={['A', 'B', 'A>B', 'A=B', 'A<B']}
            outputStartIndex={2}
            caption="Mutually exclusive"
            rows={[
              [0, 0],
              [0, 1],
              [1, 0],
              [1, 1],
            ].map(([ra, rb]) => {
              const r = eval1BitComparator(ra as Bit, rb as Bit);
              return {
                values: [ra, rb, r.aGtB, r.aEqB, r.aLtB],
                active: ra === a && rb === b,
                onSelect: () => {
                  setA(ra as Bit);
                  setB(rb as Bit);
                },
              };
            })}
          />
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 9. 2-Bit Binary Multiplier Simulator
 * ========================================================================== */
const Multiplier2BitSim: React.FC = () => {
  const [aBits, setABits] = useState<[Bit, Bit]>([1, 1]);
  const [bBits, setBBits] = useState<[Bit, Bit]>([1, 1]);
  const res = eval2BitMultiplier(aBits, bBits);
  const { a0b0, a1b0, a0b1, a1b1 } = res.partials;

  usePublishSimulationContext({
    simulation_state: {
      input_a_binary: aBits.join(''),
      input_a_decimal: res.aDec,
      input_b_binary: bBits.join(''),
      input_b_decimal: res.bDec,
    },
    simulation_results: {
      product_binary: res.productBitsMsb.join(''),
      product_decimal: res.productDec,
      partial_products: `A0B0=${a0b0}, A1B0=${a1b0}, A0B1=${a0b1}, A1B1=${a1b1}`,
    },
  });

  return (
    <div className="space-y-5">
      <StatusBanner
        status={{
          level: 'nominal',
          label: `Binary Product: ${aBits.join('')} (${res.aDec}) × ${bBits.join('')} (${res.bDec}) = ${res.productBitsMsb.join('')}₂ (Decimal ${res.productDec})`,
          detail: '4 AND gates compute the partial products in parallel, then 2 Half Adders align and sum the columns into a 4-bit product (0 to 9).',
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <CircuitCanvas
            title="2-Bit Array Multiplier (4 AND Gates + 2 Half Adders)"
            viewBox="0 0 720 340"
            flowMode="none"
            onFlowModeChange={() => {}}
            paused={false}
            onTogglePause={() => {}}
            onReset={() => {
              setABits([1, 0]);
              setBBits([1, 1]);
            }}
            hideFlowControls
          >
            {/* 4 Partial Product AND boxes */}
            {[
              { id: 'A0·B0', val: a0b0, x: 140, y: 72 },
              { id: 'A1·B0', val: a1b0, x: 140, y: 146 },
              { id: 'A0·B1', val: a0b1, x: 140, y: 214 },
              { id: 'A1·B1', val: a1b1, x: 140, y: 286 },
            ].map((pp) => (
              <g key={pp.id}>
                <rect
                  x={pp.x - 52}
                  y={pp.y - 22}
                  width={104}
                  height={44}
                  rx={10}
                  fill={pp.val ? '#065f46' : '#0f172a'}
                  stroke={pp.val ? '#34d399' : '#475569'}
                  strokeWidth={1.8}
                />
                <text x={pp.x} y={pp.y - 3} textAnchor="middle" fontSize={10} fontWeight={700} fill="#cbd5e1" fontFamily="IBM Plex Mono, monospace">
                  AND ({pp.id})
                </text>
                <text x={pp.x} y={pp.y + 14} textAnchor="middle" fontSize={13} fontWeight={800} fill="#ffffff" fontFamily="IBM Plex Mono, monospace">
                  = {pp.val}
                </text>
              </g>
            ))}

            {/* Wires from AND gates to outputs / Half Adders */}
            <LogicWire points="192,72 608,72" high={a0b0 === 1} label={String(a0b0)} labelX={400} labelY={72} />
            <LogicWire points="192,146 285,146" high={a1b0 === 1} />
            <LogicWire points="192,214 245,214 245,176 285,176" high={a0b1 === 1} />
            <LogicWire points="192,286 432,286" high={a1b1 === 1} />

            {/* HA1 */}
            <rect x={285} y={128} width={110} height={68} rx={12} fill="#0f172a" stroke="#38bdf8" strokeWidth={1.8} />
            <text x={340} y={152} textAnchor="middle" fontSize={12} fontWeight={800} fill="#ffffff" fontFamily="IBM Plex Mono, monospace">
              HA1
            </text>
            <text x={340} y={172} textAnchor="middle" fontSize={10} fill="#94a3b8" fontFamily="IBM Plex Mono, monospace">
              S={res.ha1.sum} · C={res.ha1.carry}
            </text>

            {/* HA1 outputs */}
            <LogicWire points="395,146 608,146" high={res.ha1.sum === 1} />
            <LogicWire points="395,176 414,176 414,254 432,254" high={res.ha1.carry === 1} accent="sky" label={String(res.ha1.carry)} labelX={414} labelY={216} />

            {/* HA2 */}
            <rect x={432} y={236} width={110} height={68} rx={12} fill="#0f172a" stroke="#38bdf8" strokeWidth={1.8} />
            <text x={487} y={260} textAnchor="middle" fontSize={12} fontWeight={800} fill="#ffffff" fontFamily="IBM Plex Mono, monospace">
              HA2
            </text>
            <text x={487} y={280} textAnchor="middle" fontSize={10} fill="#94a3b8" fontFamily="IBM Plex Mono, monospace">
              S={res.ha2.sum} · C={res.ha2.carry}
            </text>

            {/* HA2 outputs */}
            <LogicWire points="542,252 575,252 575,216 608,216" high={res.ha2.sum === 1} />
            <LogicWire points="542,286 608,286" high={res.ha2.carry === 1} accent="sky" />

            {/* 4 Product LEDs */}
            <BitOutNode x={642} y={72} label="P0 (×1)" value={res.productBitsMsb[3]} accent="emerald" />
            <BitOutNode x={642} y={146} label="P1 (×2)" value={res.productBitsMsb[2]} accent="emerald" />
            <BitOutNode x={642} y={216} label="P2 (×4)" value={res.productBitsMsb[1]} accent="emerald" />
            <BitOutNode x={642} y={286} label="P3 (×8)" value={res.productBitsMsb[0]} accent="sky" />
          </CircuitCanvas>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <ComponentControlPanel title="2-Bit Operands">
            <div className="space-y-4">
              <BitVectorControl
                label="Multiplicand A (0–3)"
                bits={aBits}
                bitNames={['A1', 'A0']}
                onChange={(next) => setABits(next as [Bit, Bit])}
              />
              <BitVectorControl
                label="Multiplier B (0–3)"
                bits={bBits}
                bitNames={['B1', 'B0']}
                accent="emerald"
                onChange={(next) => setBBits(next as [Bit, Bit])}
              />

              {/* Aligned Binary Long Multiplication View */}
              <div className="rounded-xl bg-slate-100/80 dark:bg-slate-900/80 border border-slate-300/60 dark:border-white/10 p-3.5 font-mono text-xs space-y-1">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                  Column-by-Column Multiplication
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">A × B</span>
                  <span className="tracking-widest font-bold text-slate-900 dark:text-white">
                    {aBits.join('')} × {bBits.join('')}
                  </span>
                </div>
                <div className="flex justify-between text-emerald-700 dark:text-emerald-300">
                  <span>Row 0 (×B0)</span>
                  <span className="tracking-widest">  {a1b0}{a0b0}</span>
                </div>
                <div className="flex justify-between text-sky-700 dark:text-sky-300 border-b border-slate-300 dark:border-slate-700 pb-1">
                  <span>Row 1 (×B1≪1)</span>
                  <span className="tracking-widest"> {a1b1}{a0b1}·</span>
                </div>
                <div className="flex justify-between font-bold text-slate-950 dark:text-cyan-200 pt-1">
                  <span>Product P3..P0</span>
                  <span className="tracking-widest">
                    {res.productBitsMsb.join('')} ({res.productDec})
                  </span>
                </div>
              </div>
            </div>
          </ComponentControlPanel>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 10. 2-Bit Carry Look-Ahead Adder (CLA) Simulator
 * ========================================================================== */
const ClaAdder2BitSim: React.FC = () => {
  const [aBits, setABits] = useState<[Bit, Bit]>([1, 1]);
  const [bBits, setBBits] = useState<[Bit, Bit]>([0, 1]);
  const [c0, setC0] = useState<Bit>(1);
  const res = eval2BitClaAdder(aBits, bBits, c0);

  const [a1, a0] = aBits;
  const [b1, b0] = bBits;
  const termP0C0 = (res.p0 & c0) as Bit;
  const termP1G0 = (res.p1 & res.g0) as Bit;
  const termP1P0C0 = (res.p1 & res.p0 & c0) as Bit;

  usePublishSimulationContext({
    simulation_state: {
      input_a_binary: aBits.join(''),
      input_b_binary: bBits.join(''),
      carry_in_c0: c0,
    },
    simulation_results: {
      propagate_bits: `P0=${res.p0}, P1=${res.p1}`,
      generate_bits: `G0=${res.g0}, G1=${res.g1}`,
      carry_c1: res.c1,
      carry_c2: res.c2,
      sum_bits: res.sumBitsMsb.join(''),
      total_binary: `${res.c2}${res.sumBitsMsb.join('')}`,
      total_decimal: res.totalDec,
    },
  });

  return (
    <div className="space-y-5">
      <StatusBanner
        status={{
          level: 'nominal',
          label: `Fast CLA Sum: ${aBits.join('')} (${res.aDec}) + ${bBits.join('')} (${res.bDec}) + C0(${c0}) = ${res.c2}${res.sumBitsMsb.join('')}₂ (Decimal ${res.totalDec})`,
          detail: `All 11 logic gates operate in parallel layers: Stage 1 (4 XOR/AND gates for P & G) → Stage 2 (3 AND + 2 OR gates for C1=${res.c1}, C2=${res.c2}) → Stage 3 (2 XOR Sum gates for S0=${res.sumBitsMsb[1]}, S1=${res.sumBitsMsb[0]}).`,
        }}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8">
          <CircuitCanvas
            title="2-Bit Carry Look-Ahead Adder — Full Gate-Level Schematic (XOR · AND · OR)"
            viewBox="0 0 820 450"
            flowMode="none"
            onFlowModeChange={() => {}}
            paused={false}
            onTogglePause={() => {}}
            onReset={() => {
              setABits([1, 1]);
              setBBits([0, 1]);
              setC0(1);
            }}
            hideFlowControls
          >
            {/* Stage Column Guides */}
            <rect x={148} y={14} width={112} height={422} rx={12} fill="#6366f1" fillOpacity={0.05} stroke="#6366f1" strokeOpacity={0.22} strokeDasharray="4 4" />
            <text x={204} y={30} textAnchor="middle" fontSize={9.5} fontWeight={800} fill="#818cf8" fontFamily="IBM Plex Mono, monospace">
              1. P &amp; G GATES
            </text>

            <rect x={324} y={14} width={262} height={422} rx={12} fill="#0ea5e9" fillOpacity={0.05} stroke="#0ea5e9" strokeOpacity={0.22} strokeDasharray="4 4" />
            <text x={455} y={30} textAnchor="middle" fontSize={9.5} fontWeight={800} fill="#38bdf8" fontFamily="IBM Plex Mono, monospace">
              2. CARRY LOOK-AHEAD LOGIC (AND → OR)
            </text>

            <rect x={614} y={14} width={104} height={422} rx={12} fill="#10b981" fillOpacity={0.05} stroke="#10b981" strokeOpacity={0.22} strokeDasharray="4 4" />
            <text x={666} y={30} textAnchor="middle" fontSize={9.5} fontWeight={800} fill="#34d399" fontFamily="IBM Plex Mono, monospace">
              3. SUM XORs
            </text>

            {/* ================= INPUT WIRES TO STAGE 1 ================= */}
            {/* A0 -> XOR(P0) top & AND(G0) top */}
            <LogicWire points="82,60 184,60" high={a0 === 1} />
            <LogicWire points="108,60 108,126 184,126" high={a0 === 1} />
            <circle cx={108} cy={60} r={3.5} fill={a0 ? '#10b981' : '#64748b'} />

            {/* B0 -> XOR(P0) bot & AND(G0) bot */}
            <LogicWire points="82,126 124,126 124,76 184,76" high={b0 === 1} />
            <LogicWire points="124,126 124,142 184,142" high={b0 === 1} />
            <circle cx={124} cy={126} r={3.5} fill={b0 ? '#10b981' : '#64748b'} />

            {/* A1 -> XOR(P1) top & AND(G1) top */}
            <LogicWire points="82,310 184,310" high={a1 === 1} />
            <LogicWire points="108,310 108,376 184,376" high={a1 === 1} />
            <circle cx={108} cy={310} r={3.5} fill={a1 ? '#10b981' : '#64748b'} />

            {/* B1 -> XOR(P1) bot & AND(G1) bot */}
            <LogicWire points="82,376 124,376 124,326 184,326" high={b1 === 1} />
            <LogicWire points="124,376 124,392 184,392" high={b1 === 1} />
            <circle cx={124} cy={376} r={3.5} fill={b1 ? '#10b981' : '#64748b'} />

            {/* ================= STAGE 1 OUTPUT BUSES ================= */}
            {/* P0 bus: feeds S0 XOR top (y=68), AND(P0·C0) top (y=168), AND(P1·P0·C0) mid (y=328) */}
            <LogicWire points="222,68 644,68" high={res.p0 === 1} label={`P0=${res.p0}`} labelX={276} labelY={52} />
            <LogicWire points="292,68 292,168 386,168" high={res.p0 === 1} />
            <LogicWire points="292,168 292,328 386,328" high={res.p0 === 1} />
            <circle cx={292} cy={68} r={3.5} fill={res.p0 ? '#10b981' : '#64748b'} />
            <circle cx={292} cy={168} r={3.5} fill={res.p0 ? '#10b981' : '#64748b'} />

            {/* G0 bus: feeds OR(C1) top (y=142) and AND(P1·G0) top (y=244) */}
            <LogicWire points="222,134 524,134" high={res.g0 === 1} accent="amber" label={`G0=${res.g0}`} labelX={276} labelY={118} />
            <LogicWire points="310,134 310,244 386,244" high={res.g0 === 1} accent="amber" />
            <circle cx={310} cy={134} r={3.5} fill={res.g0 ? '#f59e0b' : '#64748b'} />

            {/* C0 bus: feeds S0 XOR bot (y=84), AND(P0·C0) bot (y=184), AND(P1·P0·C0) bot (y=338) */}
            <LogicWire points="82,202 344,202" high={c0 === 1} accent="sky" />
            <LogicWire points="344,202 344,184 386,184" high={c0 === 1} accent="sky" />
            <LogicWire points="344,202 344,338 386,338" high={c0 === 1} accent="sky" />
            <LogicWire points="344,184 344,84 644,84" high={c0 === 1} accent="sky" />
            <circle cx={344} cy={202} r={3.5} fill={c0 ? '#38bdf8' : '#64748b'} />
            <circle cx={344} cy={184} r={3.5} fill={c0 ? '#38bdf8' : '#64748b'} />

            {/* P1 bus: feeds AND(P1·G0) bot (y=260), AND(P1·P0·C0) top (y=318), and S1 XOR bot (y=222) */}
            <LogicWire points="222,318 386,318" high={res.p1 === 1} label={`P1=${res.p1}`} labelX={276} labelY={302} />
            <LogicWire points="326,318 326,260 386,260" high={res.p1 === 1} />
            <LogicWire points="326,260 326,222 644,222" high={res.p1 === 1} />
            <circle cx={326} cy={318} r={3.5} fill={res.p1 ? '#10b981' : '#64748b'} />
            <circle cx={326} cy={260} r={3.5} fill={res.p1 ? '#10b981' : '#64748b'} />

            {/* G1 bus: feeds OR(C2) bottom input (y=364) */}
            <LogicWire points="222,384 494,384 494,364 524,364" high={res.g1 === 1} accent="amber" label={`G1=${res.g1}`} labelX={276} labelY={402} />

            {/* ================= STAGE 2: CLA AND -> OR WIRES ================= */}
            {/* AND(P0·C0) -> OR(C1) bottom */}
            <LogicWire points="419,176 488,176 488,154 524,154" high={termP0C0 === 1} accent="sky" label={String(termP0C0)} labelX={456} labelY={176} />

            {/* AND(P1·G0) -> OR(C2) top */}
            <LogicWire points="419,252 478,252 478,342 524,342" high={termP1G0 === 1} accent="sky" label={String(termP1G0)} labelX={450} labelY={252} />

            {/* AND(P1·P0·C0) -> OR(C2) middle */}
            <LogicWire points="419,328 462,328 462,353 524,353" high={termP1P0C0 === 1} accent="sky" label={String(termP1P0C0)} labelX={444} labelY={312} />

            {/* OR(C1) output -> S1 XOR top (y=206) */}
            <LogicWire points="560,144 596,144 596,206 644,206" high={res.c1 === 1} accent="sky" label={`C1=${res.c1}`} labelX={596} labelY={126} />

            {/* OR(C2) output -> C2 OUT */}
            <LogicWire points="560,353 736,353" high={res.c2 === 1} accent="sky" label={`C2=${res.c2}`} labelX={660} labelY={353} />

            {/* Stage 3 Sum XOR outputs -> S0 & S1 */}
            <LogicWire points="682,76 736,76" high={res.sumBitsMsb[1] === 1} />
            <LogicWire points="682,214 736,214" high={res.sumBitsMsb[0] === 1} />

            {/* ================= CLICKABLE INPUT SWITCHES ================= */}
            <BitSwitchNode x={54} y={60} label="A0" value={a0} onToggle={() => setABits([a1, (a0 ^ 1) as Bit])} />
            <BitSwitchNode x={54} y={126} label="B0" value={b0} onToggle={() => setBBits([b1, (b0 ^ 1) as Bit])} />
            <BitSwitchNode x={54} y={202} label="C0" value={c0} onToggle={() => setC0((c0 ^ 1) as Bit)} />
            <BitSwitchNode x={54} y={310} label="A1" value={a1} onToggle={() => setABits([(a1 ^ 1) as Bit, a0])} />
            <BitSwitchNode x={54} y={376} label="B1" value={b1} onToggle={() => setBBits([(b1 ^ 1) as Bit, b0])} />

            {/* ================= STAGE 1: P/G LOGIC GATES ================= */}
            <LogicGateWidget x={204} y={68} gate="XOR" outputHigh={res.p0 === 1} scale={0.7} label="P0" />
            <LogicGateWidget x={204} y={134} gate="AND" outputHigh={res.g0 === 1} scale={0.7} label="G0" />
            <LogicGateWidget x={204} y={318} gate="XOR" outputHigh={res.p1 === 1} scale={0.7} label="P1" />
            <LogicGateWidget x={204} y={384} gate="AND" outputHigh={res.g1 === 1} scale={0.7} label="G1" />

            {/* ================= STAGE 2: CLA PRODUCT AND & CARRY OR GATES ================= */}
            <LogicGateWidget x={402} y={176} gate="AND" outputHigh={termP0C0 === 1} scale={0.68} label="P0·C0" />
            <LogicGateWidget x={402} y={252} gate="AND" outputHigh={termP1G0 === 1} scale={0.68} label="P1·G0" />
            <LogicGateWidget x={402} y={328} gate="AND" outputHigh={termP1P0C0 === 1} scale={0.68} label="P1·P0·C0" />

            <LogicGateWidget x={542} y={144} gate="OR" outputHigh={res.c1 === 1} scale={0.72} label="C1" />
            <LogicGateWidget x={542} y={353} gate="OR" outputHigh={res.c2 === 1} scale={0.74} label="C2" />

            {/* ================= STAGE 3: FINAL SUM XOR GATES ================= */}
            <LogicGateWidget x={664} y={76} gate="XOR" outputHigh={res.sumBitsMsb[1] === 1} scale={0.72} label="S0" />
            <LogicGateWidget x={664} y={214} gate="XOR" outputHigh={res.sumBitsMsb[0] === 1} scale={0.72} label="S1" />

            {/* ================= OUTPUT LEDS ================= */}
            <BitOutNode x={768} y={76} label="S0 (×1)" value={res.sumBitsMsb[1]} accent="emerald" />
            <BitOutNode x={768} y={214} label="S1 (×2)" value={res.sumBitsMsb[0]} accent="emerald" />
            <BitOutNode x={768} y={353} label="C2 (×4)" value={res.c2} accent="sky" />
          </CircuitCanvas>
        </div>

        <div className="xl:col-span-4 space-y-4">
          <ComponentControlPanel title="2-Bit CLA Inputs">
            <div className="space-y-4">
              <BitVectorControl
                label="Input A (0–3)"
                bits={aBits}
                bitNames={['A1', 'A0']}
                onChange={(next) => setABits(next as [Bit, Bit])}
              />
              <BitVectorControl
                label="Input B (0–3)"
                bits={bBits}
                bitNames={['B1', 'B0']}
                accent="emerald"
                onChange={(next) => setBBits(next as [Bit, Bit])}
              />
              <button
                type="button"
                onClick={() => setC0((c0 ^ 1) as Bit)}
                className={`w-full py-2.5 rounded-xl border text-xs font-mono font-bold cursor-pointer ${
                  c0 === 1 ? 'bg-sky-600 border-sky-500 text-white' : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                Carry-In C0 = {c0}
              </button>

              {/* Live Gate-by-Gate Boolean Readout */}
              <div className="rounded-xl bg-slate-100/80 dark:bg-slate-900/80 border border-slate-300/60 dark:border-white/10 p-3.5 text-xs font-mono space-y-1.5">
                <div className="font-bold text-slate-800 dark:text-slate-100 mb-1">
                  Live Gate Equations
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">P0 = A0 ⊕ B0</span>
                  <span className={res.p0 ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-400'}>{res.p0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">G0 = A0 · B0</span>
                  <span className={res.g0 ? 'text-amber-600 dark:text-amber-400 font-bold' : 'text-slate-400'}>{res.g0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">P1 = A1 ⊕ B1</span>
                  <span className={res.p1 ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-400'}>{res.p1}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">G1 = A1 · B1</span>
                  <span className={res.g1 ? 'text-amber-600 dark:text-amber-400 font-bold' : 'text-slate-400'}>{res.g1}</span>
                </div>
                <div className="border-t border-slate-300/60 dark:border-white/10 pt-1.5 flex justify-between">
                  <span className="text-slate-600 dark:text-slate-300">C1 = G0 + P0·C0</span>
                  <span className={res.c1 ? 'text-sky-600 dark:text-sky-400 font-bold' : 'text-slate-400'}>{res.c1}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-300">C2 = G1 + P1·G0 + P1·P0·C0</span>
                  <span className={res.c2 ? 'text-sky-600 dark:text-sky-400 font-bold' : 'text-slate-400'}>{res.c2}</span>
                </div>
                <div className="border-t border-slate-300/60 dark:border-white/10 pt-1.5 flex justify-between">
                  <span className="text-slate-600 dark:text-slate-300">S0 = P0 ⊕ C0 · S1 = P1 ⊕ C1</span>
                  <span className="text-emerald-600 dark:text-emerald-300 font-bold">
                    {res.sumBitsMsb[1]}, {res.sumBitsMsb[0]}
                  </span>
                </div>
              </div>
            </div>
          </ComponentControlPanel>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 11. 4-Bit Ripple Carry Adder & 12. 4-Bit Ripple Carry Subtractor
 * ========================================================================== */
const Ripple4BitSim: React.FC<{ mode: 'add' | 'sub' }> = ({ mode }) => {
  const isAdd = mode === 'add';
  const [aBits, setABits] = useState<[Bit, Bit, Bit, Bit]>(isAdd ? [0, 1, 1, 1] : [1, 0, 1, 0]);
  const [bBits, setBBits] = useState<[Bit, Bit, Bit, Bit]>(isAdd ? [0, 1, 0, 1] : [0, 0, 1, 1]);
  const [cinOrBin, setCinOrBin] = useState<Bit>(0);

  const addRes = eval4BitRippleAdder(aBits, bBits, cinOrBin);
  const subRes = eval4BitRippleSubtractor(aBits, bBits, cinOrBin);
  const endFlag = isAdd ? addRes.cout : subRes.bout;

  usePublishSimulationContext({
    simulation_state: {
      mode: isAdd ? '4-Bit Ripple Carry Adder' : '4-Bit Ripple Carry Subtractor',
      input_a_binary: aBits.join(''),
      input_a_decimal: bitsToInt(aBits),
      input_b_binary: bBits.join(''),
      input_b_decimal: bitsToInt(bBits),
      [isAdd ? 'carry_in' : 'borrow_in']: cinOrBin,
    },
    simulation_results: isAdd
      ? {
          sum_binary: addRes.sumBitsMsb.join(''),
          carry_out: addRes.cout,
          total_decimal: addRes.totalDec,
        }
      : {
          diff_binary: subRes.diffBitsMsb.join(''),
          borrow_out: subRes.bout,
          signed_result: subRes.signedDec,
        },
  });

  return (
    <div className="space-y-5">
      <StatusBanner
        status={{
          level: endFlag === 1 ? 'warning' : 'nominal',
          label: isAdd
            ? `4-Bit Addition: ${aBits.join('')} (${addRes.aDec}) + ${bBits.join('')} (${addRes.bDec})${cinOrBin ? ' + 1' : ''} = ${addRes.cout}${addRes.sumBitsMsb.join('')}₂ (Decimal ${addRes.totalDec})`
            : `4-Bit Subtraction: ${aBits.join('')} (${subRes.aDec}) − ${bBits.join('')} (${subRes.bDec})${cinOrBin ? ' − 1' : ''} = ${subRes.diffBitsMsb.join('')}₂ (Signed ${subRes.signedDec}, Bout=${subRes.bout})`,
          detail: isAdd
            ? 'Watch the glowing blue Carry wire ripple right-to-left from FA0 (LSB) → FA1 → FA2 → FA3 (MSB) → Cout.'
            : subRes.bout === 1
              ? 'Underflow (A < B): Bout = 1 indicates a negative result; the 4-bit difference is shown in 2’s complement.'
              : 'Watch the amber Borrow wire ripple right-to-left from FS0 (LSB) → FS1 → FS2 → FS3 (MSB) → Bout.',
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <CircuitCanvas
            title={
              isAdd
                ? '4-Bit Ripple Carry Adder (4 Cascaded Full Adders · MSB ← LSB)'
                : '4-Bit Ripple Carry Subtractor (4 Cascaded Full Subtractors · MSB ← LSB)'
            }
            viewBox="0 0 740 330"
            flowMode="none"
            onFlowModeChange={() => {}}
            paused={false}
            onTogglePause={() => {}}
            onReset={() => {
              setABits(isAdd ? [0, 1, 1, 1] : [1, 0, 1, 0]);
              setBBits(isAdd ? [0, 1, 0, 1] : [0, 0, 1, 1]);
              setCinOrBin(0);
            }}
            hideFlowControls
          >
            {/* Cin/Bin switch on far right */}
            <BitSwitchNode
              x={688}
              y={168}
              label={isAdd ? 'Cin' : 'Bin'}
              value={cinOrBin}
              onToggle={() => setCinOrBin((cinOrBin ^ 1) as Bit)}
            />

            {[3, 2, 1, 0].map((bitIdx, col) => {
              const cx = 185 + col * 140;
              const stage = isAdd ? addRes.stages[bitIdx] : subRes.stages[bitIdx];
              const cIn = isAdd
                ? (stage as (typeof addRes.stages)[number]).cin
                : (stage as (typeof subRes.stages)[number]).bin;
              const cOut = isAdd
                ? (stage as (typeof addRes.stages)[number]).cout
                : (stage as (typeof subRes.stages)[number]).bout;
              const outBit = isAdd
                ? (stage as (typeof addRes.stages)[number]).sum
                : (stage as (typeof subRes.stages)[number]).diff;

              return (
                <g key={bitIdx}>
                  {/* A_i and B_i inputs */}
                  <LogicWire points={`${cx - 22},84 ${cx - 22},132`} high={stage.a === 1} />
                  <LogicWire points={`${cx + 22},84 ${cx + 22},132`} high={stage.b === 1} />

                  {/* Output wire */}
                  <LogicWire points={`${cx},204 ${cx},256`} high={outBit === 1} />

                  {/* Ripple wire into right of block */}
                  <LogicWire
                    points={`${col === 3 ? 660 : cx + 96},168 ${cx + 46},168`}
                    high={cIn === 1}
                    accent={isAdd ? 'sky' : 'amber'}
                    label={String(cIn)}
                    labelX={cx + 70}
                    labelY={148}
                  />

                  {/* Final Cout/Bout wire */}
                  {bitIdx === 3 && (
                    <LogicWire
                      points={`${cx - 46},168 94,168`}
                      high={cOut === 1}
                      accent={isAdd ? 'sky' : 'amber'}
                    />
                  )}

                  {/* FA/FS Box */}
                  <rect
                    x={cx - 46}
                    y={132}
                    width={92}
                    height={72}
                    rx={12}
                    fill="#0f172a"
                    stroke={cOut === 1 ? (isAdd ? '#38bdf8' : '#f59e0b') : '#475569'}
                    strokeWidth={2}
                  />
                  <text x={cx} y={160} textAnchor="middle" fontSize={12} fontWeight={800} fill="#ffffff" fontFamily="IBM Plex Mono, monospace">
                    {isAdd ? `FA${bitIdx}` : `FS${bitIdx}`}
                  </text>
                  <text x={cx} y={182} textAnchor="middle" fontSize={9.5} fill="#94a3b8" fontFamily="IBM Plex Mono, monospace">
                    {stage.a}{isAdd ? '+' : '−'}{stage.b}{isAdd ? '+' : '−'}{cIn}
                  </text>

                  {/* Clickable A & B mini toggles */}
                  <g
                    transform={`translate(${cx - 22}, 58)`}
                    onClick={() => {
                      const next = [...aBits] as [Bit, Bit, Bit, Bit];
                      next[3 - bitIdx] = (next[3 - bitIdx] ^ 1) as Bit;
                      setABits(next);
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <rect x={-19} y={-20} width={38} height={38} rx={9} fill={stage.a ? '#4f46e5' : '#1e293b'} stroke={stage.a ? '#818cf8' : '#475569'} strokeWidth={1.6} />
                    <text x={0} y={-5} textAnchor="middle" fontSize={9} fontWeight={700} fill="#cbd5e1" fontFamily="IBM Plex Mono, monospace">A{bitIdx}</text>
                    <text x={0} y={12} textAnchor="middle" fontSize={14} fontWeight={800} fill="#ffffff" fontFamily="IBM Plex Mono, monospace">{stage.a}</text>
                  </g>

                  <g
                    transform={`translate(${cx + 22}, 58)`}
                    onClick={() => {
                      const next = [...bBits] as [Bit, Bit, Bit, Bit];
                      next[3 - bitIdx] = (next[3 - bitIdx] ^ 1) as Bit;
                      setBBits(next);
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <rect x={-19} y={-20} width={38} height={38} rx={9} fill={stage.b ? '#059669' : '#1e293b'} stroke={stage.b ? '#34d399' : '#475569'} strokeWidth={1.6} />
                    <text x={0} y={-5} textAnchor="middle" fontSize={9} fontWeight={700} fill="#cbd5e1" fontFamily="IBM Plex Mono, monospace">B{bitIdx}</text>
                    <text x={0} y={12} textAnchor="middle" fontSize={14} fontWeight={800} fill="#ffffff" fontFamily="IBM Plex Mono, monospace">{stage.b}</text>
                  </g>

                  <BitOutNode x={cx} y={282} label={isAdd ? `S${bitIdx}` : `D${bitIdx}`} value={outBit} accent="emerald" />
                </g>
              );
            })}

            <BitOutNode x={60} y={168} label={isAdd ? 'COUT' : 'BOUT'} value={endFlag} accent={isAdd ? 'sky' : 'amber'} />
          </CircuitCanvas>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <ComponentControlPanel title={isAdd ? '4-Bit Adder Controls' : '4-Bit Subtractor Controls'}>
            <div className="space-y-4">
              <BitVectorControl
                label="Input A (0–15)"
                bits={aBits}
                bitNames={['A3', 'A2', 'A1', 'A0']}
                onChange={(next) => setABits(next as [Bit, Bit, Bit, Bit])}
              />
              <BitVectorControl
                label="Input B (0–15)"
                bits={bBits}
                bitNames={['B3', 'B2', 'B1', 'B0']}
                accent="emerald"
                onChange={(next) => setBBits(next as [Bit, Bit, Bit, Bit])}
              />
              <button
                type="button"
                onClick={() => setCinOrBin((cinOrBin ^ 1) as Bit)}
                className={`w-full py-2 rounded-xl border text-xs font-mono font-bold cursor-pointer ${
                  cinOrBin === 1
                    ? 'bg-sky-600 border-sky-500 text-white'
                    : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {isAdd ? 'Carry-In Cin' : 'Borrow-In Bin'} = {cinOrBin}
              </button>

              <div className="grid grid-cols-2 gap-1.5">
                {(isAdd
                  ? [
                      { label: '7 + 5', a: [0, 1, 1, 1], b: [0, 1, 0, 1] },
                      { label: '15 + 1 (Ripple)', a: [1, 1, 1, 1], b: [0, 0, 0, 1] },
                      { label: '15 + 15 (Max)', a: [1, 1, 1, 1], b: [1, 1, 1, 1] },
                      { label: '9 + 6', a: [1, 0, 0, 1], b: [0, 1, 1, 0] },
                    ]
                  : [
                      { label: '10 − 3', a: [1, 0, 1, 0], b: [0, 0, 1, 1] },
                      { label: '8 − 1 (Ripple)', a: [1, 0, 0, 0], b: [0, 0, 0, 1] },
                      { label: '5 − 8 (Neg)', a: [0, 1, 0, 1], b: [1, 0, 0, 0] },
                      { label: '15 − 15', a: [1, 1, 1, 1], b: [1, 1, 1, 1] },
                    ]
                ).map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setABits(p.a as [Bit, Bit, Bit, Bit]);
                      setBBits(p.b as [Bit, Bit, Bit, Bit]);
                      setCinOrBin(0);
                    }}
                    className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-400 cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </ComponentControlPanel>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 13. 4-Bit Unified Adder / Subtractor (Mode M Control + XOR Gate Bank)
 * ========================================================================== */
const AdderSubtractorSim: React.FC = () => {
  const [aBits, setABits] = useState<[Bit, Bit, Bit, Bit]>([1, 0, 0, 1]);
  const [bBits, setBBits] = useState<[Bit, Bit, Bit, Bit]>([0, 1, 0, 0]);
  const [modeSub, setModeSub] = useState<Bit>(1);

  const res = eval4BitAdderSubtractor(aBits, bBits, modeSub);

  usePublishSimulationContext({
    simulation_state: {
      mode: modeSub === 0 ? 'ADD (M=0)' : 'SUBTRACT (M=1, Two\'s Complement)',
      input_a_binary: aBits.join(''),
      input_a_decimal: res.aDec,
      input_b_binary: bBits.join(''),
      input_b_decimal: res.bDec,
      signed_overflow: res.signedOverflow === 1,
    },
    simulation_results: {
      result_binary: res.resultBitsMsb.join(''),
      carry_out: res.cout,
      exact_arithmetic: res.exactArithmetic,
    },
  });

  return (
    <div className="space-y-5">
      <StatusBanner
        status={{
          level: res.signedOverflow === 1 ? 'warning' : 'nominal',
          label:
            modeSub === 0
              ? `ADD Mode (M=0): ${res.aDec} + ${res.bDec} = ${res.cout}${res.resultBitsMsb.join('')}₂ (${res.exactArithmetic})`
              : `SUBTRACT Mode (M=1): ${res.aDec} − ${res.bDec} = ${res.resultBitsMsb.join('')}₂ (Exact: ${res.exactArithmetic}, Cout=${res.cout})`,
          detail:
            modeSub === 1
              ? `M=1 flips B (${bBits.join('')}) → B' (${res.bEffMsb.join('')}) via the 4 XOR gates and injects +1 into Cin0 to form 2’s complement: A + (~B + 1)!`
              : 'M=0 passes B unchanged through the XOR gates (B ⊕ 0 = B) and sets Cin0 = 0 for standard binary addition.',
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <CircuitCanvas
            title="4-Bit Unified Adder / Subtractor (M = 0 ADD · M = 1 SUB via 2's Complement)"
            viewBox="0 0 740 360"
            flowMode="none"
            onFlowModeChange={() => {}}
            paused={false}
            onTogglePause={() => {}}
            onReset={() => {
              setABits([1, 0, 0, 1]);
              setBBits([0, 1, 0, 0]);
              setModeSub(1);
            }}
            hideFlowControls
          >
            {/* Mode Bus M running horizontally across all 4 XOR gates and into FA0 Cin */}
            <LogicWire points="688,108 198,108" high={modeSub === 1} accent="amber" />
            <LogicWire points="688,108 688,214 646,214" high={modeSub === 1} accent="amber" />

            <BitSwitchNode
              x={688}
              y={64}
              label={modeSub ? 'SUB' : 'ADD'}
              value={modeSub}
              subLabel="MODE M"
              onToggle={() => setModeSub((modeSub ^ 1) as Bit)}
            />

            {[3, 2, 1, 0].map((bitIdx, col) => {
              const cx = 185 + col * 140;
              const stage = res.stages[bitIdx];
              const rawB = bBits[3 - bitIdx];
              const bEff = res.bEffMsb[3 - bitIdx];

              return (
                <g key={bitIdx}>
                  {/* Mode M drop into XOR */}
                  <LogicWire points={`${cx + 12},108 ${cx + 12},128`} high={modeSub === 1} accent="amber" />
                  <circle cx={cx + 12} cy={108} r={3.5} fill={modeSub === 1 ? '#f59e0b' : '#64748b'} />

                  {/* B_i -> XOR -> FA */}
                  <LogicWire points={`${cx + 30},76 ${cx + 30},128`} high={rawB === 1} />
                  <LogicWire points={`${cx + 22},156 ${cx + 22},182`} high={bEff === 1} accent={modeSub ? 'amber' : 'emerald'} />

                  {/* A_i -> FA */}
                  <LogicWire points={`${cx - 24},76 ${cx - 24},182`} high={stage.a === 1} />

                  {/* Carry chain */}
                  <LogicWire
                    points={`${col === 3 ? 646 : cx + 96},214 ${cx + 44},214`}
                    high={stage.cin === 1}
                    accent="sky"
                    label={String(stage.cin)}
                    labelX={cx + 70}
                    labelY={195}
                  />
                  {bitIdx === 3 && <LogicWire points={`${cx - 44},214 94,214`} high={stage.cout === 1} accent="sky" />}

                  {/* Output wire */}
                  <LogicWire points={`${cx},246 ${cx},292`} high={stage.sum === 1} />

                  {/* Mini XOR gate box */}
                  <rect
                    x={cx + 2}
                    y={128}
                    width={40}
                    height={28}
                    rx={7}
                    fill={modeSub ? '#78350f' : '#1e293b'}
                    stroke={modeSub ? '#fbbf24' : '#475569'}
                    strokeWidth={1.5}
                  />
                  <text x={cx + 22} y={145} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#ffffff" fontFamily="IBM Plex Mono, monospace">
                    ⊕={bEff}
                  </text>

                  {/* Full Adder Block */}
                  <rect x={cx - 44} y={182} width={88} height={64} rx={11} fill="#0f172a" stroke="#38bdf8" strokeWidth={1.8} />
                  <text x={cx} y={208} textAnchor="middle" fontSize={12} fontWeight={800} fill="#ffffff" fontFamily="IBM Plex Mono, monospace">
                    FA{bitIdx}
                  </text>
                  <text x={cx} y={228} textAnchor="middle" fontSize={9.5} fill="#94a3b8" fontFamily="IBM Plex Mono, monospace">
                    {stage.a}+{bEff}+{stage.cin}
                  </text>

                  {/* Clickable A & B pills */}
                  <g
                    transform={`translate(${cx - 24}, 54)`}
                    onClick={() => {
                      const next = [...aBits] as [Bit, Bit, Bit, Bit];
                      next[3 - bitIdx] = (next[3 - bitIdx] ^ 1) as Bit;
                      setABits(next);
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <rect x={-18} y={-18} width={36} height={36} rx={8} fill={stage.a ? '#4f46e5' : '#1e293b'} stroke={stage.a ? '#818cf8' : '#475569'} strokeWidth={1.5} />
                    <text x={0} y={-4} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#cbd5e1" fontFamily="IBM Plex Mono, monospace">A{bitIdx}</text>
                    <text x={0} y={11} textAnchor="middle" fontSize={13} fontWeight={800} fill="#ffffff" fontFamily="IBM Plex Mono, monospace">{stage.a}</text>
                  </g>

                  <g
                    transform={`translate(${cx + 26}, 54)`}
                    onClick={() => {
                      const next = [...bBits] as [Bit, Bit, Bit, Bit];
                      next[3 - bitIdx] = (next[3 - bitIdx] ^ 1) as Bit;
                      setBBits(next);
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <rect x={-18} y={-18} width={36} height={36} rx={8} fill={rawB ? '#059669' : '#1e293b'} stroke={rawB ? '#34d399' : '#475569'} strokeWidth={1.5} />
                    <text x={0} y={-4} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#cbd5e1" fontFamily="IBM Plex Mono, monospace">B{bitIdx}</text>
                    <text x={0} y={11} textAnchor="middle" fontSize={13} fontWeight={800} fill="#ffffff" fontFamily="IBM Plex Mono, monospace">{rawB}</text>
                  </g>

                  <BitOutNode x={cx} y={316} label={`S${bitIdx}`} value={stage.sum} accent="emerald" />
                </g>
              );
            })}

            <BitOutNode x={60} y={214} label="COUT" value={res.cout} accent="sky" />
          </CircuitCanvas>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <ComponentControlPanel title="ALU Mode & Operands">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setModeSub(0)}
                  className={`py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    modeSub === 0
                      ? 'bg-emerald-600 border-emerald-500 text-white'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  M = 0 (ADD)
                </button>
                <button
                  type="button"
                  onClick={() => setModeSub(1)}
                  className={`py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    modeSub === 1
                      ? 'bg-amber-600 border-amber-500 text-white'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  M = 1 (SUBTRACT)
                </button>
              </div>

              <BitVectorControl
                label="Input A (0–15)"
                bits={aBits}
                bitNames={['A3', 'A2', 'A1', 'A0']}
                onChange={(next) => setABits(next as [Bit, Bit, Bit, Bit])}
              />
              <BitVectorControl
                label="Input B (0–15)"
                bits={bBits}
                bitNames={['B3', 'B2', 'B1', 'B0']}
                accent="emerald"
                onChange={(next) => setBBits(next as [Bit, Bit, Bit, Bit])}
              />

              <div className="rounded-xl bg-slate-100/80 dark:bg-slate-900/80 border border-slate-300/60 dark:border-white/10 p-3 text-xs font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Effective B (B⊕M)</span>
                  <span className="font-bold text-slate-900 dark:text-amber-300">{res.bEffMsb.join('')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Signed Overflow (V)</span>
                  <span className={`font-bold ${res.signedOverflow ? 'text-amber-600 dark:text-amber-300' : 'text-emerald-600 dark:text-emerald-300'}`}>
                    {res.signedOverflow} (C3⊕C4)
                  </span>
                </div>
              </div>
            </div>
          </ComponentControlPanel>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 14. BCD Adder Simulator (2-Stage Adder + ">9" Detector + 7-Segment Display)
 * ========================================================================== */
const BcdAdderSim: React.FC = () => {
  const [aDigit, setADigit] = useState(7);
  const [bDigit, setBDigit] = useState(8);
  const [cin, setCin] = useState<Bit>(0);

  const res = evalBcdAdder(aDigit, bDigit, cin);

  usePublishSimulationContext({
    simulation_state: {
      digit_a: aDigit,
      digit_b: bDigit,
      carry_in: cin,
      needs_plus_6_correction: res.needsCorrection,
    },
    simulation_results: {
      stage1_raw_decimal: res.rawDecimal,
      stage1_raw_binary: res.rawSumBits.join(''),
      bcd_tens_bit: res.bcdTensBit,
      bcd_ones_binary: res.bcdOnesBits.join(''),
      final_decimal: `${res.tensDigit}${res.onesDigit}`,
    },
  });

  return (
    <div className="space-y-5">
      <StatusBanner
        status={{
          level: res.needsCorrection ? 'warning' : 'nominal',
          label: `BCD Sum: ${res.aDigit} + ${res.bDigit}${cin ? ' + 1' : ''} = ${res.tensDigit}${res.onesDigit} (Tens=${res.bcdTensBit}, Ones=${res.bcdOnesBits.join('')}₂)`,
          detail: res.needsCorrection
            ? `Stage 1 raw binary sum = ${res.rawDecimal} (> 9, invalid BCD!). Correction Detector fires C_out = 1 and adds +6 (0110) in Stage 2 to skip the 6 invalid states (10–15).`
            : `Stage 1 raw binary sum = ${res.rawDecimal} (≤ 9, already valid BCD!). Stage 2 adds 0000 and leaves the result unchanged.`,
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <CircuitCanvas
            title="Single-Digit BCD Adder (Binary Sum → >9 Detector → +6 Correction → Decimal Display)"
            viewBox="0 0 740 340"
            flowMode="none"
            onFlowModeChange={() => {}}
            paused={false}
            onTogglePause={() => {}}
            onReset={() => {
              setADigit(7);
              setBDigit(8);
              setCin(0);
            }}
            hideFlowControls
          >
            {/* Stage 1: 4-Bit Binary Adder */}
            <rect x={42} y={54} width={174} height={110} rx={14} fill="#0f172a" stroke="#6366f1" strokeWidth={2} />
            <text x={129} y={76} textAnchor="middle" fontSize={10.5} fontWeight={800} fill="#a5b4fc" fontFamily="IBM Plex Mono, monospace">
              1. 4-BIT BINARY ADDER
            </text>
            <text x={129} y={102} textAnchor="middle" fontSize={11} fill="#cbd5e1" fontFamily="IBM Plex Mono, monospace">
              A = {res.aBits.join('')} ({res.aDigit})
            </text>
            <text x={129} y={122} textAnchor="middle" fontSize={11} fill="#cbd5e1" fontFamily="IBM Plex Mono, monospace">
              B = {res.bBits.join('')} ({res.bDigit}) {cin ? '+ Cin' : ''}
            </text>
            <text x={129} y={148} textAnchor="middle" fontSize={12} fontWeight={800} fill="#38bdf8" fontFamily="IBM Plex Mono, monospace">
              K={res.rawCarry} · Z={res.rawSumBits.join('')} ({res.rawDecimal})
            </text>

            {/* >9 Correction Detector */}
            <rect
              x={262}
              y={54}
              width={186}
              height={110}
              rx={14}
              fill={res.needsCorrection ? '#451a03' : '#0f172a'}
              stroke={res.needsCorrection ? '#f59e0b' : '#475569'}
              strokeWidth={2}
            />
            <text x={355} y={76} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={res.needsCorrection ? '#fcd34d' : '#94a3b8'} fontFamily="IBM Plex Mono, monospace">
              2. SUM &gt; 9 DETECTOR
            </text>
            <text x={355} y={104} textAnchor="middle" fontSize={10.5} fill="#cbd5e1" fontFamily="IBM Plex Mono, monospace">
              C = K + Z3·Z2 + Z3·Z1
            </text>
            <text x={355} y={130} textAnchor="middle" fontSize={13} fontWeight={800} fill={res.needsCorrection ? '#fbbf24' : '#34d399'} fontFamily="IBM Plex Mono, monospace">
              {res.needsCorrection ? 'TRIGGERED! (+6 / 0110)' : 'VALID ≤ 9 (+0 / 0000)'}
            </text>
            <text x={355} y={150} textAnchor="middle" fontSize={10} fill="#94a3b8" fontFamily="IBM Plex Mono, monospace">
              BCD Carry-Out = {res.bcdTensBit}
            </text>

            {/* Stage 2: Correction Adder */}
            <rect x={150} y={208} width={298} height={96} rx={14} fill="#0f172a" stroke="#10b981" strokeWidth={2} />
            <text x={299} y={230} textAnchor="middle" fontSize={10.5} fontWeight={800} fill="#34d399" fontFamily="IBM Plex Mono, monospace">
              3. BCD CORRECTION ADDER (STAGE 2)
            </text>
            <text x={299} y={258} textAnchor="middle" fontSize={12} fontWeight={700} fill="#ffffff" fontFamily="IBM Plex Mono, monospace">
              {res.rawSumBits.join('')} + {res.correctionBits.join('')} = {res.bcdOnesBits.join('')}₂
            </text>
            <text x={299} y={282} textAnchor="middle" fontSize={10.5} fill="#94a3b8" fontFamily="IBM Plex Mono, monospace">
              Valid BCD Ones Digit = {res.onesDigit}
            </text>

            {/* Wiring arrows between stages */}
            <LogicWire points="216,108 262,108" high={true} accent="sky" />
            <LogicWire points="129,164 129,256 150,256" high={true} accent="sky" />
            <LogicWire points="355,164 355,208" high={res.needsCorrection} accent="amber" label={res.needsCorrection ? '+6' : '+0'} labelX={388} labelY={186} />
            <LogicWire points="448,108 552,108" high={res.needsCorrection} accent="amber" label={`Tens=${res.tensDigit}`} labelX={496} labelY={90} />
            <LogicWire points="448,256 626,256 626,204" high={true} accent="emerald" />

            {/* Dual 7-Segment Display Frame */}
            <rect x={546} y={76} width={156} height={148} rx={16} fill="#060c1a" stroke="#334155" strokeWidth={2} />
            <text x={624} y={96} textAnchor="middle" fontSize={10} fontWeight={700} fill="#34d399" fontFamily="IBM Plex Mono, monospace">
              DECIMAL OUTPUT
            </text>
            <SevenSegmentDigit x={564} y={108} digit={res.tensDigit} label={`TENS (${res.bcdTensBit})`} />
            <SevenSegmentDigit x={632} y={108} digit={res.onesDigit} label={`ONES (${res.bcdOnesBits.join('')})`} />
          </CircuitCanvas>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <ComponentControlPanel title="Pick Two BCD Digits (0–9)">
            <div className="space-y-4">
              {/* Digit A Picker */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">BCD Digit A</span>
                  <span className="font-mono font-bold text-indigo-600 dark:text-indigo-300">
                    {aDigit} ({res.aBits.join('')})
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
                    <button
                      key={`a-${d}`}
                      type="button"
                      onClick={() => setADigit(d)}
                      className={`py-1.5 rounded-lg border text-xs font-mono font-bold cursor-pointer ${
                        aDigit === d
                          ? 'bg-indigo-600 border-indigo-500 text-white'
                          : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              {/* Digit B Picker */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">BCD Digit B</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-300">
                    {bDigit} ({res.bBits.join('')})
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
                    <button
                      key={`b-${d}`}
                      type="button"
                      onClick={() => setBDigit(d)}
                      className={`py-1.5 rounded-lg border text-xs font-mono font-bold cursor-pointer ${
                        bDigit === d
                          ? 'bg-emerald-600 border-emerald-500 text-white'
                          : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setCin((cin ^ 1) as Bit)}
                className={`w-full py-2 rounded-xl border text-xs font-mono font-bold cursor-pointer ${
                  cin === 1
                    ? 'bg-sky-600 border-sky-500 text-white'
                    : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                Carry-In Cin = {cin} (Max Sum: 9 + 9 + 1 = 19)
              </button>
            </div>
          </ComponentControlPanel>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * Master Router for All 14 Digital Arithmetic & Combinational Labs
 * ========================================================================== */
export const DigitalArithmeticSimulatorView: React.FC<{ circuitId: string }> = ({ circuitId }) => {
  switch (circuitId) {
    case 'half-adder':
      return <HalfAdderSim />;
    case 'full-adder':
      return <FullAdderSim />;
    case 'half-subtractor':
      return <HalfSubtractorSim />;
    case 'full-subtractor':
      return <FullSubtractorSim />;
    case 'parity-gen-checker':
      return <ParityGenCheckerSim />;
    case 'incrementer-4bit':
      return <IncrementerOrDecrementerSim mode="inc" />;
    case 'decrementer-4bit':
      return <IncrementerOrDecrementerSim mode="dec" />;
    case 'magnitude-comparator-1bit':
      return <MagnitudeComparator1BitSim />;
    case 'multiplier-2bit':
      return <Multiplier2BitSim />;
    case 'cla-adder-2bit':
      return <ClaAdder2BitSim />;
    case 'ripple-carry-adder':
      return <Ripple4BitSim mode="add" />;
    case 'ripple-carry-subtractor':
      return <Ripple4BitSim mode="sub" />;
    case 'adder-subtractor':
      return <AdderSubtractorSim />;
    case 'bcd-adder':
      return <BcdAdderSim />;
    default:
      return <HalfAdderSim />;
  }
};
