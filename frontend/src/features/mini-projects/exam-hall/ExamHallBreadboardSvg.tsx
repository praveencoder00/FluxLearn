import React from 'react';
import { getResistorColorCode } from '../../../utils/resistorColorCode';
import type { ExamHallFsmState } from './ExamHallSimulator';

export interface ExamHallBreadboardSvgProps {
  occupied: number;
  capacity: number;
  available: number;
  idBits: [boolean, boolean, boolean, boolean];
  studentId: number;
  isValidId: boolean;
  isFull: boolean;
  fsmState: ExamHallFsmState;
  activeWireFlow: 'idle' | 'entry' | 'exit' | 'full' | 'alert' | 'reset';
  alertActive: boolean;
  compAltB: boolean;
  compAeqB: boolean;
  tensBits: [number, number, number, number];
  unitsBits: [number, number, number, number];
  onToggleIdBit: (idx: 0 | 1 | 2 | 3) => void;
  onEntry: () => void;
  onExit: () => void;
  onReset: () => void;
}

/* ============================================================================
 * STRICT MB-102 BREADBOARD COORDINATE GRID (1:1 HOLE ALIGNMENT)
 * Every IC leg, switch pin, resistor lead, LED pin, buzzer pin, and jumper
 * endpoint maps directly onto an exact (board, col 1..60, row) tie-point!
 * ========================================================================== */
const COL_START_X = 74;
const COL_PITCH = 22;
const NUM_COLS = 60;

const BOARD_Y: Record<1 | 2, number> = {
  1: 18,
  2: 326,
};

type BreadboardRow =
  | 'top+'
  | 'top-'
  | 'a'
  | 'b'
  | 'c'
  | 'd'
  | 'e'
  | 'f'
  | 'g'
  | 'h'
  | 'i'
  | 'j'
  | 'bot+'
  | 'bot-';

const ROW_OFFSET: Record<BreadboardRow, number> = {
  'top+': 16,
  'top-': 30,
  a: 56,
  b: 72,
  c: 88,
  d: 104,
  e: 120,
  // Center DIP Trench: 129..147 (center 138)
  f: 156,
  g: 172,
  h: 188,
  i: 204,
  j: 220,
  'bot+': 244,
  'bot-': 258,
};

function colX(col: number): number {
  return COL_START_X + (col - 1) * COL_PITCH;
}

function rowY(board: 1 | 2, row: BreadboardRow): number {
  return BOARD_Y[board] + ROW_OFFSET[row];
}

function hole(board: 1 | 2, col: number, row: BreadboardRow): [number, number] {
  return [colX(col), rowY(board, row)];
}

const SEG_MAP: Record<number, [boolean, boolean, boolean, boolean, boolean, boolean, boolean]> = {
  0: [true, true, true, true, true, true, false],
  1: [false, true, true, false, false, false, false],
  2: [true, true, false, true, true, false, true],
  3: [true, true, true, true, false, false, true],
  4: [false, true, true, false, false, true, true],
  5: [true, false, true, true, false, true, true],
  6: [true, false, true, true, true, true, true],
  7: [true, true, true, false, false, false, false],
  8: [true, true, true, true, true, true, true],
  9: [true, true, true, true, false, true, true],
};

/** Axial resistor spanning two exact breadboard holes (x1,y1) -> (x2,y2) */
const BreadboardResistor: React.FC<{
  board: 1 | 2;
  col1: number;
  row1: BreadboardRow;
  col2: number;
  row2: BreadboardRow;
  ohms: number;
  label?: string;
}> = ({ board, col1, row1, col2, row2, ohms, label }) => {
  const [x1, y1] = hole(board, col1, row1);
  const [x2, y2] = hole(board, col2, row2);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const { bands } = getResistorColorCode(ohms);

  return (
    <g>
      {/* Tinned copper leads going straight into both breadboard holes */}
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#94a3b8" strokeWidth="2.3" strokeLinecap="round" />
      <circle cx={x1} cy={y1} r="2.6" fill="#334155" stroke="#cbd5e1" strokeWidth="0.9" />
      <circle cx={x2} cy={y2} r="2.6" fill="#334155" stroke="#cbd5e1" strokeWidth="0.9" />

      {/* Ceramic carbon-film body centered between holes */}
      <g transform={`translate(${mx}, ${my}) rotate(${angle})`}>
        <rect x="-11.5" y="-4.6" width="23" height="9.2" rx="3.8" fill="#e8c891" stroke="#856539" strokeWidth="0.95" />
        <rect x="-9" y="-4.4" width="2.4" height="8.8" fill={bands[0].hex} />
        <rect x="-4.8" y="-4.4" width="2.4" height="8.8" fill={bands[1].hex} />
        <rect x="-0.6" y="-4.4" width="2.4" height="8.8" fill={bands[2].hex} />
        <rect x="6.2" y="-4.4" width="2.4" height="8.8" fill={bands[3].hex} />
      </g>
      {label && (
        <text
          x={mx}
          y={my + 26}
          textAnchor="middle"
          fill="#334155"
          fontSize="7"
          fontFamily="monospace"
          fontWeight="800"
        >
          {label}
        </text>
      )}
    </g>
  );
};

/** Grid-locked DIP-14 or DIP-16 IC whose every single leg lands squarely in row e (top) & row f (bottom) */
const DipIcOnGrid: React.FC<{
  board: 1 | 2;
  startCol: number;
  pinPairs: 7 | 8;
  designator: string;
  partNumber: string;
  subtitle: string;
  statusLine: string;
  accentColor: string;
  hot?: boolean;
}> = ({
  board,
  startCol,
  pinPairs,
  designator,
  partNumber,
  subtitle,
  statusLine,
  accentColor,
  hot = false,
}) => {
  const firstX = colX(startCol);
  const lastX = colX(startCol + pinPairs - 1);
  const bodyX = firstX - 9;
  const bodyW = lastX - firstX + 18;
  const topPinY = rowY(board, 'e');
  const botPinY = rowY(board, 'f');
  const bodyY = topPinY + 3;
  const bodyH = botPinY - topPinY - 6;

  return (
    <g>
      {/* Silver DIP legs plugged into exact breadboard holes (row e & row f) */}
      {Array.from({ length: pinPairs }).map((_, i) => {
        const px = colX(startCol + i);
        const botPinNum = i + 1;
        const topPinNum = pinPairs * 2 - i;
        return (
          <g key={`leg-${i}`}>
            {/* Top leg plugged into row e */}
            <rect x={px - 2.6} y={topPinY - 2} width="5.2" height="7" rx="1" fill="#cbd5e1" stroke="#475569" strokeWidth="0.7" />
            <text x={px} y={topPinY - 5.5} textAnchor="middle" fill="#475569" fontSize="6.5" fontFamily="monospace" fontWeight="800">
              {topPinNum}
            </text>
            {/* Bottom leg plugged into row f */}
            <rect x={px - 2.6} y={botPinY - 5} width="5.2" height="7" rx="1" fill="#cbd5e1" stroke="#475569" strokeWidth="0.7" />
            <text x={px} y={botPinY + 10.5} textAnchor="middle" fill="#475569" fontSize="6.5" fontFamily="monospace" fontWeight="800">
              {botPinNum}
            </text>
          </g>
        );
      })}

      {/* Drop shadow + Matte charcoal DIP epoxy housing straddling trench */}
      <rect x={bodyX + 2.5} y={bodyY + 3.5} width={bodyW} height={bodyH} rx="3.5" fill="rgba(15,23,42,0.3)" />
      <rect
        x={bodyX}
        y={bodyY}
        width={bodyW}
        height={bodyH}
        rx="3.5"
        fill="#151b26"
        stroke={hot ? accentColor : '#334155'}
        strokeWidth={hot ? 2 : 1.2}
      />
      {/* Pin-1 orientation notch */}
      <path
        d={`M ${bodyX},${bodyY + bodyH / 2 - 5.5} A 5.5,5.5 0 0,1 ${bodyX},${bodyY + bodyH / 2 + 5.5}`}
        fill="#0b0f18"
        stroke="#475569"
        strokeWidth="0.9"
      />
      <circle cx={bodyX + 8} cy={bodyY + bodyH - 6} r="1.8" fill="#64748b" />

      {/* IC Silkscreen */}
      <text
        x={bodyX + bodyW / 2}
        y={bodyY + 10.5}
        textAnchor="middle"
        fill="#94a3b8"
        fontSize="7.4"
        fontFamily="monospace"
        fontWeight="700"
      >
        {designator} · {partNumber}
      </text>
      <text
        x={bodyX + bodyW / 2}
        y={bodyY + 19.5}
        textAnchor="middle"
        fill="#f8fafc"
        fontSize="8.2"
        fontFamily="monospace"
        fontWeight="800"
      >
        {subtitle}
      </text>
      <text
        x={bodyX + bodyW / 2}
        y={bodyY + 27.5}
        textAnchor="middle"
        fill={hot ? accentColor : '#cbd5e1'}
        fontSize="7.2"
        fontFamily="monospace"
        fontWeight="800"
      >
        {statusLine}
      </text>
    </g>
  );
};

/** Compact grid-aligned 5161BS Common-Anode 7-Segment LED digit spanning 3 breadboard columns */
const SevenSegOnGrid: React.FC<{
  board: 1 | 2;
  centerCol: number;
  digit: number;
  color: string;
  glowFilter: string;
}> = ({ board, centerCol, digit, color, glowFilter }) => {
  const segs = SEG_MAP[digit] ?? SEG_MAP[0];
  const off = '#1d2432';
  const cx = colX(centerCol);
  const topPinY = rowY(board, 'c');
  const botPinY = rowY(board, 'h');
  const w = 54;
  const h = botPinY - topPinY - 6;
  const x = cx - w / 2;
  const y = topPinY + 3;

  return (
    <g>
      {/* Top & Bottom 3 visible DIP header pins plugged into rows c & h */}
      {[-1, 0, 1].map((dc) => {
        const px = colX(centerCol + dc);
        return (
          <g key={`sp-${dc}`}>
            <rect x={px - 1.8} y={topPinY - 2} width="3.6" height="6" fill="#cbd5e1" stroke="#475569" strokeWidth="0.6" />
            <rect x={px - 1.8} y={botPinY - 4} width="3.6" height="6" fill="#cbd5e1" stroke="#475569" strokeWidth="0.6" />
          </g>
        );
      })}
      {/* Module housing */}
      <rect x={x + 2} y={y + 3} width={w} height={h} rx="4" fill="rgba(15,23,42,0.34)" />
      <rect x={x} y={y} width={w} height={h} rx="4" fill="#0d111a" stroke="#334155" strokeWidth="1.3" />
      <rect x={x + 3.5} y={y + 3.5} width={w - 7} height={h - 7} rx="2" fill="#050810" stroke="#1e293b" strokeWidth="0.8" />

      {/* Seven LED segments */}
      <g transform={`translate(${x + 7}, ${y + 6}) scale(0.75, 0.78)`}>
        <polygon points="10,4 42,4 37,11 15,11" fill={segs[0] ? color : off} filter={segs[0] ? glowFilter : undefined} />
        <polygon points="44,6 48,11 46,38 41,41 37,36 39,12" fill={segs[1] ? color : off} filter={segs[1] ? glowFilter : undefined} />
        <polygon points="41,44 46,47 44,74 39,79 35,73 37,49" fill={segs[2] ? color : off} filter={segs[2] ? glowFilter : undefined} />
        <polygon points="13,74 37,74 41,81 8,81" fill={segs[3] ? color : off} filter={segs[3] ? glowFilter : undefined} />
        <polygon points="7,47 12,44 15,49 13,72 7,78 5,73" fill={segs[4] ? color : off} filter={segs[4] ? glowFilter : undefined} />
        <polygon points="10,11 14,6 18,12 16,36 11,41 7,38" fill={segs[5] ? color : off} filter={segs[5] ? glowFilter : undefined} />
        <polygon points="13,42 18,38 36,38 40,42 35,46 17,46" fill={segs[6] ? color : off} filter={segs[6] ? glowFilter : undefined} />
        <circle cx="51" cy="78" r="2.6" fill="#1e2430" />
      </g>
    </g>
  );
};

/** 5mm Dome LED plugged across TWO ADJACENT COLUMNS (anodeCol, cathodeCol) on row d — electrically accurate! */
const LedOnGrid: React.FC<{
  board: 1 | 2;
  anodeCol: number;
  cathodeCol: number;
  label: string;
  sublabel: string;
  on: boolean;
  onColor: string;
  dimColor: string;
  pulse?: boolean;
}> = ({ board, anodeCol, cathodeCol, label, sublabel, on, onColor, dimColor, pulse = false }) => {
  const [ax, ay] = hole(board, anodeCol, 'd');
  const [kx, ky] = hole(board, cathodeCol, 'd');
  const cx = (ax + kx) / 2;
  const cy = ay - 16;

  return (
    <g>
      {/* Bent LED legs going cleanly into two distinct breadboard columns (Anode + / Cathode -) */}
      <path d={`M ${cx - 5},${cy + 8} L ${ax},${ay}`} stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <path d={`M ${cx + 5},${cy + 8} L ${kx},${ky}`} stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <circle cx={ax} cy={ay} r="2.5" fill="#334155" stroke="#cbd5e1" strokeWidth="0.8" />
      <circle cx={kx} cy={ky} r="2.5" fill="#334155" stroke="#cbd5e1" strokeWidth="0.8" />
      <text x={ax} y={ay + 10} textAnchor="middle" fill="#dc2626" fontSize="7" fontFamily="monospace" fontWeight="900">+</text>
      <text x={kx} y={ky + 10} textAnchor="middle" fill="#2563eb" fontSize="7.5" fontFamily="monospace" fontWeight="900">−</text>

      {on && (
        <circle cx={cx} cy={cy - 1} r="22" fill={onColor} opacity="0.3">
          {pulse && <animate attributeName="opacity" values="0.16;0.46;0.16" dur="0.48s" repeatCount="indefinite" />}
        </circle>
      )}
      {/* 5mm acrylic LED dome */}
      <ellipse cx={cx} cy={cy + 7} rx="11" ry="4" fill={on ? onColor : dimColor} stroke="#1e293b" strokeWidth="0.9" />
      <path
        d={`M ${cx - 9},${cy + 7} L ${cx - 9},${cy - 3} A 9,9 0 0,1 ${cx + 9},${cy - 3} L ${cx + 9},${cy + 7} Z`}
        fill={on ? onColor : dimColor}
        stroke={on ? '#ffffff' : '#334155'}
        strokeWidth={on ? 1.1 : 0.9}
      />
      <ellipse
        cx={cx - 3}
        cy={cy - 4}
        rx="2.3"
        ry="3.8"
        fill="#ffffff"
        opacity={on ? 0.65 : 0.22}
        transform={`rotate(-14 ${cx - 3} ${cy - 4})`}
      />
      <text x={cx} y={cy - 17} textAnchor="middle" fill={on ? '#0f172a' : '#475569'} fontSize="8" fontFamily="monospace" fontWeight="900">
        {label}
      </text>
      <text x={cx} y={rowY(board, 'j') + 13} textAnchor="middle" fill={on ? '#0f172a' : '#64748b'} fontSize="7" fontFamily="monospace" fontWeight="800">
        {sublabel}
      </text>
    </g>
  );
};

/** Authentic MB-102 830-tie breadboard plate with exact 22px column pitch */
const BreadboardPlate: React.FC<{ board: 1 | 2; label: string }> = ({ board, label }) => {
  const yOff = BOARD_Y[board];
  const topRows: BreadboardRow[] = ['a', 'b', 'c', 'd', 'e'];
  const botRows: BreadboardRow[] = ['f', 'g', 'h', 'i', 'j'];

  return (
    <g>
      {/* Cream ABS plastic board */}
      <rect
        x="24"
        y={yOff}
        width="1392"
        height="276"
        rx="10"
        fill="#f3ede0"
        stroke="#cbd5e1"
        strokeWidth="2"
      />
      <rect x="26" y={yOff + 2} width="1388" height="272" rx="8" fill="none" stroke="#d7ccb8" strokeWidth="1" />

      {/* Top Power Rails (+5V Red / GND Blue) */}
      <line x1="62" y1={yOff + 8} x2="1388" y2={yOff + 8} stroke="#ef4444" strokeWidth="2.2" />
      <line x1="62" y1={yOff + 38} x2="1388" y2={yOff + 38} stroke="#2563eb" strokeWidth="2.2" />
      <text x="45" y={yOff + 20} textAnchor="middle" fill="#dc2626" fontSize="11" fontFamily="monospace" fontWeight="900">+</text>
      <text x="45" y={yOff + 34} textAnchor="middle" fill="#2563eb" fontSize="12" fontFamily="monospace" fontWeight="900">−</text>
      <text x="1400" y={yOff + 20} textAnchor="middle" fill="#dc2626" fontSize="8.5" fontFamily="monospace" fontWeight="800">5V</text>
      <text x="1400" y={yOff + 34} textAnchor="middle" fill="#2563eb" fontSize="8.5" fontFamily="monospace" fontWeight="800">0V</text>

      {/* Bottom Power Rails (+5V Red / GND Blue) */}
      <line x1="62" y1={yOff + 236} x2="1388" y2={yOff + 236} stroke="#ef4444" strokeWidth="2.2" />
      <line x1="62" y1={yOff + 266} x2="1388" y2={yOff + 266} stroke="#2563eb" strokeWidth="2.2" />
      <text x="45" y={yOff + 248} textAnchor="middle" fill="#dc2626" fontSize="11" fontFamily="monospace" fontWeight="900">+</text>
      <text x="45" y={yOff + 262} textAnchor="middle" fill="#2563eb" fontSize="12" fontFamily="monospace" fontWeight="900">−</text>

      {/* Center IC DIP Trench */}
      <rect x="62" y={yOff + 129} width="1326" height="18" rx="3" fill="#e2d9c8" stroke="#c8bda8" strokeWidth="1" />
      <text x="1378" y={yOff + 141} textAnchor="end" fill="#8b7f6c" fontSize="7.5" fontFamily="monospace" fontWeight="700">
        {label}
      </text>

      {/* Row labels a-e & f-j */}
      {topRows.map((r) => (
        <text
          key={`lbl-t-${r}`}
          x="52"
          y={rowY(board, r) + 3}
          textAnchor="middle"
          fill="#8c806d"
          fontSize="8"
          fontFamily="monospace"
          fontWeight="700"
        >
          {r}
        </text>
      ))}
      {botRows.map((r) => (
        <text
          key={`lbl-b-${r}`}
          x="52"
          y={rowY(board, r) + 3}
          textAnchor="middle"
          fill="#8c806d"
          fontSize="8"
          fontFamily="monospace"
          fontWeight="700"
        >
          {r}
        </text>
      ))}

      {/* Tie-point socket holes on exact COL_PITCH grid */}
      {Array.from({ length: NUM_COLS }).map((_, idx) => {
        const col = idx + 1;
        const cx = colX(col);
        return (
          <g key={`c-${col}`}>
            {/* Power rail tie-points */}
            <rect x={cx - 2.3} y={rowY(board, 'top+') - 2.3} width="4.6" height="4.6" rx="0.8" fill="#3b3730" opacity="0.62" />
            <rect x={cx - 2.3} y={rowY(board, 'top-') - 2.3} width="4.6" height="4.6" rx="0.8" fill="#3b3730" opacity="0.62" />
            <rect x={cx - 2.3} y={rowY(board, 'bot+') - 2.3} width="4.6" height="4.6" rx="0.8" fill="#3b3730" opacity="0.62" />
            <rect x={cx - 2.3} y={rowY(board, 'bot-') - 2.3} width="4.6" height="4.6" rx="0.8" fill="#3b3730" opacity="0.62" />

            {/* Column numbers every 5 */}
            {col % 5 === 0 && (
              <text x={cx} y={yOff + 48} textAnchor="middle" fill="#948772" fontSize="6.8" fontFamily="monospace" fontWeight="700">
                {col}
              </text>
            )}

            {topRows.map((r) => (
              <rect
                key={`ht-${r}`}
                x={cx - 2.3}
                y={rowY(board, r) - 2.3}
                width="4.6"
                height="4.6"
                rx="0.8"
                fill="#3b3730"
                opacity="0.58"
              />
            ))}
            {botRows.map((r) => (
              <rect
                key={`hb-${r}`}
                x={cx - 2.3}
                y={rowY(board, r) - 2.3}
                width="4.6"
                height="4.6"
                rx="0.8"
                fill="#3b3730"
                opacity="0.58"
              />
            ))}
          </g>
        );
      })}
    </g>
  );
};

/** Over-board solid-core jumper wire with socket insertion dots at BOTH endpoints */
const JumperWire: React.FC<{
  points: Array<[number, number]>;
  color: string;
  hot?: boolean;
  hotColor?: string;
  width?: number;
  pulseDur?: string;
}> = ({ points, color, hot = false, hotColor, width = 2.6, pulseDur = '0.52s' }) => {
  if (points.length < 2) return null;
  const d = points
    .map(([px, py], i) => `${i === 0 ? 'M' : 'L'} ${px.toFixed(1)},${py.toFixed(1)}`)
    .join(' ');
  const [sx, sy] = points[0];
  const [ex, ey] = points[points.length - 1];
  const strokeCol = hot && hotColor ? hotColor : color;

  return (
    <g pointerEvents="none">
      {/* Subtle drop shadow so wire clearly sits OVER the breadboard */}
      <path
        d={d}
        fill="none"
        stroke="rgba(15,23,42,0.34)"
        strokeWidth={width + 1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(1.3, 2.6)"
      />
      {/* Insulated jacket */}
      <path
        d={d}
        fill="none"
        stroke={strokeCol}
        strokeWidth={hot ? width + 0.7 : width}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Specular sheen */}
      <path
        d={d}
        fill="none"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth={Math.max(0.8, width * 0.32)}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Animated live signal flow pulse */}
      {hot && (
        <path
          d={d}
          fill="none"
          stroke="#ffffff"
          strokeWidth={Math.max(1.5, width * 0.6)}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="7 11"
          opacity="0.92"
        >
          <animate attributeName="stroke-dashoffset" from="36" to="0" dur={pulseDur} repeatCount="indefinite" />
        </path>
      )}
      {/* Breadboard socket insertion pins at exact start & end holes */}
      <circle cx={sx} cy={sy} r="2.7" fill="#1e293b" stroke={strokeCol} strokeWidth="1.2" />
      <circle cx={ex} cy={ey} r="2.7" fill="#1e293b" stroke={strokeCol} strokeWidth="1.2" />
    </g>
  );
};

export const ExamHallBreadboardSvg: React.FC<ExamHallBreadboardSvgProps> = ({
  occupied,
  capacity,
  available,
  idBits,
  studentId,
  isValidId,
  isFull,
  fsmState,
  activeWireFlow,
  alertActive,
  compAeqB,
  tensBits,
  unitsBits,
  onToggleIdBit,
  onEntry,
  onExit,
  onReset,
}) => {
  const idBinary = idBits.map((b) => (b ? '1' : '0')).join('');
  const occTens = Math.floor(occupied / 10);
  const occUnits = occupied % 10;
  const availTens = Math.floor(available / 10);
  const availUnits = available % 10;

  const entryHot = activeWireFlow === 'entry' || fsmState === 'CHECK_ID';
  const exitHot = activeWireFlow === 'exit';
  const resetHot = activeWireFlow === 'reset';
  const idBusHot = fsmState === 'CHECK_ID' || activeWireFlow === 'entry' || activeWireFlow === 'alert';
  const counterHot = activeWireFlow === 'entry' || activeWireFlow === 'exit' || activeWireFlow === 'reset';
  const compHot = isFull || activeWireFlow === 'full' || activeWireFlow === 'entry' || activeWireFlow === 'exit';
  const alertHot = alertActive || fsmState === 'ALERT';
  const entryLedOn = fsmState === 'ENTRY' || activeWireFlow === 'entry';

  return (
    <div className="rounded-2xl bg-[#060c1a] border border-slate-700/80 shadow-[0_20px_50px_-20px_rgba(2,6,23,0.9)] overflow-hidden">
      {/* Top Bench Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3 bg-[#091224] border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
          <div>
            <p className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-cyan-300">
              Live 5V TTL Dual-Breadboard Wiring · Hole-by-Hole Verified
            </p>
            <p className="text-[11px] text-slate-400">
              Every DIP pin, pull-down/limiting resistor, LED, and jumper wire lands on exact MB-102 tie-points — click <strong className="text-slate-200">SW1 (B3–B0)</strong> or <strong className="text-slate-200">ENTRY / EXIT / RESET</strong> directly on the board
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span className="px-2.5 py-1 rounded-md bg-slate-900 border border-slate-700 text-slate-300">
            VCC <strong className="text-red-400">+5.0V</strong>
          </span>
          <span
            className={`px-2.5 py-1 rounded-md border font-bold ${
              alertHot
                ? 'bg-rose-500/20 border-rose-500/60 text-rose-300 animate-pulse'
                : isFull
                  ? 'bg-red-500/20 border-red-500/60 text-red-300'
                  : 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
            }`}
          >
            FSM: {fsmState}
          </span>
        </div>
      </div>

      {/* Interactive Dual Breadboard SVG Canvas */}
      <div className="overflow-x-auto p-3 sm:p-4 bg-[#050a16]">
        <svg
          viewBox="0 0 1440 660"
          className="w-full min-w-[1080px] h-auto block select-none"
          role="img"
          aria-label="Hole-by-hole wired dual breadboard simulation of the Examination Hall Management System"
        >
          <defs>
            <filter id="bbGlowCyan" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="bbGlowGreen" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="bbGlowRed" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Dark ESD Workbench Mat Grid */}
          <rect x="0" y="0" width="1440" height="660" fill="#060c1a" />
          <g stroke="rgba(148,163,184,0.055)" strokeWidth="1">
            {Array.from({ length: 24 }).map((_, i) => (
              <line key={`vg-${i}`} x1={i * 60} y1="0" x2={i * 60} y2="660" />
            ))}
            {Array.from({ length: 11 }).map((_, i) => (
              <line key={`hg-${i}`} x1="0" y1={i * 60} x2="1440" y2={i * 60} />
            ))}
          </g>

          {/* DUAL MB-102 BREADBOARDS */}
          <BreadboardPlate board={1} label="BOARD 1 · DIP-4 ID + GATE BUTTONS + U1 (7408/32/04) + U2 (7474 FSM) + U3/U4 (74192 BCD)" />
          <BreadboardPlate board={2} label="BOARD 2 · U5 (7485 COMP) + U6 (7447) + 330Ω BANK + 5161BS DISPLAYS + LEDS + 5V BUZZER" />

          {/* Left Regulated +5V / GND Bench Supply Binding Posts */}
          <g transform="translate(28, 128)">
            <rect x="-12" y="-22" width="32" height="94" rx="5" fill="#0f172a" stroke="#334155" strokeWidth="1.3" />
            <circle cx="4" cy="2" r="8.5" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.4" />
            <circle cx="4" cy="2" r="3.4" fill="#450a0a" />
            <text x="4" y="19" textAnchor="middle" fill="#fca5a5" fontSize="6.8" fontFamily="monospace" fontWeight="800">+5V</text>
            <circle cx="4" cy="46" r="8.5" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="1.4" />
            <circle cx="4" cy="46" r="3.4" fill="#0f172a" />
            <text x="4" y="63" textAnchor="middle" fill="#93c5fd" fontSize="6.8" fontFamily="monospace" fontWeight="800">GND</text>
          </g>

          {/* ===============================================================
           * BOARD 1, COLS 5..8: SW1 (4-BIT STUDENT ID DIP SWITCH, INTERACTIVE)
           * Straddles Trench 1: Top pins in row e (all tied to +5V),
           * Bottom pins in row f (each has a 10kΩ pull-down from row i -> GND rail!)
           * ============================================================= */}
          <g>
            {/* Status header above SW1 */}
            <rect
              x={colX(5) - 10}
              y={rowY(1, 'a') - 8}
              width={colX(8) - colX(5) + 20}
              height="16"
              rx="3.5"
              fill={isValidId ? '#dcfce7' : '#ffe4e6'}
              stroke={isValidId ? '#16a34a' : '#e11d48'}
              strokeWidth="1.1"
            />
            <text
              x={(colX(5) + colX(8)) / 2}
              y={rowY(1, 'a') + 2.8}
              textAnchor="middle"
              fill={isValidId ? '#166534' : '#9f1239'}
              fontSize="7.4"
              fontFamily="monospace"
              fontWeight="900"
            >
              SW1 {idBinary} #{studentId} {isValidId ? 'OK' : 'ERR'}
            </text>

            {/* Blue DIP-4 body straddling Trench 1 */}
            <rect
              x={colX(5) - 9}
              y={rowY(1, 'e') + 1}
              width={colX(8) - colX(5) + 18}
              height={rowY(1, 'f') - rowY(1, 'e') - 2}
              rx="4"
              fill="#1d4ed8"
              stroke="#1e3a8a"
              strokeWidth="1.4"
            />
            {(['B3', 'B2', 'B1', 'B0'] as const).map((bitLabel, idx) => {
              const c = 5 + idx;
              const px = colX(c);
              const on = idBits[idx];
              return (
                <g
                  key={bitLabel}
                  onClick={() => onToggleIdBit(idx as 0 | 1 | 2 | 3)}
                  style={{ cursor: 'pointer' }}
                  role="button"
                  tabIndex={0}
                  aria-label={`Toggle Student ID bit ${bitLabel} (${on ? '1' : '0'})`}
                >
                  {/* Pins in row e & row f */}
                  <rect x={px - 2.2} y={rowY(1, 'e') - 2} width="4.4" height="5" fill="#cbd5e1" stroke="#475569" strokeWidth="0.6" />
                  <rect x={px - 2.2} y={rowY(1, 'f') - 3} width="4.4" height="5" fill="#cbd5e1" stroke="#475569" strokeWidth="0.6" />
                  {/* Rocker slot */}
                  <rect x={px - 6.5} y={rowY(1, 'e') + 6} width="13" height="24" rx="2" fill="#0f172a" stroke="#60a5fa" strokeWidth="0.8" />
                  <rect
                    x={px - 5.2}
                    y={on ? rowY(1, 'e') + 7.5 : rowY(1, 'e') + 18}
                    width="10.4"
                    height="10.5"
                    rx="1.5"
                    fill={on ? '#f8fafc' : '#94a3b8'}
                    stroke="#334155"
                    strokeWidth="0.6"
                  />
                  <text x={px} y={rowY(1, 'f') + 11} textAnchor="middle" fill="#1e3a8a" fontSize="6.8" fontFamily="monospace" fontWeight="900">
                    {bitLabel}
                  </text>
                </g>
              );
            })}

            {/* 4× 10kΩ pull-down resistors physically spanning row i -> bottom GND rail! */}
            {[5, 6, 7, 8].map((c) => (
              <BreadboardResistor key={`sw1-pd-${c}`} board={1} col1={c} row1="i" col2={c} row2="bot-" ohms={10000} />
            ))}
          </g>

          {/* ===============================================================
           * BOARD 1, COLS 10..17: 3 TACTILE PUSHBUTTONS (ENTRY, EXIT, RESET)
           * Each 4-pin tactile switch straddles Trench 1 across cols (C, C+1):
           * Col C (row e) tied to +5V; Col C+1 (row f) has 10kΩ pull-down -> GND
           * ============================================================= */}
          {(
            [
              { id: 'ENTRY', sub: 'SW2', c1: 10, c2: 11, cap: '#10b981', dark: '#047857', active: entryHot, fn: onEntry },
              { id: 'EXIT', sub: 'SW3', c1: 13, c2: 14, cap: '#f59e0b', dark: '#b45309', active: exitHot, fn: onExit },
              { id: 'RESET', sub: 'SW4', c1: 16, c2: 17, cap: '#ef4444', dark: '#b91c1c', active: resetHot, fn: onReset },
            ] as const
          ).map((btn) => {
            const x1 = colX(btn.c1);
            const x2 = colX(btn.c2);
            const mx = (x1 + x2) / 2;
            const my = (rowY(1, 'e') + rowY(1, 'f')) / 2;
            return (
              <g key={btn.id}>
                {/* 10kΩ pull-down on switched output col c2: row i -> bottom GND rail */}
                <BreadboardResistor board={1} col1={btn.c2} row1="i" col2={btn.c2} row2="bot-" ohms={10000} />

                <g
                  onClick={btn.fn}
                  style={{ cursor: 'pointer' }}
                  role="button"
                  tabIndex={0}
                  aria-label={`Press ${btn.id} tactile button on breadboard`}
                >
                  {/* 4 legs plugged directly into (c1,e), (c2,e), (c1,f), (c2,f) */}
                  <rect x={x1 - 2} y={rowY(1, 'e') - 2} width="4" height="6" fill="#94a3b8" stroke="#475569" strokeWidth="0.6" />
                  <rect x={x2 - 2} y={rowY(1, 'e') - 2} width="4" height="6" fill="#94a3b8" stroke="#475569" strokeWidth="0.6" />
                  <rect x={x1 - 2} y={rowY(1, 'f') - 4} width="4" height="6" fill="#94a3b8" stroke="#475569" strokeWidth="0.6" />
                  <rect x={x2 - 2} y={rowY(1, 'f') - 4} width="4" height="6" fill="#94a3b8" stroke="#475569" strokeWidth="0.6" />

                  {/* Tactile switch metallic body */}
                  <rect
                    x={x1 - 5}
                    y={my - 15}
                    width={x2 - x1 + 10}
                    height="30"
                    rx="3.5"
                    fill="#cbd5e1"
                    stroke={btn.active ? btn.cap : '#475569'}
                    strokeWidth={btn.active ? 2 : 1.2}
                  />
                  <circle cx={x1 - 1.5} cy={my - 11.5} r="1.5" fill="#334155" />
                  <circle cx={x2 + 1.5} cy={my - 11.5} r="1.5" fill="#334155" />
                  <circle cx={x1 - 1.5} cy={my + 11.5} r="1.5" fill="#334155" />
                  <circle cx={x2 + 1.5} cy={my + 11.5} r="1.5" fill="#334155" />
                  {/* Colored plunger cap */}
                  <circle cx={mx} cy={my} r={btn.active ? 9.2 : 10.2} fill={btn.cap} stroke={btn.dark} strokeWidth="1.4" />
                  <circle cx={mx - 2.6} cy={my - 2.6} r="2.6" fill="#ffffff" opacity="0.35" />

                  <text x={mx} y={rowY(1, 'c') + 2} textAnchor="middle" fill="#0f172a" fontSize="7.8" fontFamily="monospace" fontWeight="900">
                    {btn.id}
                  </text>
                  <text x={mx} y={rowY(1, 'g') + 11} textAnchor="middle" fill="#475569" fontSize="6.6" fontFamily="monospace" fontWeight="700">
                    {btn.sub}
                  </text>
                </g>
              </g>
            );
          })}

          {/* ===============================================================
           * BOARD 1, DIP ICS STRADDLING TRENCH 1 (100% GRID-LOCKED TO HOLES!)
           * ============================================================= */}
          {/* U1: 7408/32/04 ID Validator (DIP-14, cols 20..26) */}
          <DipIcOnGrid
            board={1}
            startCol={20}
            pinPairs={7}
            designator="U1"
            partNumber="7408/32/04"
            subtitle="ID VALIDATOR"
            statusLine={isValidId ? 'VALID = 1 (OK)' : 'VALID = 0 (ERR)'}
            accentColor={isValidId ? '#38bdf8' : '#f43f5e'}
            hot={idBusHot || !isValidId}
          />

          {/* U2: 2×7474 FSM Controller (DIP-14, cols 30..36) */}
          <DipIcOnGrid
            board={1}
            startCol={30}
            pinPairs={7}
            designator="U2"
            partNumber="2×7474"
            subtitle="FSM CONTROL"
            statusLine={`STATE: ${fsmState}`}
            accentColor={alertHot ? '#f43f5e' : isFull ? '#ef4444' : entryHot ? '#34d399' : exitHot ? '#fbbf24' : '#60a5fa'}
            hot={fsmState !== 'IDLE'}
          />

          {/* U3: 74192 Units BCD Counter (DIP-16, cols 40..47) */}
          <DipIcOnGrid
            board={1}
            startCol={40}
            pinPairs={8}
            designator="U3"
            partNumber="74192"
            subtitle="UNITS BCD CTR"
            statusLine={`Q3..0=${unitsBits.join('')} (${occUnits})`}
            accentColor="#22d3ee"
            hot={counterHot}
          />

          {/* U4: 74192 Tens BCD Counter (DIP-16, cols 51..58) */}
          <DipIcOnGrid
            board={1}
            startCol={51}
            pinPairs={8}
            designator="U4"
            partNumber="74192"
            subtitle="TENS BCD CTR"
            statusLine={`Q3..0=${tensBits.join('')} (${occTens})`}
            accentColor="#22d3ee"
            hot={counterHot}
          />

          {/* ===============================================================
           * BOARD 2: U5 (7485), U6 (7447), 7×330Ω RESISTOR BANK, 4×7-SEG,
           * 3×5mm LEDS (+ 3×330Ω RESISTORS) & 5V ACTIVE PIEZO BUZZER
           * ============================================================= */}
          {/* U5: 2×7485 Magnitude Comparator (DIP-16, cols 5..12) */}
          <DipIcOnGrid
            board={2}
            startCol={5}
            pinPairs={8}
            designator="U5"
            partNumber="2×7485"
            subtitle="CAP COMPARATOR"
            statusLine={compAeqB ? `A=B (${occupied}/${capacity}) FULL` : `A<B (${occupied}/${capacity}) OK`}
            accentColor={compAeqB ? '#f43f5e' : '#f59e0b'}
            hot={compHot}
          />

          {/* U6: 4×7447 BCD-to-7-Segment Decoders (DIP-16, cols 16..23) */}
          <DipIcOnGrid
            board={2}
            startCol={16}
            pinPairs={8}
            designator="U6"
            partNumber="4×7447"
            subtitle="7-SEG DECODER"
            statusLine={`OCC ${String(occupied).padStart(2, '0')} · AVL ${String(available).padStart(2, '0')}`}
            accentColor="#c084fc"
            hot={counterHot}
          />

          {/* 7× 330 Ω Segment Limiting Resistors (a..g) straddling Trench 2 on cols 25..31! */}
          <text
            x={colX(28)}
            y={rowY(2, 'a') - 4}
            textAnchor="middle"
            fill="#0f172a"
            fontSize="7.6"
            fontFamily="monospace"
            fontWeight="900"
          >
            7× 330Ω (a–g)
          </text>
          {(['a', 'b', 'c', 'd', 'e', 'f', 'g'] as const).map((seg, i) => {
            const c = 25 + i;
            return (
              <g key={`r330-${seg}`}>
                <BreadboardResistor board={2} col1={c} row1="e" col2={c} row2="f" ohms={330} />
                <text x={colX(c)} y={rowY(2, 'g') + 11} textAnchor="middle" fill="#6b21a8" fontSize="6.8" fontFamily="monospace" fontWeight="900">
                  {seg}
                </text>
              </g>
            );
          })}

          {/* 4× Common-Anode 5161BS Seven-Segment Displays (cols 34, 38, 42, 46) */}
          <text x={(colX(34) + colX(38)) / 2} y={rowY(2, 'a') - 3} textAnchor="middle" fill="#0f172a" fontSize="8.2" fontFamily="monospace" fontWeight="900">
            OCCUPIED (5161BS)
          </text>
          <SevenSegOnGrid
            board={2}
            centerCol={34}
            digit={occTens}
            color={isFull ? '#fb7185' : '#38bdf8'}
            glowFilter={isFull ? 'url(#bbGlowRed)' : 'url(#bbGlowCyan)'}
          />
          <SevenSegOnGrid
            board={2}
            centerCol={38}
            digit={occUnits}
            color={isFull ? '#fb7185' : '#38bdf8'}
            glowFilter={isFull ? 'url(#bbGlowRed)' : 'url(#bbGlowCyan)'}
          />

          <text x={(colX(42) + colX(46)) / 2} y={rowY(2, 'a') - 3} textAnchor="middle" fill="#0f172a" fontSize="8.2" fontFamily="monospace" fontWeight="900">
            AVAILABLE (5161BS)
          </text>
          <SevenSegOnGrid
            board={2}
            centerCol={42}
            digit={availTens}
            color={available === 0 ? '#f43f5e' : '#34d399'}
            glowFilter={available === 0 ? 'url(#bbGlowRed)' : 'url(#bbGlowGreen)'}
          />
          <SevenSegOnGrid
            board={2}
            centerCol={46}
            digit={availUnits}
            color={available === 0 ? '#f43f5e' : '#34d399'}
            glowFilter={available === 0 ? 'url(#bbGlowRed)' : 'url(#bbGlowGreen)'}
          />

          {/* 3× 5mm LEDs (each spans 2 distinct columns: Anode + / Cathode −) + 330 Ω Resistor across Trench 2 -> GND */}
          <LedOnGrid
            board={2}
            anodeCol={49}
            cathodeCol={50}
            label="ENTRY"
            sublabel={entryLedOn ? 'OK' : 'OFF'}
            on={entryLedOn}
            onColor="#22c55e"
            dimColor="#14532d"
          />
          <BreadboardResistor board={2} col1={50} row1="e" col2={50} row2="f" ohms={330} />

          <LedOnGrid
            board={2}
            anodeCol={52}
            cathodeCol={53}
            label="FULL"
            sublabel={isFull ? 'LOCK' : 'OPEN'}
            on={isFull}
            onColor="#ef4444"
            dimColor="#7f1d1d"
            pulse={isFull}
          />
          <BreadboardResistor board={2} col1={53} row1="e" col2={53} row2="f" ohms={330} />

          <LedOnGrid
            board={2}
            anodeCol={55}
            cathodeCol={56}
            label="ALERT"
            sublabel={alertHot ? 'ALARM' : 'OFF'}
            on={alertHot}
            onColor="#f59e0b"
            dimColor="#78350f"
            pulse={alertHot}
          />
          <BreadboardResistor board={2} col1={56} row1="e" col2={56} row2="f" ohms={330} />

          {/* 5V Active Piezo Buzzer — + Pin in (Board 2, col 58, row f), − Pin in (Board 2, col 59, row f) */}
          <g>
            {(() => {
              const [px, py] = hole(2, 58, 'f');
              const [nx, ny] = hole(2, 59, 'f');
              const bx = (px + nx) / 2;
              const by = rowY(2, 'd') + 12;
              return (
                <>
                  {/* Acoustic alarm waves */}
                  {alertHot && (
                    <g pointerEvents="none">
                      <circle cx={bx} cy={by} r="28" fill="none" stroke="#f43f5e" strokeWidth="2.8">
                        <animate attributeName="r" values="24;52" dur="0.55s" repeatCount="indefinite" />
                        <animate attributeName="opacity" values="0.92;0" dur="0.55s" repeatCount="indefinite" />
                      </circle>
                      <circle cx={bx} cy={by} r="28" fill="none" stroke="#fbbf24" strokeWidth="2.4">
                        <animate attributeName="r" values="24;48" dur="0.55s" begin="0.22s" repeatCount="indefinite" />
                        <animate attributeName="opacity" values="0.88;0" dur="0.55s" begin="0.22s" repeatCount="indefinite" />
                      </circle>
                    </g>
                  )}

                  {/* Buzzer leads plugged into (2,58,f) & (2,59,f) */}
                  <line x1={px} y1={by + 16} x2={px} y2={py} stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
                  <line x1={nx} y1={by + 16} x2={nx} y2={ny} stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
                  <circle cx={px} cy={py} r="2.6" fill="#334155" stroke="#f43f5e" strokeWidth="0.9" />
                  <circle cx={nx} cy={ny} r="2.6" fill="#334155" stroke="#60a5fa" strokeWidth="0.9" />
                  <text x={px} y={py + 12} textAnchor="middle" fill="#dc2626" fontSize="7.5" fontFamily="monospace" fontWeight="900">+</text>
                  <text x={nx} y={ny + 12} textAnchor="middle" fill="#2563eb" fontSize="8" fontFamily="monospace" fontWeight="900">−</text>

                  {/* Buzzer cylinder */}
                  <circle cx={bx + 2} cy={by + 3} r="24" fill="rgba(15,23,42,0.34)" />
                  <circle
                    cx={bx}
                    cy={by}
                    r="24"
                    fill="#111827"
                    stroke={alertHot ? '#f43f5e' : '#475569'}
                    strokeWidth={alertHot ? 2.8 : 1.6}
                  />
                  <circle cx={bx} cy={by} r="18" fill="#1e293b" stroke="#334155" strokeWidth="0.9" />
                  <circle cx={bx} cy={by} r="6.5" fill="#020617" stroke={alertHot ? '#fb7185' : '#64748b'} strokeWidth="1" />
                  <circle cx={bx} cy={by} r="3" fill={alertHot ? '#fbbf24' : '#94a3b8'} />
                  <text x={bx} y={by - 30} textAnchor="middle" fill={alertHot ? '#be123c' : '#0f172a'} fontSize="7.8" fontFamily="monospace" fontWeight="900">
                    {alertHot ? 'ALARM ON!' : '5V BUZZER'}
                  </text>
                </>
              );
            })()}
          </g>

          {/* ===============================================================
           * OVER-BOARD COLORED JUMPER WIRES (100% HOLE-TO-HOLE VERIFIED!)
           * Rendered last so every wire sits cleanly OVER the breadboard!
           * ============================================================= */}
          <g>
            {/* 1. BENCH POWER SUPPLY & DUAL-BOARD RAIL STRAPS (+5V Red / GND Blue) */}
            <JumperWire points={[[32, 130], [32, rowY(1, 'top+')], hole(1, 1, 'top+')]} color="#ef4444" width={3} />
            <JumperWire points={[[32, 174], [40, 174], [40, rowY(1, 'top-')], hole(1, 1, 'top-')]} color="#2563eb" width={3} />
            {/* Board 1 top-to-bottom rail jumpers */}
            <JumperWire points={[hole(1, 2, 'top+'), hole(1, 2, 'bot+')]} color="#ef4444" width={2.4} />
            <JumperWire points={[hole(1, 3, 'top-'), hole(1, 3, 'bot-')]} color="#2563eb" width={2.4} />
            {/* Inter-board Board 1 -> Board 2 power bridge */}
            <JumperWire points={[hole(1, 1, 'bot+'), [colX(1), 308], hole(2, 1, 'top+')]} color="#ef4444" width={3} />
            <JumperWire points={[hole(1, 2, 'bot-'), [colX(2), 314], hole(2, 2, 'top-')]} color="#2563eb" width={3} />
            {/* Board 2 top-to-bottom rail jumpers */}
            <JumperWire points={[hole(2, 2, 'top+'), hole(2, 2, 'bot+')]} color="#ef4444" width={2.4} />
            <JumperWire points={[hole(2, 3, 'top-'), hole(2, 3, 'bot-')]} color="#2563eb" width={2.4} />

            {/* 2. ALL +5V SUPPLY & GND RAIL TIES FOR SWITCHES, ICS, DISPLAYS, LEDS & BUZZER */}
            {/* SW1 DIP-4: ALL 4 switches tied to +5V top rail */}
            {[5, 6, 7, 8].map((c) => (
              <JumperWire key={`sw1-vcc-${c}`} points={[hole(1, c, 'top+'), hole(1, c, 'd')]} color="#ef4444" width={2} />
            ))}
            {/* SW2, SW3, SW4 tactile buttons: left input legs (cols 10, 13, 16) tied to +5V */}
            {[10, 13, 16].map((c) => (
              <JumperWire key={`btn-vcc-${c}`} points={[hole(1, c, 'top+'), hole(1, c, 'd')]} color="#ef4444" width={2} />
            ))}
            {/* Board 1 IC Power & Control Ties (Vcc & GND & active-low PRĒ / PL̄) */}
            <JumperWire points={[hole(1, 20, 'top+'), hole(1, 20, 'd')]} color="#ef4444" width={2.2} /> {/* U1 P14 Vcc */}
            <JumperWire points={[hole(1, 26, 'j'), hole(1, 26, 'bot-')]} color="#2563eb" width={2.2} /> {/* U1 P7 GND */}
            <JumperWire points={[hole(1, 30, 'top+'), hole(1, 30, 'd')]} color="#ef4444" width={2.2} /> {/* U2 P14 Vcc */}
            <JumperWire points={[hole(1, 34, 'top+'), hole(1, 34, 'd')]} color="#ef4444" width={1.9} /> {/* U2 P10 PRĒ -> +5V */}
            <JumperWire points={[hole(1, 33, 'j'), hole(1, 33, 'bot+')]} color="#ef4444" width={1.9} /> {/* U2 P4 PRĒ -> +5V */}
            <JumperWire points={[hole(1, 36, 'j'), hole(1, 36, 'bot-')]} color="#2563eb" width={2.2} /> {/* U2 P7 GND */}
            <JumperWire points={[hole(1, 40, 'top+'), hole(1, 40, 'd')]} color="#ef4444" width={2.2} /> {/* U3 P16 Vcc */}
            <JumperWire points={[hole(1, 45, 'top+'), hole(1, 45, 'd')]} color="#ef4444" width={1.9} /> {/* U3 P11 PL̄ -> +5V */}
            <JumperWire points={[hole(1, 47, 'j'), hole(1, 47, 'bot-')]} color="#2563eb" width={2.2} /> {/* U3 P8 GND */}
            <JumperWire points={[hole(1, 51, 'top+'), hole(1, 51, 'd')]} color="#ef4444" width={2.2} /> {/* U4 P16 Vcc */}
            <JumperWire points={[hole(1, 56, 'top+'), hole(1, 56, 'd')]} color="#ef4444" width={1.9} /> {/* U4 P11 PL̄ -> +5V */}
            <JumperWire points={[hole(1, 58, 'j'), hole(1, 58, 'bot-')]} color="#2563eb" width={2.2} /> {/* U4 P8 GND */}

            {/* Board 2 IC Power, Control Ties, 7-Seg Common Anodes, LED & Buzzer GND Returns */}
            <JumperWire points={[hole(2, 5, 'top+'), hole(2, 5, 'd')]} color="#ef4444" width={2.2} /> {/* U5 P16 Vcc */}
            <JumperWire points={[hole(2, 7, 'j'), hole(2, 7, 'bot+')]} color="#ef4444" width={1.9} /> {/* U5 P3 IA=B -> +5V */}
            <JumperWire points={[hole(2, 12, 'j'), hole(2, 12, 'bot-')]} color="#2563eb" width={2.2} /> {/* U5 P8 GND */}
            <JumperWire points={[hole(2, 16, 'top+'), hole(2, 16, 'd')]} color="#ef4444" width={2.2} /> {/* U6 P16 Vcc */}
            <JumperWire points={[hole(2, 18, 'j'), hole(2, 18, 'bot+')]} color="#ef4444" width={1.9} /> {/* U6 P3 LT̄ -> +5V */}
            <JumperWire points={[hole(2, 19, 'j'), hole(2, 19, 'bot+')]} color="#ef4444" width={1.9} /> {/* U6 P4 BĪ -> +5V */}
            <JumperWire points={[hole(2, 23, 'j'), hole(2, 23, 'bot-')]} color="#2563eb" width={2.2} /> {/* U6 P8 GND */}
            {/* 4× 5161BS Common-Anode center pins tied to +5V */}
            {[34, 38, 42, 46].map((c) => (
              <JumperWire key={`ca-${c}`} points={[hole(2, c, 'top+'), hole(2, c, 'b')]} color="#ef4444" width={2.1} />
            ))}
            {/* LED Cathode Resistors (row j) & Buzzer (−) -> GND rail */}
            {[50, 53, 56, 59].map((c) => (
              <JumperWire key={`out-gnd-${c}`} points={[hole(2, c, 'j'), hole(2, c, 'bot-')]} color="#2563eb" width={2.2} />
            ))}

            {/* 3. SIGNAL BUS A: 4-Bit ID DIP Switches (SW1 B3..B0) -> U1 (7408/32/04 Pins 1,2,4,5) */}
            <JumperWire
              points={[hole(1, 5, 'g'), [colX(5), rowY(1, 'h') + 11], [colX(20), rowY(1, 'h') + 11], hole(1, 20, 'h')]}
              color={idBits[0] ? '#06b6d4' : '#0e7490'}
              hot={idBusHot}
              hotColor="#22d3ee"
              width={2.3}
            />
            <JumperWire
              points={[hole(1, 6, 'g'), [colX(6), rowY(1, 'h') + 5], [colX(21), rowY(1, 'h') + 5], hole(1, 21, 'h')]}
              color={idBits[1] ? '#06b6d4' : '#0e7490'}
              hot={idBusHot}
              hotColor="#22d3ee"
              width={2.3}
            />
            <JumperWire
              points={[hole(1, 7, 'g'), [colX(7), rowY(1, 'g') + 10], [colX(23), rowY(1, 'g') + 10], hole(1, 23, 'g')]}
              color={idBits[2] ? '#06b6d4' : '#0e7490'}
              hot={idBusHot}
              hotColor="#22d3ee"
              width={2.3}
            />
            <JumperWire
              points={[hole(1, 8, 'g'), [colX(8), rowY(1, 'g') + 4], [colX(24), rowY(1, 'g') + 4], hole(1, 24, 'g')]}
              color={idBits[3] ? '#06b6d4' : '#0e7490'}
              hot={idBusHot}
              hotColor="#22d3ee"
              width={2.3}
            />

            {/* 4. SIGNAL BUS B: ENTRY / EXIT / RESET Tactile Buttons -> U2 (7474) & U3/U4 MR */}
            {/* SW2 ENTRY (col 11, g) -> U2 Pin 3 CLK_EN (col 32, h) */}
            <JumperWire
              points={[hole(1, 11, 'g'), [colX(11), rowY(1, 'j') - 4], [colX(32), rowY(1, 'j') - 4], hole(1, 32, 'h')]}
              color="#10b981"
              hot={entryHot}
              hotColor="#34d399"
              width={2.7}
            />
            {/* SW3 EXIT (col 14, g) -> routed cleanly up via col 14/15 gap to U2 Pin 11 CLK_EX (col 33, c) */}
            <JumperWire
              points={[hole(1, 14, 'g'), [colX(14) + 11, rowY(1, 'g')], [colX(14) + 11, rowY(1, 'b')], [colX(33), rowY(1, 'b')], hole(1, 33, 'c')]}
              color="#f59e0b"
              hot={exitHot}
              hotColor="#fbbf24"
              width={2.7}
            />
            {/* SW4 RESET (col 17, g) -> U2 P13 CLR̄ (col 31, a) -> U3 P14 MR (col 42, a) -> U4 P14 MR (col 53, a) */}
            <JumperWire
              points={[hole(1, 17, 'g'), [colX(18), rowY(1, 'g')], [colX(18), rowY(1, 'a')], hole(1, 31, 'a')]}
              color="#94a3b8"
              hot={resetHot}
              hotColor="#f8fafc"
              width={2.2}
            />
            <JumperWire
              points={[hole(1, 31, 'b'), [colX(31), rowY(1, 'a') - 6], [colX(42), rowY(1, 'a') - 6], hole(1, 42, 'a')]}
              color="#94a3b8"
              hot={resetHot}
              hotColor="#f8fafc"
              width={2.1}
            />
            <JumperWire
              points={[hole(1, 42, 'b'), [colX(42), rowY(1, 'a') - 6], [colX(53), rowY(1, 'a') - 6], hole(1, 53, 'a')]}
              color="#94a3b8"
              hot={resetHot}
              hotColor="#f8fafc"
              width={2.1}
            />

            {/* 5. SIGNAL BUS C: U1 Pin 3 (ID_VALID, col 22) -> U2 Pin 2 (D0, col 31) */}
            <JumperWire
              points={[hole(1, 22, 'g'), [colX(22), rowY(1, 'i')], [colX(31), rowY(1, 'i')], hole(1, 31, 'g')]}
              color={isValidId ? '#38bdf8' : '#e11d48'}
              hot={idBusHot || alertHot}
              hotColor={isValidId ? '#38bdf8' : '#fb7185'}
              width={2.8}
            />

            {/* 6. SIGNAL BUS D: U2 FSM -> U3 74192 Units (UP P5 & DN P4) -> U4 74192 Tens (TCU/TCD Cascade) */}
            {/* U2 P5 UP_EN (col 34, g) -> U3 P5 UP (col 44, g) */}
            <JumperWire
              points={[hole(1, 34, 'g'), [colX(34), rowY(1, 'h') + 5], [colX(44), rowY(1, 'h') + 5], hole(1, 44, 'g')]}
              color="#10b981"
              hot={activeWireFlow === 'entry'}
              hotColor="#34d399"
              width={2.7}
            />
            {/* U2 P9 DN_EN (col 35, c) -> U3 P4 DN (col 43, g) */}
            <JumperWire
              points={[hole(1, 35, 'c'), [colX(38), rowY(1, 'c')], [colX(38), rowY(1, 'g')], hole(1, 43, 'g')]}
              color="#f59e0b"
              hot={activeWireFlow === 'exit'}
              hotColor="#fbbf24"
              width={2.7}
            />
            {/* U3 P12 TCU (col 44, c) -> U4 P5 UP (col 55, g) */}
            <JumperWire
              points={[hole(1, 44, 'c'), [colX(49), rowY(1, 'c')], [colX(49), rowY(1, 'g')], hole(1, 55, 'g')]}
              color="#06b6d4"
              hot={counterHot}
              hotColor="#22d3ee"
              width={2.6}
            />
            {/* U3 P13 TCD (col 43, b) -> U4 P4 DN (col 54, h) */}
            <JumperWire
              points={[hole(1, 43, 'b'), [colX(48) + 8, rowY(1, 'b')], [colX(48) + 8, rowY(1, 'h')], hole(1, 54, 'h')]}
              color="#0284c7"
              hot={counterHot}
              hotColor="#38bdf8"
              width={2.4}
            />

            {/* 7. SIGNAL BUS E: 74192 BCD Outputs (Q0..Q3) -> Board 2 U5 (7485 Comp) & U6 (7447 Decoder) */}
            {/* U3 Units Q0, Q1 (cols 42, 41, row i) -> U5 7485 A0, A1 (cols 11, 9, row c) */}
            <JumperWire
              points={[hole(1, 42, 'i'), [colX(42), 302], [colX(11), 302], hole(2, 11, 'c')]}
              color="#0284c7"
              hot={counterHot || compHot}
              hotColor="#38bdf8"
              width={2.6}
            />
            <JumperWire
              points={[hole(1, 41, 'i'), [colX(41), 308], [colX(9), 308], hole(2, 9, 'c')]}
              color="#0ea5e9"
              hot={counterHot || compHot}
              hotColor="#7dd3fc"
              width={2.4}
            />
            {/* U4 Tens Q0..Q3 (cols 53, 52, row i) -> U6 7447 A, B inputs (cols 22, 16, row h) via clean inter-board channel */}
            <JumperWire
              points={[hole(1, 53, 'i'), [colX(53), 314], [colX(22) + 10, 314], [colX(22) + 10, rowY(2, 'h')], hole(2, 22, 'h')]}
              color="#9333ea"
              hot={counterHot}
              hotColor="#c084fc"
              width={2.6}
            />
            <JumperWire
              points={[hole(1, 52, 'i'), [colX(52), 320], [colX(15), 320], [colX(15), rowY(2, 'h')], hole(2, 16, 'h')]}
              color="#a855f7"
              hot={counterHot}
              hotColor="#d8b4fe"
              width={2.4}
            />

            {/* 8. SIGNAL BUS F: U5 7485 Pin 6 (A=B FULL, col 10) -> U2 Pin 12 (FULL_FB) & Red FULL LED Anode (col 52) */}
            <JumperWire
              points={[hole(2, 10, 'g'), [colX(10), rowY(2, 'i')], [colX(4), rowY(2, 'i')], [colX(4), 296], [colX(32), 296], [colX(32), rowY(1, 'c')], hole(1, 32, 'c')]}
              color={isFull ? '#ef4444' : '#d97706'}
              hot={isFull}
              hotColor="#fb7185"
              width={2.7}
            />
            <JumperWire
              points={[hole(2, 10, 'h'), [colX(10), rowY(2, 'j') + 7], [colX(52) - 8, rowY(2, 'j') + 7], [colX(52) - 8, rowY(2, 'b')], [colX(52), rowY(2, 'b')], hole(2, 52, 'c')]}
              color={isFull ? '#ef4444' : '#7f1d1d'}
              hot={isFull}
              hotColor="#f87171"
              width={2.6}
            />

            {/* 9. SIGNAL BUS G: U6 7447 Segment Outputs (a..g: cols 19..23, 17, 18) -> 7× 330Ω Resistors (cols 25..31) -> 7-Seg Displays */}
            {/* U6 P13 (a, col 19) -> R_a (col 25) */}
            <JumperWire points={[hole(2, 19, 'c'), [colX(19), rowY(2, 'a') - 2], [colX(25), rowY(2, 'a') - 2], hole(2, 25, 'c')]} color="#a855f7" hot={counterHot} hotColor="#d8b4fe" width={2.1} />
            {/* U6 P12 (b, col 20) -> R_b (col 26) */}
            <JumperWire points={[hole(2, 20, 'c'), [colX(20), rowY(2, 'a') + 4], [colX(26), rowY(2, 'a') + 4], hole(2, 26, 'c')]} color="#a855f7" hot={counterHot} hotColor="#d8b4fe" width={2.1} />
            {/* U6 P11 (c, col 21) -> R_c (col 27) */}
            <JumperWire points={[hole(2, 21, 'c'), [colX(21), rowY(2, 'b') - 3], [colX(27), rowY(2, 'b') - 3], hole(2, 27, 'c')]} color="#a855f7" hot={counterHot} hotColor="#d8b4fe" width={2.1} />
            {/* U6 P10 (d, col 22) -> R_d (col 28) */}
            <JumperWire points={[hole(2, 22, 'c'), [colX(22), rowY(2, 'b') + 3], [colX(28), rowY(2, 'b') + 3], hole(2, 28, 'c')]} color="#a855f7" hot={counterHot} hotColor="#d8b4fe" width={2.1} />
            {/* U6 P9 (e, col 23) -> R_e (col 29) */}
            <JumperWire points={[hole(2, 23, 'd'), [colX(23), rowY(2, 'c') - 2], [colX(29), rowY(2, 'c') - 2], hole(2, 29, 'c')]} color="#a855f7" hot={counterHot} hotColor="#d8b4fe" width={2.1} />
            {/* U6 P15 (f, col 17) -> R_f (col 30) */}
            <JumperWire points={[hole(2, 17, 'b'), [colX(17), rowY(2, 'a') - 8], [colX(30), rowY(2, 'a') - 8], hole(2, 30, 'c')]} color="#c084fc" hot={counterHot} hotColor="#e9d5ff" width={2} />
            {/* U6 P14 (g, col 18) -> R_g (col 31) */}
            <JumperWire points={[hole(2, 18, 'b'), [colX(18), rowY(2, 'a') - 13], [colX(31), rowY(2, 'a') - 13], hole(2, 31, 'c')]} color="#c084fc" hot={counterHot} hotColor="#e9d5ff" width={2} />

            {/* 330 Ω Resistor Bank outputs (row h/i) -> 5161BS Occupied & Available Display cathode pins (row i/j) */}
            <JumperWire
              points={[hole(2, 25, 'h'), [colX(25), rowY(2, 'i')], [colX(33), rowY(2, 'i')], hole(2, 33, 'i')]}
              color="#38bdf8"
              hot={counterHot}
              hotColor="#7dd3fc"
              width={2.3}
            />
            <JumperWire
              points={[hole(2, 27, 'h'), [colX(27), rowY(2, 'i') + 6], [colX(37), rowY(2, 'i') + 6], hole(2, 37, 'i')]}
              color="#38bdf8"
              hot={counterHot}
              hotColor="#7dd3fc"
              width={2.3}
            />
            <JumperWire
              points={[hole(2, 29, 'h'), [colX(29), rowY(2, 'j') - 2], [colX(41), rowY(2, 'j') - 2], hole(2, 41, 'i')]}
              color="#10b981"
              hot={counterHot}
              hotColor="#34d399"
              width={2.3}
            />
            <JumperWire
              points={[hole(2, 31, 'h'), [colX(31), rowY(2, 'j') + 4], [colX(45), rowY(2, 'j') + 4], hole(2, 45, 'i')]}
              color="#10b981"
              hot={counterHot}
              hotColor="#34d399"
              width={2.3}
            />

            {/* 10. SIGNAL BUS H: U2 FSM -> Green ENTRY LED (col 49), Amber ALERT LED (col 55) & 5V Piezo Buzzer (+ col 58) */}
            {/* U2 P6 ENTRY_LED (col 35, g) -> Green ENTRY LED Anode (Board 2, col 49, c) */}
            <JumperWire
              points={[hole(1, 35, 'g'), [colX(35), 299], [colX(49), 299], hole(2, 49, 'c')]}
              color={entryLedOn ? '#22c55e' : '#166534'}
              hot={entryLedOn}
              hotColor="#4ade80"
              width={2.6}
            />
            {/* U2 P8 ALERT_OUT (col 36, c) -> Amber ALERT LED Anode (Board 2, col 55, c) */}
            <JumperWire
              points={[hole(1, 36, 'c'), [colX(37), rowY(1, 'c')], [colX(37), 305], [colX(55), 305], hole(2, 55, 'c')]}
              color={alertHot ? '#f59e0b' : '#92400e'}
              hot={alertHot}
              hotColor="#fbbf24"
              width={2.9}
              pulseDur="0.36s"
            />
            {/* Branch from ALERT LED Anode (Board 2, col 55, b) -> 5V Active Piezo Buzzer + Pin (Board 2, col 58, h) */}
            <JumperWire
              points={[hole(2, 55, 'b'), [colX(57), rowY(2, 'b')], [colX(57), rowY(2, 'h')], hole(2, 58, 'h')]}
              color={alertHot ? '#f43f5e' : '#881337'}
              hot={alertHot}
              hotColor="#fb7185"
              width={3}
              pulseDur="0.34s"
            />
          </g>

          {/* Bottom Compact Wire Legend Strip */}
          <g transform="translate(26, 624)" fontFamily="monospace" fontSize="10" fontWeight="700">
            <rect x="0" y="-12" width="1388" height="28" rx="6" fill="#091224" stroke="#1e293b" strokeWidth="1" />
            <circle cx="24" cy="2" r="4" fill="#ef4444" />
            <text x="34" y="5" fill="#cbd5e1">+5V Rail</text>
            <circle cx="116" cy="2" r="4" fill="#2563eb" />
            <text x="126" y="5" fill="#cbd5e1">GND Rail</text>
            <circle cx="206" cy="2" r="4" fill="#06b6d4" />
            <text x="216" y="5" fill="#cbd5e1">4-Bit ID &amp; BCD Bus</text>
            <circle cx="366" cy="2" r="4" fill="#10b981" />
            <text x="376" y="5" fill="#cbd5e1">Entry / UP Clock</text>
            <circle cx="508" cy="2" r="4" fill="#f59e0b" />
            <text x="518" y="5" fill="#cbd5e1">Exit / DN Clock &amp; Comp</text>
            <circle cx="688" cy="2" r="4" fill="#a855f7" />
            <text x="698" y="5" fill="#cbd5e1">7447 Segment Drive</text>
            <circle cx="848" cy="2" r="4" fill="#f43f5e" />
            <text x="858" y="5" fill="#cbd5e1">FULL Lock &amp; Piezo Alert</text>
            <text x="1374" y="5" textAnchor="end" fill="#67e8f9">
              OCC {String(occupied).padStart(2, '0')}/{String(capacity).padStart(2, '0')} · AVAIL {String(available).padStart(2, '0')}
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
};
