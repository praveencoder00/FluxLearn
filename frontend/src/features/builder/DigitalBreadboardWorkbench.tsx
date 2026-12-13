import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Cpu,
  Flame,
  Gauge,
  Lightbulb,
  Move,
  Plus,
  Power,
  RotateCcw,
  ToggleRight,
  Trash2,
} from 'lucide-react';
import { BurstOverlay } from '../../components/circuit/SchematicSymbols';
import { getResistorColorCode } from '../../utils/resistorColorCode';
import { usePublishSimulationContext } from '../ai-tutor/AiTutorContext';
import { SaveElectroGroundButton } from '../../components/builder/SaveElectroGroundButton';
import { ElectroGroundProject } from '../../services/userProgressService';

type GateIcKind = '74HC08' | '74HC32' | '74HC04' | '74HC00' | '74HC02' | '74HC86' | '74FA';

interface IcCatalogEntry {
  kind: GateIcKind;
  title: string;
  pinoutNote: string;
  pinLabels: Record<number, string>;
}

const IC_CATALOG: IcCatalogEntry[] = [
  {
    kind: '74HC08',
    title: 'Quad 2-Input AND',
    pinoutNote: 'Gates: (1,2→3), (4,5→6), (9,10→8), (12,13→11)',
    pinLabels: { 1: '1A', 2: '1B', 3: '1Y', 4: '2A', 5: '2B', 6: '2Y', 7: 'GND', 8: '3Y', 9: '3A', 10: '3B', 11: '4Y', 12: '4A', 13: '4B', 14: 'Vcc' },
  },
  {
    kind: '74HC32',
    title: 'Quad 2-Input OR',
    pinoutNote: 'Gates: (1,2→3), (4,5→6), (9,10→8), (12,13→11)',
    pinLabels: { 1: '1A', 2: '1B', 3: '1Y', 4: '2A', 5: '2B', 6: '2Y', 7: 'GND', 8: '3Y', 9: '3A', 10: '3B', 11: '4Y', 12: '4A', 13: '4B', 14: 'Vcc' },
  },
  {
    kind: '74HC04',
    title: 'Hex Inverter (NOT)',
    pinoutNote: 'Inverters: (1→2), (3→4), (5→6), (9→8), (11→10), (13→12)',
    pinLabels: { 1: '1A', 2: '1Y', 3: '2A', 4: '2Y', 5: '3A', 6: '3Y', 7: 'GND', 8: '4Y', 9: '4A', 10: '5Y', 11: '5A', 12: '6Y', 13: '6A', 14: 'Vcc' },
  },
  {
    kind: '74HC00',
    title: 'Quad 2-Input NAND',
    pinoutNote: 'Gates: (1,2→3), (4,5→6), (9,10→8), (12,13→11)',
    pinLabels: { 1: '1A', 2: '1B', 3: '1Y', 4: '2A', 5: '2B', 6: '2Y', 7: 'GND', 8: '3Y', 9: '3A', 10: '3B', 11: '4Y', 12: '4A', 13: '4B', 14: 'Vcc' },
  },
  {
    kind: '74HC02',
    title: 'Quad 2-Input NOR',
    pinoutNote: 'Gates: (2,3→1), (5,6→4), (8,9→10), (11,12→13)',
    pinLabels: { 1: '1Y', 2: '1A', 3: '1B', 4: '2Y', 5: '2A', 6: '2B', 7: 'GND', 8: '3A', 9: '3B', 10: '3Y', 11: '4A', 12: '4B', 13: '4Y', 14: 'Vcc' },
  },
  {
    kind: '74HC86',
    title: 'Quad 2-Input XOR',
    pinoutNote: 'Gates: (1,2→3), (4,5→6), (9,10→8), (12,13→11)',
    pinLabels: { 1: '1A', 2: '1B', 3: '1Y', 4: '2A', 5: '2B', 6: '2Y', 7: 'GND', 8: '3Y', 9: '3A', 10: '3B', 11: '4Y', 12: '4A', 13: '4B', 14: 'Vcc' },
  },
  {
    kind: '74FA',
    title: 'Full Adder IC (Dual 1-Bit)',
    pinoutNote: 'FA1: A1(1), B1(2), Ci1(3) → S1(4), Co1(5) · FA2: A2(13), B2(12), Ci2(11) → S2(10), Co2(9)',
    pinLabels: { 1: 'A1', 2: 'B1', 3: 'Ci1', 4: 'S1', 5: 'Co1', 6: 'NC', 7: 'GND', 8: 'NC', 9: 'Co2', 10: 'S2', 11: 'Ci2', 12: 'B2', 13: 'A2', 14: 'Vcc' },
  },
];

interface PlacedIc {
  id: string;
  kind: GateIcKind;
  startCol: number; // 0..23 (occupies startCol .. startCol+6 straddling the center ravine)
}

interface BoardDipSwitch {
  id: string;
  label: string;
  startCol: number; // 0..26 (occupies startCol .. startCol+3 straddling the center ravine)
  bits: [boolean, boolean, boolean, boolean];
}

interface BoardSwitch {
  id: string;
  label: string;
  col: number;
  upper: boolean;
  high: boolean;
}

interface BoardResistor {
  id: string;
  col1: number;
  col2: number;
  upper: boolean;
  ohms: number;
}

interface BoardLed {
  id: string;
  label: string;
  col: number;
  upper: boolean;
  color: string;
}

interface JumperWire {
  id: string;
  fromHole: string; // e.g. 'top_pos:10', 'upper:10:0', 'lower:12:4'
  toHole: string;
  color: string;
}

interface DigitalBreadboardWorkbenchProps {
  topicId?: string;
  sourceTopicTitle?: string;
  title?: string;
  initialProject?: ElectroGroundProject;
  onProjectSaved?: (project: ElectroGroundProject) => void;
}

type DragTarget =
  | { kind: 'ic'; id: string; grabColOffset: number; moved: boolean }
  | { kind: 'dip'; id: string; grabColOffset: number; moved: boolean }
  | { kind: 'switch'; id: string; moved: boolean }
  | { kind: 'led'; id: string; moved: boolean }
  | { kind: 'resistor'; id: string; span: number; moved: boolean };

type SelectedBoardPart = {
  kind: 'ic' | 'dip' | 'resistor' | 'led' | 'switch';
  id: string;
} | null;

const COLS = 30;
const LEFT_PAD = 44;
const COL_STEP = 28;
const SVG_W = LEFT_PAD + COLS * COL_STEP + 24;
const SVG_H = 356;

const WIRE_COLORS = ['#EF4444', '#2563EB', '#22C55E', '#F59E0B', '#A855F7', '#06B6D4'];
const VOLTAGE_PRESETS = [3.3, 5.0, 9.0, 12.0];
const RESISTOR_OHM_OPTIONS = [100, 220, 330, 470, 1000, 4700, 10000];
const LED_COLOR_OPTIONS = [
  { name: 'Green', hex: '#22C55E' },
  { name: 'Red', hex: '#EF4444' },
  { name: 'Amber', hex: '#F59E0B' },
  { name: 'Blue', hex: '#38BDF8' },
  { name: 'White', hex: '#F8FAFC' },
];

function holeCoords(holeId: string): { x: number; y: number } {
  const parts = holeId.split(':');
  const zone = parts[0];
  const col = Number(parts[1] ?? 0);
  const x = LEFT_PAD + col * COL_STEP;
  if (zone === 'top_pos') return { x, y: 28 };
  if (zone === 'top_neg') return { x, y: 48 };
  if (zone === 'bot_pos') return { x, y: 308 };
  if (zone === 'bot_neg') return { x, y: 328 };
  const row = Number(parts[2] ?? 0);
  if (zone === 'upper') return { x, y: 84 + row * 16 };
  return { x, y: 204 + row * 16 };
}

function holeNetKey(holeId: string): string {
  const parts = holeId.split(':');
  const zone = parts[0];
  if (zone === 'top_pos' || zone === 'top_neg' || zone === 'bot_pos' || zone === 'bot_neg') {
    return zone;
  }
  return `${zone}:${parts[1]}`;
}

class UnionFind {
  private p = new Map<string, string>();
  find(k: string): string {
    if (!this.p.has(k)) this.p.set(k, k);
    let r = k;
    while (this.p.get(r) !== r) r = this.p.get(r)!;
    let c = k;
    while (c !== r) {
      const n = this.p.get(c)!;
      this.p.set(c, r);
      c = n;
    }
    return r;
  }
  union(a: string, b: string) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.p.set(ra, rb);
  }
}

type StarterId =
  | '7408-and'
  | '7404-not'
  | '7486-xor'
  | '7400-nand'
  | '7432-or'
  | 'half-adder-ic'
  | '74fa-dip'
  | 'led-burst-demo';

function createStarter(id: StarterId): {
  ics: PlacedIc[];
  dipSwitches: BoardDipSwitch[];
  switches: BoardSwitch[];
  resistors: BoardResistor[];
  leds: BoardLed[];
  wires: JumperWire[];
  voltage: number;
} {
  if (id === 'half-adder-ic') {
    return {
      ics: [
        { id: 'ic1', kind: '74HC86', startCol: 6 },
        { id: 'ic2', kind: '74HC08', startCol: 15 },
      ],
      dipSwitches: [{ id: 'dip1', label: 'A/B', startCol: 1, bits: [true, true, false, false] }],
      switches: [],
      resistors: [
        { id: 'r1', col1: 23, col2: 26, upper: false, ohms: 330 },
        { id: 'r2', col1: 23, col2: 26, upper: true, ohms: 330 },
      ],
      leds: [
        { id: 'led1', label: 'SUM', col: 26, upper: false, color: '#22C55E' },
        { id: 'led2', label: 'CARRY', col: 26, upper: true, color: '#F59E0B' },
      ],
      wires: [
        // Power rails for both ICs
        { id: 'w1', fromHole: 'top_pos:6', toHole: 'upper:6:0', color: '#EF4444' },
        { id: 'w2', fromHole: 'top_neg:12', toHole: 'lower:12:4', color: '#2563EB' },
        { id: 'w3', fromHole: 'top_pos:15', toHole: 'upper:15:0', color: '#EF4444' },
        { id: 'w4', fromHole: 'top_neg:21', toHole: 'lower:21:4', color: '#2563EB' },
        // A & B to XOR (pins 1,2 -> col 6,7) and AND (pins 1,2 -> col 15,16)
        { id: 'w5', fromHole: 'lower:1:2', toHole: 'lower:6:3', color: '#F59E0B' },
        { id: 'w6', fromHole: 'lower:2:2', toHole: 'lower:7:3', color: '#A855F7' },
        { id: 'w7', fromHole: 'lower:6:4', toHole: 'lower:15:3', color: '#F59E0B' },
        { id: 'w8', fromHole: 'lower:7:4', toHole: 'lower:16:3', color: '#A855F7' },
        // XOR out (col 8) -> SUM LED resistor; AND out (col 17) -> CARRY LED resistor
        { id: 'w9', fromHole: 'lower:8:4', toHole: 'lower:23:3', color: '#22C55E' },
        { id: 'w10', fromHole: 'lower:17:4', toHole: 'upper:23:3', color: '#06B6D4' },
      ],
      voltage: 5.0,
    };
  }
  if (id === '7400-nand') {
    return {
      ics: [{ id: 'ic1', kind: '74HC00', startCol: 9 }],
      dipSwitches: [],
      switches: [
        { id: 'sw1', label: 'A', col: 2, upper: false, high: true },
        { id: 'sw2', label: 'B', col: 5, upper: false, high: false },
      ],
      resistors: [{ id: 'r1', col1: 19, col2: 22, upper: false, ohms: 330 }],
      leds: [{ id: 'led1', label: 'NAND', col: 22, upper: false, color: '#F59E0B' }],
      wires: [
        { id: 'w1', fromHole: 'top_pos:9', toHole: 'upper:9:0', color: '#EF4444' },
        { id: 'w2', fromHole: 'top_neg:15', toHole: 'lower:15:4', color: '#2563EB' },
        { id: 'w3', fromHole: 'lower:2:2', toHole: 'lower:9:3', color: '#F59E0B' },
        { id: 'w4', fromHole: 'lower:5:2', toHole: 'lower:10:3', color: '#A855F7' },
        { id: 'w5', fromHole: 'lower:11:4', toHole: 'lower:19:3', color: '#22C55E' },
      ],
      voltage: 5.0,
    };
  }
  if (id === '7432-or') {
    return {
      ics: [{ id: 'ic1', kind: '74HC32', startCol: 9 }],
      dipSwitches: [],
      switches: [
        { id: 'sw1', label: 'A', col: 2, upper: false, high: true },
        { id: 'sw2', label: 'B', col: 5, upper: false, high: false },
      ],
      resistors: [{ id: 'r1', col1: 19, col2: 22, upper: false, ohms: 330 }],
      leds: [{ id: 'led1', label: 'OR', col: 22, upper: false, color: '#38BDF8' }],
      wires: [
        { id: 'w1', fromHole: 'top_pos:9', toHole: 'upper:9:0', color: '#EF4444' },
        { id: 'w2', fromHole: 'top_neg:15', toHole: 'lower:15:4', color: '#2563EB' },
        { id: 'w3', fromHole: 'lower:2:2', toHole: 'lower:9:3', color: '#F59E0B' },
        { id: 'w4', fromHole: 'lower:5:2', toHole: 'lower:10:3', color: '#A855F7' },
        { id: 'w5', fromHole: 'lower:11:4', toHole: 'lower:19:3', color: '#22C55E' },
      ],
      voltage: 5.0,
    };
  }
  if (id === '74fa-dip') {
    return {
      ics: [{ id: 'ic1', kind: '74FA', startCol: 10 }],
      dipSwitches: [{ id: 'dip1', label: 'DIP1', startCol: 2, bits: [true, true, false, false] }],
      switches: [],
      resistors: [
        { id: 'r1', col1: 19, col2: 22, upper: false, ohms: 330 },
        { id: 'r2', col1: 24, col2: 27, upper: false, ohms: 330 },
      ],
      leds: [
        { id: 'led1', label: 'SUM', col: 22, upper: false, color: '#22C55E' },
        { id: 'led2', label: 'COUT', col: 27, upper: false, color: '#F59E0B' },
      ],
      wires: [
        { id: 'w1', fromHole: 'top_pos:10', toHole: 'upper:10:0', color: '#EF4444' },
        { id: 'w2', fromHole: 'top_neg:16', toHole: 'lower:16:4', color: '#2563EB' },
        { id: 'w3', fromHole: 'lower:2:2', toHole: 'lower:10:3', color: '#F59E0B' },
        { id: 'w4', fromHole: 'lower:3:2', toHole: 'lower:11:3', color: '#A855F7' },
        { id: 'w5', fromHole: 'lower:4:2', toHole: 'lower:12:3', color: '#06B6D4' },
        { id: 'w6', fromHole: 'lower:13:4', toHole: 'lower:19:3', color: '#22C55E' },
        { id: 'w7', fromHole: 'lower:14:4', toHole: 'lower:24:3', color: '#F59E0B' },
      ],
      voltage: 5.0,
    };
  }
  if (id === 'led-burst-demo') {
    return {
      ics: [],
      dipSwitches: [],
      switches: [],
      resistors: [],
      leds: [{ id: 'led1', label: 'LED1', col: 14, upper: false, color: '#EF4444' }],
      wires: [{ id: 'w1', fromHole: 'top_pos:14', toHole: 'lower:14:3', color: '#EF4444' }],
      voltage: 5.0,
    };
  }
  if (id === '7404-not') {
    return {
      ics: [{ id: 'ic1', kind: '74HC04', startCol: 10 }],
      dipSwitches: [],
      switches: [{ id: 'sw1', label: 'A', col: 3, upper: false, high: false }],
      resistors: [{ id: 'r1', col1: 20, col2: 23, upper: false, ohms: 330 }],
      leds: [{ id: 'led1', label: 'OUT', col: 23, upper: false, color: '#38BDF8' }],
      wires: [
        { id: 'w1', fromHole: 'top_pos:10', toHole: 'upper:10:0', color: '#EF4444' },
        { id: 'w2', fromHole: 'top_neg:16', toHole: 'lower:16:4', color: '#2563EB' },
        { id: 'w3', fromHole: 'lower:3:2', toHole: 'lower:10:3', color: '#F59E0B' },
        { id: 'w4', fromHole: 'lower:11:4', toHole: 'lower:20:3', color: '#22C55E' },
      ],
      voltage: 5.0,
    };
  }
  if (id === '7486-xor') {
    return {
      ics: [{ id: 'ic1', kind: '74HC86', startCol: 9 }],
      dipSwitches: [],
      switches: [
        { id: 'sw1', label: 'A', col: 2, upper: false, high: true },
        { id: 'sw2', label: 'B', col: 5, upper: false, high: false },
      ],
      resistors: [{ id: 'r1', col1: 19, col2: 22, upper: false, ohms: 330 }],
      leds: [{ id: 'led1', label: 'XOR', col: 22, upper: false, color: '#F59E0B' }],
      wires: [
        { id: 'w1', fromHole: 'top_pos:9', toHole: 'upper:9:0', color: '#EF4444' },
        { id: 'w2', fromHole: 'top_neg:15', toHole: 'lower:15:4', color: '#2563EB' },
        { id: 'w3', fromHole: 'lower:2:2', toHole: 'lower:9:3', color: '#F59E0B' },
        { id: 'w4', fromHole: 'lower:5:2', toHole: 'lower:10:3', color: '#A855F7' },
        { id: 'w5', fromHole: 'lower:11:4', toHole: 'lower:19:3', color: '#22C55E' },
      ],
      voltage: 5.0,
    };
  }
  return {
    ics: [{ id: 'ic1', kind: '74HC08', startCol: 9 }],
    dipSwitches: [],
    switches: [
      { id: 'sw1', label: 'A', col: 2, upper: false, high: true },
      { id: 'sw2', label: 'B', col: 5, upper: false, high: true },
    ],
    resistors: [{ id: 'r1', col1: 19, col2: 22, upper: false, ohms: 330 }],
    leds: [{ id: 'led1', label: 'OUT', col: 22, upper: false, color: '#22C55E' }],
    wires: [
      { id: 'w1', fromHole: 'top_pos:9', toHole: 'upper:9:0', color: '#EF4444' },
      { id: 'w2', fromHole: 'top_neg:15', toHole: 'lower:15:4', color: '#2563EB' },
      { id: 'w3', fromHole: 'lower:2:2', toHole: 'lower:9:3', color: '#F59E0B' },
      { id: 'w4', fromHole: 'lower:5:2', toHole: 'lower:10:3', color: '#A855F7' },
      { id: 'w5', fromHole: 'lower:11:4', toHole: 'lower:19:3', color: '#22C55E' },
    ],
    voltage: 5.0,
  };
}

function starterIdForTopic(topicId?: string): StarterId {
  switch (topicId) {
    case 'half-adder':
    case 'half-subtractor':
    case 'incrementer-4bit':
      return 'half-adder-ic';
    case 'full-adder':
    case 'full-subtractor':
    case 'decrementer-4bit':
    case 'cla-adder-2bit':
    case 'ripple-carry-adder':
    case 'ripple-carry-subtractor':
    case 'adder-subtractor':
    case 'bcd-adder':
      return '74fa-dip';
    case 'parity-gen-checker':
    case 'magnitude-comparator-1bit':
      return '7486-xor';
    case 'universal-gates':
      return '7400-nand';
    case 'transistor-logic-gates':
    case 'transistor-logic':
      return '7404-not';
    case 'karnaugh-maps':
      return '7432-or';
    case 'multiplier-2bit':
    case 'logic-gates-basics':
    case 'logic-gates':
    default:
      return '7408-and';
  }
}

interface LedSimStatus {
  lit: boolean;
  burst: boolean;
  currentMa: number;
  brightness: number;
  reason?: string;
}

interface SavedBoardSnapshot {
  ics: PlacedIc[];
  dipSwitches: BoardDipSwitch[];
  switches: BoardSwitch[];
  resistors: BoardResistor[];
  leds: BoardLed[];
  wires: JumperWire[];
  supplyVoltage?: number;
}

function parseInitialBoardProject(project?: ElectroGroundProject): SavedBoardSnapshot | null {
  if (!project?.payload) return null;
  try {
    const parsed = JSON.parse(project.payload) as Partial<SavedBoardSnapshot>;
    if (Array.isArray(parsed.ics) && Array.isArray(parsed.wires)) {
      return {
        ics: parsed.ics,
        dipSwitches: Array.isArray(parsed.dipSwitches) ? parsed.dipSwitches : [],
        switches: Array.isArray(parsed.switches) ? parsed.switches : [],
        resistors: Array.isArray(parsed.resistors) ? parsed.resistors : [],
        leds: Array.isArray(parsed.leds) ? parsed.leds : [],
        wires: parsed.wires,
        supplyVoltage: typeof parsed.supplyVoltage === 'number' ? parsed.supplyVoltage : 5.0,
      };
    }
  } catch {
    // ignore malformed board payload
  }
  return null;
}

export const DigitalBreadboardWorkbench: React.FC<DigitalBreadboardWorkbenchProps> = ({
  topicId,
  sourceTopicTitle,
  title = 'Digital Breadboard & 74xx Gate IC Simulation',
  initialProject,
  onProjectSaved,
}) => {
  const restored = parseInitialBoardProject(initialProject);
  const init = createStarter(starterIdForTopic(topicId));
  const [ics, setIcs] = useState<PlacedIc[]>(restored ? restored.ics : init.ics);
  const [dipSwitches, setDipSwitches] = useState<BoardDipSwitch[]>(
    restored ? restored.dipSwitches : init.dipSwitches,
  );
  const [switches, setSwitches] = useState<BoardSwitch[]>(restored ? restored.switches : init.switches);
  const [resistors, setResistors] = useState<BoardResistor[]>(
    restored ? restored.resistors : init.resistors,
  );
  const [leds, setLeds] = useState<BoardLed[]>(restored ? restored.leds : init.leds);
  const [wires, setWires] = useState<JumperWire[]>(restored ? restored.wires : init.wires);

  const [powerOn, setPowerOn] = useState<boolean>(true);
  const [supplyVoltage, setSupplyVoltage] = useState<number>(
    restored?.supplyVoltage ?? init.voltage,
  );
  const [newResistorOhms, setNewResistorOhms] = useState<number>(330);
  const [wireColor, setWireColor] = useState<string>('#22C55E');
  const [wiringFrom, setWiringFrom] = useState<string | null>(null);
  const [selectedPart, setSelectedPart] = useState<SelectedBoardPart>(
    (restored ? restored.ics : init.ics)[0]
      ? { kind: 'ic', id: (restored ? restored.ics : init.ics)[0].id }
      : null,
  );
  const [dragging, setDragging] = useState<DragTarget | null>(null);

  // Latched burst LEDs & ICs so burst stays visible until the user clicks Replace
  const [latchedBurstLeds, setLatchedBurstLeds] = useState<Record<string, string>>({});
  const [latchedBurstIcs, setLatchedBurstIcs] = useState<Record<string, string>>({});

  useEffect(() => {
    const projectSnap = parseInitialBoardProject(initialProject);
    if (projectSnap) {
      setIcs(projectSnap.ics);
      setDipSwitches(projectSnap.dipSwitches);
      setSwitches(projectSnap.switches);
      setResistors(projectSnap.resistors);
      setLeds(projectSnap.leds);
      setWires(projectSnap.wires);
      setSupplyVoltage(projectSnap.supplyVoltage ?? 5.0);
      setPowerOn(true);
      setWiringFrom(null);
      setSelectedPart(projectSnap.ics[0] ? { kind: 'ic', id: projectSnap.ics[0].id } : null);
      setLatchedBurstLeds({});
      setLatchedBurstIcs({});
      return;
    }
    const next = createStarter(starterIdForTopic(topicId));
    setIcs(next.ics);
    setDipSwitches(next.dipSwitches);
    setSwitches(next.switches);
    setResistors(next.resistors);
    setLeds(next.leds);
    setWires(next.wires);
    setSupplyVoltage(next.voltage);
    setPowerOn(true);
    setWiringFrom(null);
    setSelectedPart(next.ics[0] ? { kind: 'ic', id: next.ics[0].id } : null);
    setLatchedBurstLeds({});
    setLatchedBurstIcs({});
  }, [topicId, initialProject]);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const seqRef = useRef<number>(40);

  const clientToSvg = useCallback((clientX: number, clientY: number): { x: number; y: number } => {
    const svg = svgRef.current;
    if (!svg) return { x: 400, y: 180 };
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 400, y: 180 };
    const out = pt.matrixTransform(ctm.inverse());
    return { x: out.x, y: out.y };
  }, []);

  const sim = useMemo(() => {
    const uf = new UnionFind();
    for (let c = 0; c < COLS; c++) {
      uf.find(`upper:${c}`);
      uf.find(`lower:${c}`);
    }
    uf.find('top_pos');
    uf.find('top_neg');
    uf.find('bot_pos');
    uf.find('bot_neg');

    for (const w of wires) {
      uf.union(holeNetKey(w.fromHole), holeNetKey(w.toHole));
    }

    // Closed DIP switch channels electrically bridge upper (Row E) and lower (Row F) columns
    for (const dip of dipSwitches) {
      for (let k = 0; k < 4; k++) {
        if (dip.bits[k]) {
          uf.union(`upper:${dip.startCol + k}`, `lower:${dip.startCol + k}`);
        }
      }
    }

    const activeSupply = powerOn && supplyVoltage >= 2.0;
    const overvoltIc = powerOn && supplyVoltage > 6.5;
    const netVal: Record<string, number> = {};

    if (powerOn && supplyVoltage > 0.1) {
      netVal[uf.find('top_pos')] = 1;
      netVal[uf.find('top_neg')] = 0;
    }

    for (const sw of switches) {
      if (powerOn && supplyVoltage > 0.1) {
        netVal[uf.find(`${sw.upper ? 'upper' : 'lower'}:${sw.col}`)] = sw.high ? 1 : 0;
      }
    }

    // DIP switch channels whose top pins aren't wired act as convenient built-in HIGH/LOW logic sources on their lower pins
    for (const dip of dipSwitches) {
      if (!powerOn || supplyVoltage <= 0.1) continue;
      for (let k = 0; k < 4; k++) {
        const upKey = `upper:${dip.startCol + k}`;
        const loKey = `lower:${dip.startCol + k}`;
        const topWired = wires.some(
          (w) => holeNetKey(w.fromHole) === upKey || holeNetKey(w.toHole) === upKey,
        );
        if (!topWired) {
          netVal[uf.find(loKey)] = dip.bits[k] ? 1 : 0;
        }
      }
    }

    const icPowered: Record<string, boolean> = {};
    const icBurstLive: Record<string, string> = {};
    const diagnostics: string[] = [];

    for (let pass = 0; pass < 8; pass++) {
      for (const ic of ics) {
        const vccNet = uf.find(`upper:${ic.startCol}`);
        const gndNet = uf.find(`lower:${ic.startCol + 6}`);
        const railsWired = powerOn && netVal[vccNet] === 1 && netVal[gndNet] === 0;

        if (railsWired && overvoltIc) {
          icBurstLive[ic.id] = `${ic.kind} exceeded 6.5V max rating at ${supplyVoltage.toFixed(1)}V!`;
        }

        const isIcDamaged = Boolean(latchedBurstIcs[ic.id] || icBurstLive[ic.id]);
        const powered = railsWired && activeSupply && !isIcDamaged;
        icPowered[ic.id] = powered;
        if (!powered) continue;

        const readPin = (pinNum: number): number => {
          const key =
            pinNum <= 7
              ? `lower:${ic.startCol + (pinNum - 1)}`
              : `upper:${ic.startCol + (14 - pinNum)}`;
          return netVal[uf.find(key)] ?? 0;
        };
        const writePin = (pinNum: number, high: boolean) => {
          const key =
            pinNum <= 7
              ? `lower:${ic.startCol + (pinNum - 1)}`
              : `upper:${ic.startCol + (14 - pinNum)}`;
          netVal[uf.find(key)] = high ? 1 : 0;
        };

        if (ic.kind === '74HC04') {
          const pairs: [number, number][] = [[1, 2], [3, 4], [5, 6], [9, 8], [11, 10], [13, 12]];
          for (const [inp, outp] of pairs) writePin(outp, readPin(inp) === 0);
        } else if (ic.kind === '74HC02') {
          const gates: [number, number, number][] = [[2, 3, 1], [5, 6, 4], [8, 9, 10], [11, 12, 13]];
          for (const [a, b, y] of gates) writePin(y, !(readPin(a) === 1 || readPin(b) === 1));
        } else if (ic.kind === '74FA') {
          // Dual 1-Bit Full Adder IC: FA1 (1,2,3 -> 4=S1, 5=Co1), FA2 (13,12,11 -> 10=S2, 9=Co2)
          const a1 = readPin(1) === 1;
          const b1 = readPin(2) === 1;
          const ci1 = readPin(3) === 1;
          const axb1 = a1 !== b1;
          writePin(4, axb1 !== ci1);
          writePin(5, (a1 && b1) || (axb1 && ci1));

          const a2 = readPin(13) === 1;
          const b2 = readPin(12) === 1;
          const ci2 = readPin(11) === 1;
          const axb2 = a2 !== b2;
          writePin(10, axb2 !== ci2);
          writePin(9, (a2 && b2) || (axb2 && ci2));
        } else {
          const gates: [number, number, number][] = [[1, 2, 3], [4, 5, 6], [9, 10, 8], [12, 13, 11]];
          for (const [a, b, y] of gates) {
            const va = readPin(a) === 1;
            const vb = readPin(b) === 1;
            const out =
              ic.kind === '74HC08'
                ? va && vb
                : ic.kind === '74HC32'
                  ? va || vb
                  : ic.kind === '74HC00'
                    ? !(va && vb)
                    : va !== vb;
            writePin(y, out);
          }
        }
      }
    }

    // Build resistor adjacency graph across merged nets so we can compute exact series resistance from any HIGH net to an LED
    const resAdj = new Map<string, Array<{ to: string; ohms: number }>>();
    for (const r of resistors) {
      const n1 = uf.find(`${r.upper ? 'upper' : 'lower'}:${r.col1}`);
      const n2 = uf.find(`${r.upper ? 'upper' : 'lower'}:${r.col2}`);
      if (n1 === n2) continue;
      if (!resAdj.has(n1)) resAdj.set(n1, []);
      if (!resAdj.has(n2)) resAdj.set(n2, []);
      resAdj.get(n1)!.push({ to: n2, ohms: r.ohms });
      resAdj.get(n2)!.push({ to: n1, ohms: r.ohms });
    }

    // Dijkstra shortest series resistance from any driven HIGH net (netVal === 1) to every reachable net
    const minSeriesOhms = new Map<string, number>();
    const queue: Array<{ net: string; dist: number }> = [];
    for (const [rootNet, val] of Object.entries(netVal)) {
      if (val === 1) {
        minSeriesOhms.set(rootNet, 0);
        queue.push({ net: rootNet, dist: 0 });
      }
    }
    while (queue.length > 0) {
      queue.sort((a, b) => a.dist - b.dist);
      const curr = queue.shift()!;
      if (curr.dist > (minSeriesOhms.get(curr.net) ?? Infinity)) continue;
      for (const edge of resAdj.get(curr.net) ?? []) {
        const nd = curr.dist + edge.ohms;
        if (nd < (minSeriesOhms.get(edge.to) ?? Infinity)) {
          minSeriesOhms.set(edge.to, nd);
          queue.push({ net: edge.to, dist: nd });
        }
      }
    }

    // Evaluate each LED with real resistor current-limiting physics
    const ledStatus: Record<string, LedSimStatus> = {};
    const ledBurstLive: Record<string, string> = {};
    const LED_VF = 2.0;

    for (const led of leds) {
      const ledNet = uf.find(`${led.upper ? 'upper' : 'lower'}:${led.col}`);
      const rSeries = minSeriesOhms.get(ledNet);

      if (latchedBurstLeds[led.id]) {
        ledStatus[led.id] = {
          lit: false,
          burst: true,
          currentMa: 0,
          brightness: 0,
          reason: latchedBurstLeds[led.id],
        };
        continue;
      }

      if (!powerOn || rSeries === undefined || supplyVoltage <= LED_VF) {
        ledStatus[led.id] = { lit: false, burst: false, currentMa: 0, brightness: 0 };
        continue;
      }

      if (rSeries === 0) {
        // Connected directly to power / HIGH output WITHOUT a series resistor!
        if (supplyVoltage >= 2.5) {
          const estMa = Math.round(((supplyVoltage - LED_VF) / 15) * 1000);
          const reason = `${led.label} burst! Connected directly to ${supplyVoltage.toFixed(1)}V power without a current-limiting resistor (~${estMa} mA > 30 mA max).`;
          ledBurstLive[led.id] = reason;
          ledStatus[led.id] = { lit: false, burst: true, currentMa: estMa, brightness: 0, reason };
        } else {
          // Barely above Vf (2.0V - 2.4V)
          const ma = ((supplyVoltage - LED_VF) / 25) * 1000;
          ledStatus[led.id] = { lit: true, burst: false, currentMa: ma, brightness: 0.45 };
        }
      } else {
        // Protected through series resistor(s)
        const ma = ((supplyVoltage - LED_VF) / rSeries) * 1000;
        if (ma > 35) {
          const reason = `${led.label} burst! ${supplyVoltage.toFixed(1)}V across ${rSeries} Ω drives ${ma.toFixed(1)} mA (exceeds 35 mA LED limit).`;
          ledBurstLive[led.id] = reason;
          ledStatus[led.id] = { lit: false, burst: true, currentMa: ma, brightness: 0, reason };
        } else {
          ledStatus[led.id] = {
            lit: ma >= 0.4,
            burst: false,
            currentMa: ma,
            brightness: Math.min(1, Math.max(0.25, ma / 18)),
          };
        }
      }
    }

    // Diagnostics
    if (!powerOn) {
      diagnostics.push('Variable DC Power Supply is OFF — turn power ON to energize the breadboard rails.');
    } else if (supplyVoltage < 2.0) {
      diagnostics.push(
        `Supply voltage is ${supplyVoltage.toFixed(1)}V (undervoltage). Raise power to 3.3V–5.0V to drive 74HCxx ICs and LEDs.`,
      );
    } else {
      for (const ic of ics) {
        const icErr = latchedBurstIcs[ic.id] || icBurstLive[ic.id];
        if (icErr) {
          diagnostics.push(icErr);
        } else if (!icPowered[ic.id]) {
          diagnostics.push(
            `${ic.kind} (Cols ${ic.startCol + 1}–${ic.startCol + 7}) needs Pin 14 (top-left, Col ${ic.startCol + 1} upper) wired to +V red rail and Pin 7 (bottom-right, Col ${ic.startCol + 7} lower) wired to GND blue rail.`,
          );
        }
      }
    }

    const netLogic: Record<string, number> = {};
    for (let c = 0; c < COLS; c++) {
      netLogic[`upper:${c}`] = netVal[uf.find(`upper:${c}`)] ?? -1;
      netLogic[`lower:${c}`] = netVal[uf.find(`lower:${c}`)] ?? -1;
    }
    netLogic.top_pos = netVal[uf.find('top_pos')] ?? -1;
    netLogic.top_neg = netVal[uf.find('top_neg')] ?? -1;
    netLogic.bot_pos = netVal[uf.find('bot_pos')] ?? -1;
    netLogic.bot_neg = netVal[uf.find('bot_neg')] ?? -1;

    return { netLogic, icPowered, icBurstLive, ledStatus, ledBurstLive, diagnostics };
  }, [ics, dipSwitches, switches, resistors, leds, wires, powerOn, supplyVoltage, latchedBurstLeds, latchedBurstIcs]);

  const tutorBreadboardContext = useMemo(() => {
    const componentValues: Record<string, unknown> = {
      supply_voltage_v: supplyVoltage,
      placed_ics: ics.map((ic) => `${ic.kind} (Cols ${ic.startCol + 1}-${ic.startCol + 7})`).join(', ') || 'none',
      resistors: resistors.map((r) => `${r.ohms} Ω`).join(', ') || 'none',
      wire_count: wires.length,
    };

    const simState: Record<string, unknown> = {
      power_supply: powerOn ? 'ON' : 'OFF',
    };
    for (const sw of switches) {
      simState[`switch_${sw.label}`] = sw.high ? 'HIGH (1)' : 'LOW (0)';
    }
    for (const dip of dipSwitches) {
      simState[`dip_${dip.label}`] = dip.bits.map((b) => (b ? '1' : '0')).join('');
    }
    if (sim.diagnostics.length > 0) {
      simState.diagnostics = sim.diagnostics.join(' | ');
    }

    const simResults: Record<string, unknown> = {};
    for (const ic of ics) {
      const burstMsg = latchedBurstIcs[ic.id] || sim.icBurstLive[ic.id];
      simResults[`ic_${ic.kind}_${ic.id}`] = burstMsg
        ? `BURST (${burstMsg})`
        : sim.icPowered[ic.id]
          ? 'Powered & Active'
          : 'Unpowered (check Pin 14 +V / Pin 7 GND)';
    }
    for (const led of leds) {
      const st = sim.ledStatus[led.id];
      if (!st) continue;
      simResults[`led_${led.label}`] = st.burst
        ? `BURST (${st.reason || 'Overcurrent'})`
        : st.lit
          ? `ON (${st.currentMa.toFixed(2)} mA)`
          : 'OFF (0 mA)';
    }

    return {
      circuit_name: title,
      component_values: componentValues,
      simulation_state: simState,
      simulation_results: simResults,
    };
  }, [title, supplyVoltage, powerOn, ics, resistors, wires.length, switches, dipSwitches, leds, sim, latchedBurstIcs]);

  usePublishSimulationContext(tutorBreadboardContext);

  // Latch newly burst LEDs / ICs so the burst stays visible until replaced
  useEffect(() => {
    const newLedKeys = Object.keys(sim.ledBurstLive).filter((id) => !latchedBurstLeds[id]);
    if (newLedKeys.length > 0) {
      setLatchedBurstLeds((prev) => ({ ...prev, ...sim.ledBurstLive }));
    }
  }, [sim.ledBurstLive, latchedBurstLeds]);

  useEffect(() => {
    const newIcKeys = Object.keys(sim.icBurstLive).filter((id) => !latchedBurstIcs[id]);
    if (newIcKeys.length > 0) {
      setLatchedBurstIcs((prev) => ({ ...prev, ...sim.icBurstLive }));
    }
  }, [sim.icBurstLive, latchedBurstIcs]);

  const anyBurst =
    Object.keys(latchedBurstLeds).length > 0 ||
    Object.keys(latchedBurstIcs).length > 0 ||
    Object.values(sim.ledStatus).some((s) => s.burst);

  const selectedIc = selectedPart?.kind === 'ic' ? ics.find((ic) => ic.id === selectedPart.id) ?? null : null;
  const selectedIcMeta = selectedIc ? IC_CATALOG.find((m) => m.kind === selectedIc.kind) ?? null : null;
  const selectedDip =
    selectedPart?.kind === 'dip' ? dipSwitches.find((d) => d.id === selectedPart.id) ?? null : null;
  const selectedResistor =
    selectedPart?.kind === 'resistor' ? resistors.find((r) => r.id === selectedPart.id) ?? null : null;
  const selectedLed = selectedPart?.kind === 'led' ? leds.find((l) => l.id === selectedPart.id) ?? null : null;
  const selectedSwitch =
    selectedPart?.kind === 'switch' ? switches.find((s) => s.id === selectedPart.id) ?? null : null;

  const canPlaceIcAt = useCallback(
    (icId: string, candStart: number, list: PlacedIc[], dips: BoardDipSwitch[] = dipSwitches) => {
      if (candStart < 0 || candStart > COLS - 7) return false;
      const overlapsIc = list.some((other) => {
        if (other.id === icId) return false;
        return !(candStart + 7 <= other.startCol || candStart >= other.startCol + 7);
      });
      if (overlapsIc) return false;
      return !dips.some((d) => !(candStart + 7 <= d.startCol || candStart >= d.startCol + 4));
    },
    [dipSwitches],
  );

  const canPlaceDipAt = useCallback(
    (dipId: string, candStart: number, dips: BoardDipSwitch[], icList: PlacedIc[] = ics) => {
      if (candStart < 0 || candStart > COLS - 4) return false;
      const overlapsDip = dips.some((other) => {
        if (other.id === dipId) return false;
        return !(candStart + 4 <= other.startCol || candStart >= other.startCol + 4);
      });
      if (overlapsDip) return false;
      return !icList.some((ic) => !(candStart + 4 <= ic.startCol || candStart >= ic.startCol + 7));
    },
    [ics],
  );

  const moveSelectedIc = (delta: number) => {
    if (!selectedIc) return;
    const nextCol = selectedIc.startCol + delta;
    if (!canPlaceIcAt(selectedIc.id, nextCol, ics, dipSwitches)) return;
    setIcs((prev) => prev.map((ic) => (ic.id === selectedIc.id ? { ...ic, startCol: nextCol } : ic)));
  };

  const moveSelectedDip = (delta: number) => {
    if (!selectedDip) return;
    const nextCol = selectedDip.startCol + delta;
    if (!canPlaceDipAt(selectedDip.id, nextCol, dipSwitches, ics)) return;
    setDipSwitches((prev) => prev.map((d) => (d.id === selectedDip.id ? { ...d, startCol: nextCol } : d)));
  };

  const toggleDipBit = (dipId: string, bitIdx: number) => {
    setDipSwitches((prev) =>
      prev.map((d) => {
        if (d.id !== dipId) return d;
        const nextBits: [boolean, boolean, boolean, boolean] = [...d.bits];
        nextBits[bitIdx] = !nextBits[bitIdx];
        return { ...d, bits: nextBits };
      }),
    );
  };

  const handleSvgPointerMove = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (!dragging) return;
      const pt = clientToSvg(e.clientX, e.clientY);
      const rawCol = Math.round((pt.x - LEFT_PAD) / COL_STEP);
      const clampedCol = Math.max(0, Math.min(COLS - 1, rawCol));
      const isUpper = pt.y < 175;

      if (dragging.kind === 'ic') {
        const targetStart = Math.max(0, Math.min(COLS - 7, rawCol - dragging.grabColOffset));
        setIcs((prev) => {
          const curr = prev.find((i) => i.id === dragging.id);
          if (!curr || curr.startCol === targetStart) return prev;
          if (!canPlaceIcAt(dragging.id, targetStart, prev, dipSwitches)) return prev;
          return prev.map((i) => (i.id === dragging.id ? { ...i, startCol: targetStart } : i));
        });
        if (!dragging.moved) setDragging((d) => (d ? { ...d, moved: true } : null));
      } else if (dragging.kind === 'dip') {
        const targetStart = Math.max(0, Math.min(COLS - 4, rawCol - dragging.grabColOffset));
        setDipSwitches((prev) => {
          const curr = prev.find((d) => d.id === dragging.id);
          if (!curr || curr.startCol === targetStart) return prev;
          if (!canPlaceDipAt(dragging.id, targetStart, prev, ics)) return prev;
          return prev.map((d) => (d.id === dragging.id ? { ...d, startCol: targetStart } : d));
        });
        if (!dragging.moved) setDragging((d) => (d ? { ...d, moved: true } : null));
      } else if (dragging.kind === 'switch') {
        setSwitches((prev) =>
          prev.map((sw) => (sw.id === dragging.id ? { ...sw, col: clampedCol, upper: isUpper } : sw)),
        );
        if (!dragging.moved) setDragging((d) => (d ? { ...d, moved: true } : null));
      } else if (dragging.kind === 'led') {
        setLeds((prev) =>
          prev.map((l) => (l.id === dragging.id ? { ...l, col: clampedCol, upper: isUpper } : l)),
        );
        if (!dragging.moved) setDragging((d) => (d ? { ...d, moved: true } : null));
      } else if (dragging.kind === 'resistor') {
        const c1 = Math.max(0, Math.min(COLS - 1 - dragging.span, clampedCol));
        setResistors((prev) =>
          prev.map((r) =>
            r.id === dragging.id ? { ...r, col1: c1, col2: c1 + dragging.span, upper: isUpper } : r,
          ),
        );
        if (!dragging.moved) setDragging((d) => (d ? { ...d, moved: true } : null));
      }
    },
    [dragging, clientToSvg, canPlaceIcAt, canPlaceDipAt, dipSwitches, ics],
  );

  const handleSvgPointerUp = useCallback(() => {
    if (dragging) setDragging(null);
  }, [dragging]);

  const loadStarter = (id: StarterId) => {
    const s = createStarter(id);
    setIcs(s.ics);
    setDipSwitches(s.dipSwitches);
    setSwitches(s.switches);
    setResistors(s.resistors);
    setLeds(s.leds);
    setWires(s.wires);
    setSupplyVoltage(s.voltage);
    setPowerOn(true);
    setWiringFrom(null);
    setLatchedBurstLeds({});
    setLatchedBurstIcs({});
    setSelectedPart(
      s.ics[0]
        ? { kind: 'ic', id: s.ics[0].id }
        : s.dipSwitches[0]
          ? { kind: 'dip', id: s.dipSwitches[0].id }
          : s.resistors[0]
            ? { kind: 'resistor', id: s.resistors[0].id }
            : s.leds[0]
              ? { kind: 'led', id: s.leds[0].id }
              : null,
    );
  };

  const addIc = (kind: GateIcKind) => {
    let col = 2;
    for (let cand = 1; cand <= COLS - 7; cand += 1) {
      if (canPlaceIcAt('__new__', cand, ics, dipSwitches)) {
        col = cand;
        break;
      }
    }
    const newIc: PlacedIc = { id: `ic_${seqRef.current++}`, kind, startCol: col };
    setIcs((prev) => [...prev, newIc]);
    setSelectedPart({ kind: 'ic', id: newIc.id });
  };

  const addDipSwitch = () => {
    let col = 1;
    for (let cand = 1; cand <= COLS - 4; cand += 1) {
      if (canPlaceDipAt('__new__', cand, dipSwitches, ics)) {
        col = cand;
        break;
      }
    }
    const newDip: BoardDipSwitch = {
      id: `dip_${seqRef.current++}`,
      label: `DIP${dipSwitches.length + 1}`,
      startCol: col,
      bits: [false, false, false, false],
    };
    setDipSwitches((prev) => [...prev, newDip]);
    setSelectedPart({ kind: 'dip', id: newDip.id });
  };

  const addResistor = () => {
    const baseCol = Math.min(COLS - 4, 17 + resistors.length * 2);
    const newRes: BoardResistor = {
      id: `r_${seqRef.current++}`,
      col1: baseCol,
      col2: baseCol + 3,
      upper: false,
      ohms: newResistorOhms,
    };
    setResistors((prev) => [...prev, newRes]);
    setSelectedPart({ kind: 'resistor', id: newRes.id });
  };

  const handleHoleClick = (holeId: string) => {
    if (!wiringFrom) {
      setWiringFrom(holeId);
    } else if (wiringFrom === holeId) {
      setWiringFrom(null);
    } else {
      setWires((prev) => [
        ...prev,
        { id: `w_${seqRef.current++}`, fromHole: wiringFrom, toHole: holeId, color: wireColor },
      ]);
      setWiringFrom(null);
    }
  };

  const handleReplaceBurstParts = () => {
    setLatchedBurstLeds({});
    setLatchedBurstIcs({});
  };

  return (
    <div className="space-y-4">
      {/* Top Bench Toolbar */}
      <div className="rounded-2xl glass-panel px-4 py-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-bold text-slate-950 dark:text-white">{title}</span>
            <select
              aria-label="Load starter breadboard circuit"
              defaultValue=""
              onChange={(e) => {
                const v = e.target.value as StarterId | '';
                if (v) loadStarter(v);
                e.target.value = '';
              }}
              className="text-xs font-semibold rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <option value="">Load Starter Circuit…</option>
              <option value="7408-and">74HC08 AND Gate (Safe w/ 330 Ω)</option>
              <option value="7404-not">74HC04 NOT Inverter (Safe w/ 330 Ω)</option>
              <option value="7486-xor">74HC86 XOR Gate (Safe w/ 330 Ω)</option>
              <option value="74fa-dip">Full Adder IC + 4-Bit DIP Switch (SUM &amp; COUT)</option>
              <option value="led-burst-demo">LED Direct to Power (No Resistor — Burst Demo)</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 pr-2">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Wire:</span>
              {WIRE_COLORS.map((col) => (
                <button
                  key={col}
                  type="button"
                  aria-label={`Select wire color ${col}`}
                  onClick={() => setWireColor(col)}
                  style={{ backgroundColor: col }}
                  className={`w-4 h-4 rounded-full cursor-pointer transition-transform ${
                    wireColor === col ? 'ring-2 ring-cyan-400 ring-offset-2 ring-offset-slate-950 scale-110' : ''
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              disabled={wires.length === 0}
              onClick={() => setWires((prev) => prev.slice(0, -1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-white/15 disabled:opacity-40 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Undo Wire</span>
            </button>

            <SaveElectroGroundButton
              mode="board-sim"
              defaultName={initialProject?.name ?? sourceTopicTitle ?? title}
              sourceTopicId={topicId}
              sourceTopicTitle={sourceTopicTitle}
              existingProjectId={initialProject?.id}
              getPayload={() => ({
                payload: JSON.stringify({
                  ics,
                  dipSwitches,
                  switches,
                  resistors,
                  leds,
                  wires,
                  supplyVoltage,
                }),
                componentCount:
                  ics.length + dipSwitches.length + switches.length + resistors.length + leds.length,
              })}
              onSaved={onProjectSaved}
            />

            <button
              type="button"
              onClick={() => {
                setIcs([]);
                setDipSwitches([]);
                setSwitches([]);
                setResistors([]);
                setLeds([]);
                setWires([]);
                setWiringFrom(null);
                setSelectedPart(null);
                setLatchedBurstLeds({});
                setLatchedBurstIcs({});
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-rose-500/35 text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {/* Variable DC Power Supply Bar */}
        <div className="pt-2.5 border-t border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                Variable DC Supply
              </span>
            </div>

            <input
              type="range"
              aria-label="Variable power supply voltage"
              min={0}
              max={12}
              step={0.5}
              value={supplyVoltage}
              onChange={(e) => setSupplyVoltage(Number(e.target.value))}
              className="lab-slider flex-1 min-w-[130px] max-w-[240px]"
            />

            <span
              className={`px-2.5 py-1 rounded-lg font-mono text-xs font-bold tabular-nums border ${
                !powerOn
                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 border-slate-300 dark:border-slate-700'
                  : supplyVoltage > 6.5
                    ? 'bg-red-500/15 text-red-600 dark:text-red-300 border-red-500/40'
                    : supplyVoltage < 2.0
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
              }`}
            >
              {powerOn ? `${supplyVoltage.toFixed(1)} V` : '0.0 V (OFF)'}
            </span>

            <div className="flex items-center gap-1">
              {VOLTAGE_PRESETS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    setSupplyVoltage(v);
                    setPowerOn(true);
                  }}
                  className={`px-2 py-1 rounded-md font-mono text-[11px] font-semibold cursor-pointer transition-colors ${
                    supplyVoltage === v && powerOn
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-300/80 dark:hover:bg-white/15'
                  }`}
                >
                  {v}V
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setPowerOn((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all shrink-0 ${
              powerOn
                ? 'bg-emerald-500 text-slate-950 shadow-[0_6px_18px_-4px_rgba(16,185,129,0.55)]'
                : 'bg-slate-700 text-slate-200'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{powerOn ? 'Power ON' : 'Power OFF'}</span>
          </button>
        </div>
      </div>

      {/* Main Split: Breadboard Canvas (Left) + 74xx Gate ICs & Parts Tray (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-9 space-y-4">
          <div className="rounded-2xl glass-panel overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-100/80 dark:bg-white/[0.04] border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>
                {wiringFrom
                  ? `Jumper wire started at ${wiringFrom} — click a destination hole to plug in (click same hole to cancel)`
                  : 'Drag ICs, switches, resistors, or LEDs directly on the breadboard to move them · Click any two holes to connect a jumper wire · Click a wire to remove it'}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
                <Move className="w-3.5 h-3.5" />
                <span>Moveable ICs &amp; Parts</span>
              </span>
            </div>

            {/* Burst Alert Banner */}
            {anyBurst && (
              <div className="px-4 py-3 bg-red-500/15 border-b border-red-500/35 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  {Object.values(latchedBurstLeds).map((msg, idx) => (
                    <div key={`lb-${idx}`} className="flex items-start gap-2 text-xs font-bold text-red-700 dark:text-red-300">
                      <Flame className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
                      <span>{msg}</span>
                    </div>
                  ))}
                  {Object.values(latchedBurstIcs).map((msg, idx) => (
                    <div key={`ib-${idx}`} className="flex items-start gap-2 text-xs font-bold text-red-700 dark:text-red-300">
                      <Flame className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
                      <span>{msg}</span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleReplaceBurstParts}
                  className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap shadow-sm"
                >
                  Replace Burst Parts
                </button>
              </div>
            )}

            {/* Non-burst Diagnostics */}
            {sim.diagnostics.length > 0 && (
              <div className="px-4 py-2.5 bg-amber-500/12 border-b border-amber-500/30 space-y-1">
                {sim.diagnostics.map((d, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs font-semibold text-amber-800 dark:text-amber-200">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                    <span>{d}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="p-4 sm:p-5 overflow-x-auto bg-slate-200/60 dark:bg-[#060B16]">
              <svg
                ref={svgRef}
                viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                onPointerMove={handleSvgPointerMove}
                onPointerUp={handleSvgPointerUp}
                onPointerLeave={handleSvgPointerUp}
                className="w-full min-w-[780px] select-none touch-none drop-shadow-xl"
                role="img"
                aria-label="Realistic Solderless Breadboard with Moveable 74xx Gate ICs"
              >
                {/* Warm-Ivory Realistic Plastic Breadboard Body */}
                <rect x={2} y={2} width={SVG_W - 4} height={SVG_H - 4} rx={16} fill="#F4F1E8" stroke="#CBD5E1" strokeWidth={3} />

                {/* Top & Bottom Rail Colored Stripes */}
                <line x1={22} y1={16} x2={SVG_W - 14} y2={16} stroke="#EF4444" strokeWidth={2.8} />
                <line x1={22} y1={60} x2={SVG_W - 14} y2={60} stroke="#2563EB" strokeWidth={2.8} />
                <line x1={22} y1={296} x2={SVG_W - 14} y2={296} stroke="#EF4444" strokeWidth={2.8} />
                <line x1={22} y1={340} x2={SVG_W - 14} y2={340} stroke="#2563EB" strokeWidth={2.8} />

                {/* Live Supply Voltage Badge printed on rail */}
                <text x={SVG_W - 22} y={13} fontSize={9.5} fontWeight="800" fontFamily="monospace" fill="#DC2626" textAnchor="end">
                  +{powerOn ? supplyVoltage.toFixed(1) : '0.0'}V RAIL
                </text>

                {/* Center DIP Trench */}
                <rect x={16} y={162} width={SVG_W - 32} height={26} rx={4} fill="#E2DDD0" stroke="#D4CFC1" />

                {/* Row Labels */}
                <text x={20} y={32} fontSize={12} fontWeight="bold" fill="#DC2626" textAnchor="middle">+</text>
                <text x={20} y={52} fontSize={12} fontWeight="bold" fill="#2563EB" textAnchor="middle">−</text>
                <text x={20} y={312} fontSize={12} fontWeight="bold" fill="#DC2626" textAnchor="middle">+</text>
                <text x={20} y={332} fontSize={12} fontWeight="bold" fill="#2563EB" textAnchor="middle">−</text>

                {['A', 'B', 'C', 'D', 'E'].map((row, r) => (
                  <text key={row} x={20} y={88 + r * 16} fontSize={10} fontWeight="700" fill="#475569" textAnchor="middle">
                    {row}
                  </text>
                ))}
                {['F', 'G', 'H', 'I', 'J'].map((row, r) => (
                  <text key={row} x={20} y={208 + r * 16} fontSize={10} fontWeight="700" fill="#475569" textAnchor="middle">
                    {row}
                  </text>
                ))}

                {/* Breadboard Holes */}
                {Array.from({ length: COLS }, (_, c) => {
                  const x = LEFT_PAD + c * COL_STEP;
                  const upHigh = sim.netLogic[`upper:${c}`] === 1;
                  const loHigh = sim.netLogic[`lower:${c}`] === 1;

                  const renderHole = (id: string, hx: number, hy: number, tint?: string) => {
                    const isStart = wiringFrom === id;
                    return (
                      <g key={id} className="cursor-pointer" onClick={() => handleHoleClick(id)}>
                        <circle cx={hx} cy={hy} r={7} fill="transparent" />
                        <rect
                          x={hx - (isStart ? 4.8 : 3.4)}
                          y={hy - (isStart ? 4.8 : 3.4)}
                          width={isStart ? 9.6 : 6.8}
                          height={isStart ? 9.6 : 6.8}
                          rx={1.4}
                          fill={isStart ? '#10B981' : tint ?? '#2D3748'}
                        />
                      </g>
                    );
                  };

                  return (
                    <g key={c}>
                      {renderHole(`top_pos:${c}`, x, 28, sim.netLogic.top_pos === 1 ? '#DC2626' : '#64748B')}
                      {renderHole(`top_neg:${c}`, x, 48, '#2563EB')}
                      {renderHole(`bot_pos:${c}`, x, 308, sim.netLogic.bot_pos === 1 ? '#DC2626' : '#475569')}
                      {renderHole(`bot_neg:${c}`, x, 328, '#2563EB')}

                      {[0, 1, 2, 3, 4].map((r) => (
                        <React.Fragment key={r}>
                          {renderHole(`upper:${c}:${r}`, x, 84 + r * 16, upHigh ? '#16A34A' : undefined)}
                          {renderHole(`lower:${c}:${r}`, x, 204 + r * 16, loHigh ? '#16A34A' : undefined)}
                        </React.Fragment>
                      ))}

                      {(c === 0 || (c + 1) % 5 === 0) && (
                        <text x={x} y={178} fontSize={9.5} fontWeight="700" fill="#64748B" textAnchor="middle">
                          {c + 1}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Placed Moveable 74xx DIP-14 Gate ICs Straddling Center Trench */}
                {ics.map((ic) => {
                  const x1 = LEFT_PAD + ic.startCol * COL_STEP - 8;
                  const icW = COL_STEP * 6 + 16;
                  const powered = Boolean(sim.icPowered[ic.id]);
                  const icBurst = Boolean(latchedBurstIcs[ic.id] || sim.icBurstLive[ic.id]);
                  const selected = selectedPart?.kind === 'ic' && selectedPart.id === ic.id;
                  return (
                    <g
                      key={ic.id}
                      className="cursor-grab active:cursor-grabbing"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedPart({ kind: 'ic', id: ic.id });
                        const pt = clientToSvg(e.clientX, e.clientY);
                        const clickCol = Math.round((pt.x - LEFT_PAD) / COL_STEP);
                        const grabColOffset = Math.max(0, Math.min(6, clickCol - ic.startCol));
                        setDragging({ kind: 'ic', id: ic.id, grabColOffset, moved: false });
                      }}
                    >
                      {/* Metallic silver DIP-14 legs plugged into Row E (y=148) and Row F (y=204) */}
                      {[0, 1, 2, 3, 4, 5, 6].map((idx) => {
                        const px = LEFT_PAD + (ic.startCol + idx) * COL_STEP;
                        return (
                          <React.Fragment key={idx}>
                            <rect x={px - 2.6} y={145} width={5.2} height={11} fill="#94A3B8" stroke="#475569" strokeWidth={0.6} />
                            <rect x={px - 2.6} y={195} width={5.2} height={11} fill="#94A3B8" stroke="#475569" strokeWidth={0.6} />
                          </React.Fragment>
                        );
                      })}
                      {/* Black epoxy DIP-14 package */}
                      <rect
                        x={x1}
                        y={153}
                        width={icW}
                        height={45}
                        rx={5}
                        fill={icBurst ? '#271212' : '#111827'}
                        stroke={icBurst ? '#EF4444' : selected ? '#38BDF8' : powered ? '#10B981' : '#F59E0B'}
                        strokeWidth={selected || icBurst ? 2.6 : 1.8}
                      />
                      {/* Left U-Notch */}
                      <circle cx={x1 + 2} cy={175.5} r={6} fill="#334155" />
                      <text x={x1 + icW / 2} y={172} fontSize={12} fontWeight="800" fontFamily="monospace" fill="#F8FAFC" textAnchor="middle">
                        {ic.kind}
                      </text>
                      <text
                        x={x1 + icW / 2}
                        y={187}
                        fontSize={8.2}
                        fontWeight="700"
                        fill={icBurst ? '#FCA5A5' : powered ? '#34D399' : '#FBBF24'}
                        textAnchor="middle"
                      >
                        {icBurst
                          ? `OVERVOLT BURST (${supplyVoltage.toFixed(1)}V)`
                          : powered
                            ? `PWR OK (${supplyVoltage.toFixed(1)}V) · DRAG`
                            : 'WIRE PIN 14 +V & PIN 7 GND'}
                      </text>
                      {/* Pin number markers */}
                      <text x={LEFT_PAD + ic.startCol * COL_STEP} y={141} fontSize={8.5} fontWeight="bold" fill="#DC2626" textAnchor="middle">14</text>
                      <text x={LEFT_PAD + (ic.startCol + 6) * COL_STEP} y={141} fontSize={8.5} fontWeight="bold" fill="#334155" textAnchor="middle">8</text>
                      <text x={LEFT_PAD + ic.startCol * COL_STEP} y={219} fontSize={8.5} fontWeight="bold" fill="#0F172A" textAnchor="middle">1</text>
                      <text x={LEFT_PAD + (ic.startCol + 6) * COL_STEP} y={219} fontSize={8.5} fontWeight="bold" fill="#2563EB" textAnchor="middle">7</text>

                      {icBurst && (
                        <g transform={`translate(${x1 + icW / 2}, 175)`} className="pointer-events-none">
                          <BurstOverlay scale={0.95} badgeY={-28} />
                        </g>
                      )}
                    </g>
                  );
                })}

                {/* Placed Moveable 4-Bit Red DIP Switches Straddling Center Trench */}
                {dipSwitches.map((dip) => {
                  const x1 = LEFT_PAD + dip.startCol * COL_STEP - 10;
                  const dipW = COL_STEP * 3 + 20;
                  const selected = selectedPart?.kind === 'dip' && selectedPart.id === dip.id;
                  return (
                    <g
                      key={dip.id}
                      className="cursor-grab active:cursor-grabbing"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedPart({ kind: 'dip', id: dip.id });
                        const pt = clientToSvg(e.clientX, e.clientY);
                        const clickCol = Math.round((pt.x - LEFT_PAD) / COL_STEP);
                        const grabColOffset = Math.max(0, Math.min(3, clickCol - dip.startCol));
                        setDragging({ kind: 'dip', id: dip.id, grabColOffset, moved: false });
                      }}
                    >
                      {/* Metallic top/bottom DIP switch pins plugged into Row E & Row F */}
                      {[0, 1, 2, 3].map((k) => {
                        const px = LEFT_PAD + (dip.startCol + k) * COL_STEP;
                        return (
                          <React.Fragment key={k}>
                            <rect x={px - 2.6} y={145} width={5.2} height={10} fill="#94A3B8" stroke="#475569" strokeWidth={0.6} />
                            <rect x={px - 2.6} y={196} width={5.2} height={10} fill="#94A3B8" stroke="#475569" strokeWidth={0.6} />
                          </React.Fragment>
                        );
                      })}
                      {/* Realistic Red DIP-4 Plastic Housing */}
                      <rect
                        x={x1}
                        y={152}
                        width={dipW}
                        height={46}
                        rx={4.5}
                        fill="#DC2626"
                        stroke={selected ? '#38BDF8' : '#7F1D1D'}
                        strokeWidth={selected ? 2.6 : 1.6}
                      />
                      {/* Silkscreen Header */}
                      <text x={x1 + 6} y={161} fontSize={7.2} fontWeight="800" fontFamily="monospace" fill="#FEE2E2">
                        ON ↑
                      </text>
                      <text x={x1 + dipW - 6} y={161} fontSize={7.2} fontWeight="800" fontFamily="monospace" fill="#FECACA" textAnchor="end">
                        {dip.label}
                      </text>

                      {/* 4 Individual Interactive White Rocker Sliders */}
                      {[0, 1, 2, 3].map((k) => {
                        const px = LEFT_PAD + (dip.startCol + k) * COL_STEP;
                        const isOn = dip.bits[k];
                        return (
                          <g
                            key={k}
                            className="cursor-pointer"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedPart({ kind: 'dip', id: dip.id });
                              toggleDipBit(dip.id, k);
                            }}
                          >
                            {/* Recessed switch channel */}
                            <rect x={px - 6.5} y={163} width={13} height={24} rx={2} fill="#450A0A" stroke="#991B1B" strokeWidth={0.8} />
                            {/* Sliding white actuator */}
                            <rect
                              x={px - 5}
                              y={isOn ? 164.5 : 175.5}
                              width={10}
                              height={10}
                              rx={1.5}
                              fill={isOn ? '#FFFFFF' : '#CBD5E1'}
                              stroke={isOn ? '#10B981' : '#64748B'}
                              strokeWidth={1.1}
                            />
                            {/* Bottom channel number */}
                            <text x={px} y={195} fontSize={7.5} fontWeight="800" fontFamily="monospace" fill="#FFFFFF" textAnchor="middle">
                              {k + 1}
                            </text>
                          </g>
                        );
                      })}
                    </g>
                  );
                })}

                {/* Plugged Moveable Axial Color-Coded Resistors */}
                {resistors.map((res) => {
                  const p1 = holeCoords(`${res.upper ? 'upper' : 'lower'}:${res.col1}:2`);
                  const p2 = holeCoords(`${res.upper ? 'upper' : 'lower'}:${res.col2}:2`);
                  const midX = (p1.x + p2.x) / 2;
                  const midY = p1.y;
                  const bands = getResistorColorCode(res.ohms).bands;
                  const isSel = selectedPart?.kind === 'resistor' && selectedPart.id === res.id;
                  return (
                    <g
                      key={res.id}
                      className="cursor-grab active:cursor-grabbing"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedPart({ kind: 'resistor', id: res.id });
                        setDragging({ kind: 'resistor', id: res.id, span: Math.max(1, res.col2 - res.col1), moved: false });
                      }}
                    >
                      {isSel && (
                        <rect
                          x={p1.x - 6}
                          y={midY - 13}
                          width={p2.x - p1.x + 12}
                          height={26}
                          rx={7}
                          fill="rgba(56,189,248,0.16)"
                          stroke="#0EA5E9"
                          strokeWidth={1.8}
                          strokeDasharray="4 2"
                        />
                      )}
                      <line x1={p1.x} y1={midY} x2={p2.x} y2={midY} stroke="#94A3B8" strokeWidth={3.2} strokeLinecap="round" />
                      <circle cx={p1.x} cy={midY} r={3.5} fill="#475569" />
                      <circle cx={p2.x} cy={midY} r={3.5} fill="#475569" />
                      <rect x={midX - 24} y={midY - 8} width={48} height={16} rx={5} fill="#E8C996" stroke="#8C6D43" strokeWidth={1.3} />
                      <rect x={midX - 18} y={midY - 8} width={5} height={16} fill={bands[0].hex} />
                      <rect x={midX - 9} y={midY - 8} width={5} height={16} fill={bands[1].hex} />
                      <rect x={midX} y={midY - 8} width={5} height={16} fill={bands[2].hex} />
                      <rect x={midX + 12} y={midY - 8} width={4.5} height={16} fill={bands[3].hex} />
                      <text x={midX} y={midY - 12} fontSize={8.5} fontWeight="800" fontFamily="monospace" fill="#92400E" textAnchor="middle">
                        {res.ohms >= 1000 ? `${(res.ohms / 1000).toFixed(res.ohms % 1000 === 0 ? 0 : 1)}kΩ` : `${res.ohms}Ω`}
                      </text>
                    </g>
                  );
                })}

                {/* Plugged Moveable Input Toggle Switches */}
                {switches.map((sw) => {
                  const pt = holeCoords(`${sw.upper ? 'upper' : 'lower'}:${sw.col}:1`);
                  const isSel = selectedPart?.kind === 'switch' && selectedPart.id === sw.id;
                  return (
                    <g
                      key={sw.id}
                      className="cursor-grab active:cursor-grabbing"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedPart({ kind: 'switch', id: sw.id });
                        setDragging({ kind: 'switch', id: sw.id, moved: false });
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (dragging?.moved) return;
                        setSwitches((prev) =>
                          prev.map((item) => (item.id === sw.id ? { ...item, high: !item.high } : item)),
                        );
                      }}
                    >
                      {isSel && (
                        <rect
                          x={pt.x - 17}
                          y={pt.y - 17}
                          width={34}
                          height={34}
                          rx={8}
                          fill="none"
                          stroke="#0EA5E9"
                          strokeWidth={2}
                          strokeDasharray="4 2"
                        />
                      )}
                      <rect
                        x={pt.x - 13}
                        y={pt.y - 13}
                        width={26}
                        height={26}
                        rx={6}
                        fill={sw.high ? '#059669' : '#1E293B'}
                        stroke="#FFFFFF"
                        strokeWidth={1.6}
                      />
                      <text x={pt.x} y={pt.y + 4} fontSize={11} fontWeight="800" fill="#FFFFFF" textAnchor="middle">
                        {sw.label}
                      </text>
                    </g>
                  );
                })}

                {/* Plugged Moveable Output LEDs with Animated Burst Physics */}
                {leds.map((led) => {
                  const key = `${led.upper ? 'upper' : 'lower'}:${led.col}`;
                  const st = sim.ledStatus[led.id] ?? { lit: false, burst: false, currentMa: 0, brightness: 0 };
                  const pt = holeCoords(`${key}:1`);
                  const isSel = selectedPart?.kind === 'led' && selectedPart.id === led.id;
                  return (
                    <g
                      key={led.id}
                      className="cursor-grab active:cursor-grabbing"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedPart({ kind: 'led', id: led.id });
                        setDragging({ kind: 'led', id: led.id, moved: false });
                      }}
                    >
                      {isSel && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={16}
                          fill="none"
                          stroke="#0EA5E9"
                          strokeWidth={2}
                          strokeDasharray="4 2"
                        />
                      )}
                      {st.lit && !st.burst && (
                        <>
                          <circle cx={pt.x} cy={pt.y} r={22} fill={led.color} opacity={0.25 + st.brightness * 0.25} />
                          <circle cx={pt.x} cy={pt.y} r={15} fill={led.color} opacity={0.38} />
                        </>
                      )}

                      {st.burst ? (
                        <g transform={`translate(${pt.x}, ${pt.y})`}>
                          <circle cx={0} cy={0} r={12} fill="#18181B" stroke="#EF4444" strokeWidth={2} />
                          <path d="M -7,-5 L 0,1 L 6,-6 M -5,6 L 1,0 L 7,5" stroke="#FCA5A5" strokeWidth={1.4} fill="none" />
                          <BurstOverlay scale={1.1} badgeY={-24} />
                        </g>
                      ) : (
                        <>
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={11}
                            fill={st.lit ? led.color : '#64748B'}
                            stroke="#FFFFFF"
                            strokeWidth={1.8}
                          />
                          {st.lit && <circle cx={pt.x - 3} cy={pt.y - 3} r={3.2} fill="#FFFFFF" opacity={0.75} />}
                        </>
                      )}

                      <text
                        x={pt.x}
                        y={pt.y - (st.burst ? 38 : 16)}
                        fontSize={9.5}
                        fontWeight="800"
                        fill={st.burst ? '#DC2626' : '#0F172A'}
                        textAnchor="middle"
                      >
                        {led.label}
                      </text>
                    </g>
                  );
                })}

                {/* Realistic Arched Jumper Wires */}
                {wires.map((wire) => {
                  const p1 = holeCoords(wire.fromHole);
                  const p2 = holeCoords(wire.toHole);
                  const midX = (p1.x + p2.x) / 2;
                  const midY = (p1.y + p2.y) / 2 - 26;
                  const d = `M ${p1.x} ${p1.y} Q ${midX} ${midY} ${p2.x} ${p2.y}`;
                  return (
                    <g
                      key={wire.id}
                      className="cursor-pointer group"
                      onClick={() => setWires((prev) => prev.filter((item) => item.id !== wire.id))}
                    >
                      <path d={d} fill="none" stroke="transparent" strokeWidth={12} />
                      <path
                        d={d}
                        fill="none"
                        stroke={wire.color}
                        strokeWidth={3.6}
                        strokeLinecap="round"
                        className="group-hover:stroke-rose-500 transition-colors"
                      />
                      <circle cx={p1.x} cy={p1.y} r={4} fill={wire.color} />
                      <circle cx={p2.x} cy={p2.y} r={4} fill={wire.color} />
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Interactive Breadboard Switch Controls & LED Status Cards */}
          <div className="rounded-2xl glass-panel p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Bench Inputs &amp; Simulated Outputs
              </h3>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {ics.length} IC(s) · {dipSwitches.length} DIP · {resistors.length} resistor(s) · {wires.length} jumper(s)
              </span>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {dipSwitches.map((dip) => (
                <div
                  key={dip.id}
                  onClick={() => setSelectedPart({ kind: 'dip', id: dip.id })}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-red-500/35 bg-red-500/10 text-xs font-bold cursor-pointer ${
                    selectedPart?.kind === 'dip' && selectedPart.id === dip.id ? 'ring-2 ring-cyan-400/70' : ''
                  }`}
                >
                  <span className="font-mono text-red-700 dark:text-red-300">
                    {dip.label} (Cols {dip.startCol + 1}–{dip.startCol + 4}):
                  </span>
                  <div className="flex items-center gap-1">
                    {dip.bits.map((bit, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleDipBit(dip.id, idx);
                        }}
                        className={`px-1.5 py-0.5 rounded font-mono text-[11px] font-bold cursor-pointer transition-colors ${
                          bit
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {idx + 1}:{bit ? '1' : '0'}
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              {switches.map((sw) => (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() =>
                    setSwitches((prev) =>
                      prev.map((item) => (item.id === sw.id ? { ...item, high: !item.high } : item)),
                    )
                  }
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                    sw.high
                      ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-200/70 dark:bg-white/5 border-slate-300 dark:border-white/10 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <ToggleRight className="w-4 h-4" />
                  <span>
                    {sw.label} (Col {sw.col + 1}): {sw.high ? `HIGH (${supplyVoltage.toFixed(1)}V)` : 'LOW (0V)'}
                  </span>
                </button>
              ))}

              {leds.map((led) => {
                const st = sim.ledStatus[led.id] ?? { lit: false, burst: false, currentMa: 0, brightness: 0 };
                return (
                  <button
                    key={led.id}
                    type="button"
                    onClick={() => setSelectedPart({ kind: 'led', id: led.id })}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                      selectedPart?.kind === 'led' && selectedPart.id === led.id ? 'ring-2 ring-cyan-400/60' : ''
                    } ${
                      st.burst
                        ? 'bg-red-500/15 border-red-500/50 text-red-700 dark:text-red-300'
                        : st.lit
                          ? 'bg-emerald-500/15 border-emerald-400/55 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-100/70 dark:bg-white/[0.03] border-slate-300/70 dark:border-white/10 text-slate-500'
                    }`}
                  >
                    {st.burst ? <Flame className="w-4 h-4 text-red-500" /> : <Lightbulb className="w-4 h-4" />}
                    <span>
                      {led.label} (Col {led.col + 1}):{' '}
                      {st.burst
                        ? 'BURST (No Resistor / Overcurrent!)'
                        : st.lit
                          ? `LIT (${st.currentMa.toFixed(1)} mA)`
                          : 'OFF (0 mA)'}
                    </span>
                  </button>
                );
              })}

              {resistors.map((res) => (
                <div
                  key={res.id}
                  onClick={() => setSelectedPart({ kind: 'resistor', id: res.id })}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-amber-500/35 bg-amber-500/10 text-xs font-mono font-bold text-amber-800 dark:text-amber-200 cursor-pointer ${
                    selectedPart?.kind === 'resistor' && selectedPart.id === res.id ? 'ring-2 ring-cyan-400/70' : ''
                  }`}
                >
                  <span>
                    R ({res.ohms >= 1000 ? `${(res.ohms / 1000).toFixed(res.ohms % 1000 === 0 ? 0 : 1)}kΩ` : `${res.ohms}Ω`} · Cols {res.col1 + 1}–{res.col2 + 1})
                  </span>
                  <button
                    type="button"
                    aria-label="Remove resistor"
                    onClick={(e) => {
                      e.stopPropagation();
                      setResistors((prev) => prev.filter((item) => item.id !== res.id));
                      if (selectedPart?.id === res.id) setSelectedPart(null);
                    }}
                    className="text-rose-500 hover:text-rose-400 cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sidebar: 74xx Gate ICs Tray & Pinout Inspector */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="rounded-2xl glass-panel p-4 space-y-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                74xx Gate ICs (DIP-14)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Click an IC to place it, then drag it anywhere across the center trench.
              </p>
            </div>

            <div className="space-y-1.5">
              {IC_CATALOG.map((item) => (
                <button
                  key={item.kind}
                  type="button"
                  onClick={() => addIc(item.kind)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white/75 dark:bg-white/[0.04] hover:border-cyan-500/50 hover:bg-cyan-500/10 text-left cursor-pointer transition-all"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Cpu className="w-4 h-4 text-cyan-600 dark:text-cyan-300 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold font-mono text-slate-900 dark:text-white">{item.kind}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{item.title}</div>
                    </div>
                  </div>
                  <Plus className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Breadboard Parts
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const col = Math.min(COLS - 1, 2 + switches.length * 3);
                    setSwitches((prev) => [
                      ...prev,
                      { id: `sw_${seqRef.current++}`, label: String.fromCharCode(65 + prev.length), col, upper: false, high: false },
                    ]);
                  }}
                  className="px-2.5 py-2 rounded-xl bg-cyan-500/12 hover:bg-cyan-500/20 border border-cyan-500/30 text-[11px] font-bold text-cyan-800 dark:text-cyan-200 cursor-pointer"
                >
                  + Input Switch
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const col = Math.min(COLS - 1, 22 + leds.length * 2);
                    setLeds((prev) => [
                      ...prev,
                      { id: `led_${seqRef.current++}`, label: `L${prev.length + 1}`, col, upper: false, color: '#22C55E' },
                    ]);
                  }}
                  className="px-2.5 py-2 rounded-xl bg-emerald-500/12 hover:bg-emerald-500/20 border border-emerald-500/30 text-[11px] font-bold text-emerald-800 dark:text-emerald-200 cursor-pointer"
                >
                  + Output LED
                </button>
              </div>
              <button
                type="button"
                onClick={addDipSwitch}
                className="w-full px-2.5 py-2 rounded-xl bg-red-500/12 hover:bg-red-500/20 border border-red-500/35 text-[11px] font-bold text-red-700 dark:text-red-300 cursor-pointer"
              >
                + 4-Bit DIP Switch (Trench Block)
              </button>

              {/* Add Series Resistor Picker */}
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Resistor ohms value"
                  value={newResistorOhms}
                  onChange={(e) => setNewResistorOhms(Number(e.target.value))}
                  className="px-2 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 text-[11px] font-mono font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
                >
                  {RESISTOR_OHM_OPTIONS.map((ohms) => (
                    <option key={ohms} value={ohms}>
                      {ohms >= 1000 ? `${ohms / 1000} kΩ` : `${ohms} Ω`}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={addResistor}
                  className="flex-1 px-2.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-[11px] font-bold text-amber-800 dark:text-amber-200 cursor-pointer"
                >
                  + Series Resistor
                </button>
              </div>
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-snug">
                Connect an LED through a series resistor to protect it—wiring an LED directly to +V without a resistor bursts the LED!
              </p>
            </div>
          </div>

          {/* Selected Component Value & Property Editor (IC / Resistor / LED / Switch) */}
          {selectedIc && selectedIcMeta && (
            <div className="rounded-2xl glass-panel p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold font-mono text-cyan-700 dark:text-cyan-300">
                  {selectedIc.kind} (Cols {selectedIc.startCol + 1}–{selectedIc.startCol + 7})
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setIcs((prev) => prev.filter((item) => item.id !== selectedIc.id));
                    setSelectedPart(null);
                  }}
                  className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                >
                  Remove IC
                </button>
              </div>

              {/* Change IC Gate Type In-Place */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Change IC Chip Model
                </label>
                <select
                  value={selectedIc.kind}
                  onChange={(e) => {
                    const nextKind = e.target.value as GateIcKind;
                    setIcs((prev) =>
                      prev.map((ic) => (ic.id === selectedIc.id ? { ...ic, kind: nextKind } : ic)),
                    );
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold bg-white/85 dark:bg-slate-900 border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white cursor-pointer"
                >
                  {IC_CATALOG.map((item) => (
                    <option key={item.kind} value={item.kind}>
                      {item.kind} — {item.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Left / Right Nudge Controls */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!canPlaceIcAt(selectedIc.id, selectedIc.startCol - 1, ics)}
                  onClick={() => moveSelectedIc(-1)}
                  className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold glass-subpanel text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Move Left</span>
                </button>
                <button
                  type="button"
                  disabled={!canPlaceIcAt(selectedIc.id, selectedIc.startCol + 1, ics)}
                  onClick={() => moveSelectedIc(1)}
                  className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold glass-subpanel text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
                >
                  <span>Move Right</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <p className="text-[11px] text-slate-600 dark:text-slate-300">{selectedIcMeta.pinoutNote}</p>
              <div className="grid grid-cols-7 gap-1 text-[10px] font-mono text-center pt-1">
                {[14, 13, 12, 11, 10, 9, 8].map((pin) => (
                  <div
                    key={pin}
                    className={`rounded py-1 border ${
                      pin === 14
                        ? 'bg-red-500/15 border-red-500/40 text-red-600 dark:text-red-300 font-bold'
                        : 'bg-slate-100 dark:bg-white/5 border-slate-300 dark:border-white/10 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div>{pin}</div>
                    <div className="text-[9px] opacity-80">{selectedIcMeta.pinLabels[pin]}</div>
                  </div>
                ))}
                {[1, 2, 3, 4, 5, 6, 7].map((pin) => (
                  <div
                    key={pin}
                    className={`rounded py-1 border ${
                      pin === 7
                        ? 'bg-blue-500/15 border-blue-500/40 text-blue-600 dark:text-blue-300 font-bold'
                        : 'bg-slate-100 dark:bg-white/5 border-slate-300 dark:border-white/10 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div>{pin}</div>
                    <div className="text-[9px] opacity-80">{selectedIcMeta.pinLabels[pin]}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedDip && (
            <div className="rounded-2xl glass-panel p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold font-mono text-red-700 dark:text-red-300">
                  {selectedDip.label} — 4-Bit DIP Switch (Cols {selectedDip.startCol + 1}–{selectedDip.startCol + 4})
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setDipSwitches((prev) => prev.filter((item) => item.id !== selectedDip.id));
                    setSelectedPart(null);
                  }}
                  className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                >
                  Remove
                </button>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-600 dark:text-slate-400 w-12">Label</label>
                <input
                  type="text"
                  maxLength={6}
                  value={selectedDip.label}
                  onChange={(e) =>
                    setDipSwitches((prev) =>
                      prev.map((d) => (d.id === selectedDip.id ? { ...d, label: e.target.value } : d)),
                    )
                  }
                  className="flex-1 px-2.5 py-1 rounded-lg text-xs font-mono bg-white/85 dark:bg-slate-900 border border-slate-300 dark:border-white/15"
                />
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {selectedDip.bits.map((bit, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleDipBit(selectedDip.id, idx)}
                    className={`py-2 rounded-lg font-mono text-xs font-bold border cursor-pointer transition-colors ${
                      bit
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-700 dark:text-emerald-300'
                        : 'glass-subpanel text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <div>SW{idx + 1}</div>
                    <div className="text-[10px]">{bit ? 'ON (1)' : 'OFF (0)'}</div>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!canPlaceDipAt(selectedDip.id, selectedDip.startCol - 1, dipSwitches, ics)}
                  onClick={() => moveSelectedDip(-1)}
                  className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold glass-subpanel text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Move Left</span>
                </button>
                <button
                  type="button"
                  disabled={!canPlaceDipAt(selectedDip.id, selectedDip.startCol + 1, dipSwitches, ics)}
                  onClick={() => moveSelectedDip(1)}
                  className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold glass-subpanel text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
                >
                  <span>Move Right</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-snug">
                Each white slider bridges its top &amp; bottom breadboard column when ON, or acts directly as a 1/0 logic source on the lower row when top pins are open.
              </p>
            </div>
          )}

          {selectedResistor && (
            <div className="rounded-2xl glass-panel p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold font-mono text-amber-700 dark:text-amber-300">
                  Edit Resistor (Cols {selectedResistor.col1 + 1}–{selectedResistor.col2 + 1})
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setResistors((prev) => prev.filter((item) => item.id !== selectedResistor.id));
                    setSelectedPart(null);
                  }}
                  className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                >
                  Remove
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-400">Resistance (Ω)</span>
                  <input
                    type="number"
                    min={10}
                    max={1000000}
                    step={10}
                    value={selectedResistor.ohms}
                    onChange={(e) => {
                      const val = Math.max(10, Number(e.target.value) || 10);
                      setResistors((prev) =>
                        prev.map((r) => (r.id === selectedResistor.id ? { ...r, ohms: val } : r)),
                      );
                    }}
                    className="w-24 px-2 py-1 rounded-lg text-xs font-mono text-right bg-white/85 dark:bg-slate-900 border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white"
                  />
                </div>
                <input
                  type="range"
                  min={47}
                  max={10000}
                  step={10}
                  value={Math.min(10000, selectedResistor.ohms)}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setResistors((prev) =>
                      prev.map((r) => (r.id === selectedResistor.id ? { ...r, ohms: val } : r)),
                    );
                  }}
                  className="lab-slider w-full"
                />
                <div className="flex flex-wrap gap-1 pt-1">
                  {RESISTOR_OHM_OPTIONS.map((ohms) => (
                    <button
                      key={ohms}
                      type="button"
                      onClick={() =>
                        setResistors((prev) =>
                          prev.map((r) => (r.id === selectedResistor.id ? { ...r, ohms } : r)),
                        )
                      }
                      className={`px-2 py-0.5 rounded-md text-[10.5px] font-mono font-bold cursor-pointer ${
                        selectedResistor.ohms === ohms
                          ? 'bg-amber-500 text-slate-950'
                          : 'glass-subpanel text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {ohms >= 1000 ? `${ohms / 1000}kΩ` : `${ohms}Ω`}
                    </button>
                  ))}
                </div>
                <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                  Color Bands: {getResistorColorCode(selectedResistor.ohms).label}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200 dark:border-white/10">
                <span className="text-slate-600 dark:text-slate-400">Lead Span</span>
                <div className="flex items-center gap-1">
                  {[2, 3, 4, 5].map((span) => (
                    <button
                      key={span}
                      type="button"
                      onClick={() =>
                        setResistors((prev) =>
                          prev.map((r) =>
                            r.id === selectedResistor.id
                              ? { ...r, col2: Math.min(COLS - 1, r.col1 + span) }
                              : r,
                          ),
                        )
                      }
                      className={`px-2 py-0.5 rounded text-[11px] font-mono cursor-pointer ${
                        selectedResistor.col2 - selectedResistor.col1 === span
                          ? 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/40'
                          : 'glass-subpanel text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {span} cols
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {selectedLed && (
            <div className="rounded-2xl glass-panel p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold font-mono text-emerald-700 dark:text-emerald-300">
                  Edit LED (Col {selectedLed.col + 1})
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setLeds((prev) => prev.filter((item) => item.id !== selectedLed.id));
                    setSelectedPart(null);
                  }}
                  className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-600 dark:text-slate-400 w-12">Label</label>
                <input
                  type="text"
                  maxLength={6}
                  value={selectedLed.label}
                  onChange={(e) =>
                    setLeds((prev) =>
                      prev.map((l) => (l.id === selectedLed.id ? { ...l, label: e.target.value } : l)),
                    )
                  }
                  className="flex-1 px-2.5 py-1 rounded-lg text-xs font-mono bg-white/85 dark:bg-slate-900 border border-slate-300 dark:border-white/15"
                />
              </div>
              <div className="space-y-1.5">
                <span className="text-xs text-slate-600 dark:text-slate-400">LED Color</span>
                <div className="flex items-center gap-2">
                  {LED_COLOR_OPTIONS.map((opt) => (
                    <button
                      key={opt.hex}
                      type="button"
                      title={opt.name}
                      onClick={() =>
                        setLeds((prev) =>
                          prev.map((l) => (l.id === selectedLed.id ? { ...l, color: opt.hex } : l)),
                        )
                      }
                      style={{ backgroundColor: opt.hex }}
                      className={`w-6 h-6 rounded-full border border-slate-400/60 cursor-pointer ${
                        selectedLed.color === opt.hex ? 'ring-2 ring-cyan-400 ring-offset-2 ring-offset-slate-950' : ''
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {selectedSwitch && (
            <div className="rounded-2xl glass-panel p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold font-mono text-cyan-700 dark:text-cyan-300">
                  Edit Switch (Col {selectedSwitch.col + 1})
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setSwitches((prev) => prev.filter((item) => item.id !== selectedSwitch.id));
                    setSelectedPart(null);
                  }}
                  className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-600 dark:text-slate-400 w-12">Label</label>
                <input
                  type="text"
                  maxLength={4}
                  value={selectedSwitch.label}
                  onChange={(e) =>
                    setSwitches((prev) =>
                      prev.map((s) => (s.id === selectedSwitch.id ? { ...s, label: e.target.value } : s)),
                    )
                  }
                  className="flex-1 px-2.5 py-1 rounded-lg text-xs font-mono bg-white/85 dark:bg-slate-900 border border-slate-300 dark:border-white/15"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  setSwitches((prev) =>
                    prev.map((s) => (s.id === selectedSwitch.id ? { ...s, high: !s.high } : s)),
                  )
                }
                className={`w-full py-2 rounded-xl text-xs font-bold cursor-pointer border ${
                  selectedSwitch.high
                    ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-700 dark:text-emerald-300'
                    : 'glass-subpanel text-slate-700 dark:text-slate-300'
                }`}
              >
                Output: {selectedSwitch.high ? `HIGH (1 · ${supplyVoltage.toFixed(1)}V)` : 'LOW (0 · 0V)'}
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
