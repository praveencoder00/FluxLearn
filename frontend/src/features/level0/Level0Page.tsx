import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BatteryCharging,
  Binary,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Cpu,
  Gauge,
  GraduationCap,
  Info,
  LayoutGrid,
  Lightbulb,
  Magnet,
  SlidersHorizontal,
  SunMedium,
  ToggleRight,
  Zap,
} from 'lucide-react';
import { usePublishCircuitBaseContext } from '../ai-tutor/AiTutorContext';
import { useAuth } from '../auth/AuthContext';

interface Level0PageProps {
  onNavigate: (route: string) => void;
}

type Level0View = 'concepts' | 'breadboard';
type BreadboardZone = 'top_pos' | 'top_neg' | 'upper' | 'lower' | 'bot_pos' | 'bot_neg';
type BasicGateKey = 'AND' | 'OR' | 'NOT' | 'NAND' | 'NOR' | 'XOR';

interface BasicComponentGuide {
  id: string;
  name: string;
  symbol: string;
  category: 'Passive' | 'Semiconductors' | 'Power & Control';
  unit: string;
  accent: string;
  icon: React.ComponentType<{ className?: string }>;
  summary: string;
  breadboardTip: string;
  safetyRule: string;
}

const BASIC_COMPONENTS: BasicComponentGuide[] = [
  {
    id: 'resistor',
    name: 'Resistor',
    symbol: 'R',
    category: 'Passive',
    unit: 'Ohms (Ω, kΩ, MΩ)',
    accent: 'text-amber-600 dark:text-amber-300 bg-amber-500/12 border-amber-500/30',
    icon: Activity,
    summary:
      'Opposes electric current and divides voltage according to Ohm’s Law (V = I × R). Manufactured in standardized E12 preferred values and marked with 4-band color stripes.',
    breadboardTip:
      'Non-polarized (either orientation works). Plug its two leads into two DIFFERENT vertical columns—putting both legs in the same 5-hole column shorts it out.',
    safetyRule: 'Always put a 220 Ω–1 kΩ resistor in series with an LED to limit current below 20 mA.',
  },
  {
    id: 'capacitor',
    name: 'Capacitor',
    symbol: 'C',
    category: 'Passive',
    unit: 'Farads (pF, nF, µF)',
    accent: 'text-sky-600 dark:text-sky-300 bg-sky-500/12 border-sky-500/30',
    icon: Zap,
    summary:
      'Stores energy in an electric field, filters out power-supply ripple, blocks steady DC while passing changing AC signals, and creates RC timing/filter circuits.',
    breadboardTip:
      'Electrolytic (cylinder) capacitors are polarized: the shorter lead marked with the white minus (−) stripe must go to the lower voltage / GND side.',
    safetyRule: 'Reversing a polarized electrolytic capacitor or exceeding its rated voltage can damage it.',
  },
  {
    id: 'inductor',
    name: 'Inductor',
    symbol: 'L',
    category: 'Passive',
    unit: 'Henries (µH, mH, H)',
    accent: 'text-cyan-600 dark:text-cyan-300 bg-cyan-500/12 border-cyan-500/30',
    icon: Magnet,
    summary:
      'A coiled wire that stores energy in a magnetic field and resists sudden changes in current. It passes low-frequency / DC easily while opposing high-frequency AC (XL = 2πfL), making it essential in RL and RLC passive filters.',
    breadboardTip:
      'Non-polarized (either direction works). Place its two leads across two separate columns; keep inductors slightly spaced apart so their magnetic fields do not couple.',
    safetyRule: 'Never open-circuit an energized large inductor suddenly without a flyback diode—the collapsing magnetic field creates a high voltage spike (V = L·dI/dt).',
  },
  {
    id: 'potentiometer',
    name: 'Potentiometer',
    symbol: 'POT',
    category: 'Passive',
    unit: 'Ohms (e.g. 10 kΩ)',
    accent: 'text-violet-600 dark:text-violet-300 bg-violet-500/12 border-violet-500/30',
    icon: SlidersHorizontal,
    summary:
      'A 3-terminal variable resistor whose center wiper slides along a resistive track to output any smoothly adjustable voltage between 0 V and +Vcc.',
    breadboardTip:
      'Insert the 3 pins into 3 adjacent columns: connect the two outer pins to +V and GND, and read the adjustable voltage from the middle wiper column.',
    safetyRule: 'Turning a potentiometer used as a series rheostat to 0 Ω removes current limiting—pair with a small fixed resistor.',
  },
  {
    id: 'led',
    name: 'LED (Light Emitting Diode)',
    symbol: 'LED',
    category: 'Semiconductors',
    unit: 'Vf ≈ 1.8–3.2 V · Max 20 mA',
    accent: 'text-emerald-600 dark:text-emerald-300 bg-emerald-500/12 border-emerald-500/30',
    icon: Lightbulb,
    summary:
      'Emits light when forward-biased. Current flows in only one direction—from the longer Anode (+) leg to the shorter Cathode (−) leg.',
    breadboardTip:
      'Long leg = Anode (+). Short leg & flat rim edge = Cathode (−). Place the legs in two separate columns, never the same column.',
    safetyRule: 'Connecting an LED directly across 5V or 9V without a resistor exceeds 30 mA and bursts the LED.',
  },
  {
    id: 'diode',
    name: 'Diode & Zener Diode',
    symbol: 'D / ZD',
    category: 'Semiconductors',
    unit: 'Vf ≈ 0.7 V · Vz (e.g. 5.1 V)',
    accent: 'text-rose-600 dark:text-rose-300 bg-rose-500/12 border-rose-500/30',
    icon: Zap,
    summary:
      'Standard diodes act like one-way check valves for current (rectifiers & wave clippers). Zener diodes break down cleanly in reverse to hold a steady voltage.',
    breadboardTip:
      'The silver or black ring painted near one end always marks the Cathode (−). Wire Zeners in reverse (cathode to +V) with a series resistor.',
    safetyRule: 'Keep Zener power dissipation Pz = Vz × Iz below 500 mW on standard 1/2 W diodes.',
  },
  {
    id: 'transistor',
    name: 'NPN Transistor (2N2222 / BC547)',
    symbol: 'Q',
    category: 'Semiconductors',
    unit: 'Base (B), Collector (C), Emitter (E)',
    accent: 'text-indigo-600 dark:text-indigo-300 bg-indigo-500/12 border-indigo-500/30',
    icon: Cpu,
    summary:
      'An electronically controlled switch and amplifier. A tiny current into the Base (Vbe ≥ 0.7 V) allows a much larger current to flow from Collector to Emitter.',
    breadboardTip:
      'Spread the 3 leads across 3 consecutive columns. Check the datasheet for your package flat-face orientation (E-B-C vs C-B-E).',
    safetyRule: 'Always include a base resistor (1 kΩ–10 kΩ) so you do not burn out the Base-Emitter diode junction.',
  },
  {
    id: 'power',
    name: 'DC Power Supply & Ground (GND)',
    symbol: 'Vcc / GND',
    category: 'Power & Control',
    unit: '5 V (Digital) · 9–12 V (Analog)',
    accent: 'text-red-600 dark:text-red-300 bg-red-500/12 border-red-500/30',
    icon: BatteryCharging,
    summary:
      'The DC source supplies electrical pressure (Voltage). Ground (0 V) is the common return reference every branch in your circuit shares.',
    breadboardTip:
      'Wire +V to the top Red (+) rail and − to the Blue (−) rail. Add red & black jumper wires across to the bottom rails if you use both sides.',
    safetyRule: 'Never wire the Red (+) rail directly to the Blue (−) rail—that creates a dead short circuit.',
  },
  {
    id: 'switch',
    name: 'Switches & Pushbuttons',
    symbol: 'SW / BTN',
    category: 'Power & Control',
    unit: 'Open (∞ Ω) / Closed (~0 Ω)',
    accent: 'text-amber-600 dark:text-amber-300 bg-amber-500/12 border-amber-500/30',
    icon: ToggleRight,
    summary:
      'Physically open or close a circuit path to control power or feed binary 0 / 1 signals into digital logic inputs.',
    breadboardTip:
      'Standard 4-pin tactile buttons straddle the center breadboard ravine so opposing pins bridge cleanly when pressed.',
    safetyRule: 'Pair digital input switches with a 10 kΩ pull-down resistor to GND so unpressed inputs read a clean 0.',
  },
  {
    id: 'sensors',
    name: 'Sensors (LDR & NTC Thermistor)',
    symbol: 'LDR / NTC',
    category: 'Power & Control',
    unit: 'Variable Resistance',
    accent: 'text-teal-600 dark:text-teal-300 bg-teal-500/12 border-teal-500/30',
    icon: SunMedium,
    summary:
      'Convert real-world light intensity (LDR) or temperature (NTC thermistor) into resistance changes that analog comparators or transistors can react to.',
    breadboardTip:
      'Combine with a fixed 10 kΩ resistor in series from +V to GND; tap the midpoint between them to get a changing sensor voltage.',
    safetyRule: 'Brighter light lowers LDR resistance; higher temperature lowers NTC thermistor resistance.',
  },
];

const CATEGORIES_FILTER = ['All', 'Passive', 'Semiconductors', 'Power & Control'] as const;

interface GateTruthInfo {
  gate: BasicGateKey;
  ic: string;
  formula: string;
  plainRule: string;
  unary?: boolean;
  evalFn: (a: number, b: number) => number;
}

const BASIC_GATES_TRUTH: GateTruthInfo[] = [
  {
    gate: 'AND',
    ic: '74HC08',
    formula: 'Y = A · B',
    plainRule: 'Output is 1 (HIGH) ONLY when BOTH input A and input B are 1 (HIGH).',
    evalFn: (a, b) => (a && b ? 1 : 0),
  },
  {
    gate: 'OR',
    ic: '74HC32',
    formula: 'Y = A + B',
    plainRule: 'Output is 1 (HIGH) whenever AT LEAST ONE input (A or B) is 1 (HIGH).',
    evalFn: (a, b) => (a || b ? 1 : 0),
  },
  {
    gate: 'NOT',
    ic: '74HC04',
    formula: 'Y = A̅',
    plainRule: 'Inverter: flips 0 (LOW) into 1 (HIGH), and flips 1 (HIGH) into 0 (LOW).',
    unary: true,
    evalFn: (a) => (a ? 0 : 1),
  },
  {
    gate: 'NAND',
    ic: '74HC00',
    formula: 'Y = (A · B)̅',
    plainRule: 'Opposite of AND: outputs 0 ONLY when both inputs are 1. A universal gate!',
    evalFn: (a, b) => (a && b ? 0 : 1),
  },
  {
    gate: 'NOR',
    ic: '74HC02',
    formula: 'Y = (A + B)̅',
    plainRule: 'Opposite of OR: outputs 1 ONLY when both inputs are 0. Also a universal gate!',
    evalFn: (a, b) => (a || b ? 0 : 1),
  },
  {
    gate: 'XOR',
    ic: '74HC86',
    formula: 'Y = A ⊕ B',
    plainRule: 'Exclusive-OR: outputs 1 when the two inputs are DIFFERENT (0,1 or 1,0). Core of binary adders!',
    evalFn: (a, b) => (a !== b ? 1 : 0),
  },
];

interface ColorBandOption {
  name: string;
  hex: string;
  textLight?: boolean;
  digit?: number;
  multiplier?: number;
  multLabel?: string;
  tolerance?: number;
}

const DIGIT_BANDS: ColorBandOption[] = [
  { name: 'Black', hex: '#18181B', digit: 0 },
  { name: 'Brown', hex: '#7C3F1D', digit: 1 },
  { name: 'Red', hex: '#DC2626', digit: 2 },
  { name: 'Orange', hex: '#F97316', digit: 3 },
  { name: 'Yellow', hex: '#EAB308', digit: 4, textLight: true },
  { name: 'Green', hex: '#16A34A', digit: 5 },
  { name: 'Blue', hex: '#2563EB', digit: 6 },
  { name: 'Violet', hex: '#7C3AED', digit: 7 },
  { name: 'Gray', hex: '#64748B', digit: 8 },
  { name: 'White', hex: '#F8FAFC', digit: 9, textLight: true },
];

const MULTIPLIER_BANDS: ColorBandOption[] = [
  { name: 'Black', hex: '#18181B', multiplier: 1, multLabel: '×1 Ω' },
  { name: 'Brown', hex: '#7C3F1D', multiplier: 10, multLabel: '×10 Ω' },
  { name: 'Red', hex: '#DC2626', multiplier: 100, multLabel: '×100 Ω' },
  { name: 'Orange', hex: '#F97316', multiplier: 1_000, multLabel: '×1 kΩ' },
  { name: 'Yellow', hex: '#EAB308', multiplier: 10_000, multLabel: '×10 kΩ', textLight: true },
  { name: 'Green', hex: '#16A34A', multiplier: 100_000, multLabel: '×100 kΩ' },
  { name: 'Blue', hex: '#2563EB', multiplier: 1_000_000, multLabel: '×1 MΩ' },
  { name: 'Gold', hex: '#D4AF37', multiplier: 0.1, multLabel: '×0.1 Ω', textLight: true },
  { name: 'Silver', hex: '#94A3B8', multiplier: 0.01, multLabel: '×0.01 Ω', textLight: true },
];

const TOLERANCE_BANDS: ColorBandOption[] = [
  { name: 'Brown', hex: '#7C3F1D', tolerance: 1 },
  { name: 'Red', hex: '#DC2626', tolerance: 2 },
  { name: 'Gold', hex: '#D4AF37', tolerance: 5, textLight: true },
  { name: 'Silver', hex: '#94A3B8', tolerance: 10, textLight: true },
];

// IEC 60063 E12 Preferred Series base values (12 logarithmic values per decade, ±10% tolerance)
const E12_BASE_VALUES = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82] as const;

const E12_DECADES: Array<{ label: string; multBandIdx: number; factor: number }> = [
  { label: '10 Ω – 82 Ω', multBandIdx: 0, factor: 1 },
  { label: '100 Ω – 820 Ω', multBandIdx: 1, factor: 10 },
  { label: '1 kΩ – 8.2 kΩ', multBandIdx: 2, factor: 100 },
  { label: '10 kΩ – 82 kΩ', multBandIdx: 3, factor: 1000 },
  { label: '100 kΩ – 820 kΩ', multBandIdx: 4, factor: 10000 },
];

function formatOhms(ohms: number): string {
  if (ohms >= 1_000_000) {
    const v = ohms / 1_000_000;
    return `${Number.isInteger(v) ? v : v.toFixed(2).replace(/\.?0+$/, '')} MΩ`;
  }
  if (ohms >= 1_000) {
    const v = ohms / 1_000;
    return `${Number.isInteger(v) ? v : v.toFixed(2).replace(/\.?0+$/, '')} kΩ`;
  }
  if (ohms < 10) {
    return `${ohms.toFixed(2).replace(/\.?0+$/, '')} Ω`;
  }
  return `${Math.round(ohms * 100) / 100} Ω`;
}

export const Level0Page: React.FC<Level0PageProps> = ({ onNavigate }) => {
  const { markBasicsModuleDone } = useAuth();
  const [activeView, setActiveView] = useState<Level0View>('concepts');
  const [activeZone, setActiveZone] = useState<BreadboardZone>('upper');
  const [activeCol, setActiveCol] = useState<number>(7);
  const [categoryFilter, setCategoryFilter] = useState<(typeof CATEGORIES_FILTER)[number]>('All');

  // Resistor topic expandable Color Code + E12 Series lab state
  const [resistorLabOpen, setResistorLabOpen] = useState<boolean>(false);
  const [band1Idx, setBand1Idx] = useState<number>(3);
  const [band2Idx, setBand2Idx] = useState<number>(3);
  const [band3Idx, setBand3Idx] = useState<number>(1);
  const [band4Idx, setBand4Idx] = useState<number>(3); // Silver ±10% matches E12 default
  const [e12DecadeIdx, setE12DecadeIdx] = useState<number>(1); // 100 Ω – 820 Ω

  // Interactive Binary 0/1 & Truth Table Explorer state
  const [selectedGate, setSelectedGate] = useState<BasicGateKey>('AND');
  const [bitA, setBitA] = useState<0 | 1>(1);
  const [bitB, setBitB] = useState<0 | 1>(0);

  // Automatically record Basics of Electronics exploration for cloud progress tracking
  useEffect(() => {
    markBasicsModuleDone('basics-overview');
    markBasicsModuleDone('laws-ohm-kcl-kvl');
  }, [markBasicsModuleDone]);

  useEffect(() => {
    if (activeView === 'breadboard') {
      markBasicsModuleDone('basics-breadboard');
    }
  }, [activeView, markBasicsModuleDone]);

  useEffect(() => {
    if (resistorLabOpen) {
      markBasicsModuleDone('comp-resistor-color-e12');
    }
  }, [resistorLabOpen, markBasicsModuleDone]);

  useEffect(() => {
    markBasicsModuleDone(`basics-gate-${selectedGate.toLowerCase()}`);
  }, [selectedGate, markBasicsModuleDone]);

  useEffect(() => {
    if (categoryFilter !== 'All') {
      markBasicsModuleDone(`basics-cat-${categoryFilter.toLowerCase()}`);
    }
  }, [categoryFilter, markBasicsModuleDone]);

  const activeGateInfo = BASIC_GATES_TRUTH.find((g) => g.gate === selectedGate) ?? BASIC_GATES_TRUTH[0];
  const liveGateOutput = activeGateInfo.evalFn(bitA, bitB);

  const filteredComponents =
    categoryFilter === 'All'
      ? BASIC_COMPONENTS
      : BASIC_COMPONENTS.filter((c) => c.category === categoryFilter);

  const zoneExplanation = (() => {
    switch (activeZone) {
      case 'top_pos':
        return 'Top Red (+) Power Rail: Every hole along this entire horizontal row is connected internally by a continuous metal strip. Connect your +5V or +9V positive supply here.';
      case 'top_neg':
        return 'Top Blue (−) Ground Rail: Every hole along this horizontal row shares one hidden copper bus. Connect your 0V Ground (GND) return here.';
      case 'bot_pos':
        return 'Bottom Red (+) Power Rail: Horizontal positive bus for the lower half of the breadboard. Run a red jumper from the top + rail if you want both sides powered.';
      case 'bot_neg':
        return 'Bottom Blue (−) Ground Rail: Horizontal 0V bus for the lower half. Always bridge top and bottom blue rails so every component shares one common Ground.';
      case 'upper':
        return `Upper Terminal Strip — Column ${activeCol + 1} (Rows A–E): These 5 vertical holes share ONE hidden spring clip underneath. Any wire or component pin placed in A${activeCol + 1}–E${activeCol + 1} is electrically joined, but completely ISOLATED from Rows F–J across the center trench!`;
      case 'lower':
        return `Lower Terminal Strip — Column ${activeCol + 1} (Rows F–J): These 5 vertical holes are internally connected together. Straddling a 14-pin logic IC across the center trench gives every IC pin its own independent 5-hole strip.`;
    }
  })();

  const cols = 24;
  const leftPad = 48;
  const colStep = 28;
  const svgW = leftPad + cols * colStep + 26;
  const svgH = 276;

  const band1 = DIGIT_BANDS[band1Idx];
  const band2 = DIGIT_BANDS[band2Idx];
  const band3 = MULTIPLIER_BANDS[band3Idx];
  const band4 = TOLERANCE_BANDS[band4Idx];
  const baseDigits = (band1.digit ?? 0) * 10 + (band2.digit ?? 0);
  const resistanceOhms = baseDigits * (band3.multiplier ?? 1);
  const tolPct = band4.tolerance ?? 10;
  const minOhms = resistanceOhms * (1 - tolPct / 100);
  const maxOhms = resistanceOhms * (1 + tolPct / 100);
  const activeDecade = E12_DECADES[e12DecadeIdx];
  const isE12Value = (E12_BASE_VALUES as readonly number[]).includes(baseDigits);

  const selectE12Value = (base: number, decadeIndex = e12DecadeIdx) => {
    const d1 = Math.floor(base / 10);
    const d2 = base % 10;
    const dec = E12_DECADES[decadeIndex];
    setBand1Idx(d1);
    setBand2Idx(d2);
    setBand3Idx(dec.multBandIdx);
    setBand4Idx(3); // ±10% Silver standard for E12
  };

  usePublishCircuitBaseContext({
    circuit_name: 'Basics of Electronics (Foundations)',
    description:
      'Interactive guide covering basic components, resistor color codes & E12 series, Ohm’s Law, KCL/KVL, binary 0/1 logic gates, and breadboard fundamentals.',
    learning_level: 'beginner',
    component_values: {
      resistor_bands: `${band1.name}-${band2.name}-${band3.name}-${band4.name}`,
      resistor_value_ohm: resistanceOhms,
      resistor_tolerance_percent: tolPct,
      is_e12_standard: isE12Value,
    },
    simulation_state: {
      active_section: activeView,
      selected_breadboard_zone: activeZone,
      selected_logic_gate: selectedGate,
      input_a: bitA,
      input_b: selectedGate === 'NOT' ? undefined : bitB,
    },
    simulation_results: {
      resistor_range_ohm: `${Math.round(minOhms)} to ${Math.round(maxOhms)} Ω`,
      logic_gate_output: liveGateOutput,
    },
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 space-y-10">
      {/* Hero Header */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-3xl glass-panel px-6 py-8 sm:px-10 sm:py-10 space-y-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full blur-3xl bg-cyan-500/18"
        />
        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.16em] uppercase text-cyan-700 dark:text-cyan-300">
              <GraduationCap className="w-4 h-4" />
              <span>Basics of Electronics · Foundations</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-[-0.035em] leading-[1.08] text-slate-950 dark:text-white">
              Basic Components, Circuit Laws &amp; Breadboard Guide
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300/90 leading-relaxed">
              Start here even if you know nothing about electronics yet. Master Ohm’s Law, KCL, and KVL, explore every component (including Resistor Color Codes &amp; E12 Series), learn binary 0/1 truth tables, or open the dedicated Breadboard Guide.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/analog')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 text-xs sm:text-sm font-bold hover:from-emerald-400 hover:to-cyan-400 transition-all cursor-pointer shadow-[0_10px_26px_-8px_rgba(16,185,129,0.5)] whitespace-nowrap"
            >
              <span>Next: Analog Electronics</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/digital')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white/75 dark:bg-white/5 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold hover:bg-white dark:hover:bg-white/10 transition-all cursor-pointer whitespace-nowrap"
            >
              <span>Jump to Digital Electronics</span>
            </button>
          </div>
        </div>

        {/* Clean Top Option Switcher: Core Concepts & Components vs Separate Breadboard Option */}
        <div className="relative pt-2 border-t border-slate-300/45 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Basics of Electronics sections"
            className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl glass-subpanel"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'concepts'}
              onClick={() => setActiveView('concepts')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeView === 'concepts'
                  ? 'bg-cyan-500 text-slate-950 shadow-[0_6px_20px_-6px_rgba(34,211,238,0.65)]'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Concepts &amp; Basic Components</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'breadboard'}
              onClick={() => setActiveView('breadboard')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeView === 'breadboard'
                  ? 'bg-emerald-500 text-slate-950 shadow-[0_6px_20px_-6px_rgba(16,185,129,0.65)]'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Breadboard Concepts</span>
            </button>
          </div>

          <span className="text-xs text-slate-500 dark:text-slate-400">
            {activeView === 'concepts'
              ? 'Open the Resistor card below to explore Color Bands & E12 Series'
              : 'Interactive X-Ray view of power rails, vertical terminal strips & center DIP trench'}
          </span>
        </div>
      </motion.section>

      <AnimatePresence mode="wait">
        {activeView === 'breadboard' ? (
          /* =================================================================
           * SEPARATE BREADBOARD OPTION VIEW
           * =============================================================== */
          <motion.section
            key="breadboard-view"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-bold tracking-[0.15em] uppercase text-emerald-600 dark:text-emerald-300">
                  Dedicated Breadboard Guide
                </p>
                <h2 className="text-2xl font-bold text-slate-950 dark:text-white">
                  Interactive Solderless Breadboard X-Ray &amp; Wiring Rules
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Click or hover any power rail or terminal strip hole below to reveal the hidden metal clip connecting holes underneath the plastic.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('concepts')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-subpanel text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/10 transition-all cursor-pointer self-start sm:self-auto whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Concepts &amp; Components</span>
              </button>
            </div>

            <div className="rounded-2xl glass-panel p-5 sm:p-6 space-y-5">
              <div className="overflow-x-auto pb-2">
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="w-full min-w-[660px] max-w-[960px] mx-auto select-none drop-shadow-md"
                  role="img"
                  aria-label="Interactive Breadboard X-Ray"
                >
                  {/* Breadboard warm plastic shell */}
                  <rect x={2} y={2} width={svgW - 4} height={svgH - 4} rx={14} fill="#F4F1E8" stroke="#CBD5E1" strokeWidth={2.5} />

                  {/* Power Rail Lines */}
                  <line x1={26} y1={16} x2={svgW - 16} y2={16} stroke="#EF4444" strokeWidth={2.5} />
                  <line x1={26} y1={54} x2={svgW - 16} y2={54} stroke="#2563EB" strokeWidth={2.5} />
                  <line x1={26} y1={222} x2={svgW - 16} y2={222} stroke="#EF4444" strokeWidth={2.5} />
                  <line x1={26} y1={260} x2={svgW - 16} y2={260} stroke="#2563EB" strokeWidth={2.5} />

                  {/* Center DIP Ravine */}
                  <rect x={16} y={130} width={svgW - 32} height={18} rx={3} fill="#E2DDD0" />

                  {/* Illuminated Hidden Copper Strip */}
                  {activeZone === 'top_pos' && (
                    <rect x={leftPad - 10} y={20} width={cols * colStep} height={14} rx={7} fill="#10B981" opacity={0.34} />
                  )}
                  {activeZone === 'top_neg' && (
                    <rect x={leftPad - 10} y={37} width={cols * colStep} height={14} rx={7} fill="#10B981" opacity={0.34} />
                  )}
                  {activeZone === 'bot_pos' && (
                    <rect x={leftPad - 10} y={226} width={cols * colStep} height={14} rx={7} fill="#10B981" opacity={0.34} />
                  )}
                  {activeZone === 'bot_neg' && (
                    <rect x={leftPad - 10} y={243} width={cols * colStep} height={14} rx={7} fill="#10B981" opacity={0.34} />
                  )}
                  {activeZone === 'upper' && (
                    <rect
                      x={leftPad + activeCol * colStep - 8}
                      y={62}
                      width={16}
                      height={62}
                      rx={7}
                      fill="#10B981"
                      opacity={0.36}
                    />
                  )}
                  {activeZone === 'lower' && (
                    <rect
                      x={leftPad + activeCol * colStep - 8}
                      y={152}
                      width={16}
                      height={62}
                      rx={7}
                      fill="#10B981"
                      opacity={0.36}
                    />
                  )}

                  {/* Row Labels */}
                  <text x={22} y={31} fontSize={12} fontWeight="bold" fill="#DC2626" textAnchor="middle">+</text>
                  <text x={22} y={48} fontSize={12} fontWeight="bold" fill="#2563EB" textAnchor="middle">−</text>
                  <text x={22} y={237} fontSize={12} fontWeight="bold" fill="#DC2626" textAnchor="middle">+</text>
                  <text x={22} y={254} fontSize={12} fontWeight="bold" fill="#2563EB" textAnchor="middle">−</text>

                  {['A', 'B', 'C', 'D', 'E'].map((row, r) => (
                    <text key={row} x={22} y={73 + r * 12} fontSize={9.5} fontWeight="700" fill="#475569" textAnchor="middle">
                      {row}
                    </text>
                  ))}
                  {['F', 'G', 'H', 'I', 'J'].map((row, r) => (
                    <text key={row} x={22} y={163 + r * 12} fontSize={9.5} fontWeight="700" fill="#475569" textAnchor="middle">
                      {row}
                    </text>
                  ))}

                  {/* Holes Matrix */}
                  {Array.from({ length: cols }, (_, c) => {
                    const x = leftPad + c * colStep;
                    const railGap = c % 5 === 4;
                    return (
                      <g key={c}>
                        {!railGap && (
                          <>
                            <rect
                              x={x - 3.5}
                              y={23.5}
                              width={7}
                              height={7}
                              rx={1.5}
                              fill={activeZone === 'top_pos' ? '#059669' : '#334155'}
                              className="cursor-pointer"
                              onMouseEnter={() => { setActiveZone('top_pos'); setActiveCol(c); }}
                              onClick={() => { setActiveZone('top_pos'); setActiveCol(c); }}
                            />
                            <rect
                              x={x - 3.5}
                              y={40.5}
                              width={7}
                              height={7}
                              rx={1.5}
                              fill={activeZone === 'top_neg' ? '#059669' : '#334155'}
                              className="cursor-pointer"
                              onMouseEnter={() => { setActiveZone('top_neg'); setActiveCol(c); }}
                              onClick={() => { setActiveZone('top_neg'); setActiveCol(c); }}
                            />
                            <rect
                              x={x - 3.5}
                              y={229.5}
                              width={7}
                              height={7}
                              rx={1.5}
                              fill={activeZone === 'bot_pos' ? '#059669' : '#334155'}
                              className="cursor-pointer"
                              onMouseEnter={() => { setActiveZone('bot_pos'); setActiveCol(c); }}
                              onClick={() => { setActiveZone('bot_pos'); setActiveCol(c); }}
                            />
                            <rect
                              x={x - 3.5}
                              y={246.5}
                              width={7}
                              height={7}
                              rx={1.5}
                              fill={activeZone === 'bot_neg' ? '#059669' : '#334155'}
                              className="cursor-pointer"
                              onMouseEnter={() => { setActiveZone('bot_neg'); setActiveCol(c); }}
                              onClick={() => { setActiveZone('bot_neg'); setActiveCol(c); }}
                            />
                          </>
                        )}

                        {[0, 1, 2, 3, 4].map((r) => (
                          <React.Fragment key={r}>
                            <rect
                              x={x - 3.5}
                              y={66.5 + r * 12}
                              width={7}
                              height={7}
                              rx={1.5}
                              fill={activeZone === 'upper' && activeCol === c ? '#059669' : '#334155'}
                              className="cursor-pointer"
                              onMouseEnter={() => { setActiveZone('upper'); setActiveCol(c); }}
                              onClick={() => { setActiveZone('upper'); setActiveCol(c); }}
                            />
                            <rect
                              x={x - 3.5}
                              y={156.5 + r * 12}
                              width={7}
                              height={7}
                              rx={1.5}
                              fill={activeZone === 'lower' && activeCol === c ? '#059669' : '#334155'}
                              className="cursor-pointer"
                              onMouseEnter={() => { setActiveZone('lower'); setActiveCol(c); }}
                              onClick={() => { setActiveZone('lower'); setActiveCol(c); }}
                            />
                          </React.Fragment>
                        ))}

                        {(c === 0 || (c + 1) % 5 === 0) && (
                          <text x={x} y={142} fontSize={8.5} fontWeight="700" fill="#64748B" textAnchor="middle">
                            {c + 1}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* Example 74HC08 DIP-14 IC Straddling Center Trench */}
                  <g pointerEvents="none">
                    {[0, 1, 2, 3, 4, 5, 6].map((pinIdx) => {
                      const px = leftPad + (14 + pinIdx) * colStep;
                      return (
                        <React.Fragment key={pinIdx}>
                          <rect x={px - 2.5} y={115} width={5} height={10} fill="#94A3B8" />
                          <rect x={px - 2.5} y={153} width={5} height={10} fill="#94A3B8" />
                        </React.Fragment>
                      );
                    })}
                    <rect x={leftPad + 14 * colStep - 8} y={120} width={6 * colStep + 16} height={38} rx={4} fill="#111827" stroke="#334155" strokeWidth={1.5} />
                    <circle cx={leftPad + 14 * colStep - 6} cy={139} r={5} fill="#334155" />
                    <text x={leftPad + 17 * colStep} y={136} fontSize={10} fontWeight="bold" fill="#F8FAFC" textAnchor="middle">
                      74HC08 (DIP-14)
                    </text>
                    <text x={leftPad + 17 * colStep} y={149} fontSize={7.5} fill="#38BDF8" textAnchor="middle">
                      Pin 14 = +5V (top-left) · Pin 7 = GND (bot-right)
                    </text>
                  </g>
                </svg>
              </div>

              {/* Live Zone Explanation Banner */}
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3.5 flex items-start gap-3">
                <Info className="w-5 h-5 text-emerald-600 dark:text-emerald-300 shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                  {zoneExplanation}
                </p>
              </div>

              {/* 3 Quick Breadboard Summary Rules */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                <div className="rounded-xl glass-subpanel p-4 space-y-1">
                  <div className="text-xs font-bold text-red-600 dark:text-red-400">1. Power Rails (+ / −)</div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Connected <strong>horizontally</strong> along the full length. Feed +5V / +9V to red and 0V GND to blue.
                  </p>
                </div>
                <div className="rounded-xl glass-subpanel p-4 space-y-1">
                  <div className="text-xs font-bold text-emerald-600 dark:text-emerald-300">2. Terminal Strips (A–E, F–J)</div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Connected <strong>vertically in groups of 5 holes</strong>. Never plug both legs of a resistor or LED into the same column.
                  </p>
                </div>
                <div className="rounded-xl glass-subpanel p-4 space-y-1">
                  <div className="text-xs font-bold text-cyan-600 dark:text-cyan-300">3. Center DIP Trench</div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Electrically splits rows A–E from F–J so 14-pin Logic ICs snap cleanly across the middle with isolated pins.
                  </p>
                </div>
              </div>

              {/* Practical Prototyping Checklist */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-4 space-y-1.5">
                  <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">Good Breadboard Habits</div>
                  <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1 list-disc list-inside leading-relaxed">
                    <li>Use <strong>red</strong> wires for +V, <strong>black/blue</strong> for GND, and colored wires for signals.</li>
                    <li>Place components across two different columns or across the center ravine.</li>
                    <li>Power down your supply before rewiring to avoid accidental short circuits.</li>
                  </ul>
                </div>
                <div className="rounded-xl border border-rose-500/25 bg-rose-500/[0.06] p-4 space-y-1.5">
                  <div className="text-xs font-bold text-rose-700 dark:text-rose-300">Common Beginner Mistakes</div>
                  <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1 list-disc list-inside leading-relaxed">
                    <li>Putting both legs of a resistor or LED in the same 5-hole vertical column (shorts it out).</li>
                    <li>Forgetting to connect Pin 14 (+5V) and Pin 7 (GND) on a 74xx logic IC.</li>
                    <li>Connecting an LED directly from +5V to GND without a current-limiting resistor.</li>
                  </ul>
                </div>
              </div>
            </div>
          </motion.section>
        ) : (
          /* =================================================================
           * CORE CONCEPTS & COMPONENTS VIEW
           * =============================================================== */
          <motion.div
            key="concepts-view"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-12"
          >
            {/* Dedicated Breadboard Launch Card (Separate Option Entry) */}
            <section>
              <button
                type="button"
                onClick={() => setActiveView('breadboard')}
                className="w-full text-left rounded-2xl glass-panel hover-lift p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group cursor-pointer border-emerald-500/25 hover:border-emerald-500/50 transition-all"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-600 dark:text-emerald-300 shrink-0">
                    <LayoutGrid className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-300">
                      Separate Interactive Module
                    </div>
                    <h2 className="text-lg sm:text-xl font-bold text-slate-950 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors">
                      Breadboard Concepts &amp; Hidden X-Ray Connections
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300/90 leading-relaxed">
                      Explore how solderless breadboard power rails, 5-hole vertical terminal strips, and the center DIP ravine connect underneath.
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-bold shrink-0 self-start sm:self-center group-hover:bg-emerald-500 group-hover:text-slate-950 transition-all whitespace-nowrap">
                  <span>Open Breadboard</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            </section>

            {/* Section 1: Golden Circuit Laws (Ohm's Law -> KCL -> KVL -> Closed Loop) */}
            <section className="space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-bold tracking-[0.15em] uppercase text-cyan-700 dark:text-cyan-300">
                  Step 1 · Fundamental Circuit Laws
                </p>
                <h2 className="text-2xl font-bold text-slate-950 dark:text-white">
                  Ohm’s Law, KCL &amp; KVL — The Three Pillars of Every Circuit
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl glass-panel hover-lift p-5 space-y-2.5">
                  <div className="text-xs font-mono font-bold text-cyan-700 dark:text-cyan-300">V = I × R</div>
                  <h3 className="text-base font-bold text-slate-950 dark:text-white">1. Ohm’s Law</h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300/90 leading-relaxed">
                    Voltage (V) pushes electric current (I); Resistance (R) holds it back. Doubling resistance cuts current in half for the same battery voltage.
                  </p>
                  <div className="rounded-lg glass-subpanel px-3 py-2 text-[11px] font-mono text-slate-700 dark:text-slate-300">
                    Example: 9 V ÷ 450 Ω = 20 mA (0.02 A)
                  </div>
                </div>

                <div className="rounded-2xl glass-panel hover-lift p-5 space-y-2.5">
                  <div className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300">Σ I_in = Σ I_out</div>
                  <h3 className="text-base font-bold text-slate-950 dark:text-white">2. Kirchhoff’s Current Law (KCL)</h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300/90 leading-relaxed">
                    At any wire junction (node), total current flowing <strong>into</strong> the node always equals total current flowing <strong>out</strong>—electric charge cannot disappear or pile up.
                  </p>
                  <div className="rounded-lg glass-subpanel px-3 py-2 text-[11px] font-mono text-slate-700 dark:text-slate-300">
                    Example: 30 mA splits into 10 mA + 20 mA branches
                  </div>
                </div>

                <div className="rounded-2xl glass-panel hover-lift p-5 space-y-2.5">
                  <div className="text-xs font-mono font-bold text-amber-700 dark:text-amber-300">Σ V_loop = 0</div>
                  <h3 className="text-base font-bold text-slate-950 dark:text-white">3. Kirchhoff’s Voltage Law (KVL)</h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300/90 leading-relaxed">
                    Around any closed circuit loop, the supply voltage rises exactly equal the sum of all component voltage drops. Every volt supplied by the battery is spent across the loop.
                  </p>
                  <div className="rounded-lg glass-subpanel px-3 py-2 text-[11px] font-mono text-slate-700 dark:text-slate-300">
                    Example: 9 V supply = 7.0 V (R) + 2.0 V (LED)
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl glass-panel p-5 space-y-1.5">
                  <div className="text-xs font-mono font-bold text-sky-700 dark:text-sky-300">+V → Load → GND</div>
                  <h3 className="text-sm font-bold text-slate-950 dark:text-white">Closed Loop Requirement</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300/90 leading-relaxed">
                    Current only flows when there is an unbroken return path all the way back to the negative 0V Ground rail. An open switch or broken wire stops current everywhere in that series branch.
                  </p>
                </div>
                <div className="rounded-2xl glass-panel p-5 space-y-1.5">
                  <div className="text-xs font-mono font-bold text-indigo-700 dark:text-indigo-300">P = V × I = I²R</div>
                  <h3 className="text-sm font-bold text-slate-950 dark:text-white">Power &amp; Heat Limits</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300/90 leading-relaxed">
                    Components turn electrical power into heat or light. Standard resistors handle 0.25 W (250 mW) and standard 5 mm LEDs handle ~20 mA—exceeding limits causes overheating or burst failure.
                  </p>
                </div>
              </div>
            </section>

            {/* Section 2: Every Basic Component Explained (Color Code + E12 Series live INSIDE the Resistor topic!) */}
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-bold tracking-[0.15em] uppercase text-cyan-700 dark:text-cyan-300">
                    Step 2 · Component Encyclopedia
                  </p>
                  <h2 className="text-2xl font-bold text-slate-950 dark:text-white">
                    Every Basic Component You Need to Know
                  </h2>
                </div>

                <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-xl glass-subpanel">
                  {CATEGORIES_FILTER.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        categoryFilter === cat
                          ? 'bg-cyan-500/20 text-cyan-800 dark:text-cyan-200 border border-cyan-500/40'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white border border-transparent'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredComponents.map((comp) => {
                  const Icon = comp.icon;
                  const isResistor = comp.id === 'resistor';
                  return (
                    <article
                      key={comp.id}
                      className={`rounded-2xl glass-panel hover-lift p-5 space-y-3.5 transition-all ${
                        isResistor && resistorLabOpen ? 'md:col-span-2 border-amber-500/40' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${comp.accent}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-slate-950 dark:text-white">{comp.name}</h3>
                            <span className="text-[11px] font-mono font-bold text-cyan-700 dark:text-cyan-300">
                              {comp.symbol}
                            </span>
                          </div>
                          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">{comp.unit}</p>
                        </div>
                      </div>

                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{comp.summary}</p>

                      <div className="rounded-xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.07] p-3.5 space-y-1.5 text-xs leading-relaxed">
                        <p className="text-slate-700 dark:text-slate-300">
                          <strong className="text-slate-900 dark:text-white">Breadboard Tip: </strong>
                          {comp.breadboardTip}
                        </p>
                        <p className="text-emerald-700 dark:text-emerald-300 font-medium">
                          <strong>Key Rule: </strong>
                          {comp.safetyRule}
                        </p>

                        {isResistor && (
                          <div className="pt-2">
                            <button
                              type="button"
                              onClick={() => setResistorLabOpen((o) => !o)}
                              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-800 dark:text-amber-200 text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
                            >
                              <Gauge className="w-4 h-4" />
                              <span>
                                {resistorLabOpen
                                  ? 'Hide Resistor Color Code & E12 Series'
                                  : 'Open Resistor Color Code & E12 Series'}
                              </span>
                              {resistorLabOpen ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Expandable Resistor Color Code & E12 Preferred Series Module INSIDE the Resistor Topic */}
                      {isResistor && (
                        <AnimatePresence initial={false}>
                          {resistorLabOpen && (
                            <motion.div
                              key="resistor-color-e12-lab"
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                              className="overflow-hidden"
                            >
                              <div className="pt-3 border-t border-slate-300/50 dark:border-white/10 space-y-6">
                                {/* Part A: 4-Band Color Code Visual + Decoded Value */}
                                <div className="space-y-4">
                                  <div className="space-y-1">
                                    <h4 className="text-sm sm:text-base font-bold text-slate-950 dark:text-white flex items-center gap-2">
                                      <Gauge className="w-4 h-4 text-amber-500" />
                                      <span>4-Band Resistor Color Code Decoder</span>
                                    </h4>
                                    <p className="text-xs text-slate-600 dark:text-slate-400">
                                      Pick any 4 color bands below—or tap an E12 standard resistor value—to decode resistance and tolerance live.
                                    </p>
                                  </div>

                                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                                    <div className="lg:col-span-7 flex flex-col items-center justify-center rounded-xl bg-slate-100/85 dark:bg-[#070E1D] border border-slate-200/90 dark:border-white/10 p-5">
                                      <svg viewBox="0 0 360 112" className="w-full max-w-[380px] h-auto" role="img" aria-label="Interactive 4-Band Resistor">
                                        <line x1={12} y1={54} x2={348} y2={54} stroke="#94A3B8" strokeWidth={7} strokeLinecap="round" />
                                        <line x1={12} y1={52} x2={348} y2={52} stroke="#E2E8F0" strokeWidth={2} strokeLinecap="round" opacity={0.7} />
                                        <path
                                          d="M 78,24 C 78,16 96,16 108,24 L 252,24 C 264,16 282,16 282,24 L 282,84 C 282,92 264,92 252,84 L 108,84 C 96,92 78,92 78,84 Z"
                                          fill="#E8C996"
                                          stroke="#8C6D43"
                                          strokeWidth={2.5}
                                        />
                                        <rect x={106} y={22} width={22} height={64} rx={2} fill={band1.hex} stroke="#0F172A" strokeOpacity={0.25} />
                                        <rect x={144} y={24} width={22} height={60} rx={2} fill={band2.hex} stroke="#0F172A" strokeOpacity={0.25} />
                                        <rect x={182} y={24} width={22} height={60} rx={2} fill={band3.hex} stroke="#0F172A" strokeOpacity={0.25} />
                                        <rect x={236} y={22} width={20} height={64} rx={2} fill={band4.hex} stroke="#0F172A" strokeOpacity={0.25} />
                                        <rect x={88} y={31} width={184} height={9} rx={4.5} fill="#FFFFFF" opacity={0.34} />
                                        <text x={117} y={104} textAnchor="middle" fontSize={10} fontWeight="700" className="fill-slate-600 dark:fill-slate-300 font-mono">
                                          1st: {band1.digit}
                                        </text>
                                        <text x={155} y={104} textAnchor="middle" fontSize={10} fontWeight="700" className="fill-slate-600 dark:fill-slate-300 font-mono">
                                          2nd: {band2.digit}
                                        </text>
                                        <text x={193} y={104} textAnchor="middle" fontSize={10} fontWeight="700" className="fill-slate-600 dark:fill-slate-300 font-mono">
                                          {band3.multLabel}
                                        </text>
                                        <text x={246} y={104} textAnchor="middle" fontSize={10} fontWeight="700" className="fill-slate-600 dark:fill-slate-300 font-mono">
                                          ±{tolPct}%
                                        </text>
                                      </svg>
                                      <div className="mt-2 text-xs font-mono font-semibold text-slate-600 dark:text-slate-300">
                                        {band1.name} · {band2.name} · {band3.name} · {band4.name}
                                      </div>
                                    </div>

                                    <div className="lg:col-span-5 rounded-xl bg-amber-500/10 border border-amber-500/30 p-4 sm:p-5 space-y-2.5">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                                          Decoded Value
                                        </span>
                                        <span
                                          className={`text-[11px] font-mono font-bold ${
                                            isE12Value
                                              ? 'text-emerald-700 dark:text-emerald-300'
                                              : 'text-slate-500 dark:text-slate-400'
                                          }`}
                                        >
                                          {isE12Value ? 'Standard E12 Value' : 'Non-E12 Value'}
                                        </span>
                                      </div>
                                      <div className="flex items-baseline gap-3">
                                        <span className="text-3xl font-bold font-mono tracking-tight text-slate-950 dark:text-white">
                                          {formatOhms(resistanceOhms)}
                                        </span>
                                        <span className="text-sm font-mono font-bold text-amber-700 dark:text-amber-300">
                                          ±{tolPct}%
                                        </span>
                                      </div>
                                      <div className="rounded-lg bg-white/80 dark:bg-slate-950/60 border border-slate-200 dark:border-white/10 px-3 py-2 text-xs font-mono text-slate-800 dark:text-slate-200 space-y-1">
                                        <div>
                                          Formula: ({band1.digit}{band2.digit}) {band3.multLabel} = <strong>{formatOhms(resistanceOhms)}</strong>
                                        </div>
                                        <div className="text-slate-600 dark:text-slate-400">
                                          Tolerance range: {formatOhms(minOhms)} – {formatOhms(maxOhms)}
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  {/* 4 Band Color Pickers */}
                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                                    <div className="rounded-xl glass-subpanel p-3 space-y-2">
                                      <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white">
                                        <span>Band 1 (1st Digit)</span>
                                        <span className="font-mono text-amber-600 dark:text-amber-300">{band1.digit}</span>
                                      </div>
                                      <div className="grid grid-cols-3 gap-1">
                                        {DIGIT_BANDS.slice(1).map((opt, idx) => {
                                          const realIdx = idx + 1;
                                          const active = band1Idx === realIdx;
                                          return (
                                            <button
                                              key={opt.name}
                                              type="button"
                                              onClick={() => setBand1Idx(realIdx)}
                                              style={{ backgroundColor: opt.hex }}
                                              className={`px-1 py-1.5 rounded-lg text-[10.5px] font-bold transition-all cursor-pointer border ${
                                                opt.textLight ? 'text-slate-950' : 'text-white'
                                              } ${
                                                active
                                                  ? 'ring-2 ring-cyan-400 scale-[1.04] border-white'
                                                  : 'border-black/20 opacity-85 hover:opacity-100'
                                              }`}
                                            >
                                              {opt.digit}·{opt.name.slice(0, 3)}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>

                                    <div className="rounded-xl glass-subpanel p-3 space-y-2">
                                      <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white">
                                        <span>Band 2 (2nd Digit)</span>
                                        <span className="font-mono text-amber-600 dark:text-amber-300">{band2.digit}</span>
                                      </div>
                                      <div className="grid grid-cols-3 gap-1">
                                        {DIGIT_BANDS.map((opt, idx) => {
                                          const active = band2Idx === idx;
                                          return (
                                            <button
                                              key={opt.name}
                                              type="button"
                                              onClick={() => setBand2Idx(idx)}
                                              style={{ backgroundColor: opt.hex }}
                                              className={`px-1 py-1.5 rounded-lg text-[10.5px] font-bold transition-all cursor-pointer border ${
                                                opt.textLight ? 'text-slate-950' : 'text-white'
                                              } ${
                                                active
                                                  ? 'ring-2 ring-cyan-400 scale-[1.04] border-white'
                                                  : 'border-black/20 opacity-85 hover:opacity-100'
                                              }`}
                                            >
                                              {opt.digit}·{opt.name.slice(0, 3)}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>

                                    <div className="rounded-xl glass-subpanel p-3 space-y-2">
                                      <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white">
                                        <span>Band 3 (Multiplier)</span>
                                        <span className="font-mono text-amber-600 dark:text-amber-300">{band3.multLabel}</span>
                                      </div>
                                      <div className="grid grid-cols-3 gap-1">
                                        {MULTIPLIER_BANDS.map((opt, idx) => {
                                          const active = band3Idx === idx;
                                          return (
                                            <button
                                              key={opt.name}
                                              type="button"
                                              onClick={() => setBand3Idx(idx)}
                                              style={{ backgroundColor: opt.hex }}
                                              className={`px-1 py-1.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer border ${
                                                opt.textLight ? 'text-slate-950' : 'text-white'
                                              } ${
                                                active
                                                  ? 'ring-2 ring-cyan-400 scale-[1.04] border-white'
                                                  : 'border-black/20 opacity-85 hover:opacity-100'
                                              }`}
                                            >
                                              {opt.multLabel?.replace(' Ω', '')}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>

                                    <div className="rounded-xl glass-subpanel p-3 space-y-2">
                                      <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white">
                                        <span>Band 4 (Tolerance)</span>
                                        <span className="font-mono text-amber-600 dark:text-amber-300">±{tolPct}%</span>
                                      </div>
                                      <div className="grid grid-cols-2 gap-1.5">
                                        {TOLERANCE_BANDS.map((opt, idx) => {
                                          const active = band4Idx === idx;
                                          return (
                                            <button
                                              key={opt.name}
                                              type="button"
                                              onClick={() => setBand4Idx(idx)}
                                              style={{ backgroundColor: opt.hex }}
                                              className={`px-2 py-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer border ${
                                                opt.textLight ? 'text-slate-950' : 'text-white'
                                              } ${
                                                active
                                                  ? 'ring-2 ring-cyan-400 scale-[1.03] border-white'
                                                  : 'border-black/20 opacity-85 hover:opacity-100'
                                              }`}
                                            >
                                              {opt.name} ±{opt.tolerance}%
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Part B: E12 Preferred Resistor Series (IEC 60063) */}
                                <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/[0.06] dark:bg-cyan-400/[0.05] p-4 sm:p-5 space-y-4">
                                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
                                    <div className="space-y-1 max-w-2xl">
                                      <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-700 dark:text-cyan-300">
                                        IEC 60063 Standard · E12 Preferred Series (±10%)
                                      </div>
                                      <h4 className="text-base font-bold text-slate-950 dark:text-white">
                                        Why Resistors Come in E12 Values (10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82)
                                      </h4>
                                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                                        Factories do not manufacture every single ohm value (like 317 Ω or 482 Ω). Instead, the <strong>E12 series</strong> divides each power-of-10 decade into <strong>12 logarithmically spaced steps</strong> (ratio 10<sup>1/12</sup> ≈ 1.21×). Because each E12 resistor has <strong>±10% tolerance</strong>, adjacent values overlap seamlessly—for example, <strong>220 Ω +10% (242 Ω)</strong> meets <strong>270 Ω −10% (243 Ω)</strong>!
                                      </p>
                                    </div>

                                    <div className="flex flex-wrap gap-1 shrink-0">
                                      {E12_DECADES.map((dec, idx) => (
                                        <button
                                          key={dec.label}
                                          type="button"
                                          onClick={() => {
                                            setE12DecadeIdx(idx);
                                            setBand3Idx(dec.multBandIdx);
                                          }}
                                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-semibold transition-all cursor-pointer whitespace-nowrap ${
                                            e12DecadeIdx === idx
                                              ? 'bg-cyan-500 text-slate-950 font-bold'
                                              : 'glass-subpanel text-slate-700 dark:text-slate-300 hover:border-cyan-500/40'
                                          }`}
                                        >
                                          {dec.label}
                                        </button>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                                    {E12_BASE_VALUES.map((base) => {
                                      const ohmsVal = base * activeDecade.factor;
                                      const d1 = Math.floor(base / 10);
                                      const d2 = base % 10;
                                      const isSelected =
                                        band1Idx === d1 &&
                                        band2Idx === d2 &&
                                        band3Idx === activeDecade.multBandIdx;
                                      return (
                                        <button
                                          key={base}
                                          type="button"
                                          onClick={() => selectE12Value(base, e12DecadeIdx)}
                                          className={`rounded-xl p-2.5 text-left transition-all cursor-pointer border ${
                                            isSelected
                                              ? 'bg-cyan-500/20 border-cyan-500 text-slate-950 dark:text-white shadow-sm'
                                              : 'glass-subpanel hover:border-cyan-500/45 text-slate-800 dark:text-slate-200'
                                          }`}
                                        >
                                          <div className="text-xs font-mono font-bold tabular-nums">
                                            {formatOhms(ohmsVal)}
                                          </div>
                                          <div className="mt-1.5 flex items-center gap-1">
                                            <span
                                              className="w-2.5 h-2.5 rounded-sm border border-black/20"
                                              style={{ backgroundColor: DIGIT_BANDS[d1].hex }}
                                              title={DIGIT_BANDS[d1].name}
                                            />
                                            <span
                                              className="w-2.5 h-2.5 rounded-sm border border-black/20"
                                              style={{ backgroundColor: DIGIT_BANDS[d2].hex }}
                                              title={DIGIT_BANDS[d2].name}
                                            />
                                            <span
                                              className="w-2.5 h-2.5 rounded-sm border border-black/20"
                                              style={{ backgroundColor: MULTIPLIER_BANDS[activeDecade.multBandIdx].hex }}
                                              title={MULTIPLIER_BANDS[activeDecade.multBandIdx].name}
                                            />
                                            <span
                                              className="w-2.5 h-2.5 rounded-sm border border-black/20"
                                              style={{ backgroundColor: TOLERANCE_BANDS[3].hex }}
                                              title="Silver ±10%"
                                            />
                                          </div>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Section 3: Binary Logic 0 (LOW) & 1 (HIGH) + Basic Truth Tables */}
            <section className="space-y-5">
              <div className="space-y-1">
                <p className="text-xs font-bold tracking-[0.15em] uppercase text-indigo-600 dark:text-indigo-300 flex items-center gap-1.5">
                  <Binary className="w-4 h-4" />
                  <span>Step 3 · Binary Signals &amp; Truth Tables</span>
                </p>
                <h2 className="text-2xl font-bold text-slate-950 dark:text-white">
                  Understanding 0 (LOW) &amp; 1 (HIGH) and Basic Truth Tables
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Before using real 74xx logic chips, learn how digital circuits represent every number and decision using just two voltage states—LOW (0) and HIGH (1).
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-5 rounded-2xl glass-panel p-5 sm:p-6 space-y-4">
                  <h3 className="text-base font-bold text-slate-950 dark:text-white">
                    What Do 0 and 1 Physically Mean?
                  </h3>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-100/90 dark:bg-slate-900/80 border border-slate-300/70 dark:border-white/10 p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-2xl font-bold font-mono text-sky-600 dark:text-sky-400">0</span>
                        <span className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-400">LOW · OFF</span>
                      </div>
                      <div className="text-xs font-mono font-semibold text-slate-800 dark:text-slate-200">0 V – 0.8 V</div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                        Connected to Ground (GND). Switch open, lamp OFF, logic FALSE.
                      </p>
                    </div>

                    <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/35 p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-300">1</span>
                        <span className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-300">HIGH · ON</span>
                      </div>
                      <div className="text-xs font-mono font-semibold text-slate-800 dark:text-slate-200">2.0 V – 5.0 V</div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                        Connected to +5 V (Vcc). Switch closed, lamp ON, logic TRUE.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-100/85 dark:bg-[#070E1D] border border-slate-200/80 dark:border-white/10 p-3.5 space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Digital Signal Pulse (5 V = HIGH &quot;1&quot;, 0 V = LOW &quot;0&quot;)
                    </div>
                    <svg viewBox="0 0 320 68" className="w-full h-16" role="img" aria-label="Digital HIGH and LOW pulse wave">
                      <line x1={28} y1={16} x2={310} y2={16} stroke="#10B981" strokeOpacity={0.25} strokeDasharray="3 3" />
                      <line x1={28} y1={52} x2={310} y2={52} stroke="#38BDF8" strokeOpacity={0.25} strokeDasharray="3 3" />
                      <text x={22} y={19} textAnchor="end" fontSize={9} className="fill-emerald-600 dark:fill-emerald-400 font-mono font-bold">5V</text>
                      <text x={22} y={55} textAnchor="end" fontSize={9} className="fill-sky-600 dark:fill-sky-400 font-mono font-bold">0V</text>
                      <path
                        d="M 30 52 L 74 52 L 74 16 L 132 16 L 132 52 L 182 52 L 182 16 L 244 16 L 244 52 L 306 52"
                        fill="none"
                        stroke="#10B981"
                        strokeWidth={2.5}
                        strokeLinejoin="round"
                      />
                      <text x={52} y={45} textAnchor="middle" fontSize={10} className="fill-sky-600 dark:fill-sky-300 font-mono font-bold">0 (LOW)</text>
                      <text x={103} y={32} textAnchor="middle" fontSize={10} className="fill-emerald-600 dark:fill-emerald-300 font-mono font-bold">1 (HIGH)</text>
                      <text x={157} y={45} textAnchor="middle" fontSize={10} className="fill-sky-600 dark:fill-sky-300 font-mono font-bold">0</text>
                      <text x={213} y={32} textAnchor="middle" fontSize={10} className="fill-emerald-600 dark:fill-emerald-300 font-mono font-bold">1 (HIGH)</text>
                      <text x={275} y={45} textAnchor="middle" fontSize={10} className="fill-sky-600 dark:fill-sky-300 font-mono font-bold">0 (LOW)</text>
                    </svg>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <strong>Why a Truth Table?</strong> A truth table lists every possible combination of input 0s and 1s on the left, and shows the exact guaranteed output (0 or 1) on the right.
                  </p>
                </div>

                <div className="lg:col-span-7 rounded-2xl glass-panel p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-950 dark:text-white">
                        Interactive Basic Gate Truth Table
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Pick a gate and click A / B below to see the matching row light up live.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1 p-1 rounded-xl glass-subpanel">
                      {BASIC_GATES_TRUTH.map((g) => (
                        <button
                          key={g.gate}
                          type="button"
                          onClick={() => setSelectedGate(g.gate)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                            selectedGate === g.gate
                              ? 'bg-indigo-500/20 text-indigo-700 dark:text-indigo-200 border border-indigo-500/40'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
                          }`}
                        >
                          {g.gate}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl glass-subpanel px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setBitA((v) => (v ? 0 : 1))}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer ${
                          bitA === 1
                            ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-700 dark:text-emerald-300'
                            : 'bg-white/75 dark:bg-slate-900 border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        A = {bitA} ({bitA ? 'HIGH' : 'LOW'})
                      </button>
                      {!activeGateInfo.unary && (
                        <button
                          type="button"
                          onClick={() => setBitB((v) => (v ? 0 : 1))}
                          className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer ${
                            bitB === 1
                              ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-700 dark:text-emerald-300'
                              : 'bg-white/75 dark:bg-slate-900 border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          B = {bitB} ({bitB ? 'HIGH' : 'LOW'})
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                        {activeGateInfo.formula} →
                      </span>
                      <span
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border ${
                          liveGateOutput === 1
                            ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-200/80 dark:bg-slate-800 border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        OUT = {liveGateOutput} ({liveGateOutput ? 'HIGH · 5V' : 'LOW · 0V'})
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                    <div className="sm:col-span-7 overflow-hidden rounded-xl border border-slate-200 dark:border-white/10">
                      <table className="w-full text-xs font-mono">
                        <thead className="bg-slate-100/90 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300">
                          <tr>
                            <th className="py-2 px-3 text-center">Input A</th>
                            {!activeGateInfo.unary && <th className="py-2 px-3 text-center">Input B</th>}
                            <th className="py-2 px-3 text-center">Output Y</th>
                            <th className="py-2 px-3 text-center">State</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/70 dark:divide-white/10">
                          {(activeGateInfo.unary
                            ? [[0], [1]]
                            : [
                                [0, 0],
                                [0, 1],
                                [1, 0],
                                [1, 1],
                              ]
                          ).map((row) => {
                            const a = row[0];
                            const b = row[1] ?? 0;
                            const out = activeGateInfo.evalFn(a, b);
                            const isCurrent = activeGateInfo.unary ? a === bitA : a === bitA && b === bitB;
                            return (
                              <tr
                                key={row.join('-')}
                                onClick={() => {
                                  setBitA(a as 0 | 1);
                                  if (!activeGateInfo.unary) setBitB(b as 0 | 1);
                                }}
                                className={`cursor-pointer transition-colors ${
                                  isCurrent
                                    ? 'bg-indigo-500/15 dark:bg-indigo-500/20 font-bold'
                                    : 'hover:bg-slate-100/70 dark:hover:bg-white/[0.03]'
                                }`}
                              >
                                <td className="py-2 px-3 text-center text-slate-900 dark:text-slate-100">{a}</td>
                                {!activeGateInfo.unary && (
                                  <td className="py-2 px-3 text-center text-slate-900 dark:text-slate-100">{b}</td>
                                )}
                                <td
                                  className={`py-2 px-3 text-center font-bold ${
                                    out === 1
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-sky-600 dark:text-sky-400'
                                  }`}
                                >
                                  {out}
                                </td>
                                <td className="py-2 px-3 text-center text-[11px] text-slate-600 dark:text-slate-400">
                                  {out === 1 ? 'HIGH (5V)' : 'LOW (0V)'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="sm:col-span-5 space-y-2.5">
                      <div className="text-xs font-mono font-bold text-indigo-700 dark:text-indigo-300">
                        {activeGateInfo.gate} Gate · IC {activeGateInfo.ic}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        {activeGateInfo.plainRule}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Tip: Click any row in the truth table above to test those inputs immediately.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 4: 74xx DIP-14 Logic Gate ICs */}
            <section className="space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-bold tracking-[0.15em] uppercase text-cyan-700 dark:text-cyan-300">
                  Step 4 · Real Logic Chips on a Breadboard
                </p>
                <h2 className="text-2xl font-bold text-slate-950 dark:text-white">
                  74xx DIP-14 Logic Gate ICs
                </h2>
              </div>

              <article className="rounded-2xl glass-panel p-5 sm:p-6 space-y-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 text-cyan-600 dark:text-cyan-300 bg-cyan-500/12 border-cyan-500/30">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-950 dark:text-white">74xx DIP-14 Logic Gate ICs</h3>
                      <span className="text-[11px] font-mono font-bold text-cyan-700 dark:text-cyan-300">74HCxx</span>
                    </div>
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400">5 V TTL/CMOS · 14 Pins</p>
                  </div>
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  Dual In-line Package (DIP-14) microchips pack 4 to 6 real logic gates inside a single plastic chip—each following the exact truth tables you just explored above.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {BASIC_GATES_TRUTH.map((g) => (
                    <div key={g.ic} className="rounded-xl glass-subpanel p-3 text-center space-y-0.5">
                      <div className="text-xs font-mono font-bold text-cyan-700 dark:text-cyan-300">{g.ic}</div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">{g.gate}</div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{g.formula}</div>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.07] p-3.5 space-y-1.5 text-xs leading-relaxed">
                  <p className="text-slate-700 dark:text-slate-300">
                    <strong className="text-slate-900 dark:text-white">Breadboard Tip: </strong>
                    ALWAYS straddle the center ravine with the U-notch facing LEFT. Bottom row left-to-right = Pins 1–7; top row right-to-left = Pins 8–14.
                  </p>
                  <p className="text-emerald-700 dark:text-emerald-300 font-medium">
                    <strong>Key Rule: </strong>
                    Mandatory power pins: Pin 14 (top-left) MUST connect to +5V and Pin 7 (bottom-right) MUST connect to GND!
                  </p>
                </div>
              </article>
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
