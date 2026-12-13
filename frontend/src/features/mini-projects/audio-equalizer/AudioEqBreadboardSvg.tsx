import React, { useMemo, useState } from 'react';
import { getResistorColorCode } from '../../../utils/resistorColorCode';
import {
  ADDER_TO_MUX_ADDRESS_LINKS,
  CD4008B_WIRING_SPEC,
  CD4067B_WIRING_SPEC,
  EqCircuitParams,
  LADDER_SERIES_OHMS,
  SolvedEqualizerState,
  to4BitBinary,
} from './audioEqEngine';

export type EqSelectedPartId =
  | 'power-rails'
  | 'input-q1'
  | 'bass-filter'
  | 'mid-filter'
  | 'treble-filter'
  | 'qa-ladder'
  | 'cmos-digital'
  | 'qb-buffer'
  | 'qsum-amp'
  | 'qout-speaker';

export type EqBandKey = 'bass' | 'mid' | 'treble';

interface AudioEqBreadboardSvgProps {
  params: EqCircuitParams;
  solved: SolvedEqualizerState;
  activeBand: EqBandKey;
  onSelectBand: (band: EqBandKey) => void;
  selectedPart: EqSelectedPartId;
  onSelectPart: (part: EqSelectedPartId) => void;
  onChangeParams: (updater: (prev: EqCircuitParams) => EqCircuitParams) => void;
  isPlaying: boolean;
  speakerExcursion: number;
  bassPulse: number;
}

function fmtR(ohms: number): string {
  if (ohms >= 1000) {
    const k = ohms / 1000;
    return `${Number.isInteger(k) ? k : k.toFixed(2).replace(/\.?0+$/, '')}k`;
  }
  return `${Math.round(ohms)}Ω`;
}

function fmtHz(hz: number): string {
  if (hz >= 1000) return `${(hz / 1000).toFixed(2)} kHz`;
  return `${Math.round(hz)} Hz`;
}

/* ============================================================================
 * EXACT VERIFIED PINOUT ARRAYS FOR DIP PACKAGES
 * ========================================================================== */

const CD4008B_BOTTOM_PINS = [
  { p: 1, n: 'A4' },
  { p: 2, n: 'B3' },
  { p: 3, n: 'A3' },
  { p: 4, n: 'B2' },
  { p: 5, n: 'A2' },
  { p: 6, n: 'B1' },
  { p: 7, n: 'A1' },
  { p: 8, n: 'VSS' },
] as const;

const CD4008B_TOP_PINS = [
  { p: 16, n: 'VDD' },
  { p: 15, n: 'B4' },
  { p: 14, n: 'CO' },
  { p: 13, n: 'S4' },
  { p: 12, n: 'S3' },
  { p: 11, n: 'S2' },
  { p: 10, n: 'S1' },
  { p: 9, n: 'CI' },
] as const;

// EXACT CD4067B PINOUT:
// Bottom (1..12): COM=1, I7=2, I6=3, I5=4, I4=5, I3=6, I2=7, I1=8, I0=9, A=10, B=11, VSS=12
// Top (24..13):   VDD=24, I8=23, I9=22, I10=21, I11=20, I12=19, I13=18, I14=17, I15=16, INH=15, C=14, D=13
const CD4067B_BOTTOM_PINS = [
  { p: 1, n: 'COM' },
  { p: 2, n: 'I7' },
  { p: 3, n: 'I6' },
  { p: 4, n: 'I5' },
  { p: 5, n: 'I4' },
  { p: 6, n: 'I3' },
  { p: 7, n: 'I2' },
  { p: 8, n: 'I1' },
  { p: 9, n: 'I0' },
  { p: 10, n: 'A' },
  { p: 11, n: 'B' },
  { p: 12, n: 'VSS' },
] as const;

const CD4067B_TOP_PINS = [
  { p: 24, n: 'VDD' },
  { p: 23, n: 'I8' },
  { p: 22, n: 'I9' },
  { p: 21, n: 'I10' },
  { p: 20, n: 'I11' },
  { p: 19, n: 'I12' },
  { p: 18, n: 'I13' },
  { p: 17, n: 'I14' },
  { p: 16, n: 'I15' },
  { p: 15, n: 'INH' },
  { p: 14, n: 'C' },
  { p: 13, n: 'D' },
] as const;

const LM386_BOTTOM_PINS = [
  { p: 1, n: 'G1' },
  { p: 2, n: '-IN' },
  { p: 3, n: '+IN' },
  { p: 4, n: 'GND' },
] as const;

const LM386_TOP_PINS = [
  { p: 8, n: 'G8' },
  { p: 7, n: 'BYP' },
  { p: 6, n: 'VS' },
  { p: 5, n: 'OUT' },
] as const;

/* ============================================================================
 * REUSABLE SCHEMATIC / BREADBOARD SYMBOLS (RESISTOR, CAPACITOR, BJT, GND, NET WIRE)
 * ========================================================================== */

/** Axial resistor symbol with real IEC 4-band color code */
const AxialResistor: React.FC<{
  x: number;
  y: number;
  ohms: number;
  vertical?: boolean;
  scale?: number;
  label?: string;
  labelDx?: number;
  labelDy?: number;
  highlight?: boolean;
  onClick?: (e: React.MouseEvent) => void;
}> = ({
  x,
  y,
  ohms,
  vertical = false,
  scale = 1,
  label,
  labelDx = 0,
  labelDy = -10,
  highlight = false,
  onClick,
}) => {
  const { bands } = getResistorColorCode(ohms);
  return (
    <g transform={`translate(${x}, ${y})`} onClick={onClick} className={onClick ? 'cursor-pointer' : undefined}>
      <g transform={`${vertical ? 'rotate(90)' : ''} scale(${scale})`}>
        <line x1="-20" y1="0" x2="-11" y2="0" stroke={highlight ? '#facc15' : '#94a3b8'} strokeWidth="2.1" strokeLinecap="round" />
        <line x1="11" y1="0" x2="20" y2="0" stroke={highlight ? '#facc15' : '#94a3b8'} strokeWidth="2.1" strokeLinecap="round" />
        <rect
          x="-11"
          y="-4.6"
          width="22"
          height="9.2"
          rx="3.4"
          fill="#e7c792"
          stroke={highlight ? '#f59e0b' : '#7c5d32'}
          strokeWidth={highlight ? 1.6 : 0.95}
        />
        <rect x="-8.6" y="-4.4" width="2.3" height="8.8" fill={bands[0].hex} />
        <rect x="-4.5" y="-4.4" width="2.3" height="8.8" fill={bands[1].hex} />
        <rect x="-0.4" y="-4.4" width="2.3" height="8.8" fill={bands[2].hex} />
        <rect x="6.0" y="-4.4" width="2.3" height="8.8" fill={bands[3].hex} />
      </g>
      {label && (
        <text
          x={labelDx}
          y={labelDy}
          textAnchor="middle"
          fill={highlight ? '#b45309' : '#0f172a'}
          fontSize="8.2"
          fontFamily="monospace"
          fontWeight="800"
        >
          {label}
        </text>
      )}
    </g>
  );
};

/** Real Schematic Capacitor Symbol (parallel plates for film/ceramic nF; curved plate + '+' sign for polarized µF) */
const CapacitorSymbol: React.FC<{
  x: number;
  y: number;
  valueLabel: string;
  vertical?: boolean;
  polarized?: boolean;
  /** Flip polarity sign to right/bottom side when true (default + is on left/top) */
  flipPolarity?: boolean;
  labelDx?: number;
  labelDy?: number;
  highlight?: boolean;
  onClick?: (e: React.MouseEvent) => void;
}> = ({
  x,
  y,
  valueLabel,
  vertical = false,
  polarized = false,
  flipPolarity = false,
  labelDx = 0,
  labelDy = -13,
  highlight = false,
  onClick,
}) => {
  const plateColor = highlight ? '#f59e0b' : polarized ? '#1d4ed8' : '#c2410c';
  const leadColor = highlight ? '#facc15' : '#475569';

  return (
    <g transform={`translate(${x}, ${y})`} onClick={onClick} className={onClick ? 'cursor-pointer' : undefined}>
      {/* Hitbox */}
      <rect x="-18" y="-14" width="36" height="28" fill="transparent" />
      <g transform={`${vertical ? 'rotate(90)' : ''} ${flipPolarity ? 'rotate(180)' : ''}`}>
        {/* Left lead & plate */}
        <line x1="-18" y1="0" x2="-3.5" y2="0" stroke={leadColor} strokeWidth="2.1" strokeLinecap="round" />
        <line x1="-3.5" y1="-9.5" x2="-3.5" y2="9.5" stroke={plateColor} strokeWidth="2.6" strokeLinecap="round" />
        {/* Right plate (curved if polarized electrolytic, straight parallel plate if non-polarized) */}
        {polarized ? (
          <path d="M 4.2,-9.5 Q 1.2,0 4.2,9.5" fill="none" stroke={plateColor} strokeWidth="2.6" strokeLinecap="round" />
        ) : (
          <line x1="3.5" y1="-9.5" x2="3.5" y2="9.5" stroke={plateColor} strokeWidth="2.6" strokeLinecap="round" />
        )}
        <line x1="3.8" y1="0" x2="18" y2="0" stroke={leadColor} strokeWidth="2.1" strokeLinecap="round" />
        {/* Polarity '+' mark toward left/top plate */}
        {polarized && (
          <text x="-10" y="-7.5" textAnchor="middle" fill="#dc2626" fontSize="9.5" fontFamily="monospace" fontWeight="900">
            +
          </text>
        )}
      </g>
      <text
        x={labelDx}
        y={labelDy}
        textAnchor="middle"
        fill={highlight ? '#b45309' : polarized ? '#1e3a8a' : '#9a3412'}
        fontSize="8.2"
        fontFamily="monospace"
        fontWeight="800"
      >
        {valueLabel}
      </text>
    </g>
  );
};

/** Standard 3-bar Ground Symbol */
const GroundSymbol: React.FC<{ x: number; y: number; highlight?: boolean; onClick?: (e: React.MouseEvent) => void }> = ({
  x,
  y,
  highlight = false,
  onClick,
}) => (
  <g transform={`translate(${x}, ${y})`} onClick={onClick} className={onClick ? 'cursor-pointer' : undefined}>
    <line x1="0" y1="0" x2="0" y2="6" stroke={highlight ? '#38bdf8' : '#2563eb'} strokeWidth="2" />
    <line x1="-8" y1="6" x2="8" y2="6" stroke={highlight ? '#38bdf8' : '#2563eb'} strokeWidth="2.2" />
    <line x1="-5" y1="10" x2="5" y2="10" stroke={highlight ? '#38bdf8' : '#2563eb'} strokeWidth="1.9" />
    <line x1="-2.2" y1="14" x2="2.2" y2="14" stroke={highlight ? '#38bdf8' : '#2563eb'} strokeWidth="1.7" />
  </g>
);

/** Vref node marker */
const VrefMarker: React.FC<{ x: number; y: number; highlight?: boolean; onClick?: (e: React.MouseEvent) => void }> = ({
  x,
  y,
  highlight = false,
  onClick,
}) => (
  <g transform={`translate(${x}, ${y})`} onClick={onClick} className={onClick ? 'cursor-pointer' : undefined}>
    <circle cx="0" cy="0" r={highlight ? 4.5 : 3.4} fill={highlight ? '#c084fc' : '#7c3aed'} stroke="#ffffff" strokeWidth="1" />
    <text x="0" y="13" textAnchor="middle" fill="#6d28d9" fontSize="7.4" fontFamily="monospace" fontWeight="900">
      Vref
    </text>
  </g>
);

/** Compact TO-92 2N3904 NPN Transistor (Base left, Collector top, Emitter bottom) */
const BjtSymbol: React.FC<{
  x: number;
  y: number;
  name: string;
  active?: boolean;
  highlight?: boolean;
  onClick?: (e: React.MouseEvent) => void;
}> = ({ x, y, name, active = true, highlight = false, onClick }) => (
  <g transform={`translate(${x}, ${y})`} onClick={onClick} className={onClick ? 'cursor-pointer' : undefined}>
    {/* Leads: Base left (-16, 0), Collector top (8, -16), Emitter bottom (8, +16) */}
    <line x1="-16" y1="0" x2="-6" y2="0" stroke="#475569" strokeWidth="2.1" />
    <line x1="8" y1="-16" x2="8" y2="-7" stroke="#475569" strokeWidth="2.1" />
    <line x1="8" y1="7" x2="8" y2="16" stroke="#475569" strokeWidth="2.1" />
    <circle
      cx="2"
      cy="0"
      r="13.5"
      fill="#0f172a"
      stroke={highlight ? '#facc15' : active ? '#10b981' : '#64748b'}
      strokeWidth={highlight ? 2.2 : 1.5}
    />
    {/* NPN schematic interior */}
    <line x1="-5" y1="-6.5" x2="-5" y2="6.5" stroke="#e2e8f0" strokeWidth="2" />
    <line x1="-5" y1="-2.5" x2="8" y2="-8" stroke="#e2e8f0" strokeWidth="1.6" />
    <line x1="-5" y1="2.5" x2="8" y2="8" stroke="#e2e8f0" strokeWidth="1.6" />
    {/* Emitter arrow */}
    <polygon points="8,8 2,7.5 4.8,3.2" fill="#34d399" />
    <text x="19" y="-4" fill="#0f172a" fontSize="8.2" fontFamily="monospace" fontWeight="900">
      {name}
    </text>
    <text x="19" y="5" fill="#475569" fontSize="6.7" fontFamily="monospace" fontWeight="700">
      2N3904
    </text>
  </g>
);

export const AudioEqBreadboardSvg: React.FC<AudioEqBreadboardSvgProps> = ({
  params,
  solved,
  activeBand,
  onSelectBand,
  selectedPart,
  onSelectPart,
  onChangeParams,
  isPlaying,
  speakerExcursion,
  bassPulse,
}) => {
  const [selectedNetId, setSelectedNetId] = useState<string | null>(null);
  const [zoomPct, setZoomPct] = useState<100 | 125 | 150>(100);

  const activeAudio = isPlaying && solved.dc.powered;
  const effectiveExcursion = activeAudio ? Math.min(1, speakerExcursion * 1.45 + bassPulse * 0.45) : 0;

  // Build readable descriptions for every electrical net so clicking ANY wire/pin explains the full net
  const netDescriptions = useMemo<Record<string, { label: string; detail: string; color: string }>>(() => {
    const map: Record<string, { label: string; detail: string; color: string }> = {
      NET_VCC_9V: {
        label: '+9 V DC Supply Rail',
        detail: `Vcc = ${solved.dc.vcc.toFixed(2)} V → 22 Ω VA decoupling, 3× DIP +9 V, 3× CD4008B P16, 3× CD4067B P24, LM386 P6 (+ 100 µF)`,
        color: '#ef4444',
      },
      NET_VA: {
        label: 'Analog Decoupled Rail (VA)',
        detail: `VA = ${solved.dc.va.toFixed(2)} V (22 Ω + 470 µF to GND) → Vref divider, Q1/3×QA/3×QB/Q_sum/Q_out collectors`,
        color: '#ea580c',
      },
      NET_VREF: {
        label: 'Mid-Supply Reference (Vref)',
        detail: `Vref = ${solved.dc.vref.toFixed(2)} V (4.7k / 4.7k + 220 µF) → Q1 220k, Bus 10k, Mid/Treble HP R, 3× Ladder 1.50k bottom, 3× QB 470k`,
        color: '#7c3aed',
      },
      NET_GND: {
        label: 'Ground Rail (0 V GND)',
        detail: '0.00 V → All 15× 10k pull-downs, 3× CD4008B B1–B4 (P6,4,2,15) & P8, 3× CD4067B INH (P15) & P12, LM386 P2/P4/Zobel/Speaker',
        color: '#2563eb',
      },
      NET_AUDIO_IN: {
        label: 'Audio Input → C1 (1 µF) → Q1 Base',
        detail: `Vin = ${params.inputAmplitudeVrms.toFixed(2)} Vrms → C1 (${params.cInUf} µF) → Q1 base (220k to Vref, VB = ${solved.dc.q1.vb.toFixed(2)} V)`,
        color: '#0284c7',
      },
      NET_BUS: {
        label: 'Shared Audio Bus (Post-Q1 10 µF)',
        detail: `Q1 emitter → 10 µF → 10k to Vref → feeds Bass LPF (${fmtHz(solved.bassFcHz)}), Mid BPF (${fmtHz(solved.midHpFcHz)}–${fmtHz(solved.midLpFcHz)}), Treble HPF (${fmtHz(solved.trebleFcHz)})`,
        color: '#0891b2',
      },
      NET_SUM_NODE: {
        label: 'Summing Node → Q_sum Base (3 × 15 kΩ Meet Here)',
        detail: `Bass 15k + Mid 15k + Treble 15k all converge at Q_sum base (VB = ${solved.dc.qSum.vb.toFixed(2)} V, 150k/18k bias, RE = ${params.rSumEmitterOhm} Ω)`,
        color: '#10b981',
      },
      NET_QSUM_COL: {
        label: 'Q_sum Collector → Q_out Base',
        detail: `VC = ${solved.dc.qSum.vc.toFixed(2)} V (RC = ${fmtR(params.rSumCollectorOhm)}, Av ≈ ${solved.dc.qSum.avApprox.toFixed(1)}×) direct-coupled to Q_out base`,
        color: '#059669',
      },
      NET_QOUT_POT: {
        label: 'Q_out Emitter → 10 µF (+ toward emitter) → 10 kΩ Volume Pot Top',
        detail: `VE = ${solved.dc.qOut.ve.toFixed(2)} V (3.3k emitter) → ${params.cOutUf} µF → 10 kΩ volume potentiometer top`,
        color: '#0ea5e9',
      },
      NET_LM386_IN: {
        label: '10 kΩ Pot Wiper → LM386 Pin 3 (+IN)',
        detail: `Wiper = ${Math.round(params.volumePotFraction * 100)}% (${solved.vLm386InRmsMv.toFixed(1)} mVrms into LM386 Pin 3, Zin = 50 kΩ, Pins 1 & 8 open → Av = 20×)`,
        color: '#f59e0b',
      },
      NET_LM386_OUT: {
        label: 'LM386 Pin 5 (VOUT) → 220 µF (+ toward Pin 5) & Zobel (10 Ω + 47 nF)',
        detail: `Quiescent ${solved.dc.lm386.pin5QuiescentV.toFixed(2)} V, swing ${solved.vOutSpeakerVpp.toFixed(2)} Vpp (soft-clip ~${solved.dc.lm386.maxVpp.toFixed(1)} Vpp) → 220 µF & Zobel`,
        color: '#ec4899',
      },
      NET_SPEAKER: {
        label: '220 µF Output → 8 Ω Speaker',
        detail: `${solved.vOutSpeakerRmsMv.toFixed(0)} mVrms (${solved.vOutSpeakerVpp.toFixed(2)} Vpp) → ${solved.pSpeakerMw.toFixed(1)} mW into ${params.rSpeakerOhm} Ω speaker`,
        color: '#f43f5e',
      },
    };

    const chList: Array<{ key: EqBandKey; title: string; color: string; st: typeof solved.bass }> = [
      { key: 'bass', title: 'BASS', color: '#0284c7', st: solved.bass },
      { key: 'mid', title: 'MID', color: '#059669', st: solved.mid },
      { key: 'treble', title: 'TREBLE', color: '#d97706', st: solved.treble },
    ];

    chList.forEach(({ key, title, color, st }) => {
      map[`NET_${key}_FILT_OUT`] = {
        label: `${title} Filter Output → QA_${title[0]} Base`,
        detail: `${title} RC filter output feeding QA_${title[0]} 2N3904 base (VE = ${solved.dc.qa.ve.toFixed(2)} V)`,
        color,
      };
      map[`NET_${key}_LADDER_TOP`] = {
        label: `${title} QA Emitter → 10 µF → Ladder Top (I15)`,
        detail: `QA_${title[0]} emitter (10k) → ${params.cQaLadderUf} µF → 16-resistor ladder top I15 (R_total = ${fmtR(st.ladderTotalOhm)})`,
        color,
      };
      (['B0', 'B1', 'B2', 'B3'] as const).forEach((bName, bIdx) => {
        const target = CD4008B_WIRING_SPEC.dipBitToAdderPin[bName];
        const bitVal = (st.dip >> bIdx) & 1;
        map[`NET_${key}_DIP_${bName}`] = {
          label: `${title} DIP ${bName} → 10k PD & CD4008B Pin ${target.pin} (${target.name})`,
          detail: `Logic ${bitVal} (${bitVal ? '+9 V' : '0 V via 10kΩ pull-down'}) → CD4008B ${target.name} (Pin ${target.pin})`,
          color: '#0ea5e9',
        };
      });
      map[`NET_${key}_CIN`] = {
        label: `${title} "+1" Button → 10k PD & CD4008B Pin 9 (CI)`,
        detail: `Carry-In = ${st.carryIn ? '1 (+9 V)' : '0 (GND via 10kΩ pull-down)'} → CD4008B Pin 9`,
        color: '#10b981',
      };
      ADDER_TO_MUX_ADDRESS_LINKS.forEach((lnk, idx) => {
        const bitVal = (st.selectedStep >> idx) & 1;
        map[`NET_${key}_ADDR_${lnk.bit}`] = {
          label: `${title} Address ${lnk.adderName} (CD4008B P${lnk.adderPin}) → ${lnk.muxName} (CD4067B P${lnk.muxPin})`,
          detail: `Bit ${lnk.muxName} = ${bitVal} · Full address D..A = ${st.stepBinary} (selects I${st.selectedStep} on CD4067B Pin ${st.muxInputPin})`,
          color: ['#f43f5e', '#f59e0b', '#10b981', '#06b6d4'][idx],
        };
      });
      for (let tap = 0; tap < 16; tap++) {
        const pinNum = CD4067B_WIRING_SPEC.channelPins[tap];
        const active = tap === st.selectedStep;
        map[`NET_${key}_TAP_${tap}`] = {
          label: `${title} Ladder Tap I${tap} → CD4067B Pin ${pinNum}${active ? ' (ACTIVE SELECTED TAP)' : ''}`,
          detail: `Step ${tap} (${to4BitBinary(tap)}) wired directly to CD4067B Pin ${pinNum}${active ? ` → routed to Pin 1 (COM) at ${st.ladderGainRelFlatDb >= 0 ? '+' : ''}${st.ladderGainRelFlatDb.toFixed(2)} dB` : ''}`,
          color: active ? '#facc15' : color,
        };
      }
      map[`NET_${key}_MUX_COM`] = {
        label: `${title} CD4067B Pin 1 (COM) → 220 nF → QB_${title[0]} Base`,
        detail: `Active tap I${st.selectedStep} (Pin ${st.muxInputPin}) → Pin 1 COM (Ron ≈ ${Math.round(solved.dc.cd4067RonOhm)} Ω) → ${params.cMuxOutNf} nF → QB_${title[0]} base (470k to Vref)`,
        color,
      };
      map[`NET_${key}_QB_OUT`] = {
        label: `${title} QB_${title[0]} Emitter → 4.7 µF → 15 kΩ Summing Resistor`,
        detail: `QB_${title[0]} (10k emitter) → ${params.cSumUf} µF → ${fmtR(params.rSumOhm)} summing resistor feeding Q_sum base`,
        color,
      };
    });

    return map;
  }, [params, solved]);

  const toggleDipBit = (band: EqBandKey, bitIdxFromMsb: number) => {
    const mask = 1 << (3 - bitIdxFromMsb);
    onChangeParams((prev) => ({
      ...prev,
      bassDip: band === 'bass' ? prev.bassDip ^ mask : prev.bassDip,
      midDip: band === 'mid' ? prev.midDip ^ mask : prev.midDip,
      trebleDip: band === 'treble' ? prev.trebleDip ^ mask : prev.trebleDip,
    }));
  };

  const toggleCarryIn = (band: EqBandKey) => {
    onChangeParams((prev) => ({
      ...prev,
      bassCarryIn: band === 'bass' ? !prev.bassCarryIn : prev.bassCarryIn,
      midCarryIn: band === 'mid' ? !prev.midCarryIn : prev.midCarryIn,
      trebleCarryIn: band === 'treble' ? !prev.trebleCarryIn : prev.trebleCarryIn,
    }));
  };

  const pickNet = (netId: string, e?: React.MouseEvent, partId?: EqSelectedPartId, bandKey?: EqBandKey) => {
    if (e) e.stopPropagation();
    setSelectedNetId((cur) => (cur === netId ? null : netId));
    if (partId) onSelectPart(partId);
    if (bandKey) onSelectBand(bandKey);
  };

  /** Distinct colored clickable wire path with automatic full-net highlighting & dimming */
  const renderWire = (
    key: string,
    netId: string,
    d: string,
    color: string,
    opts?: {
      width?: number;
      activeSignal?: boolean;
      dashed?: boolean;
      partId?: EqSelectedPartId;
      bandKey?: EqBandKey;
    },
  ) => {
    const isHit = selectedNetId === netId;
    const isDimmed = selectedNetId !== null && !isHit;
    const baseW = opts?.width ?? 2.2;
    const finalW = isHit ? baseW + 2.1 : opts?.activeSignal ? baseW + 0.9 : baseW;

    return (
      <g
        key={key}
        onClick={(e) => pickNet(netId, e, opts?.partId, opts?.bandKey)}
        className="cursor-pointer"
        opacity={isDimmed ? 0.2 : 1}
      >
        <title>{netDescriptions[netId]?.label ?? netId}</title>
        {/* Invisible wide click hit-area */}
        <path d={d} fill="none" stroke="transparent" strokeWidth={Math.max(10, baseW + 8)} />
        {/* Bright outer glow when highlighted or active ladder tap */}
        {(isHit || opts?.activeSignal) && (
          <path
            d={d}
            fill="none"
            stroke={isHit ? '#facc15' : color}
            strokeWidth={finalW + 4}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={isHit ? 0.55 : 0.3}
          />
        )}
        {/* Primary distinct colored conductor */}
        <path
          d={d}
          fill="none"
          stroke={isHit ? '#fef08a' : color}
          strokeWidth={finalW}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={opts?.dashed ? '6 4' : undefined}
        />
        {/* Animated signal flow dashes when net is clicked/highlighted */}
        {isHit && (
          <path
            d={d}
            fill="none"
            stroke="#0f172a"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeDasharray="6 10"
            opacity="0.7"
          >
            <animate attributeName="stroke-dashoffset" from="32" to="0" dur="0.7s" repeatCount="indefinite" />
          </path>
        )}
      </g>
    );
  };

  /* ==========================================================================
   * RENDER ONE COMPLETE CHANNEL (BASS, MID, OR TREBLE)
   * Every channel has its OWN: Filter (real caps), QA, 16-resistor ladder + 16
   * labeled tap wires, 4-pos DIP + 4x 10k pull-downs, +1 button + 10k PD,
   * CD4008B DIP-16, CD4067B DIP-24 (fixed pinout), 6-LED bar, QB & 15k R_sum!
   * ======================================================================== */
  const renderChannel = (
    band: EqBandKey,
    y0: number,
    title: string,
    accent: string,
    glow: string,
    st: typeof solved.bass,
    dipVal: number,
    carryIn: boolean,
  ) => {
    const chLetter = title[0];
    const dipBits = to4BitBinary(dipVal).split(''); // [B3, B2, B1, B0]
    const yMid = y0 + 180;
    const isBandSelected = activeBand === band;

    // Exact IC positions inside channel
    const x4008 = 790; // DIP-16 width 176 (8 pins * 20px + 16)
    const y4008 = y0 + 178; // body height 56 -> top pins at y4008, bot pins at y4008+56
    const p4008Pitch = 21;
    const pin4008Pos = (pinNum: number) => {
      if (pinNum >= 1 && pinNum <= 8) {
        return { x: x4008 + 14 + (pinNum - 1) * p4008Pitch, y: y4008 + 64, side: 'bot' as const };
      }
      return { x: x4008 + 14 + (16 - pinNum) * p4008Pitch, y: y4008 - 8, side: 'top' as const };
    };

    const x4067 = 1026; // DIP-24 width 256 (12 pins * 20.5px + 16)
    const y4067 = y0 + 178;
    const p4067Pitch = 20.5;
    const pin4067Pos = (pinNum: number) => {
      if (pinNum >= 1 && pinNum <= 12) {
        return { x: x4067 + 14 + (pinNum - 1) * p4067Pitch, y: y4067 + 64, side: 'bot' as const };
      }
      return { x: x4067 + 14 + (24 - pinNum) * p4067Pitch, y: y4067 - 8, side: 'top' as const };
    };

    // 16-Resistor Series Ladder geometry (visible chain of 16 resistors vertically from I15 down to I0 + 1.50k -> Vref)
    const xLadder = 612;
    const ladderTopY = y0 + 36;
    const ladderStepY = 17.5; // 16 taps = 280px height -> fits inside 350px channel cleanly!

    // QB & 15k summing resistor coordinates
    const xQb = 1368;
    const yQb = y0 + 194;
    const xRsum = 1468;
    const yRsum = y0 + 210;

    // Active tap coordinates for bright highlighted wire & internal CD4067B switch path
    const selStep = st.selectedStep;
    const selMuxPinNum = CD4067B_WIRING_SPEC.channelPins[selStep];
    const selMuxPos = pin4067Pos(selMuxPinNum);
    const comPos = pin4067Pos(1);

    // Distinct colors for the 4 DIP bits & 4 Address lines S1..S4 -> A,B,C,D
    const dipWireColors = ['#0284c7', '#0891b2', '#0d9488', '#2563eb']; // B0, B1, B2, B3
    const addrWireColors = ['#e11d48', '#d97706', '#059669', '#0284c7']; // S1->A, S2->B, S3->C, S4->D

    return (
      <g key={band}>
        {/* Channel Cream Breadboard Strip Backing */}
        <rect
          x="252"
          y={y0}
          width="1264"
          height="350"
          rx="12"
          fill="#f4efe2"
          stroke={isBandSelected ? accent : '#cbbfa5'}
          strokeWidth={isBandSelected ? 2.6 : 1.5}
        />
        {/* Subtle solderless breadboard center IC trench stripe */}
        <rect x="774" y={y4008 + 20} width="522" height="16" rx="3" fill="#e1d6be" stroke="#cbbda0" strokeWidth="0.9" />

        {/* Channel Title Strip */}
        <rect x="260" y={y0 + 6} width="1248" height="22" rx="6" fill="#0f172a" />
        <text x="272" y={y0 + 20} fill={glow} fontSize="10.5" fontFamily="monospace" fontWeight="900">
          {title} CHANNEL · DIP={st.dipBinary} {carryIn ? '+1' : '+0'} → SUM={st.stepBinary} (I{selStep} → Pin {selMuxPinNum}) · {st.ladderGainRelFlatDb >= 0 ? '+' : ''}
          {st.ladderGainRelFlatDb.toFixed(2)} dB
        </text>
        <text x="1498" y={y0 + 20} textAnchor="end" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace" fontWeight="700">
          {band === 'bass'
            ? `LPF fc = ${fmtHz(solved.bassFcHz)}`
            : band === 'mid'
              ? `BPF HP ${fmtHz(solved.midHpFcHz)} / LP ${fmtHz(solved.midLpFcHz)}`
              : `HPF fc = ${fmtHz(solved.trebleFcHz)}`}
        </text>

        {/* ============================================================
         * STAGE A: BAND FILTER (REAL CAPACITOR & RESISTOR SYMBOLS!)
         * ========================================================== */}
        <g
          onClick={(e) => {
            e.stopPropagation();
            onSelectBand(band);
            onSelectPart(band === 'bass' ? 'bass-filter' : band === 'mid' ? 'mid-filter' : 'treble-filter');
          }}
          className="cursor-pointer"
        >
          <rect
            x="264"
            y={y0 + 36}
            width="196"
            height="170"
            rx="8"
            fill={selectedPart === `${band}-filter` ? 'rgba(56,189,248,0.12)' : 'rgba(15,23,42,0.035)'}
            stroke={selectedPart === `${band}-filter` ? accent : '#cbd5e1'}
            strokeWidth={selectedPart === `${band}-filter` ? 1.8 : 1}
          />

          {/* Shared BUS incoming wire into filter left input */}
          {renderWire(
            `bus-in-${band}`,
            'NET_BUS',
            `M 232,${y0 + 114} L 284,${y0 + 114}`,
            '#0891b2',
            { width: 2.6, partId: 'input-q1', bandKey: band },
          )}

          {band === 'bass' && (
            <>
              <text x="362" y={y0 + 52} textAnchor="middle" fill="#0369a1" fontSize="9" fontFamily="monospace" fontWeight="900">
                BASS LPF · fc = {fmtHz(solved.bassFcHz)}
              </text>
              {/* 6.2k series resistor */}
              <AxialResistor
                x={326}
                y={y0 + 114}
                ohms={params.rBassOhm}
                label={`RB ${fmtR(params.rBassOhm)}`}
                labelDy={-12}
                highlight={selectedPart === 'bass-filter'}
              />
              {/* Node wire from 6.2k to 100 nF & QA base */}
              {renderWire(
                'bass-filt-node',
                'NET_bass_FILT_OUT',
                `M 346,${y0 + 114} L 478,${y0 + 114}`,
                accent,
                { width: 2.5, partId: 'bass-filter', bandKey: 'bass' },
              )}
              <circle cx="386" cy={y0 + 114} r="3.2" fill={accent} />
              {/* 100 nF shunt capacitor symbol to GND */}
              <line x1="386" y1={y0 + 114} x2="386" y2={y0 + 132} stroke={accent} strokeWidth="2.2" />
              <CapacitorSymbol
                x={386}
                y={y0 + 150}
                valueLabel={`${params.cBassNf} nF`}
                vertical
                labelDx={28}
                labelDy={3}
                highlight={selectedPart === 'bass-filter'}
              />
              <GroundSymbol x={386} y={y0 + 170} highlight={selectedNetId === 'NET_GND'} onClick={(e) => pickNet('NET_GND', e)} />
              <text x="362" y={y0 + 198} textAnchor="middle" fill="#475569" fontSize="7.6" fontFamily="monospace" fontWeight="700">
                6.2k series + 100 nF → GND
              </text>
            </>
          )}

          {band === 'mid' && (
            <>
              <text x="362" y={y0 + 51} textAnchor="middle" fill="#047857" fontSize="8.6" fontFamily="monospace" fontWeight="900">
                MID BPF · {fmtHz(solved.midHpFcHz)} – {fmtHz(solved.midLpFcHz)}
              </text>
              {/* HP Stage: 100 nF series capacitor symbol + 6.2k resistor to Vref */}
              <CapacitorSymbol
                x={302}
                y={y0 + 114}
                valueLabel={`${params.cMidHpNf} nF`}
                labelDy={-14}
                highlight={selectedPart === 'mid-filter'}
              />
              {/* Mid HP junction wire to 27k */}
              <line x1="320" y1={y0 + 114} x2="356" y2={y0 + 114} stroke={accent} strokeWidth="2.4" />
              <circle cx="338" cy={y0 + 114} r="3.1" fill={accent} />
              {/* 6.2k vertical resistor to Vref */}
              <AxialResistor
                x={338}
                y={y0 + 148}
                ohms={params.rMidHpOhm}
                vertical
                scale={0.84}
                label={fmtR(params.rMidHpOhm)}
                labelDx={-25}
                labelDy={4}
                highlight={selectedPart === 'mid-filter'}
              />
              <line x1="338" y1={y0 + 114} x2="338" y2={y0 + 131} stroke={accent} strokeWidth="2" />
              <VrefMarker x={338} y={y0 + 172} highlight={selectedNetId === 'NET_VREF'} onClick={(e) => pickNet('NET_VREF', e)} />

              {/* LP Stage: 27k series resistor + 1.5 nF shunt capacitor symbol to GND */}
              <AxialResistor
                x={376}
                y={y0 + 114}
                ohms={params.rMidLpOhm}
                scale={0.95}
                label={fmtR(params.rMidLpOhm)}
                labelDy={-12}
                highlight={selectedPart === 'mid-filter'}
              />
              {renderWire(
                'mid-filt-node',
                'NET_mid_FILT_OUT',
                `M 395,${y0 + 114} L 478,${y0 + 114}`,
                accent,
                { width: 2.5, partId: 'mid-filter', bandKey: 'mid' },
              )}
              <circle cx="422" cy={y0 + 114} r="3.1" fill={accent} />
              <line x1="422" y1={y0 + 114} x2="422" y2={y0 + 131} stroke={accent} strokeWidth="2.1" />
              <CapacitorSymbol
                x={422}
                y={y0 + 149}
                valueLabel={`${params.cMidLpNf} nF`}
                vertical
                labelDx={24}
                labelDy={4}
                highlight={selectedPart === 'mid-filter'}
              />
              <GroundSymbol x={422} y={y0 + 169} highlight={selectedNetId === 'NET_GND'} onClick={(e) => pickNet('NET_GND', e)} />
              <text x="362" y={y0 + 199} textAnchor="middle" fill="#475569" fontSize="7.3" fontFamily="monospace" fontWeight="700">
                HP({fmtHz(solved.midHpFcHz)})→Vref · LP({fmtHz(solved.midLpFcHz)})→GND
              </text>
            </>
          )}

          {band === 'treble' && (
            <>
              <text x="362" y={y0 + 52} textAnchor="middle" fill="#b45309" fontSize="9" fontFamily="monospace" fontWeight="900">
                TREBLE HPF · fc = {fmtHz(solved.trebleFcHz)}
              </text>
              {/* 10 nF series capacitor symbol */}
              <CapacitorSymbol
                x={314}
                y={y0 + 114}
                valueLabel={`${params.cTrebleNf} nF`}
                labelDy={-14}
                highlight={selectedPart === 'treble-filter'}
              />
              {/* Node wire to 3.9k (Vref) & QA base */}
              {renderWire(
                'treble-filt-node',
                'NET_treble_FILT_OUT',
                `M 332,${y0 + 114} L 478,${y0 + 114}`,
                accent,
                { width: 2.5, partId: 'treble-filter', bandKey: 'treble' },
              )}
              <circle cx="384" cy={y0 + 114} r="3.2" fill={accent} />
              <line x1="384" y1={y0 + 114} x2="384" y2={y0 + 131} stroke={accent} strokeWidth="2.1" />
              <AxialResistor
                x={384}
                y={y0 + 149}
                ohms={params.rTrebleOhm}
                vertical
                scale={0.86}
                label={`RT ${fmtR(params.rTrebleOhm)}`}
                labelDx={34}
                labelDy={4}
                highlight={selectedPart === 'treble-filter'}
              />
              <VrefMarker x={384} y={y0 + 174} highlight={selectedNetId === 'NET_VREF'} onClick={(e) => pickNet('NET_VREF', e)} />
              <text x="362" y={y0 + 198} textAnchor="middle" fill="#475569" fontSize="7.6" fontFamily="monospace" fontWeight="700">
                10 nF series + 3.9k → Vref
              </text>
            </>
          )}
        </g>

        {/* ============================================================
         * STAGE B: QA EMITTER FOLLOWER (10k) -> 10 µF -> LADDER TOP (I15)
         * ========================================================== */}
        <g
          onClick={(e) => {
            e.stopPropagation();
            onSelectBand(band);
            onSelectPart('qa-ladder');
          }}
          className="cursor-pointer"
        >
          {/* VA collector tie */}
          {renderWire(`qa-va-${band}`, 'NET_VA', `M 502,${y0 + 70} L 502,${y0 + 98}`, '#ea580c', { width: 2 })}
          <text x="502" y={y0 + 64} textAnchor="middle" fill="#c2410c" fontSize="7.5" fontFamily="monospace" fontWeight="900">
            VA
          </text>
          <BjtSymbol x={494} y={y0 + 114} name={`QA_${chLetter}`} active={solved.dc.powered} highlight={selectedNetId === `NET_${band}_FILT_OUT`} />
          {/* 10k QA emitter resistor to GND */}
          <line x1="502" y1={y0 + 130} x2="502" y2={y0 + 150} stroke="#475569" strokeWidth="2.1" />
          <AxialResistor x={502} y={y0 + 168} ohms={params.rQaEmitterOhm} vertical scale={0.86} label={fmtR(params.rQaEmitterOhm)} labelDx={-25} labelDy={3} />
          <GroundSymbol x={502} y={y0 + 190} highlight={selectedNetId === 'NET_GND'} onClick={(e) => pickNet('NET_GND', e)} />

          {/* 10 µF polarized coupling cap from QA emitter -> Ladder Top (I15) */}
          {renderWire(
            `qa-cap-in-${band}`,
            `NET_${band}_LADDER_TOP`,
            `M 502,${y0 + 138} L 520,${y0 + 138} L 520,${ladderTopY} L 534,${ladderTopY}`,
            accent,
            { width: 2.3, partId: 'qa-ladder', bandKey: band },
          )}
          <CapacitorSymbol
            x={552}
            y={ladderTopY}
            valueLabel={`${params.cQaLadderUf}µF`}
            polarized
            labelDy={-12}
            highlight={selectedNetId === `NET_${band}_LADDER_TOP`}
            onClick={(e) => pickNet(`NET_${band}_LADDER_TOP`, e, 'qa-ladder', band)}
          />
          {renderWire(
            `qa-cap-out-${band}`,
            `NET_${band}_LADDER_TOP`,
            `M 570,${ladderTopY} L ${xLadder},${ladderTopY}`,
            accent,
            { width: 2.3, partId: 'qa-ladder', bandKey: band },
          )}
        </g>

        {/* ============================================================
         * STAGE C: VISIBLE 16-RESISTOR SERIES LADDER WITH 16 TAP WIRES
         * ========================================================== */}
        <g>
          <text x={xLadder - 4} y={y0 + 32} textAnchor="middle" fill="#0f172a" fontSize="7.6" fontFamily="monospace" fontWeight="900">
            16-R LADDER
          </text>

          {/* Render 16 visible discrete resistors in series (15 E96 series + 1.50k bottom to Vref) */}
          {Array.from({ length: 16 }, (_, idx) => {
            const tapNum = 15 - idx; // 15 at top down to 0 at bottom
            const tapY = ladderTopY + idx * ladderStepY;
            const nextY = tapY + ladderStepY;
            const resOhms = idx < 15 ? LADDER_SERIES_OHMS[idx] : params.rLadderBottomOhm;
            const isActiveTap = tapNum === selStep;
            const tapNet = `NET_${band}_TAP_${tapNum}`;
            const isNetHit = selectedNetId === tapNet;
            const muxPinNum = CD4067B_WIRING_SPEC.channelPins[tapNum];
            const muxPos = pin4067Pos(muxPinNum);

            // Distinct color cycling across ladder taps so every tap wire is individually traceable
            const tapPalette = ['#0284c7', '#0891b2', '#0d9488', '#16a34a', '#65a30d', '#ca8a04', '#d97706', '#ea580c'];
            const tapColor = isActiveTap ? glow : tapPalette[tapNum % tapPalette.length];

            // Route each tap wire cleanly from (xLadder, tapY) to its exact CD4067B input pin!
            // Top taps I15..I8 -> top pins 16..23 via neat upper bus corridor above CD4008B/CD4067B
            // Bottom taps I7..I0 -> bottom pins 2..9 via neat lower bus corridor below CD4008B/CD4067B
            let tapPath: string;
            if (tapNum >= 8) {
              // I15 is idx 0 (top), I8 is idx 7 -> stagger X & Y cleanly so wires never merge!
              const laneIdx = 15 - tapNum; // 0..7
              const busX = 696 + laneIdx * 5.2;
              const busY = y0 + 38 + laneIdx * 4.8;
              tapPath = `M ${xLadder + 6},${tapY} L ${busX},${tapY} L ${busX},${busY} L ${muxPos.x},${busY} L ${muxPos.x},${muxPos.y}`;
            } else {
              // I7 (tap 7) down to I0 (tap 0) -> route neatly along bottom bus corridor to CD4067B bottom pins 2..9!
              const laneIdx = 7 - tapNum; // 0..7
              const busX = 696 + laneIdx * 5.2;
              const busY = y0 + 280 + laneIdx * 5.2;
              tapPath = `M ${xLadder + 6},${tapY} L ${busX},${tapY} L ${busX},${busY} L ${muxPos.x},${busY} L ${muxPos.x},${muxPos.y}`;
            }

            return (
              <g key={`lad-${band}-${tapNum}`}>
                {/* Miniature discrete resistor body between tapY and nextY */}
                <line x1={xLadder} y1={tapY} x2={xLadder} y2={nextY} stroke="#64748b" strokeWidth="1.6" />
                <rect
                  x={xLadder - 4.2}
                  y={tapY + 3.2}
                  width="8.4"
                  height={ladderStepY - 6.4}
                  rx="2.2"
                  fill={isActiveTap ? '#fde047' : '#e7c792'}
                  stroke={isActiveTap ? '#b45309' : '#7c5d32'}
                  strokeWidth={isActiveTap ? 1.2 : 0.8}
                />
                {/* Resistor value label to the left of each resistor */}
                <text
                  x={xLadder - 7}
                  y={tapY + ladderStepY * 0.68}
                  textAnchor="end"
                  fill={isActiveTap ? '#0f172a' : '#475569'}
                  fontSize="6.7"
                  fontFamily="monospace"
                  fontWeight={isActiveTap ? '900' : '700'}
                >
                  {fmtR(resOhms)}
                </text>

                {/* Labeled Tap Node & Wire running directly to CD4067B Pin */}
                {renderWire(`tapwire-${band}-${tapNum}`, tapNet, tapPath, tapColor, {
                  width: isActiveTap ? 2.8 : 1.55,
                  activeSignal: isActiveTap,
                  partId: 'qa-ladder',
                  bandKey: band,
                })}

                <g onClick={(e) => pickNet(tapNet, e, 'qa-ladder', band)} className="cursor-pointer">
                  <circle
                    cx={xLadder}
                    cy={tapY}
                    r={isActiveTap || isNetHit ? 3.8 : 2.3}
                    fill={isActiveTap || isNetHit ? '#facc15' : '#0f172a'}
                    stroke={isActiveTap ? accent : '#94a3b8'}
                    strokeWidth="1"
                  />
                  <text
                    x={xLadder + 8}
                    y={tapY + 2.4}
                    fill={isActiveTap || isNetHit ? '#b45309' : '#1e293b'}
                    fontSize={isActiveTap ? '7.5' : '6.6'}
                    fontFamily="monospace"
                    fontWeight={isActiveTap ? '900' : '700'}
                  >
                    I{tapNum}→P{muxPinNum}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Bottom of 1.50k resistor tied directly to Vref */}
          <VrefMarker
            x={xLadder}
            y={ladderTopY + 16 * ladderStepY + 4}
            highlight={selectedNetId === 'NET_VREF'}
            onClick={(e) => pickNet('NET_VREF', e)}
          />
        </g>

        {/* ============================================================
         * STAGE D: 4-POS DIP SWITCH + 4x 10k PULL-DOWNS + "+1" BUTTON + CD4008B
         * Verified wiring:
         *  - DIP B0, B1, B2, B3 -> CD4008B A1(P7), A2(P5), A3(P3), A4(P1) + 10k PD
         *  - CD4008B B1..B4 (Pins 6, 4, 2, 15) -> GND
         *  - "+1" Button -> CD4008B CI (Pin 9) + 10k PD
         *  - CD4008B S1..S4 (Pins 10, 11, 12, 13) -> CD4067B A(10), B(11), C(14), D(13)
         * ========================================================== */}
        <g>
          {/* 4-Pos DIP Switch Housing (B3, B2, B1, B0 left-to-right) */}
          <g transform={`translate(${x4008 - 6}, ${y0 + 78})`}>
            <rect
              x="0"
              y="0"
              width="124"
              height="48"
              rx="6"
              fill={accent}
              stroke="#0f172a"
              strokeWidth="1.4"
            />
            <text x="6" y="10" fill="#ffffff" fontSize="7.2" fontFamily="monospace" fontWeight="900">
              {title} DIP (+9V)
            </text>
            <text x="118" y="10" textAnchor="end" fill="#fef08a" fontSize="7.6" fontFamily="monospace" fontWeight="900">
              {st.dipBinary}
            </text>

            {dipBits.map((bit, i) => {
              const bx = 17 + i * 29;
              const high = bit === '1';
              const bitName = (`B${3 - i}` as 'B3' | 'B2' | 'B1' | 'B0');
              return (
                <g
                  key={bitName}
                  transform={`translate(${bx}, 24)`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectBand(band);
                    onSelectPart('cmos-digital');
                    toggleDipBit(band, i);
                  }}
                  className="cursor-pointer"
                >
                  <title>{`Toggle ${title} DIP ${bitName} → CD4008B ${CD4008B_WIRING_SPEC.dipBitToAdderPin[bitName].name} (Pin ${CD4008B_WIRING_SPEC.dipBitToAdderPin[bitName].pin})`}</title>
                  <rect x="-8" y="-11" width="16" height="22" rx="2" fill="#0f172a" stroke="#475569" strokeWidth="0.9" />
                  <rect x="-6" y={high ? -9 : 1} width="12" height="8.5" rx="1.4" fill={high ? '#ffffff' : '#94a3b8'} />
                  <text x="0" y="20" textAnchor="middle" fill="#ffffff" fontSize="7" fontFamily="monospace" fontWeight="900">
                    {bitName}
                  </text>
                </g>
              );
            })}
          </g>

          {/* "+1" Carry-In Tactile Button (wired to CD4008B Pin 9 CI + 10k PD) */}
          <g
            transform={`translate(${x4008 + 132}, ${y0 + 82})`}
            onClick={(e) => {
              e.stopPropagation();
              onSelectBand(band);
              onSelectPart('cmos-digital');
              toggleCarryIn(band);
            }}
            className="cursor-pointer"
          >
            <title>{`Toggle ${title} "+1" Carry-In button → CD4008B Pin 9 (CI)`}</title>
            <rect
              x="0"
              y="0"
              width="44"
              height="40"
              rx="6"
              fill={carryIn ? '#10b981' : '#1e293b'}
              stroke={carryIn ? '#6ee7b7' : '#64748b'}
              strokeWidth="1.6"
            />
            <text x="22" y="17" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontFamily="monospace" fontWeight="900">
              +1
            </text>
            <text x="22" y="30" textAnchor="middle" fill="#e2e8f0" fontSize="7.2" fontFamily="monospace" fontWeight="800">
              CI={carryIn ? '1' : '0'}
            </text>
          </g>

          {/* 4× 10k Pull-Down Resistors for DIP B3..B0 + 10k Pull-Down for "+1" CI -> GND */}
          {(['B3', 'B2', 'B1', 'B0'] as const).map((bName, i) => {
            const dx = x4008 + 11 + i * 29;
            const target = CD4008B_WIRING_SPEC.dipBitToAdderPin[bName];
            const tPos = pin4008Pos(target.pin);
            const netId = `NET_${band}_DIP_${bName}`;
            const bitIdxFromLsb = 3 - i;
            const wireCol = dipWireColors[bitIdxFromLsb];
            const routeY = y0 + 256 + i * 6.5;

            return (
              <g key={`dip-net-${band}-${bName}`}>
                {/* Wire from DIP bit -> pull-down node -> CD4008B Pin (1, 3, 5, 7) */}
                {renderWire(
                  `dip-wire-${band}-${bName}`,
                  netId,
                  `M ${dx},${y0 + 126} L ${dx},${y0 + 148} M ${dx},${y0 + 148} L ${x4008 - 18 + i * 4},${y0 + 148} L ${x4008 - 18 + i * 4},${routeY} L ${tPos.x},${routeY} L ${tPos.x},${tPos.y}`,
                  wireCol,
                  { width: 2.0, partId: 'cmos-digital', bandKey: band },
                )}
                {/* 10k pull-down resistor vertically to GND */}
                <AxialResistor
                  x={dx}
                  y={y0 + 152}
                  ohms={params.rDipPulldownOhm}
                  vertical
                  scale={0.62}
                  highlight={selectedNetId === netId}
                  onClick={(e) => pickNet(netId, e, 'cmos-digital', band)}
                />
                <circle cx={dx} cy={y0 + 137} r="2.2" fill={wireCol} />
              </g>
            );
          })}
          <text x={x4008 + 54} y={y0 + 170} textAnchor="middle" fill="#2563eb" fontSize="6.7" fontFamily="monospace" fontWeight="800">
            4×10k PD→GND
          </text>

          {/* "+1" Button wire -> 10k pull-down -> CD4008B Pin 9 (CI) */}
          {(() => {
            const p9 = pin4008Pos(9);
            const cinNet = `NET_${band}_CIN`;
            return (
              <>
                {renderWire(
                  `cin-wire-${band}`,
                  cinNet,
                  `M ${x4008 + 154},${y0 + 122} L ${x4008 + 154},${y0 + 144} L ${p9.x},${y0 + 144} L ${p9.x},${p9.y}`,
                  '#10b981',
                  { width: 2.2, activeSignal: carryIn, partId: 'cmos-digital', bandKey: band },
                )}
                <AxialResistor
                  x={x4008 + 178}
                  y={y0 + 144}
                  ohms={params.rDipPulldownOhm}
                  scale={0.6}
                  label="10k"
                  labelDy={-7}
                  highlight={selectedNetId === cinNet}
                />
                <GroundSymbol x={x4008 + 193} y={y0 + 144} highlight={selectedNetId === 'NET_GND'} onClick={(e) => pickNet('NET_GND', e)} />
              </>
            );
          })()}

          {/* CD4008B Grounded B1..B4 (Pins 6, 4, 2, 15) & Power (P16 VDD, P8 VSS) */}
          {CD4008B_WIRING_SPEC.groundedBPins.map((bp) => {
            const pos = pin4008Pos(bp.pin);
            const endY = pos.side === 'bot' ? pos.y + 10 : pos.y - 10;
            return renderWire(
              `4008-gnd-${band}-${bp.pin}`,
              'NET_GND',
              `M ${pos.x},${pos.y} L ${pos.x},${endY}`,
              '#2563eb',
              { width: 2.0 },
            );
          })}
          {renderWire(
            `4008-vdd-${band}`,
            'NET_VCC_9V',
            `M ${pin4008Pos(16).x},${pin4008Pos(16).y} L ${pin4008Pos(16).x},${pin4008Pos(16).y - 12}`,
            '#ef4444',
            { width: 2.2 },
          )}
          {renderWire(
            `4008-vss-${band}`,
            'NET_GND',
            `M ${pin4008Pos(8).x},${pin4008Pos(8).y} L ${pin4008Pos(8).x},${pin4008Pos(8).y + 12}`,
            '#2563eb',
            { width: 2.2 },
          )}

          {/* CD4008B DIP-16 PACKAGE */}
          <g transform={`translate(${x4008}, ${y4008})`}>
            {/* Top pins 16..9 */}
            {CD4008B_TOP_PINS.map((pin, idx) => {
              const px = 14 + idx * p4008Pitch;
              const pinNet =
                pin.p === 16
                  ? 'NET_VCC_9V'
                  : pin.p === 15
                    ? 'NET_GND'
                    : pin.p === 9
                      ? `NET_${band}_CIN`
                      : pin.p === 10
                        ? `NET_${band}_ADDR_A`
                        : pin.p === 11
                          ? `NET_${band}_ADDR_B`
                          : pin.p === 12
                            ? `NET_${band}_ADDR_C`
                            : pin.p === 13
                              ? `NET_${band}_ADDR_D`
                              : 'NET_VCC_9V';
              const lit = selectedNetId === pinNet;
              return (
                <g key={pin.p} onClick={(e) => pickNet(pinNet, e, 'cmos-digital', band)} className="cursor-pointer">
                  <rect
                    x={px - 3}
                    y="-10"
                    width="6"
                    height="11"
                    rx="1"
                    fill={lit ? '#facc15' : '#cbd5e1'}
                    stroke="#334155"
                    strokeWidth="0.7"
                  />
                </g>
              );
            })}
            {/* Bottom pins 1..8 */}
            {CD4008B_BOTTOM_PINS.map((pin, idx) => {
              const px = 14 + idx * p4008Pitch;
              const pinNet =
                pin.p === 1
                  ? `NET_${band}_DIP_B3`
                  : pin.p === 3
                    ? `NET_${band}_DIP_B2`
                    : pin.p === 5
                      ? `NET_${band}_DIP_B1`
                      : pin.p === 7
                        ? `NET_${band}_DIP_B0`
                        : 'NET_GND';
              const lit = selectedNetId === pinNet;
              return (
                <g key={pin.p} onClick={(e) => pickNet(pinNet, e, 'cmos-digital', band)} className="cursor-pointer">
                  <rect
                    x={px - 3}
                    y="55"
                    width="6"
                    height="11"
                    rx="1"
                    fill={lit ? '#facc15' : '#cbd5e1'}
                    stroke="#334155"
                    strokeWidth="0.7"
                  />
                </g>
              );
            })}

            <rect
              x="0"
              y="0"
              width="176"
              height="56"
              rx="4"
              fill="#111827"
              stroke={isBandSelected ? glow : '#334155'}
              strokeWidth={isBandSelected ? 1.8 : 1.3}
            />
            <path d="M 0,22 A 6,6 0 0,1 0,34" fill="#020617" stroke="#64748b" strokeWidth="1" />

            {CD4008B_TOP_PINS.map((pin, idx) => {
              const px = 14 + idx * p4008Pitch;
              return (
                <g key={`4008-tl-${pin.p}`}>
                  <text x={px} y="9" textAnchor="middle" fill="#fcd34d" fontSize="6.6" fontFamily="monospace" fontWeight="800">
                    {pin.p}
                  </text>
                  <text x={px} y="17" textAnchor="middle" fill="#cbd5e1" fontSize="6.3" fontFamily="monospace">
                    {pin.n}
                  </text>
                </g>
              );
            })}
            {CD4008B_BOTTOM_PINS.map((pin, idx) => {
              const px = 14 + idx * p4008Pitch;
              return (
                <g key={`4008-bl-${pin.p}`}>
                  <text x={px} y="44" textAnchor="middle" fill="#cbd5e1" fontSize="6.3" fontFamily="monospace">
                    {pin.n}
                  </text>
                  <text x={px} y="52.5" textAnchor="middle" fill="#fcd34d" fontSize="6.6" fontFamily="monospace" fontWeight="800">
                    {pin.p}
                  </text>
                </g>
              );
            })}
            <text x="88" y="31" textAnchor="middle" fill="#67e8f9" fontSize="8.6" fontFamily="monospace" fontWeight="900">
              CD4008B · {st.stepBinary}{st.carryOut ? ' CO=1' : ''}
            </text>
          </g>

          {/* ============================================================
           * VERIFIED ADDRESS BUS WIRES: CD4008B S1..S4 (Pins 10,11,12,13)
           * -> CD4067B A(10), B(11), C(14), D(13) IN EXACT ORDER!
           * ========================================================== */}
          {ADDER_TO_MUX_ADDRESS_LINKS.map((lnk, idx) => {
            const src = pin4008Pos(lnk.adderPin);
            const dst = pin4067Pos(lnk.muxPin);
            const netId = `NET_${band}_ADDR_${lnk.bit}`;
            const bitHigh = ((st.selectedStep >> idx) & 1) === 1;
            let d: string;
            if (dst.side === 'bot') {
              // S1 (P10) -> A (P10), S2 (P11) -> B (P11): route cleanly right through inter-IC channel down to bottom pins 10, 11
              const midX = x4008 + 188 + idx * 8;
              const topY = y4008 - 22 - idx * 7;
              const botY = y4067 + 74 + idx * 7;
              d = `M ${src.x},${src.y} L ${src.x},${topY} L ${midX},${topY} L ${midX},${botY} L ${dst.x},${botY} L ${dst.x},${dst.y}`;
            } else {
              // S3 (P12) -> C (P14), S4 (P13) -> D (P13): clean upper bus straight across to top pins 14 & 13 (NO SWAP!)
              const topY = y4008 - 36 - (idx - 2) * 8;
              d = `M ${src.x},${src.y} L ${src.x},${topY} L ${dst.x},${topY} L ${dst.x},${dst.y}`;
            }
            return renderWire(`addr-${band}-${lnk.bit}`, netId, d, addrWireColors[idx], {
              width: bitHigh ? 2.4 : 1.9,
              activeSignal: bitHigh && selectedNetId === null,
              partId: 'cmos-digital',
              bandKey: band,
            });
          })}
        </g>

        {/* ============================================================
         * STAGE E: 6-LED LEVEL BAR + CD4067B 16:1 MUX (EXACT FIXED PINOUT)
         * ========================================================== */}
        <g>
          {/* Channel's OWN 6-LED Level Bar right above CD4067B */}
          <g transform={`translate(${x4067 + 12}, ${y0 + 82})`}>
            <rect x="0" y="0" width="234" height="36" rx="7" fill="#0f172a" stroke={accent} strokeWidth="1.3" />
            <text x="10" y="12" fill="#94a3b8" fontSize="7.4" fontFamily="monospace" fontWeight="800">
              {title} LEVEL ({st.ledCount}/6 LEDs)
            </text>
            <text x="224" y="12" textAnchor="end" fill={glow} fontSize="8" fontFamily="monospace" fontWeight="900">
              {st.ladderGainRelFlatDb >= 0 ? '+' : ''}
              {st.ladderGainRelFlatDb.toFixed(1)} dB
            </text>
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const lx = 26 + i * 36.4;
              const lit = i < st.ledCount;
              return (
                <g key={i} transform={`translate(${lx}, 25)`}>
                  {lit && <circle cx="0" cy="0" r="8.5" fill={glow} opacity="0.34" />}
                  <circle
                    cx="0"
                    cy="0"
                    r="5.5"
                    fill={lit ? glow : '#1e293b'}
                    stroke={lit ? '#ffffff' : '#475569'}
                    strokeWidth="0.95"
                  />
                </g>
              );
            })}
          </g>

          {/* CD4067B Power & INH (Pin 15 -> GND!) */}
          {renderWire(
            `4067-vdd-${band}`,
            'NET_VCC_9V',
            `M ${pin4067Pos(24).x},${pin4067Pos(24).y} L ${pin4067Pos(24).x},${pin4067Pos(24).y - 12}`,
            '#ef4444',
            { width: 2.2 },
          )}
          {renderWire(
            `4067-inh-${band}`,
            'NET_GND',
            `M ${pin4067Pos(15).x},${pin4067Pos(15).y} L ${pin4067Pos(15).x},${pin4067Pos(15).y - 14}`,
            '#2563eb',
            { width: 2.2 },
          )}
          <text x={pin4067Pos(15).x} y={pin4067Pos(15).y - 16} textAnchor="middle" fill="#1d4ed8" fontSize="6.5" fontFamily="monospace" fontWeight="900">
            GND
          </text>
          {renderWire(
            `4067-vss-${band}`,
            'NET_GND',
            `M ${pin4067Pos(12).x},${pin4067Pos(12).y} L ${pin4067Pos(12).x},${pin4067Pos(12).y + 12}`,
            '#2563eb',
            { width: 2.2 },
          )}

          {/* CD4067B DIP-24 PACKAGE */}
          <g transform={`translate(${x4067}, ${y4067})`}>
            {CD4067B_TOP_PINS.map((pin, idx) => {
              const px = 14 + idx * p4067Pitch;
              const isActTap = pin.n === `I${selStep}`;
              const pinNet =
                pin.p === 24
                  ? 'NET_VCC_9V'
                  : pin.p === 15
                    ? 'NET_GND'
                    : pin.p === 14
                      ? `NET_${band}_ADDR_C`
                      : pin.p === 13
                        ? `NET_${band}_ADDR_D`
                        : `NET_${band}_TAP_${Number(pin.n.slice(1))}`;
              const lit = selectedNetId === pinNet || isActTap;
              return (
                <g key={pin.p} onClick={(e) => pickNet(pinNet, e, 'cmos-digital', band)} className="cursor-pointer">
                  <title>{`CD4067B Pin ${pin.p} (${pin.n})`}</title>
                  <rect
                    x={px - 3}
                    y="-10"
                    width="6"
                    height="11"
                    rx="1"
                    fill={selectedNetId === pinNet ? '#facc15' : lit ? glow : '#cbd5e1'}
                    stroke="#334155"
                    strokeWidth="0.7"
                  />
                </g>
              );
            })}
            {CD4067B_BOTTOM_PINS.map((pin, idx) => {
              const px = 14 + idx * p4067Pitch;
              const isActTap = pin.n === `I${selStep}` || pin.n === 'COM';
              const pinNet =
                pin.p === 1
                  ? `NET_${band}_MUX_COM`
                  : pin.p === 10
                    ? `NET_${band}_ADDR_A`
                    : pin.p === 11
                      ? `NET_${band}_ADDR_B`
                      : pin.p === 12
                        ? 'NET_GND'
                        : `NET_${band}_TAP_${Number(pin.n.slice(1))}`;
              const lit = selectedNetId === pinNet || isActTap;
              return (
                <g key={pin.p} onClick={(e) => pickNet(pinNet, e, 'cmos-digital', band)} className="cursor-pointer">
                  <title>{`CD4067B Pin ${pin.p} (${pin.n})`}</title>
                  <rect
                    x={px - 3}
                    y="55"
                    width="6"
                    height="11"
                    rx="1"
                    fill={selectedNetId === pinNet ? '#facc15' : lit ? glow : '#cbd5e1'}
                    stroke="#334155"
                    strokeWidth="0.7"
                  />
                </g>
              );
            })}

            <rect
              x="0"
              y="0"
              width="256"
              height="56"
              rx="4"
              fill="#111827"
              stroke={isBandSelected ? glow : '#334155'}
              strokeWidth={isBandSelected ? 1.8 : 1.3}
            />
            <path d="M 0,22 A 6,6 0 0,1 0,34" fill="#020617" stroke="#64748b" strokeWidth="1" />

            {/* Live internal active mux route line from selected In pin -> Pin 1 COM */}
            <line
              x1={selMuxPos.x - x4067}
              y1={selMuxPos.side === 'top' ? 18 : 38}
              x2={comPos.x - x4067}
              y2={38}
              stroke={glow}
              strokeWidth="1.8"
              strokeDasharray="3 2"
              opacity="0.75"
            />

            {CD4067B_TOP_PINS.map((pin, idx) => {
              const px = 14 + idx * p4067Pitch;
              const isAct = pin.n === `I${selStep}`;
              return (
                <g key={`4067-tl-${pin.p}`}>
                  <text x={px} y="9" textAnchor="middle" fill="#fcd34d" fontSize="6.4" fontFamily="monospace" fontWeight="800">
                    {pin.p}
                  </text>
                  <text
                    x={px}
                    y="17"
                    textAnchor="middle"
                    fill={isAct ? glow : '#cbd5e1'}
                    fontSize="6.1"
                    fontFamily="monospace"
                    fontWeight={isAct ? '900' : '600'}
                  >
                    {pin.n}
                  </text>
                </g>
              );
            })}
            {CD4067B_BOTTOM_PINS.map((pin, idx) => {
              const px = 14 + idx * p4067Pitch;
              const isAct = pin.n === `I${selStep}` || pin.n === 'COM';
              return (
                <g key={`4067-bl-${pin.p}`}>
                  <text
                    x={px}
                    y="44"
                    textAnchor="middle"
                    fill={isAct ? glow : '#cbd5e1'}
                    fontSize="6.1"
                    fontFamily="monospace"
                    fontWeight={isAct ? '900' : '600'}
                  >
                    {pin.n}
                  </text>
                  <text x={px} y="52.5" textAnchor="middle" fill="#fcd34d" fontSize="6.4" fontFamily="monospace" fontWeight="800">
                    {pin.p}
                  </text>
                </g>
              );
            })}

            <text x="128" y="31" textAnchor="middle" fill={glow} fontSize="8.5" fontFamily="monospace" fontWeight="900">
              CD4067B · I{selStep}(P{selMuxPinNum})→COM(P1)
            </text>
          </g>
        </g>

        {/* ============================================================
         * STAGE F: COM (Pin 1) -> 220 nF -> QB BUFFER -> 4.7 µF -> 15k SUM RESISTOR
         * ========================================================== */}
        <g
          onClick={(e) => {
            e.stopPropagation();
            onSelectBand(band);
            onSelectPart('qb-buffer');
          }}
          className="cursor-pointer"
        >
          {/* Wire from CD4067B Pin 1 (COM) around right to 220 nF -> QB base */}
          {renderWire(
            `com-to-220nf-${band}`,
            `NET_${band}_MUX_COM`,
            `M ${comPos.x},${comPos.y} L ${comPos.x},${y0 + 332} L 1296,${y0 + 332} L 1296,${yQb} L 1304,${yQb}`,
            accent,
            { width: 2.5, partId: 'qb-buffer', bandKey: band },
          )}
          <CapacitorSymbol
            x={1322}
            y={yQb}
            valueLabel={`${params.cMuxOutNf}nF`}
            labelDy={-12}
            highlight={selectedNetId === `NET_${band}_MUX_COM`}
            onClick={(e) => pickNet(`NET_${band}_MUX_COM`, e, 'qb-buffer', band)}
          />
          {renderWire(
            `220nf-to-qb-${band}`,
            `NET_${band}_MUX_COM`,
            `M 1340,${yQb} L ${xQb - 16},${yQb}`,
            accent,
            { width: 2.4, partId: 'qb-buffer', bandKey: band },
          )}
          {/* 470k QB bias to Vref */}
          <AxialResistor
            x={1346}
            y={yQb - 42}
            ohms={params.rQbBiasOhm}
            vertical
            scale={0.78}
            label={fmtR(params.rQbBiasOhm)}
            labelDx={-24}
            labelDy={4}
          />
          <line x1="1346" y1={yQb} x2="1346" y2={yQb - 26} stroke={accent} strokeWidth="1.9" />
          <circle cx="1346" cy={yQb} r="2.8" fill={accent} />
          <VrefMarker x={1346} y={yQb - 70} highlight={selectedNetId === 'NET_VREF'} onClick={(e) => pickNet('NET_VREF', e)} />

          {/* QB 2N3904 + VA collector + 10k emitter */}
          {renderWire(`qb-va-${band}`, 'NET_VA', `M ${xQb + 8},${yQb - 40} L ${xQb + 8},${yQb - 16}`, '#ea580c', { width: 2 })}
          <text x={xQb + 8} y={yQb - 45} textAnchor="middle" fill="#c2410c" fontSize="7.4" fontFamily="monospace" fontWeight="900">
            VA
          </text>
          <BjtSymbol x={xQb} y={yQb} name={`QB_${chLetter}`} active={solved.dc.powered} />
          <line x1={xQb + 8} y1={yQb + 16} x2={xQb + 8} y2={yQb + 32} stroke="#475569" strokeWidth="2" />
          <AxialResistor x={xQb + 8} y={yQb + 50} ohms={params.rQbEmitterOhm} vertical scale={0.82} label={fmtR(params.rQbEmitterOhm)} labelDx={-24} labelDy={3} />
          <GroundSymbol x={xQb + 8} y={yQb + 72} highlight={selectedNetId === 'NET_GND'} onClick={(e) => pickNet('NET_GND', e)} />

          {/* QB emitter -> 4.7 µF polarized cap -> 15k summing resistor */}
          {renderWire(
            `qb-out-${band}`,
            `NET_${band}_QB_OUT`,
            `M ${xQb + 8},${yRsum} L 1404,${yRsum}`,
            accent,
            { width: 2.4, partId: 'qb-buffer', bandKey: band },
          )}
          <CapacitorSymbol
            x={1422}
            y={yRsum}
            valueLabel={`${params.cSumUf}µF`}
            polarized
            labelDy={-12}
            highlight={selectedNetId === `NET_${band}_QB_OUT`}
            onClick={(e) => pickNet(`NET_${band}_QB_OUT`, e, 'qb-buffer', band)}
          />
          <AxialResistor
            x={xRsum}
            y={yRsum}
            ohms={params.rSumOhm}
            label={`Rsum_${chLetter} ${fmtR(params.rSumOhm)}`}
            labelDy={-12}
            highlight={selectedNetId === 'NET_SUM_NODE'}
            onClick={(e) => pickNet('NET_SUM_NODE', e, 'qsum-amp', band)}
          />
          {/* Output lead of 15k summing resistor -> converging into shared Q_sum base summing bus */}
          {renderWire(
            `sum-branch-${band}`,
            'NET_SUM_NODE',
            `M ${xRsum + 20},${yRsum} L 1546,${yRsum} L 1546,356 L 1598,356`,
            '#10b981',
            { width: 2.8, partId: 'qsum-amp', bandKey: band },
          )}
        </g>
      </g>
    );
  };

  const activeNetInfo = selectedNetId ? netDescriptions[selectedNetId] : null;
  const lm386X = 1624;
  const lm386Y = 760;
  const lm386Pitch = 30;
  const lm386PinPos = (p: number) => {
    if (p >= 1 && p <= 4) return { x: lm386X + 18 + (p - 1) * lm386Pitch, y: lm386Y + 72 };
    return { x: lm386X + 18 + (8 - p) * lm386Pitch, y: lm386Y - 10 };
  };

  const spkX = 1860;
  const spkY = 970;
  const potY = 610;
  const potWiperY = potY + 42 - params.volumePotFraction * 42;

  return (
    <div className="w-full rounded-2xl border border-slate-300/60 dark:border-white/12 bg-[#060c1a] overflow-hidden shadow-2xl">
      {/* Top Interactive Header & Full-Net Highlight Inspector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-white/10 bg-slate-950/92">
        <div className="space-y-0.5">
          <div className="text-xs font-mono font-bold tracking-wider uppercase text-cyan-300">
            Complete 3-Channel Breadboard Schematic · Bass + Mid + Treble + LM386 Power Amp
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            Click ANY wire, IC pin, or component to highlight its entire net · Toggle DIP switches &amp; +1 buttons directly on each channel
          </div>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1.5 font-mono text-[11px]">
          <span className="text-slate-400 mr-1">Zoom:</span>
          {([100, 125, 150] as const).map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => setZoomPct(z)}
              className={`px-2.5 py-1 rounded-lg border cursor-pointer transition-colors ${
                zoomPct === z
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-bold'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              {z}%
            </button>
          ))}
        </div>
      </div>

      {/* Live Highlighted Net Banner (appears whenever any wire/pin/component is clicked) */}
      <div className="px-4 py-2 bg-[#091224] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        {activeNetInfo ? (
          <>
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: activeNetInfo.color, boxShadow: `0 0 8px ${activeNetInfo.color}` }}
              />
              <span className="font-bold text-amber-300">HIGHLIGHTED NET:</span>
              <span className="font-bold text-white">{activeNetInfo.label}</span>
              <span className="text-slate-400 hidden md:inline">—</span>
              <span className="text-cyan-200 truncate">{activeNetInfo.detail}</span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedNetId(null)}
              className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold cursor-pointer shrink-0"
            >
              Clear Highlight
            </button>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between w-full gap-2 text-[11px] text-slate-400">
            <span>
              Tip: Click any colored wire, ladder tap, CD4008B/CD4067B/LM386 pin, or the <strong className="text-emerald-300">Q_sum summing junction</strong> to highlight its full net.
            </span>
            <span className="text-emerald-300 font-bold">
              LM386 OUT: {solved.vOutSpeakerVpp.toFixed(2)} Vpp · {solved.pSpeakerMw.toFixed(1)} mW into {params.rSpeakerOhm} Ω
            </span>
          </div>
        )}
      </div>

      {/* Scrollable Full 3-Channel SVG Canvas */}
      <div
        className="w-full overflow-x-auto bg-[#060c1a]"
        onClick={() => setSelectedNetId(null)}
      >
        <svg
          viewBox="0 0 1980 1230"
          style={{ width: `${zoomPct}%`, minWidth: zoomPct === 100 ? '1320px' : `${Math.round(1320 * (zoomPct / 100))}px` }}
          className="h-auto block select-none"
          role="img"
          aria-label="Complete 3-channel 9V CMOS and 2N3904 analog audio equalizer with Bass, Mid, and Treble channels, 16-resistor ladders, verified CD4008B and CD4067B pinouts, summing node, Q_sum, Q_out, 10k volume pot, LM386 amplifier, Zobel network, and 8 ohm speaker"
        >
          <defs>
            <pattern id="eq3Grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#1e293b" strokeWidth="0.65" opacity="0.55" />
            </pattern>
            <radialGradient id="eqSpkCone" cx="45%" cy="44%" r="55%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="60%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>
          </defs>

          {/* Workbench Background */}
          <rect x="0" y="0" width="1980" height="1230" fill="#060c1a" />
          <rect x="0" y="0" width="1980" height="1230" fill="url(#eq3Grid)" />

          {/* Top Power / Reference Distribution Buses spanning whole board */}
          {renderWire('rail-9v', 'NET_VCC_9V', 'M 28,22 L 1952,22', '#ef4444', { width: 3.2, partId: 'power-rails' })}
          {renderWire('rail-va', 'NET_VA', 'M 28,36 L 1952,36', '#ea580c', { width: 2.6, dashed: true, partId: 'power-rails' })}
          {renderWire('rail-vref', 'NET_VREF', 'M 28,1208 L 1952,1208', '#7c3aed', { width: 2.8, partId: 'power-rails' })}
          {renderWire('rail-gnd', 'NET_GND', 'M 28,1220 L 1952,1220', '#2563eb', { width: 3.2, partId: 'power-rails' })}
          <text x="34" y="16" fill="#fca5a5" fontSize="9.5" fontFamily="monospace" fontWeight="900">
            +9 V DC SUPPLY RAIL ({solved.dc.vcc.toFixed(2)} V) → 3×CD4008B P16, 3×CD4067B P24, 3×DIP, LM386 P6
          </text>
          <text x="1948" y="16" textAnchor="end" fill="#fdba74" fontSize="9.5" fontFamily="monospace" fontWeight="900">
            VA = {solved.dc.va.toFixed(2)} V (22Ω / 470µF) · Vref = {solved.dc.vref.toFixed(2)} V (4.7k/4.7k/220µF)
          </text>
          <text x="34" y="1203" fill="#c4b5fd" fontSize="9" fontFamily="monospace" fontWeight="800">
            Vref = {solved.dc.vref.toFixed(2)} V REFERENCE BUS · GND = 0.00 V COMMON RETURN
          </text>

          {/* ==============================================================
           * LEFT SHARED FRONT-END: 9V SUPPLY / VA / Vref + C1 -> Q1 -> BUS
           * ============================================================ */}
          <g>
            {/* Supply & Vref Panel */}
            <rect
              x="22"
              y="60"
              width="214"
              height="350"
              rx="12"
              fill="#f4efe2"
              stroke={selectedPart === 'power-rails' ? '#f59e0b' : '#cbbfa5'}
              strokeWidth={selectedPart === 'power-rails' ? 2.5 : 1.5}
              onClick={(e) => {
                e.stopPropagation();
                onSelectPart('power-rails');
              }}
              className="cursor-pointer"
            />
            <rect x="30" y="66" width="198" height="22" rx="6" fill="#0f172a" />
            <text x="129" y="80" textAnchor="middle" fill="#fbbf24" fontSize="9.5" fontFamily="monospace" fontWeight="900">
              1. 9V SUPPLY · VA · Vref
            </text>

            {/* +9V -> 22 Ohm -> VA + 470 uF to GND */}
            {renderWire('sup-9v-drop', 'NET_VCC_9V', 'M 54,22 L 54,128 L 76,128', '#ef4444', { width: 2.6, partId: 'power-rails' })}
            <AxialResistor x={96} y={128} ohms={params.rDecoupleOhm} label={`${params.rDecoupleOhm}Ω`} labelDy={-12} />
            {renderWire('sup-va-out', 'NET_VA', 'M 116,128 L 194,128 L 194,36', '#ea580c', { width: 2.6, partId: 'power-rails' })}
            <circle cx="152" cy="128" r="3.3" fill="#ea580c" />
            <line x1="152" y1="128" x2="152" y2="146" stroke="#ea580c" strokeWidth="2.1" />
            <CapacitorSymbol x={152} y={164} valueLabel={`${params.cDecoupleUf}µF`} vertical polarized labelDx={30} labelDy={4} />
            <GroundSymbol x={152} y={184} highlight={selectedNetId === 'NET_GND'} onClick={(e) => pickNet('NET_GND', e)} />

            {/* VA -> 4.7k / 4.7k Divider -> Vref + 220 uF to GND */}
            {renderWire('vref-va-tap', 'NET_VA', 'M 94,128 L 94,220', '#ea580c', { width: 2.2, partId: 'power-rails' })}
            <AxialResistor x={94} y={240} ohms={params.rRefTopOhm} vertical label={fmtR(params.rRefTopOhm)} labelDx={-28} labelDy={3} />
            {renderWire('vref-mid', 'NET_VREF', 'M 94,260 L 94,284 M 94,274 L 166,274', '#7c3aed', { width: 2.5, partId: 'power-rails' })}
            <circle cx="94" cy="274" r="3.4" fill="#7c3aed" />
            <AxialResistor x={94} y={306} ohms={params.rRefBotOhm} vertical label={fmtR(params.rRefBotOhm)} labelDx={-28} labelDy={3} />
            <GroundSymbol x={94} y={330} highlight={selectedNetId === 'NET_GND'} onClick={(e) => pickNet('NET_GND', e)} />
            <CapacitorSymbol x={166} y={298} valueLabel={`${params.cRefUf}µF`} vertical polarized labelDx={28} labelDy={4} />
            <line x1="166" y1="274" x2="166" y2="280" stroke="#7c3aed" strokeWidth="2.2" />
            <GroundSymbol x={166} y={318} highlight={selectedNetId === 'NET_GND'} onClick={(e) => pickNet('NET_GND', e)} />
            <text x="129" y="370" textAnchor="middle" fill="#1e293b" fontSize="8.8" fontFamily="monospace" fontWeight="900">
              VA = {solved.dc.va.toFixed(2)} V · Vref = {solved.dc.vref.toFixed(2)} V
            </text>
            <text x="129" y="388" textAnchor="middle" fill="#475569" fontSize="7.6" fontFamily="monospace" fontWeight="700">
              I_analog = {solved.dc.totalAnalogCurrentMa.toFixed(1)} mA
            </text>

            {/* Q1 Input Buffer & Shared Audio Bus Panel */}
            <rect
              x="22"
              y="446"
              width="214"
              height="360"
              rx="12"
              fill="#f4efe2"
              stroke={selectedPart === 'input-q1' ? '#0284c7' : '#cbbfa5'}
              strokeWidth={selectedPart === 'input-q1' ? 2.5 : 1.5}
              onClick={(e) => {
                e.stopPropagation();
                onSelectPart('input-q1');
              }}
              className="cursor-pointer"
            />
            <rect x="30" y="452" width="198" height="22" rx="6" fill="#0f172a" />
            <text x="129" y="466" textAnchor="middle" fill="#38bdf8" fontSize="9.5" fontFamily="monospace" fontWeight="900">
              2. AUDIO IN → Q1 → BUS
            </text>

            <text x="46" y="574" fill="#0369a1" fontSize="8.5" fontFamily="monospace" fontWeight="900">IN</text>
            {renderWire('aud-in-wire', 'NET_AUDIO_IN', 'M 36,590 L 58,590', '#0284c7', { width: 2.6, partId: 'input-q1' })}
            <CapacitorSymbol x={76} y={590} valueLabel={`C1 ${params.cInUf}µF`} polarized labelDy={-14} />
            {renderWire('c1-to-q1', 'NET_AUDIO_IN', 'M 94,590 L 128,590', '#0284c7', { width: 2.5, partId: 'input-q1' })}
            {/* 220k base bias to Vref */}
            <AxialResistor x={112} y={544} ohms={params.rQ1BiasOhm} vertical scale={0.84} label={fmtR(params.rQ1BiasOhm)} labelDx={-26} labelDy={4} />
            <line x1="112" y1="590" x2="112" y2="561" stroke="#0284c7" strokeWidth="2" />
            <circle cx="112" cy="590" r="3" fill="#0284c7" />
            <VrefMarker x={112} y={518} highlight={selectedNetId === 'NET_VREF'} onClick={(e) => pickNet('NET_VREF', e)} />

            {/* Q1 2N3904 + VA collector + 3.3k emitter -> 10 µF -> BUS */}
            {renderWire('q1-va', 'NET_VA', 'M 152,510 L 152,574', '#ea580c', { width: 2.2 })}
            <text x="152" y="504" textAnchor="middle" fill="#c2410c" fontSize="7.6" fontFamily="monospace" fontWeight="900">VA</text>
            <BjtSymbol x={144} y={590} name="Q1" active={solved.dc.powered} />
            <line x1="152" y1="606" x2="152" y2="634" stroke="#475569" strokeWidth="2.1" />
            <AxialResistor x={152} y={654} ohms={params.rQ1EmitterOhm} vertical scale={0.88} label={fmtR(params.rQ1EmitterOhm)} labelDx={-28} labelDy={3} />
            <GroundSymbol x={152} y={676} highlight={selectedNetId === 'NET_GND'} onClick={(e) => pickNet('NET_GND', e)} />

            {/* 10 µF bus coupling cap -> 10k to Vref -> vertical BUS spine feeding all 3 filters */}
            {renderWire('q1-to-buscap', 'NET_BUS', 'M 152,620 L 174,620', '#0891b2', { width: 2.5, partId: 'input-q1' })}
            <CapacitorSymbol x={192} y={620} valueLabel={`${params.cBusUf}µF`} polarized labelDy={-14} />
            {renderWire('bus-spine', 'NET_BUS', 'M 210,620 L 232,620 M 232,174 L 232,946', '#0891b2', { width: 3.0, partId: 'input-q1' })}
            <circle cx="232" cy="620" r="4" fill="#0891b2" />
            <circle cx="232" cy="174" r="3.4" fill="#0891b2" />
            <circle cx="232" cy="560" r="3.4" fill="#0891b2" />
            <circle cx="232" cy="946" r="3.4" fill="#0891b2" />
            <AxialResistor x={208} y={666} ohms={params.rBusOhm} vertical scale={0.82} label={`Bus ${fmtR(params.rBusOhm)}`} labelDx={-26} labelDy={4} />
            <line x1="208" y1="620" x2="208" y2="650" stroke="#0891b2" strokeWidth="2" />
            <VrefMarker x={208} y={692} highlight={selectedNetId === 'NET_VREF'} onClick={(e) => pickNet('NET_VREF', e)} />

            <text x="129" y="756" textAnchor="middle" fill="#0f172a" fontSize="8.4" fontFamily="monospace" fontWeight="900">
              Vin = {params.inputAmplitudeVrms.toFixed(2)} Vrms
            </text>
            <text x="129" y="774" textAnchor="middle" fill="#475569" fontSize="7.6" fontFamily="monospace" fontWeight="700">
              Q1 VE={solved.dc.q1.ve.toFixed(2)}V · IE={solved.dc.q1.ieMa.toFixed(2)}mA
            </text>

            {/* Bottom-Left Verified Pinout Quick Reference Box */}
            <rect x="22" y="832" width="214" height="350" rx="12" fill="#0b1324" stroke="#334155" strokeWidth="1.4" />
            <text x="34" y="856" fill="#38bdf8" fontSize="9.5" fontFamily="monospace" fontWeight="900">
              VERIFIED IC PINOUT MAP
            </text>
            <text x="34" y="878" fill="#fcd34d" fontSize="8.2" fontFamily="monospace" fontWeight="800">CD4008B (4-Bit Adder ×3)</text>
            <text x="34" y="894" fill="#cbd5e1" fontSize="7.5" fontFamily="monospace">B0→A1(P7)  B1→A2(P5)</text>
            <text x="34" y="908" fill="#cbd5e1" fontSize="7.5" fontFamily="monospace">B2→A3(P3)  B3→A4(P1)</text>
            <text x="34" y="922" fill="#93c5fd" fontSize="7.5" fontFamily="monospace">B1..B4 (P6,4,2,15) → GND</text>
            <text x="34" y="936" fill="#6ee7b7" fontSize="7.5" fontFamily="monospace">+1 Btn + 10k PD → CI(P9)</text>
            <text x="34" y="950" fill="#fca5a5" fontSize="7.5" fontFamily="monospace">S1..S4 = Pins 10,11,12,13</text>

            <text x="34" y="976" fill="#fcd34d" fontSize="8.2" fontFamily="monospace" fontWeight="800">CD4067B (16:1 Mux ×3)</text>
            <text x="34" y="992" fill="#cbd5e1" fontSize="7.5" fontFamily="monospace">S1→A(P10)  S2→B(P11)</text>
            <text x="34" y="1006" fill="#6ee7b7" fontSize="7.5" fontFamily="monospace">S3→C(P14)  S4→D(P13)</text>
            <text x="34" y="1020" fill="#93c5fd" fontSize="7.5" fontFamily="monospace">INH(P15)→GND · COM=P1</text>
            <text x="34" y="1034" fill="#cbd5e1" fontSize="7.5" fontFamily="monospace">VDD=P24 · VSS=P12</text>
            <text x="34" y="1048" fill="#cbd5e1" fontSize="7.5" fontFamily="monospace">I0..I7=P9..2 · I8..15=P23..16</text>

            <text x="34" y="1074" fill="#fcd34d" fontSize="8.2" fontFamily="monospace" fontWeight="800">LM386 Power Amp (DIP-8)</text>
            <text x="34" y="1090" fill="#cbd5e1" fontSize="7.5" fontFamily="monospace">P1,P8: OPEN (Gain = 20×)</text>
            <text x="34" y="1104" fill="#93c5fd" fontSize="7.5" fontFamily="monospace">P2,P4: GND · P3: 10k Wiper</text>
            <text x="34" y="1118" fill="#fca5a5" fontSize="7.5" fontFamily="monospace">P6: +9V + 100µF→GND</text>
            <text x="34" y="1132" fill="#cbd5e1" fontSize="7.5" fontFamily="monospace">P7: 10µF→GND</text>
            <text x="34" y="1146" fill="#f9a8d4" fontSize="7.5" fontFamily="monospace">P5: 220µF→8Ω + 10Ω/47nF</text>
            <text x="34" y="1168" fill={solved.wiring.passed ? '#34d399' : '#f43f5e'} fontSize="8.2" fontFamily="monospace" fontWeight="900">
              {solved.wiring.passed ? '✓ ALL 3 CHANNELS VERIFIED' : '✗ WIRING ERROR'}
            </text>
          </g>

          {/* ==============================================================
           * CENTER MAIN: ALL THREE COMPLETE CHANNELS (BASS, MID, TREBLE)
           * ============================================================ */}
          {renderChannel('bass', 60, 'BASS', '#0284c7', '#38bdf8', solved.bass, params.bassDip, params.bassCarryIn)}
          {renderChannel('mid', 446, 'MID', '#059669', '#34d399', solved.mid, params.midDip, params.midCarryIn)}
          {renderChannel('treble', 832, 'TREBLE', '#d97706', '#fbbf24', solved.treble, params.trebleDip, params.trebleCarryIn)}

          {/* ==============================================================
           * RIGHT SHARED BACK-END: SUMMING NODE -> Q_sum -> Q_out -> 10uF ->
           * 10k VOL POT -> LM386 DIP-8 -> 220uF + ZOBEL -> 8 OHM SPEAKER
           * ============================================================ */}
          <g>
            {/* Outer Output Stage Breadboard Panel */}
            <rect
              x="1532"
              y="60"
              width="426"
              height="1122"
              rx="12"
              fill="#f4efe2"
              stroke={selectedPart === 'qsum-amp' || selectedPart === 'qout-speaker' ? '#10b981' : '#cbbfa5'}
              strokeWidth={selectedPart === 'qsum-amp' || selectedPart === 'qout-speaker' ? 2.5 : 1.5}
              onClick={(e) => {
                e.stopPropagation();
                onSelectPart('qsum-amp');
              }}
              className="cursor-pointer"
            />
            <rect x="1540" y="66" width="410" height="22" rx="6" fill="#0f172a" />
            <text x="1745" y="80" textAnchor="middle" fill="#34d399" fontSize="9.8" fontFamily="monospace" fontWeight="900">
              3. SUM NODE → Q_sum → Q_out → 10k POT → LM386 → 8 Ω SPEAKER
            </text>

            {/* --- SHARED SUMMING JUNCTION (ALL THREE 15k RESISTORS MEET HERE!) --- */}
            <g onClick={(e) => pickNet('NET_SUM_NODE', e, 'qsum-amp')} className="cursor-pointer">
              <circle
                cx="1546"
                cy="356"
                r={selectedNetId === 'NET_SUM_NODE' ? 8 : 5.5}
                fill={selectedNetId === 'NET_SUM_NODE' ? '#facc15' : '#10b981'}
                stroke="#0f172a"
                strokeWidth="1.5"
              />
              <text x="1554" y="346" fill="#047857" fontSize="8.2" fontFamily="monospace" fontWeight="900">
                SUM (3×15k)
              </text>
            </g>

            {/* Q_sum Bias (150k to VA, 18k to GND) + Q_sum CE (RC 4.7k, RE 300 Ohm) */}
            {renderWire('qsum-va-top', 'NET_VA', 'M 1582,110 L 1622,110 M 1582,110 L 1582,250 M 1622,110 L 1622,250', '#ea580c', { width: 2.2 })}
            <text x="1602" y="104" textAnchor="middle" fill="#c2410c" fontSize="7.8" fontFamily="monospace" fontWeight="900">VA</text>
            <AxialResistor x={1582} y={272} ohms={params.rSumBiasTopOhm} vertical label={fmtR(params.rSumBiasTopOhm)} labelDx={-26} labelDy={4} />
            <line x1="1582" y1="292" x2="1582" y2="394" stroke="#10b981" strokeWidth="2.1" />
            <circle cx="1582" cy="356" r="3.2" fill="#10b981" />
            <AxialResistor x={1582} y={414} ohms={params.rSumBiasBotOhm} vertical label={fmtR(params.rSumBiasBotOhm)} labelDx={-26} labelDy={4} />
            <GroundSymbol x={1582} y={436} highlight={selectedNetId === 'NET_GND'} onClick={(e) => pickNet('NET_GND', e)} />

            {/* RC 4.7k -> Q_sum Collector -> Q_out Base */}
            <AxialResistor x={1622} y={272} ohms={params.rSumCollectorOhm} vertical label={`RC ${fmtR(params.rSumCollectorOhm)}`} labelDx={32} labelDy={4} />
            <BjtSymbol x={1614} y={356} name="Q_sum" active={solved.dc.powered} highlight={selectedNetId === 'NET_SUM_NODE'} />
            {/* RE 300 Ohm unbypassed */}
            <line x1="1622" y1="372" x2="1622" y2="394" stroke="#475569" strokeWidth="2.1" />
            <AxialResistor x={1622} y={414} ohms={params.rSumEmitterOhm} vertical label={`RE ${fmtR(params.rSumEmitterOhm)}`} labelDx={34} labelDy={4} />
            <GroundSymbol x={1622} y={436} highlight={selectedNetId === 'NET_GND'} onClick={(e) => pickNet('NET_GND', e)} />

            {/* Q_sum Collector -> Q_out Base */}
            {renderWire('qsum-to-qout', 'NET_QSUM_COL', 'M 1622,292 L 1622,340 M 1622,316 L 1764,316 L 1764,356 L 1776,356', '#059669', { width: 2.6, partId: 'qsum-amp' })}
            <circle cx="1622" cy="316" r="3.3" fill="#059669" />

            {/* Q_out Emitter Follower (3.3k emitter to GND) */}
            {renderWire('qout-va', 'NET_VA', 'M 1800,110 L 1800,340', '#ea580c', { width: 2.2 })}
            <text x="1800" y="104" textAnchor="middle" fill="#c2410c" fontSize="7.8" fontFamily="monospace" fontWeight="900">VA</text>
            <BjtSymbol x={1792} y={356} name="Q_out" active={solved.dc.powered} />
            <line x1="1800" y1="372" x2="1800" y2="410" stroke="#475569" strokeWidth="2.1" />
            <AxialResistor x={1800} y={430} ohms={params.rQoutEmitterOhm} vertical label={fmtR(params.rQoutEmitterOhm)} labelDx={30} labelDy={4} />
            <GroundSymbol x={1800} y={454} highlight={selectedNetId === 'NET_GND'} onClick={(e) => pickNet('NET_GND', e)} />

            {/* Q_sum / Q_out Live Bias Readout */}
            <rect x="1552" y="132" width="218" height="72" rx="8" fill="#0f172a" stroke="#1e293b" />
            <text x="1564" y="150" fill="#34d399" fontSize="8.6" fontFamily="monospace" fontWeight="900">
              Q_sum CE · Av ≈ {solved.dc.qSum.avApprox.toFixed(1)}×
            </text>
            <text x="1564" y="166" fill="#cbd5e1" fontSize="7.8" fontFamily="monospace">
              VC={solved.dc.qSum.vc.toFixed(2)}V · VE={solved.dc.qSum.ve.toFixed(2)}V · IE={solved.dc.qSum.ieMa.toFixed(2)}mA
            </text>
            <text x="1564" y="182" fill="#7dd3fc" fontSize="7.8" fontFamily="monospace">
              Q_out VE={solved.dc.qOut.ve.toFixed(2)}V · Vpk={solved.vOutPeakLineV.toFixed(2)}V
            </text>
            <text x="1564" y="196" fill={solved.isQsumClipping ? '#fb7185' : '#94a3b8'} fontSize="7.4" fontFamily="monospace" fontWeight="800">
              {solved.isQsumClipping ? '⚠ Q_sum HEADROOM CLIP!' : `Max clean: ${solved.dc.qSum.maxUnclippedPeakV.toFixed(2)} Vpk`}
            </text>

            {/* --- Q_out EMITTER -> 10 µF (+ toward emitter!) -> 10 kΩ VOLUME POTENTIOMETER -> LM386 PIN 3 --- */}
            {renderWire('qout-to-cap', 'NET_QOUT_POT', 'M 1800,392 L 1882,392 L 1882,534 L 1766,534', '#0ea5e9', { width: 2.6, partId: 'qout-speaker' })}
            {/* Polarized 10 uF cap with '+' explicitly oriented toward Q_out emitter (right side -> flipPolarity=true!) */}
            <CapacitorSymbol
              x={1748}
              y={534}
              valueLabel={`${params.cOutUf}µF (+→Q_out)`}
              polarized
              flipPolarity
              labelDy={-14}
              highlight={selectedNetId === 'NET_QOUT_POT'}
              onClick={(e) => pickNet('NET_QOUT_POT', e, 'qout-speaker')}
            />
            {renderWire('cap-to-pot-top', 'NET_QOUT_POT', `M 1730,534 L 1600,534 L 1600,${potY}`, '#0ea5e9', { width: 2.6, partId: 'qout-speaker' })}

            {/* 10 kΩ Volume Potentiometer Symbol (Top, Wiper, Bottom->GND) */}
            <g
              onClick={(e) => {
                e.stopPropagation();
                onSelectPart('qout-speaker');
                pickNet('NET_LM386_IN', e, 'qout-speaker');
              }}
              className="cursor-pointer"
            >
              <rect x="1552" y={potY - 12} width="128" height="82" rx="8" fill="rgba(245,158,11,0.12)" stroke="#d97706" strokeWidth="1.2" />
              {/* Vertical 10k resistor body */}
              <rect x="1593" y={potY} width="14" height="44" rx="3" fill="#e7c792" stroke="#7c5d32" strokeWidth="1.2" />
              <line x1="1600" y1={potY + 44} x2="1600" y2={potY + 56} stroke="#475569" strokeWidth="2" />
              <GroundSymbol x={1600} y={potY + 56} highlight={selectedNetId === 'NET_GND'} onClick={(e) => pickNet('NET_GND', e)} />
              {/* Wiper arrow */}
              <polygon points={`1609,${potWiperY} 1618,${potWiperY - 4.5} 1618,${potWiperY + 4.5}`} fill="#d97706" />
              <text x="1638" y={potY + 12} fill="#0f172a" fontSize="8.5" fontFamily="monospace" fontWeight="900">
                10k VOL POT
              </text>
              <text x="1638" y={potY + 26} fill="#b45309" fontSize="8.5" fontFamily="monospace" fontWeight="900">
                Wiper {Math.round(params.volumePotFraction * 100)}%
              </text>
              <text x="1638" y={potY + 40} fill="#475569" fontSize="7.4" fontFamily="monospace">
                {solved.vLm386InRmsMv.toFixed(1)} mVrms
              </text>
            </g>

            {/* Wiper wire -> LM386 Pin 3 (+IN) */}
            {renderWire(
              'pot-wiper-to-lm386',
              'NET_LM386_IN',
              `M 1616,${potWiperY} L 1702,${potWiperY} L 1702,866 L ${lm386PinPos(3).x},866 L ${lm386PinPos(3).x},${lm386PinPos(3).y}`,
              '#f59e0b',
              { width: 2.8, partId: 'qout-speaker' },
            )}

            {/* ============================================================
             * LM386 POWER AMPLIFIER (DIP-8) + 100µF + 10µF + 220µF + ZOBEL + 8Ω SPK
             * ========================================================== */}
            {/* Pin 2 (-IN) & Pin 4 (GND) -> GND */}
            {renderWire('lm386-p2-gnd', 'NET_GND', `M ${lm386PinPos(2).x},${lm386PinPos(2).y} L ${lm386PinPos(2).x},${lm386PinPos(2).y + 20}`, '#2563eb', { width: 2.3 })}
            <GroundSymbol x={lm386PinPos(2).x} y={lm386PinPos(2).y + 20} highlight={selectedNetId === 'NET_GND'} onClick={(e) => pickNet('NET_GND', e)} />
            {renderWire('lm386-p4-gnd', 'NET_GND', `M ${lm386PinPos(4).x},${lm386PinPos(4).y} L ${lm386PinPos(4).x},${lm386PinPos(4).y + 20}`, '#2563eb', { width: 2.3 })}
            <GroundSymbol x={lm386PinPos(4).x} y={lm386PinPos(4).y + 20} highlight={selectedNetId === 'NET_GND'} onClick={(e) => pickNet('NET_GND', e)} />

            {/* Pin 1 & Pin 8: OPEN (Gain = 20) */}
            <text x={lm386PinPos(1).x} y={lm386PinPos(1).y + 14} textAnchor="middle" fill="#64748b" fontSize="6.8" fontFamily="monospace" fontWeight="800">
              OPEN
            </text>
            <text x={lm386PinPos(8).x} y={lm386PinPos(8).y - 6} textAnchor="middle" fill="#64748b" fontSize="6.8" fontFamily="monospace" fontWeight="800">
              OPEN
            </text>

            {/* Pin 7 (BYPASS) -> 10 µF polarized cap to GND */}
            <line x1={lm386PinPos(7).x} y1={lm386PinPos(7).y} x2={lm386PinPos(7).x} y2={lm386Y - 30} stroke="#475569" strokeWidth="2.1" />
            <CapacitorSymbol x={lm386PinPos(7).x} y={lm386Y - 48} valueLabel={`${params.cLm386BypassUf}µF`} vertical polarized labelDx={-28} labelDy={4} />
            <GroundSymbol x={lm386PinPos(7).x} y={lm386Y - 76} highlight={selectedNetId === 'NET_GND'} onClick={(e) => pickNet('NET_GND', e)} />

            {/* Pin 6 (VS) -> +9V with 100 µF decoupling cap to GND */}
            {renderWire('lm386-vs', 'NET_VCC_9V', `M ${lm386PinPos(6).x},${lm386PinPos(6).y} L ${lm386PinPos(6).x},${lm386Y - 48} L 1796,${lm386Y - 48} L 1796,22`, '#ef4444', { width: 2.5, partId: 'qout-speaker' })}
            <circle cx={lm386PinPos(6).x} cy={lm386Y - 48} r="3.2" fill="#ef4444" />
            <CapacitorSymbol x={1754} y={lm386Y - 48} valueLabel={`${params.cLm386SupplyUf}µF`} polarized labelDy={-13} />
            <GroundSymbol x={1778} y={lm386Y - 48} highlight={selectedNetId === 'NET_GND'} onClick={(e) => pickNet('NET_GND', e)} />

            {/* LM386 DIP-8 PACKAGE */}
            <g transform={`translate(${lm386X}, ${lm386Y})`} onClick={(e) => { e.stopPropagation(); onSelectPart('qout-speaker'); }} className="cursor-pointer">
              {LM386_TOP_PINS.map((pin, idx) => {
                const px = 18 + idx * lm386Pitch;
                const pNet = pin.p === 6 ? 'NET_VCC_9V' : pin.p === 5 ? 'NET_LM386_OUT' : 'NET_GND';
                return (
                  <rect
                    key={pin.p}
                    x={px - 3.5}
                    y="-12"
                    width="7"
                    height="12"
                    rx="1"
                    fill={selectedNetId === pNet ? '#facc15' : '#cbd5e1'}
                    stroke="#334155"
                    strokeWidth="0.8"
                    onClick={(e) => pickNet(pNet, e, 'qout-speaker')}
                  />
                );
              })}
              {LM386_BOTTOM_PINS.map((pin, idx) => {
                const px = 18 + idx * lm386Pitch;
                const pNet = pin.p === 3 ? 'NET_LM386_IN' : 'NET_GND';
                return (
                  <rect
                    key={pin.p}
                    x={px - 3.5}
                    y="62"
                    width="7"
                    height="12"
                    rx="1"
                    fill={selectedNetId === pNet ? '#facc15' : '#cbd5e1'}
                    stroke="#334155"
                    strokeWidth="0.8"
                    onClick={(e) => pickNet(pNet, e, 'qout-speaker')}
                  />
                );
              })}
              <rect x="0" y="0" width="128" height="62" rx="5" fill="#111827" stroke={solved.isLm386SoftClipping ? '#f43f5e' : '#f59e0b'} strokeWidth="2" />
              <path d="M 0,25 A 6,6 0 0,1 0,37" fill="#020617" stroke="#64748b" strokeWidth="1" />
              {LM386_TOP_PINS.map((pin, idx) => {
                const px = 18 + idx * lm386Pitch;
                return (
                  <g key={`386-tl-${pin.p}`}>
                    <text x={px} y="10" textAnchor="middle" fill="#fcd34d" fontSize="7.2" fontFamily="monospace" fontWeight="900">{pin.p}</text>
                    <text x={px} y="19" textAnchor="middle" fill="#cbd5e1" fontSize="6.6" fontFamily="monospace">{pin.n}</text>
                  </g>
                );
              })}
              {LM386_BOTTOM_PINS.map((pin, idx) => {
                const px = 18 + idx * lm386Pitch;
                return (
                  <g key={`386-bl-${pin.p}`}>
                    <text x={px} y="49" textAnchor="middle" fill="#cbd5e1" fontSize="6.6" fontFamily="monospace">{pin.n}</text>
                    <text x={px} y="58" textAnchor="middle" fill="#fcd34d" fontSize="7.2" fontFamily="monospace" fontWeight="900">{pin.p}</text>
                  </g>
                );
              })}
              <text x="64" y="34" textAnchor="middle" fill="#fbbf24" fontSize="9.5" fontFamily="monospace" fontWeight="900">
                LM386 · Av=20
              </text>
            </g>

            {/* Pin 5 (VOUT) -> 220 µF (+ toward Pin 5!) -> 8 Ω Speaker + Zobel (10 Ω + 47 nF -> GND) */}
            {renderWire(
              'lm386-vout-wire',
              'NET_LM386_OUT',
              `M ${lm386PinPos(5).x},${lm386PinPos(5).y} L ${lm386PinPos(5).x},${lm386Y - 22} L 1824,${lm386Y - 22} L 1824,884`,
              '#ec4899',
              { width: 2.8, partId: 'qout-speaker' },
            )}
            <circle cx="1824" cy="816" r="3.4" fill="#ec4899" />

            {/* Zobel Network from Pin 5 node (1824, 816): 10 Ohm in series with 47 nF -> GND */}
            {renderWire('zobel-tap', 'NET_LM386_OUT', 'M 1824,816 L 1882,816', '#ec4899', { width: 2.2, partId: 'qout-speaker' })}
            <AxialResistor x={1864} y={816} ohms={params.rZobelOhm} scale={0.82} label={`Zobel ${params.rZobelOhm}Ω`} labelDy={-11} />
            <line x1="1882" y1="816" x2="1912" y2="816" stroke="#ec4899" strokeWidth="2" />
            <CapacitorSymbol x={1912} y={836} valueLabel={`${params.cZobelNf}nF`} vertical labelDx={24} labelDy={4} />
            <GroundSymbol x={1912} y={856} highlight={selectedNetId === 'NET_GND'} onClick={(e) => pickNet('NET_GND', e)} />

            {/* 220 µF Output Coupling Cap (+ toward Pin 5 = top!) */}
            <CapacitorSymbol
              x={1824}
              y={902}
              valueLabel={`${params.cLm386OutUf}µF (+→P5)`}
              vertical
              polarized
              labelDx={-48}
              labelDy={4}
              highlight={selectedNetId === 'NET_LM386_OUT'}
              onClick={(e) => pickNet('NET_LM386_OUT', e, 'qout-speaker')}
            />
            {renderWire('cap-to-spk', 'NET_SPEAKER', `M 1824,920 L 1824,946 L ${spkX - 42},946`, '#f43f5e', { width: 3.0, partId: 'qout-speaker' })}

            {/* Animated 8 Ω Speaker */}
            <g
              transform={`translate(${spkX}, ${spkY})`}
              onClick={(e) => pickNet('NET_SPEAKER', e, 'qout-speaker')}
              className="cursor-pointer"
            >
              <rect x="-66" y="-58" width="132" height="148" rx="14" fill="#0f172a" stroke={activeAudio ? '#34d399' : '#334155'} strokeWidth="1.8" />
              <text x="0" y="-42" textAnchor="middle" fill="#f8fafc" fontSize="9.2" fontFamily="monospace" fontWeight="900">
                {params.rSpeakerOhm} Ω SPEAKER
              </text>
              {activeAudio && (
                <>
                  <circle cx="0" cy="4" r={36 + effectiveExcursion * 13} fill="none" stroke="#34d399" strokeWidth="2" opacity={0.18 + effectiveExcursion * 0.55} />
                  <circle cx="0" cy="4" r={45 + effectiveExcursion * 16} fill="none" stroke="#38bdf8" strokeWidth="1.4" opacity={0.12 + effectiveExcursion * 0.38} />
                </>
              )}
              <circle cx="0" cy="4" r="34" fill="#1e293b" stroke="#64748b" strokeWidth="1.8" />
              <circle cx="0" cy="4" r={27 + effectiveExcursion * 2.4} fill="url(#eqSpkCone)" stroke="#475569" strokeWidth="1.2" />
              <circle cx="0" cy="4" r={10 + effectiveExcursion * 1.8} fill="#020617" stroke="#94a3b8" strokeWidth="1" />
              <text x="0" y="54" textAnchor="middle" fill="#fbbf24" fontSize="10" fontFamily="monospace" fontWeight="900">
                {solved.pSpeakerMw.toFixed(1)} mW
              </text>
              <text x="0" y="68" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontFamily="monospace">
                {solved.vOutSpeakerVpp.toFixed(2)} Vpp ({solved.vOutSpeakerRmsMv.toFixed(0)} mVrms)
              </text>
              <text x="0" y="81" textAnchor="middle" fill={solved.isLm386SoftClipping ? '#fb7185' : '#34d399'} fontSize="7.4" fontFamily="monospace" fontWeight="900">
                {solved.isLm386SoftClipping ? 'SOFT-CLIP ~7 Vpp' : `CLEAN (<${solved.dc.lm386.maxVpp.toFixed(1)} Vpp)`}
              </text>
            </g>

            {/* Speaker GND return */}
            {renderWire('spk-gnd', 'NET_GND', `M ${spkX},1060 L ${spkX},1086`, '#2563eb', { width: 2.5 })}
            <GroundSymbol x={spkX} y={1086} highlight={selectedNetId === 'NET_GND'} onClick={(e) => pickNet('NET_GND', e)} />

            {/* LM386 Power Summary Box at Bottom-Left of Output Panel */}
            <rect x="1550" y="924" width="230" height="196" rx="10" fill="#0f172a" stroke={solved.isLm386SoftClipping ? '#f43f5e' : '#334155'} strokeWidth="1.4" />
            <text x="1564" y="946" fill="#fbbf24" fontSize="9.2" fontFamily="monospace" fontWeight="900">
              LM386 POWER OUTPUT
            </text>
            <text x="1564" y="968" fill="#ffffff" fontSize="14" fontFamily="monospace" fontWeight="900">
              {solved.pSpeakerMw.toFixed(1)} mW
            </text>
            <text x="1564" y="986" fill="#7dd3fc" fontSize="8.2" fontFamily="monospace">
              V_out: {solved.vOutSpeakerVpp.toFixed(2)} Vpp / {solved.vOutSpeakerRmsV.toFixed(2)} Vrms
            </text>
            <text x="1564" y="1002" fill="#cbd5e1" fontSize="8" fontFamily="monospace">
              Limit: ~{solved.dc.lm386.maxVpp.toFixed(1)} Vpp (soft-clip)
            </text>
            <text x="1564" y="1018" fill="#cbd5e1" fontSize="8" fontFamily="monospace">
              10k Pot: {Math.round(params.volumePotFraction * 100)}% → {solved.vLm386InRmsMv.toFixed(1)} mV
            </text>
            <text x="1564" y="1034" fill="#cbd5e1" fontSize="8" fontFamily="monospace">
              Gain: 20× (P1 &amp; P8 open)
            </text>
            <text x="1564" y="1050" fill="#f9a8d4" fontSize="8" fontFamily="monospace">
              Zobel: {params.rZobelOhm}Ω + {params.cZobelNf}nF (P5→GND)
            </text>
            <text x="1564" y="1070" fill="#94a3b8" fontSize="7.6" fontFamily="monospace">
              P6: +9V+100µF · P7: 10µF→GND
            </text>
            <text x="1564" y="1086" fill="#94a3b8" fontSize="7.6" fontFamily="monospace">
              P5→220µF (+→P5)→{params.rSpeakerOhm}Ω Spk
            </text>
            <text x="1564" y="1106" fill={solved.isLm386SoftClipping ? '#fb7185' : '#34d399'} fontSize="8.2" fontFamily="monospace" fontWeight="900">
              {solved.isLm386SoftClipping ? '⚠ SOFT-CLIPPING ACTIVE' : '✓ LINEAR SPEAKER DRIVE'}
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
};
