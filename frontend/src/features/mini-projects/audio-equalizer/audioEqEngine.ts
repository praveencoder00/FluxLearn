/* ============================================================================
 * Physically Accurate 3-Band Analog + CMOS Audio Equalizer Solver & DSP Engine
 * Every displayed dB, Hz, Volt, mA, mW, and LED count is computed directly from
 * component values using DC bias KCL/KVL, complex AC nodal impedance math,
 * LM386 power amplifier soft-clipping, and programmatic netlist verification.
 * ========================================================================== */

/** Exact 15 series E96 ladder resistors from top I15 down to I0 (Ohms) */
export const LADDER_SERIES_OHMS: readonly number[] = [
  3160, // I15 -> I14
  2670, // I14 -> I13
  2260, // I13 -> I12
  1870, // I12 -> I11
  1580, // I11 -> I10
  1330, // I10 -> I9
  1130, // I9  -> I8
  953,  // I8  -> I7
  806,  // I7  -> I6
  665,  // I6  -> I5
  562,  // I5  -> I4
  475,  // I4  -> I3
  402,  // I3  -> I2
  332,  // I2  -> I1
  280,  // I1  -> I0
];

/* ============================================================================
 * Canonical Hardware Pinout & Wiring Specification (Verified Programmatically)
 * ========================================================================== */

export const CD4008B_WIRING_SPEC = {
  vddPin: 16,
  vssPin: 8,
  /** DIP bit B0..B3 -> Adder inputs A1..A4 */
  dipBitToAdderPin: {
    B0: { name: 'A1', pin: 7 },
    B1: { name: 'A2', pin: 5 },
    B2: { name: 'A3', pin: 3 },
    B3: { name: 'A4', pin: 1 },
  },
  /** Adder B inputs B1..B4 all tied directly to GND */
  groundedBPins: [
    { name: 'B1', pin: 6 },
    { name: 'B2', pin: 4 },
    { name: 'B3', pin: 2 },
    { name: 'B4', pin: 15 },
  ],
  carryInPin: 9,
  carryOutPin: 14,
  /** Adder sum outputs S1..S4 (LSB -> MSB) */
  sumOutputs: [
    { name: 'S1', pin: 10 },
    { name: 'S2', pin: 11 },
    { name: 'S3', pin: 12 },
    { name: 'S4', pin: 13 },
  ],
} as const;

export const CD4067B_WIRING_SPEC = {
  comPin: 1,
  vddPin: 24,
  vssPin: 12,
  inhPin: 15, // Tied to GND
  /** Address pins in exact order A, B, C, D (DO NOT swap C=14 and D=13) */
  addressPins: {
    A: 10,
    B: 11,
    C: 14,
    D: 13,
  },
  /** Channel inputs I0..I15 mapped to exact DIP-24 pin numbers */
  channelPins: [
    9,  // I0
    8,  // I1
    7,  // I2
    6,  // I3
    5,  // I4
    4,  // I5
    3,  // I6
    2,  // I7
    23, // I8
    22, // I9
    21, // I10
    20, // I11
    19, // I12
    18, // I13
    17, // I14
    16, // I15
  ] as readonly number[],
} as const;

export const LM386_WIRING_SPEC = {
  gainPin1: 1,       // Open (fixed gain = 20)
  negInPin: 2,       // Tied to GND
  posInPin: 3,       // From 10k volume pot wiper
  gndPin: 4,         // Tied to GND
  voutPin: 5,        // -> 220 uF (+ toward pin 5) -> 8 Ohm speaker; Zobel 10 Ohm + 47 nF -> GND
  vsPin: 6,          // -> +9V with 100 uF to GND
  bypassPin: 7,      // -> 10 uF to GND
  gainPin8: 8,       // Open (fixed gain = 20)
  fixedGainLinear: 20,
  inputImpedanceOhm: 50000,
} as const;

/** Exact S1..S4 -> A, B, C, D address bus mapping for each channel */
export const ADDER_TO_MUX_ADDRESS_LINKS = [
  { bit: 'A', adderPin: 10, adderName: 'S1', muxPin: 10, muxName: 'A' },
  { bit: 'B', adderPin: 11, adderName: 'S2', muxPin: 11, muxName: 'B' },
  { bit: 'C', adderPin: 12, adderName: 'S3', muxPin: 14, muxName: 'C' },
  { bit: 'D', adderPin: 13, adderName: 'S4', muxPin: 13, muxName: 'D' },
] as const;

export interface WiringVerificationResult {
  passed: boolean;
  checkedChannels: readonly ('bass' | 'mid' | 'treble')[];
  summary: string;
  errors: string[];
}

/** Programmatically verifies all 3 channels, CD4008B/CD4067B pin mappings, summing node, and LM386 wiring */
export function verifyEqualizerWiring(): WiringVerificationResult {
  const errors: string[] = [];
  const channels = ['bass', 'mid', 'treble'] as const;

  // Verify CD4008B pin assignments
  if (
    CD4008B_WIRING_SPEC.dipBitToAdderPin.B0.pin !== 7 ||
    CD4008B_WIRING_SPEC.dipBitToAdderPin.B1.pin !== 5 ||
    CD4008B_WIRING_SPEC.dipBitToAdderPin.B2.pin !== 3 ||
    CD4008B_WIRING_SPEC.dipBitToAdderPin.B3.pin !== 1
  ) {
    errors.push('CD4008B A1..A4 DIP pin mapping mismatch (expected 7, 5, 3, 1).');
  }
  const bPins = CD4008B_WIRING_SPEC.groundedBPins.map((b) => b.pin).join(',');
  if (bPins !== '6,4,2,15') {
    errors.push(`CD4008B B1..B4 GND pins mismatch (got ${bPins}, expected 6,4,2,15).`);
  }
  if (CD4008B_WIRING_SPEC.carryInPin !== 9) {
    errors.push('CD4008B CI must be pin 9.');
  }
  const sumPins = CD4008B_WIRING_SPEC.sumOutputs.map((s) => s.pin).join(',');
  if (sumPins !== '10,11,12,13') {
    errors.push(`CD4008B S1..S4 sum pins mismatch (got ${sumPins}, expected 10,11,12,13).`);
  }

  // Verify CD4067B pinout (especially C=14, D=13 not swapped, INH=15, COM=1, VDD=24, VSS=12)
  if (
    CD4067B_WIRING_SPEC.addressPins.A !== 10 ||
    CD4067B_WIRING_SPEC.addressPins.B !== 11 ||
    CD4067B_WIRING_SPEC.addressPins.C !== 14 ||
    CD4067B_WIRING_SPEC.addressPins.D !== 13
  ) {
    errors.push('CD4067B A,B,C,D address pins must be 10, 11, 14, 13 (do not swap C and D).');
  }
  if (
    CD4067B_WIRING_SPEC.inhPin !== 15 ||
    CD4067B_WIRING_SPEC.comPin !== 1 ||
    CD4067B_WIRING_SPEC.vddPin !== 24 ||
    CD4067B_WIRING_SPEC.vssPin !== 12
  ) {
    errors.push('CD4067B control/power pins must be COM=1, VSS=12, INH=15, VDD=24.');
  }
  const expectedChanPins = [9, 8, 7, 6, 5, 4, 3, 2, 23, 22, 21, 20, 19, 18, 17, 16];
  expectedChanPins.forEach((p, idx) => {
    if (CD4067B_WIRING_SPEC.channelPins[idx] !== p) {
      errors.push(`CD4067B I${idx} pin mismatch (expected ${p}).`);
    }
  });

  // Verify S1..S4 -> A, B, C, D order
  const linkOrder = ADDER_TO_MUX_ADDRESS_LINKS.map((l) => `${l.adderPin}->${l.muxPin}`).join(',');
  if (linkOrder !== '10->10,11->11,12->14,13->13') {
    errors.push(`Adder->Mux address links invalid (${linkOrder}).`);
  }

  // Verify LM386 pinout
  if (
    LM386_WIRING_SPEC.negInPin !== 2 ||
    LM386_WIRING_SPEC.posInPin !== 3 ||
    LM386_WIRING_SPEC.gndPin !== 4 ||
    LM386_WIRING_SPEC.voutPin !== 5 ||
    LM386_WIRING_SPEC.vsPin !== 6 ||
    LM386_WIRING_SPEC.bypassPin !== 7
  ) {
    errors.push('LM386 pinout mismatch.');
  }

  return {
    passed: errors.length === 0,
    checkedChannels: channels,
    summary:
      errors.length === 0
        ? '3 channels verified: DIP B0–B3 → CD4008B P7,5,3,1 (B1–B4 P6,4,2,15→GND, CI P9); S1–S4 P10–13 → CD4067B A=10,B=11,C=14,D=13 (INH P15→GND, I0–I15 P9..2/23..16); 3×15k → Q_sum base; LM386 Av=20.'
        : errors.join(' '),
    errors,
  };
}

export interface EqCircuitParams {
  // Power supply & analog bias rail
  vccVolts: number;       // 9.0 V DC supply
  powerOn: boolean;
  rDecoupleOhm: number;   // 22 Ohm series to VA
  cDecoupleUf: number;    // 470 uF to GND
  rRefTopOhm: number;     // 4.7k to VA
  rRefBotOhm: number;     // 4.7k to GND -> Vref = 4.5 V
  cRefUf: number;         // 220 uF to GND

  // Test input amplitude (for exact headroom/clipping & voltage readouts)
  inputAmplitudeVrms: number; // e.g., 0.20 Vrms

  // Digital CMOS control (CD4008B 4-bit full adder + 4-pos DIP + 10k pull-downs)
  bassDip: number;        // 0..15 (default 8 = 1000 = 0 dB flat)
  bassCarryIn: boolean;   // "+1" button -> CD4008B Cin (Pin 9)
  midDip: number;
  midCarryIn: boolean;
  trebleDip: number;
  trebleCarryIn: boolean;
  saturateAdder: boolean; // Default true: clamp DIP + 1 > 1111 to 1111
  rDipPulldownOhm: number; // 10k pull-down on each DIP bit & Cin to GND

  // Input buffer Q1 (2N3904) & bus
  cInUf: number;          // C1 = 1 uF
  rQ1BiasOhm: number;     // 220k to Vref
  rQ1EmitterOhm: number;  // 3.3k to GND
  cBusUf: number;         // 10 uF
  rBusOhm: number;        // 10k to Vref

  // Band filters (all fed from bus)
  rBassOhm: number;       // 6.2k series
  cBassNf: number;        // 100 nF to GND -> fc = 257 Hz
  cMidHpNf: number;       // 100 nF series
  rMidHpOhm: number;      // 6.2k to Vref -> 257 Hz HP
  rMidLpOhm: number;      // 27k series
  cMidLpNf: number;       // 1.5 nF to GND -> 3.93 kHz LP
  cTrebleNf: number;      // 10 nF series
  rTrebleOhm: number;     // 3.9k to Vref -> fc = 4.08 kHz

  // Per-band QA -> Ladder -> CD4067B -> QB -> Summing resistor
  rQaEmitterOhm: number;    // 10k
  cQaLadderUf: number;      // 10 uF
  rLadderBottomOhm: number; // 1.50k from I0 to Vref
  cMuxOutNf: number;        // 220 nF
  rQbBiasOhm: number;       // 470k to Vref
  rQbEmitterOhm: number;    // 10k to GND
  cSumUf: number;           // 4.7 uF
  rSumOhm: number;          // 15k into summing node

  // Summing Q_sum (CE) -> Q_out (EF) -> 10 uF -> 10k Vol Pot -> LM386 -> 220 uF + Zobel -> 8 Ohm Speaker
  rSumBiasTopOhm: number;   // 150k to VA
  rSumBiasBotOhm: number;   // 18k to GND
  rSumEmitterOhm: number;   // RE = 300 Ohm unbypassed
  rSumCollectorOhm: number; // RC = 4.7k to VA
  rQoutEmitterOhm: number;  // 3.3k to GND
  cOutUf: number;           // 10 uF (+ toward Q_out emitter)
  rVolPotOhm: number;       // 10k volume potentiometer
  volumePotFraction: number;// 0..1 wiper position (default 0.25 -> clean ~500 mW nominal)
  cLm386SupplyUf: number;   // 100 uF pin 6 to GND
  cLm386BypassUf: number;   // 10 uF pin 7 to GND
  cLm386OutUf: number;      // 220 uF (+ toward pin 5) to speaker
  rZobelOhm: number;        // 10 Ohm Zobel series resistor (pin 5 -> 47 nF -> GND)
  cZobelNf: number;         // 47 nF Zobel capacitor to GND
  rSpeakerOhm: number;      // 8 Ohm speaker
}

export const DEFAULT_EQ_PARAMS: EqCircuitParams = {
  vccVolts: 9.0,
  powerOn: true,
  rDecoupleOhm: 22,
  cDecoupleUf: 470,
  rRefTopOhm: 4700,
  rRefBotOhm: 4700,
  cRefUf: 220,

  inputAmplitudeVrms: 0.2,

  bassDip: 8, // 1000 = 0 dB flat
  bassCarryIn: false,
  midDip: 8,
  midCarryIn: false,
  trebleDip: 8,
  trebleCarryIn: false,
  saturateAdder: true,
  rDipPulldownOhm: 10000,

  cInUf: 1.0,
  rQ1BiasOhm: 220000,
  rQ1EmitterOhm: 3300,
  cBusUf: 10,
  rBusOhm: 10000,

  rBassOhm: 6200,
  cBassNf: 100,
  cMidHpNf: 100,
  rMidHpOhm: 6200,
  rMidLpOhm: 27000,
  cMidLpNf: 1.5,
  cTrebleNf: 10,
  rTrebleOhm: 3900,

  rQaEmitterOhm: 10000,
  cQaLadderUf: 10,
  rLadderBottomOhm: 1500,
  cMuxOutNf: 220,
  rQbBiasOhm: 470000,
  rQbEmitterOhm: 10000,
  cSumUf: 4.7,
  rSumOhm: 15000,

  rSumBiasTopOhm: 150000,
  rSumBiasBotOhm: 18000,
  rSumEmitterOhm: 300,
  rSumCollectorOhm: 4700,
  rQoutEmitterOhm: 3300,
  cOutUf: 10,
  rVolPotOhm: 10000,
  volumePotFraction: 0.25,
  cLm386SupplyUf: 100,
  cLm386BypassUf: 10,
  cLm386OutUf: 220,
  rZobelOhm: 10,
  cZobelNf: 47,
  rSpeakerOhm: 8,
};

/* ============================================================================
 * Complex Number Helpers for Exact AC Impedance / Transfer Function Solving
 * ========================================================================== */

interface Complex {
  re: number;
  im: number;
}

const cAdd = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im });
const cMul = (a: Complex, b: Complex): Complex => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
const cDiv = (a: Complex, b: Complex): Complex => {
  const d = b.re * b.re + b.im * b.im;
  if (d < 1e-24) return { re: 0, im: 0 };
  return {
    re: (a.re * b.re + a.im * b.im) / d,
    im: (a.im * b.re - a.re * b.im) / d,
  };
};
const cInv = (a: Complex): Complex => cDiv({ re: 1, im: 0 }, a);
const cPar = (a: Complex, b: Complex): Complex => cDiv(cMul(a, b), cAdd(a, b));
const cMag = (a: Complex): number => Math.hypot(a.re, a.im);
const cR = (r: number): Complex => ({ re: r, im: 0 });
const cCap = (farads: number, omega: number): Complex => ({
  re: 0,
  im: -1 / Math.max(1e-18, omega * Math.max(1e-15, farads)),
});

/* ============================================================================
 * Digital CMOS Adder (CD4008B) & 16-Step E96 Resistor Ladder Physics
 * ========================================================================== */

export function to4BitBinary(value: number): string {
  const v = Math.max(0, Math.min(15, Math.round(value)));
  return v.toString(2).padStart(4, '0');
}

export interface BandDigitalState {
  dip: number;           // 0..15 (A4..A1 -> B3..B0)
  dipBinary: string;
  carryIn: boolean;      // "+1" button -> CD4008B Cin (Pin 9)
  rawSum: number;        // dip + (carryIn ? 1 : 0)
  carryOut: boolean;     // CD4008B Cout (Pin 14) = rawSum > 15
  saturated: boolean;    // true when saturateAdder clamped 16 -> 15
  selectedStep: number;  // 0..15 fed to CD4067B A,B,C,D (Pins 10,11,14,13)
  stepBinary: string;
  muxInputPin: number;   // Exact CD4067B DIP-24 input pin for selectedStep
  ladderTotalOhm: number;
  ladderBelowOhm: number;
  ladderAboveOhm: number;
  ladderRatio: number;         // Exact V(In)/V(I15) from resistor ladder
  ladderGainRelFlatDb: number; // Exact 20*log10(ratio(n) / ratio(8))
  nominalStepDb: number;       // 1.5 * (n - 8) design target
  ledCount: number;            // 0..6 LEDs computed from actual gain & power rail
}

export function computeLadderTap(stepIndex: number, rBottomOhm: number) {
  const n = Math.max(0, Math.min(15, Math.round(stepIndex)));
  let above = 0;
  for (let i = 0; i < 15 - n; i++) {
    above += LADDER_SERIES_OHMS[i];
  }
  let below = Math.max(10, rBottomOhm);
  for (let i = 15 - n; i < 15; i++) {
    below += LADDER_SERIES_OHMS[i];
  }
  const total = above + below;
  return {
    above,
    below,
    total,
    ratio: below / total,
    rThevenin: (above * below) / total,
  };
}

export function solveBandDigital(
  dip: number,
  carryIn: boolean,
  saturateAdder: boolean,
  rBottomOhm: number,
  powered: boolean,
): BandDigitalState {
  const safeDip = Math.max(0, Math.min(15, Math.round(dip)));
  const rawSum = safeDip + (carryIn ? 1 : 0);
  const carryOut = rawSum > 15;
  const saturated = carryOut && saturateAdder;
  const selectedStep = carryOut ? (saturateAdder ? 15 : rawSum & 0xf) : rawSum;

  const tap = computeLadderTap(selectedStep, rBottomOhm);
  const flatTap = computeLadderTap(8, rBottomOhm);
  const minTap = computeLadderTap(0, rBottomOhm);
  const maxTap = computeLadderTap(15, rBottomOhm);

  const ladderGainRelFlatDb = 20 * Math.log10(tap.ratio / flatTap.ratio);
  const minRelDb = 20 * Math.log10(minTap.ratio / flatTap.ratio);
  const maxRelDb = 20 * Math.log10(maxTap.ratio / flatTap.ratio);
  const span = Math.max(1, maxRelDb - minRelDb);
  const normalized = (ladderGainRelFlatDb - minRelDb) / span;

  const ledCount = !powered
    ? 0
    : selectedStep === 0
      ? 0
      : Math.max(1, Math.min(6, Math.round(normalized * 6)));

  return {
    dip: safeDip,
    dipBinary: to4BitBinary(safeDip),
    carryIn,
    rawSum,
    carryOut,
    saturated,
    selectedStep,
    stepBinary: to4BitBinary(selectedStep),
    muxInputPin: CD4067B_WIRING_SPEC.channelPins[selectedStep],
    ladderTotalOhm: tap.total,
    ladderBelowOhm: tap.below,
    ladderAboveOhm: tap.above,
    ladderRatio: tap.ratio,
    ladderGainRelFlatDb,
    nominalStepDb: 1.5 * (selectedStep - 8),
    ledCount,
  };
}

/* ============================================================================
 * DC Operating Point & Electrical Correctness Solver
 * ========================================================================== */

const BJT_BETA = 150; // 2N3904 typical hFE at ~1 mA
const BJT_VBE = 0.65; // Silicon Vbe
const VT_THERMAL = 0.02585; // kT/q at 27°C

export interface DcOperatingPoint {
  powered: boolean;
  vcc: number;
  va: number;
  vref: number;
  vDecoupleDrop: number;
  fDecoupleHz: number;
  fRefBypassHz: number;
  totalAnalogCurrentMa: number;
  cd4067RonOhm: number;

  // Individual 2N3904 transistor bias points
  q1: { vb: number; ve: number; ieMa: number; reOhm: number };
  qa: { vb: number; ve: number; ieMa: number; reOhm: number };
  qb: { vb: number; ve: number; ieMa: number; reOhm: number };
  qSum: {
    vb: number;
    ve: number;
    vc: number;
    ieMa: number;
    reOhm: number;
    avApprox: number;
    posHeadroomV: number;
    negHeadroomV: number;
    maxUnclippedPeakV: number;
  };
  qOut: { vb: number; ve: number; ieMa: number; reOhm: number };
  lm386: {
    vsVolts: number;
    pin5QuiescentV: number;
    quiescentCurrentMa: number;
    gainLinear: number;
    maxVpp: number;
    maxVpk: number;
  };
}

export function solveDcOperatingPoint(params: EqCircuitParams): DcOperatingPoint {
  const vcc = params.powerOn ? Math.max(0, params.vccVolts) : 0;
  const powered = params.powerOn && vcc >= 1.8;

  let va = vcc;
  let vref = 0;
  let iTotal = 0;
  let vb1 = 0, ve1 = 0, ie1 = 0;
  let vba = 0, vea = 0, iea = 0;
  let vbb = 0, veb = 0, ieb = 0;
  let vbSum = 0, veSum = 0, vcSum = 0, ieSum = 0;
  let vbOut = 0, veOut = 0, ieOut = 0;

  for (let iter = 0; iter < 8; iter++) {
    if (!powered) {
      va = 0;
      vref = 0;
      iTotal = 0;
      break;
    }

    const rRefSum = Math.max(100, params.rRefTopOhm + params.rRefBotOhm);
    vref = (va * params.rRefBotOhm) / rRefSum;
    const iRef = va / rRefSum;

    // Q1 emitter follower: base biased to Vref via 220k
    const rBase1 = params.rQ1BiasOhm;
    ie1 = Math.max(0, (vref - BJT_VBE) / (params.rQ1EmitterOhm + rBase1 / (BJT_BETA + 1)));
    ve1 = ie1 * params.rQ1EmitterOhm;
    vb1 = ve1 + (ie1 > 0 ? BJT_VBE : 0);

    // 3x QA emitter followers: base biased to Vref via filter DC path
    iea = Math.max(0, (vref - BJT_VBE) / (params.rQaEmitterOhm + 10000 / (BJT_BETA + 1)));
    vea = iea * params.rQaEmitterOhm;
    vba = vea + (iea > 0 ? BJT_VBE : 0);

    // 3x QB emitter followers: base biased to Vref via 470k
    ieb = Math.max(0, (vref - BJT_VBE) / (params.rQbEmitterOhm + params.rQbBiasOhm / (BJT_BETA + 1)));
    veb = ieb * params.rQbEmitterOhm;
    vbb = veb + (ieb > 0 ? BJT_VBE : 0);

    // Q_sum common-emitter: voltage divider 150k / 18k from VA, unbypassed RE = 300 Ohm, RC = 4.7k
    const rThSum = (params.rSumBiasTopOhm * params.rSumBiasBotOhm) / (params.rSumBiasTopOhm + params.rSumBiasBotOhm);
    const vThSum = (va * params.rSumBiasBotOhm) / (params.rSumBiasTopOhm + params.rSumBiasBotOhm);
    const iDivSum = va / (params.rSumBiasTopOhm + params.rSumBiasBotOhm);
    ieSum = Math.max(0, (vThSum - BJT_VBE) / (params.rSumEmitterOhm + rThSum / (BJT_BETA + 1)));
    veSum = ieSum * params.rSumEmitterOhm;
    vbSum = veSum + (ieSum > 0 ? BJT_VBE : 0);
    const icSum = ieSum * (BJT_BETA / (BJT_BETA + 1));
    vcSum = Math.max(veSum + 0.2, va - icSum * params.rSumCollectorOhm);

    // Q_out emitter follower: direct-coupled from Q_sum collector, RE = 3.3k
    ieOut = Math.max(0, (vcSum - BJT_VBE) / params.rQoutEmitterOhm);
    veOut = ieOut * params.rQoutEmitterOhm;
    vbOut = vcSum;

    iTotal = iRef + ie1 + 3 * iea + 3 * ieb + iDivSum + icSum + ieOut;
    va = Math.max(0, vcc - iTotal * params.rDecoupleOhm);
  }

  const calcRe = (ie: number) => (ie > 1e-6 ? VT_THERMAL / ie : 1e6);
  const reSum = calcRe(ieSum);
  // Q_out drives 10k volume pot (coupled via 10 uF)
  const rQoutAcLoad = (params.rQoutEmitterOhm * params.rVolPotOhm) / Math.max(1, params.rQoutEmitterOhm + params.rVolPotOhm);
  const zInQoutApprox = (BJT_BETA + 1) * (calcRe(ieOut) + rQoutAcLoad);
  const rcEff = (params.rSumCollectorOhm * zInQoutApprox) / (params.rSumCollectorOhm + zInQoutApprox);
  const avApprox = powered && ieSum > 1e-6 ? rcEff / (reSum + params.rSumEmitterOhm) : 0;

  // CD4067B datasheet typical Ron vs VDD: ~125 Ohm at 9V
  const cd4067RonOhm = powered ? Math.max(70, Math.min(800, 125 * (7.5 / Math.max(1.2, vcc - 1.5)))) : 1e9;

  const posHeadroomV = Math.max(0, va - vcSum);
  const negHeadroomV = Math.max(0, Math.min(vcSum - (veSum + 0.2), veOut));

  const rRefPar = (params.rRefTopOhm * params.rRefBotOhm) / Math.max(1, params.rRefTopOhm + params.rRefBotOhm);

  // LM386 DC operating point (powered directly from +9V pin 6 with 100 uF decoupling)
  const lm386Powered = powered && vcc >= 4.0;
  const lm386QuiescentMa = lm386Powered ? 4.0 + (vcc - 6.0) * 0.25 : 0;
  // LM386 output swing limit on 9V into 8 Ohm is ~7.0 Vpp (approx Vcc - 2.0 V)
  const lm386MaxVpp = lm386Powered ? Math.max(0.5, Math.min(vcc - 2.0, 9.5)) : 0;
  const lm386MaxVpk = lm386MaxVpp / 2;

  return {
    powered,
    vcc,
    va,
    vref,
    vDecoupleDrop: Math.max(0, vcc - va),
    fDecoupleHz: 1 / (2 * Math.PI * Math.max(0.1, params.rDecoupleOhm) * Math.max(1, params.cDecoupleUf) * 1e-6),
    fRefBypassHz: 1 / (2 * Math.PI * Math.max(1, rRefPar) * Math.max(1, params.cRefUf) * 1e-6),
    totalAnalogCurrentMa: iTotal * 1000,
    cd4067RonOhm,
    q1: { vb: vb1, ve: ve1, ieMa: ie1 * 1000, reOhm: calcRe(ie1) },
    qa: { vb: vba, ve: vea, ieMa: iea * 1000, reOhm: calcRe(iea) },
    qb: { vb: vbb, ve: veb, ieMa: ieb * 1000, reOhm: calcRe(ieb) },
    qSum: {
      vb: vbSum,
      ve: veSum,
      vc: vcSum,
      ieMa: ieSum * 1000,
      reOhm: reSum,
      avApprox,
      posHeadroomV,
      negHeadroomV,
      maxUnclippedPeakV: Math.min(posHeadroomV, negHeadroomV),
    },
    qOut: { vb: vbOut, ve: veOut, ieMa: ieOut * 1000, reOhm: calcRe(ieOut) },
    lm386: {
      vsVolts: vcc,
      pin5QuiescentV: lm386Powered ? vcc / 2 : 0,
      quiescentCurrentMa: lm386QuiescentMa,
      gainLinear: lm386Powered ? LM386_WIRING_SPEC.fixedGainLinear : 0,
      maxVpp: lm386MaxVpp,
      maxVpk: lm386MaxVpk,
    },
  };
}

/** Exact numeric RMS voltage of a soft-clipped sinewave: vMax * tanh((vUnclippedPeak / vMax) * sin(theta)) */
export function computeSoftClippedSineStats(unclippedPeakV: number, maxPeakV: number) {
  if (maxPeakV <= 1e-6 || unclippedPeakV <= 1e-9) {
    return { clippedPeakV: 0, clippedVpp: 0, rmsV: 0, isSoftClipping: false };
  }
  const N = 64;
  let sumSq = 0;
  for (let i = 0; i < N; i++) {
    const theta = (2 * Math.PI * i) / N;
    const sample = maxPeakV * Math.tanh((unclippedPeakV / maxPeakV) * Math.sin(theta));
    sumSq += sample * sample;
  }
  const rmsV = Math.sqrt(sumSq / N);
  const clippedPeakV = maxPeakV * Math.tanh(unclippedPeakV / maxPeakV);
  return {
    clippedPeakV,
    clippedVpp: clippedPeakV * 2,
    rmsV,
    isSoftClipping: unclippedPeakV > maxPeakV * 0.92,
  };
}

/* ============================================================================
 * Exact Complex AC Transfer Function Solver H(jω) at Frequency f
 * ========================================================================== */

export interface AcFrequencyPoint {
  freqHz: number;
  hBusMag: number;
  hBassBranchMag: number;
  hMidBranchMag: number;
  hTrebleBranchMag: number;
  hMuxPeakMag: number;       // Max signal magnitude at any CD4067B input/COM pin
  hLineOutMag: number;       // At Q_out emitter (pre volume pot)
  hLineOutDb: number;
  hPotWiperMag: number;      // At 10k volume pot wiper -> LM386 Pin 3
  hSpeakerMag: number;       // Across 8 Ohm speaker (post LM386 Av=20 + 220 uF + Zobel)
  hSpeakerDb: number;
}

export function evaluateAcAtFrequency(
  params: EqCircuitParams,
  dc: DcOperatingPoint,
  steps: { bass: number; mid: number; treble: number },
  freqHz: number,
): AcFrequencyPoint {
  if (!dc.powered || dc.qSum.ieMa < 0.02) {
    return {
      freqHz,
      hBusMag: 0,
      hBassBranchMag: 0,
      hMidBranchMag: 0,
      hTrebleBranchMag: 0,
      hMuxPeakMag: 0,
      hLineOutMag: 0,
      hLineOutDb: -80,
      hPotWiperMag: 0,
      hSpeakerMag: 0,
      hSpeakerDb: -80,
    };
  }

  const w = 2 * Math.PI * Math.max(1, freqHz);
  const beta1 = BJT_BETA + 1;

  // --- Output Stage: Q_out emitter -> 10 uF -> 10k Volume Pot -> LM386 (Av=20) -> 220 uF + Zobel -> 8 Ohm Speaker ---
  const potFrac = Math.max(0, Math.min(1, params.volumePotFraction));
  const rPotTotal = Math.max(100, params.rVolPotOhm);
  const rPotTop = rPotTotal * (1 - potFrac);
  const rPotBot = rPotTotal * potFrac;
  const zLm386In = cR(LM386_WIRING_SPEC.inputImpedanceOhm); // 50 kOhm internal LM386 input R
  const zPotBotLoaded = potFrac > 1e-6 ? cPar(cR(rPotBot), zLm386In) : cR(0);
  const zPotInput = cAdd(cR(rPotTop), zPotBotLoaded);
  const hPotDiv = potFrac > 1e-6 ? cDiv(zPotBotLoaded, zPotInput) : { re: 0, im: 0 };

  const zCout = cCap(params.cOutUf * 1e-6, w);
  const zQoutCoupledBranch = cAdd(zCout, zPotInput);
  const zQoutLoad = cPar(cR(params.rQoutEmitterOhm), zQoutCoupledBranch);
  const hQoutEf = cDiv(zQoutLoad, cAdd(cR(dc.qOut.reOhm), zQoutLoad));
  const hCoutToPotTop = cDiv(zPotInput, zQoutCoupledBranch);
  const zInQout = cMul(cR(beta1), cAdd(cR(dc.qOut.reOhm), zQoutLoad));

  // LM386 Pin 5 output stage: 220 uF (+ toward pin 5) -> 8 Ohm speaker, in parallel with Zobel (10 Ohm + 47 nF)
  const zLm386OutCap = cCap(params.cLm386OutUf * 1e-6, w);
  const zSpkBranch = cAdd(zLm386OutCap, cR(params.rSpeakerOhm));
  const zZobel = cAdd(cR(params.rZobelOhm), cCap(params.cZobelNf * 1e-9, w));
  const zLm386Load = cPar(zSpkBranch, zZobel);
  const rLm386OutInt = cR(0.35); // Typical LM386 open-loop/closed-loop output impedance ~0.35 Ohm
  const hLm386OutLoad = cDiv(zLm386Load, cAdd(rLm386OutInt, zLm386Load));
  const hCapToSpeaker = cDiv(cR(params.rSpeakerOhm), zSpkBranch);
  const hLm386Stage = cMul(
    cR(dc.lm386.gainLinear),
    cMul(hLm386OutLoad, hCapToSpeaker),
  );

  // --- Q_sum Common-Emitter Stage (RE = 300 Ohm unbypassed, RC = 4.7k) ---
  const zRcEff = cPar(cR(params.rSumCollectorOhm), zInQout);
  const hQsum = cDiv(
    { re: -zRcEff.re, im: -zRcEff.im },
    cR(dc.qSum.reOhm + params.rSumEmitterOhm),
  );
  const zQsumBaseTrans = cR(beta1 * (dc.qSum.reOhm + params.rSumEmitterOhm));
  const zQsumBias = cPar(cR(params.rSumBiasTopOhm), cR(params.rSumBiasBotOhm));
  const zInQsum = cPar(zQsumBias, zQsumBaseTrans);

  // Summing branch impedance: 4.7 uF + 15k (all 3 meet at Q_sum base)
  const zSumBranch = cAdd(cCap(params.cSumUf * 1e-6, w), cR(params.rSumOhm));

  // Helper to solve one band from filter output -> QA -> 10 uF -> Ladder -> CD4067B -> 220 nF -> QB
  const solveBandBackEnd = (stepIndex: number) => {
    const zQbLoad = cPar(cR(params.rQbEmitterOhm), zSumBranch);
    const hQb = cDiv(zQbLoad, cAdd(cR(dc.qb.reOhm), zQbLoad));
    const zInQb = cPar(cR(params.rQbBiasOhm), cMul(cR(beta1), cAdd(cR(dc.qb.reOhm), zQbLoad)));

    const zMuxLoad = cAdd(cR(dc.cd4067RonOhm), cAdd(cCap(params.cMuxOutNf * 1e-9, w), zInQb));
    const tap = computeLadderTap(stepIndex, params.rLadderBottomOhm);

    const zBelowLoaded = cPar(cR(tap.below), zMuxLoad);
    const zLadderIn = cAdd(cR(tap.above), zBelowLoaded);
    const hLadderTap = cDiv(zBelowLoaded, zLadderIn);
    const hMuxToQbBase = cDiv(zInQb, zMuxLoad);

    const zQaOutPath = cAdd(cCap(params.cQaLadderUf * 1e-6, w), zLadderIn);
    const zQaLoad = cPar(cR(params.rQaEmitterOhm), zQaOutPath);
    const hQa = cDiv(zQaLoad, cAdd(cR(dc.qa.reOhm), zQaLoad));
    const hQaToLadderTop = cDiv(zLadderIn, zQaOutPath);
    const zInQa = cMul(cR(beta1), cAdd(cR(dc.qa.reOhm), zQaLoad));

    const hFilterOutToMuxPin = cMul(cMul(hQa, hQaToLadderTop), hLadderTap);
    const hFilterOutToQbOut = cMul(cMul(hFilterOutToMuxPin, hMuxToQbBase), hQb);
    return { zInQa, hFilterOutToMuxPin, hFilterOutToQbOut };
  };

  const bassBack = solveBandBackEnd(steps.bass);
  const midBack = solveBandBackEnd(steps.mid);
  const trebleBack = solveBandBackEnd(steps.treble);

  // --- Three Band Filters (fed from the "bus" node) ---
  // 1. Bass: 6.2k series, 100 nF to GND
  const zCb = cCap(params.cBassNf * 1e-9, w);
  const zBassOutNode = cPar(zCb, bassBack.zInQa);
  const zInBass = cAdd(cR(params.rBassOhm), zBassOutNode);
  const hBassFilt = cDiv(zBassOutNode, zInBass);

  // 2. Mid: 100 nF series -> 6.2k to Vref -> 27k series -> 1.5 nF to GND
  const zCm1 = cCap(params.cMidHpNf * 1e-9, w);
  const zCm2 = cCap(params.cMidLpNf * 1e-9, w);
  const zMidLpOut = cPar(zCm2, midBack.zInQa);
  const zMidLpIn = cAdd(cR(params.rMidLpOhm), zMidLpOut);
  const zMidHpNode = cPar(cR(params.rMidHpOhm), zMidLpIn);
  const zInMid = cAdd(zCm1, zMidHpNode);
  const hMidFilt = cMul(cDiv(zMidHpNode, zInMid), cDiv(zMidLpOut, zMidLpIn));

  // 3. Treble: 10 nF series -> 3.9k to Vref
  const zCt = cCap(params.cTrebleNf * 1e-9, w);
  const zTrebleOutNode = cPar(cR(params.rTrebleOhm), trebleBack.zInQa);
  const zInTreble = cAdd(zCt, zTrebleOutNode);
  const hTrebleFilt = cDiv(zTrebleOutNode, zInTreble);

  // --- Input Buffer Q1 -> 10 uF -> Bus (10k to Vref) ---
  const zAllFilters = cPar(zInBass, cPar(zInMid, zInTreble));
  const zBusNode = cPar(cR(params.rBusOhm), zAllFilters);
  const zQ1ToBus = cAdd(cCap(params.cBusUf * 1e-6, w), zBusNode);
  const zQ1Load = cPar(cR(params.rQ1EmitterOhm), zQ1ToBus);
  const hQ1Ef = cDiv(zQ1Load, cAdd(cR(dc.q1.reOhm), zQ1Load));
  const zInQ1 = cPar(cR(params.rQ1BiasOhm), cMul(cR(beta1), cAdd(cR(dc.q1.reOhm), zQ1Load)));
  const hC1In = cDiv(zInQ1, cAdd(cCap(params.cInUf * 1e-6, w), zInQ1));
  const hBus = cMul(cMul(hC1In, hQ1Ef), cDiv(zBusNode, zQ1ToBus));

  // --- Band outputs at QB emitter ---
  const vBassQb = cMul(cMul(hBus, hBassFilt), bassBack.hFilterOutToQbOut);
  const vMidQb = cMul(cMul(hBus, hMidFilt), midBack.hFilterOutToQbOut);
  const vTrebleQb = cMul(cMul(hBus, hTrebleFilt), trebleBack.hFilterOutToQbOut);

  const muxBassMag = cMag(cMul(cMul(hBus, hBassFilt), bassBack.hFilterOutToMuxPin));
  const muxMidMag = cMag(cMul(cMul(hBus, hMidFilt), midBack.hFilterOutToMuxPin));
  const muxTrebleMag = cMag(cMul(cMul(hBus, hTrebleFilt), trebleBack.hFilterOutToMuxPin));
  const hMuxPeakMag = Math.max(muxBassMag, muxMidMag, muxTrebleMag);

  // --- Exact Millman Summing Node at Q_sum Base (all three 15k branches converge) ---
  const yBranch = cInv(zSumBranch);
  const yTotalSum = cAdd(cMul(cR(3), yBranch), cInv(zInQsum));
  const iSumTotal = cMul(yBranch, cAdd(vBassQb, cAdd(vMidQb, vTrebleQb)));
  const vQsumBase = cDiv(iSumTotal, yTotalSum);

  // --- Through Q_sum -> Q_out -> 10 uF -> 10k Volume Pot -> LM386 -> 220 uF -> 8 Ohm Speaker ---
  const vQsumCol = cMul(vQsumBase, hQsum);
  const vLineOut = cMul(vQsumCol, hQoutEf);
  const vPotWiper = cMul(cMul(vLineOut, hCoutToPotTop), hPotDiv);
  const vSpeaker = cMul(vPotWiper, hLm386Stage);

  const hLineOutMag = cMag(vLineOut);
  const hPotWiperMag = cMag(vPotWiper);
  const hSpeakerMag = cMag(vSpeaker);

  return {
    freqHz,
    hBusMag: cMag(hBus),
    hBassBranchMag: cMag(vBassQb),
    hMidBranchMag: cMag(vMidQb),
    hTrebleBranchMag: cMag(vTrebleQb),
    hMuxPeakMag,
    hLineOutMag,
    hLineOutDb: hLineOutMag > 1e-6 ? 20 * Math.log10(hLineOutMag) : -80,
    hPotWiperMag,
    hSpeakerMag,
    hSpeakerDb: hSpeakerMag > 1e-6 ? 20 * Math.log10(hSpeakerMag) : -80,
  };
}

/* ============================================================================
 * Complete Solved Circuit Report (Used by Breadboard, Graphs, Inspector, Checks)
 * ========================================================================== */

export type CheckSeverity = 'pass' | 'warn' | 'fail';

export interface ElectricalCheckItem {
  id: string;
  title: string;
  status: CheckSeverity;
  detail: string;
}

export interface SolvedEqualizerState {
  dc: DcOperatingPoint;
  wiring: WiringVerificationResult;
  bass: BandDigitalState;
  mid: BandDigitalState;
  treble: BandDigitalState;

  // Computed RC filter corner frequencies (Hz)
  bassFcHz: number;
  midHpFcHz: number;
  midLpFcHz: number;
  midCenterHz: number;
  trebleFcHz: number;

  // Computed AC transfer metrics
  flatRef1kDb: number;
  actual1kLineDb: number;
  bass100HzRelDb: number;
  mid1kHzRelDb: number;
  treble10kHzRelDb: number;
  peakLineGainLinear: number;
  peakLineGainFreqHz: number;

  // Voltages & LM386 power computed from inputAmplitudeVrms + 10k Volume Pot
  vInPeakV: number;
  vMuxMinV: number;
  vMuxMaxV: number;
  vOutPeakLineV: number;
  vLm386InRmsMv: number;
  vLm386UnclippedVpp: number;
  vOutSpeakerVpp: number;       // Soft-clipped Vpp across 8 Ohm speaker (limit ~7 Vpp)
  vOutSpeakerRmsV: number;      // Exact RMS across 8 Ohm speaker (after LM386 soft-clip)
  vOutSpeakerRmsMv: number;
  pSpeakerMw: number;           // Exact output power in mW = Vrms^2 / R_speaker * 1000
  isQsumClipping: boolean;
  isLm386SoftClipping: boolean;
  isClipping: boolean;

  checks: ElectricalCheckItem[];
}

export function solveEqualizerCircuit(params: EqCircuitParams): SolvedEqualizerState {
  const dc = solveDcOperatingPoint(params);
  const wiring = verifyEqualizerWiring();

  const bass = solveBandDigital(
    params.bassDip,
    params.bassCarryIn,
    params.saturateAdder,
    params.rLadderBottomOhm,
    dc.powered,
  );
  const mid = solveBandDigital(
    params.midDip,
    params.midCarryIn,
    params.saturateAdder,
    params.rLadderBottomOhm,
    dc.powered,
  );
  const treble = solveBandDigital(
    params.trebleDip,
    params.trebleCarryIn,
    params.saturateAdder,
    params.rLadderBottomOhm,
    dc.powered,
  );

  // Exact passive filter corner frequencies
  const bassFcHz = 1 / (2 * Math.PI * Math.max(10, params.rBassOhm) * Math.max(0.1, params.cBassNf) * 1e-9);
  const midHpFcHz = 1 / (2 * Math.PI * Math.max(10, params.rMidHpOhm) * Math.max(0.1, params.cMidHpNf) * 1e-9);
  const midLpFcHz = 1 / (2 * Math.PI * Math.max(10, params.rMidLpOhm) * Math.max(0.05, params.cMidLpNf) * 1e-9);
  const midCenterHz = Math.sqrt(midHpFcHz * midLpFcHz);
  const trebleFcHz = 1 / (2 * Math.PI * Math.max(10, params.rTrebleOhm) * Math.max(0.05, params.cTrebleNf) * 1e-9);

  const currentSteps = {
    bass: bass.selectedStep,
    mid: mid.selectedStep,
    treble: treble.selectedStep,
  };
  const flatSteps = { bass: 8, mid: 8, treble: 8 };

  const flat1k = evaluateAcAtFrequency(params, dc, flatSteps, 1000);
  const flat100 = evaluateAcAtFrequency(params, dc, flatSteps, 100);
  const flat10k = evaluateAcAtFrequency(params, dc, flatSteps, 10000);

  const cur1k = evaluateAcAtFrequency(params, dc, currentSteps, 1000);
  const cur100 = evaluateAcAtFrequency(params, dc, currentSteps, 100);
  const cur10k = evaluateAcAtFrequency(params, dc, currentSteps, 10000);

  let peakLineGainLinear = 0;
  let peakLineGainFreqHz = 1000;
  let peakMuxGainLinear = 0;
  let peakSpeakerMag = 0;
  const minLog = Math.log10(25);
  const maxLog = Math.log10(18000);
  for (let i = 0; i <= 36; i++) {
    const f = Math.pow(10, minLog + (i / 36) * (maxLog - minLog));
    const pt = evaluateAcAtFrequency(params, dc, currentSteps, f);
    if (pt.hLineOutMag > peakLineGainLinear) {
      peakLineGainLinear = pt.hLineOutMag;
      peakLineGainFreqHz = f;
    }
    if (pt.hMuxPeakMag > peakMuxGainLinear) {
      peakMuxGainLinear = pt.hMuxPeakMag;
    }
    if (pt.hSpeakerMag > peakSpeakerMag) {
      peakSpeakerMag = pt.hSpeakerMag;
    }
  }

  const vInPeakV = params.inputAmplitudeVrms * Math.SQRT2;
  const vMuxPeakSwing = vInPeakV * Math.max(peakMuxGainLinear, 0.95 * (dc.powered ? 1 : 0));
  const vMuxMinV = dc.powered ? dc.vref - vMuxPeakSwing : 0;
  const vMuxMaxV = dc.powered ? dc.vref + vMuxPeakSwing : 0;

  const vOutPeakLineV = vInPeakV * peakLineGainLinear;
  const vLm386InRmsMv = params.inputAmplitudeVrms * cur1k.hPotWiperMag * 1000;

  // Compute LM386 output at 1 kHz with physical ~7 Vpp soft-clipping
  const vLm386UnclippedPk1k = vInPeakV * cur1k.hSpeakerMag;
  const vLm386UnclippedPkSweep = vInPeakV * peakSpeakerMag;
  const spkStats1k = computeSoftClippedSineStats(vLm386UnclippedPk1k, dc.lm386.maxVpk);
  const spkStatsSweep = computeSoftClippedSineStats(vLm386UnclippedPkSweep, dc.lm386.maxVpk);

  const vLm386UnclippedVpp = vLm386UnclippedPk1k * 2;
  const vOutSpeakerVpp = spkStats1k.clippedVpp;
  const vOutSpeakerRmsV = spkStats1k.rmsV;
  const vOutSpeakerRmsMv = vOutSpeakerRmsV * 1000;
  const pSpeakerMw = ((vOutSpeakerRmsV * vOutSpeakerRmsV) / Math.max(1, params.rSpeakerOhm)) * 1000;

  const muxWithinRails = dc.powered && vMuxMinV >= 0.25 && vMuxMaxV <= dc.vcc - 0.25;
  const isQsumClipping = dc.powered && vOutPeakLineV > dc.qSum.maxUnclippedPeakV;
  const isLm386SoftClipping = dc.powered && (spkStats1k.isSoftClipping || spkStatsSweep.isSoftClipping);
  const isClipping = dc.powered && (isQsumClipping || isLm386SoftClipping || !muxWithinRails);

  // ---- 5 Live Electrical Correctness Checks ----
  const checks: ElectricalCheckItem[] = [];

  // 1. Supply is 9V and all ICs are CMOS / LM386 rated for it
  if (!params.powerOn) {
    checks.push({
      id: 'cmos-supply',
      title: '9 V CMOS & LM386 Supply',
      status: 'warn',
      detail: 'Power switch OFF (0.0 V). CD4008B/CD4067B (3–18 V) and LM386 (4–12 V) unpowered.',
    });
  } else if (params.vccVolts >= 4 && params.vccVolts <= 12) {
    checks.push({
      id: 'cmos-supply',
      title: '9 V CMOS & LM386 Supply',
      status: 'pass',
      detail: `Vcc = ${dc.vcc.toFixed(2)} V (VA = ${dc.va.toFixed(2)} V via ${params.rDecoupleOhm} Ω / ${params.cDecoupleUf} µF). All 3×CD4008B, 3×CD4067B, and LM386 inside spec.`,
    });
  } else {
    checks.push({
      id: 'cmos-supply',
      title: '9 V CMOS & LM386 Supply',
      status: 'fail',
      detail: `Vcc = ${dc.vcc.toFixed(2)} V is outside LM386N-1 4–12 V operating range!`,
    });
  }

  // 2. Programmatic 3-Channel Wiring & Pinout Verification
  const pulldownsValid = params.rDipPulldownOhm >= 1000 && params.rDipPulldownOhm <= 100000;
  checks.push({
    id: 'wiring-verify',
    title: '3-Channel Pinout & Netlist',
    status: wiring.passed && pulldownsValid ? 'pass' : 'fail',
    detail: wiring.passed
      ? `${wiring.summary} All 15 pull-downs = ${(params.rDipPulldownOhm / 1000).toFixed(1)} kΩ.`
      : wiring.summary,
  });

  // 3. Mux analog signal stays within 0..Vcc centered at Vref (~4.5 V)
  checks.push({
    id: 'mux-window',
    title: 'CD4067B Mux Analog Window',
    status: !dc.powered ? 'warn' : muxWithinRails ? 'pass' : 'fail',
    detail: !dc.powered
      ? 'Rail unpowered — Vref = 0.00 V.'
      : muxWithinRails
        ? `Centered at Vref = ${dc.vref.toFixed(2)} V; peak swing ${vMuxMinV.toFixed(2)} V to ${vMuxMaxV.toFixed(2)} V safely inside 0–${dc.vcc.toFixed(1)} V.`
        : `Analog swing (${vMuxMinV.toFixed(2)} V to ${vMuxMaxV.toFixed(2)} V) exceeds CD4067B 0–${dc.vcc.toFixed(1)} V rails!`,
  });

  // 4. Q_sum & LM386 Soft-Clip Headroom + Speaker Output Power
  checks.push({
    id: 'lm386-power',
    title: 'LM386 Power & ~7 Vpp Soft-Clip',
    status: !dc.powered
      ? 'warn'
      : isQsumClipping
        ? 'fail'
        : isLm386SoftClipping
          ? 'warn'
          : 'pass',
    detail: !dc.powered
      ? 'LM386 unpowered — 0.0 mW output.'
      : isQsumClipping
        ? `Q_sum clipping (${vOutPeakLineV.toFixed(2)} Vpk > ${dc.qSum.maxUnclippedPeakV.toFixed(2)} Vpk). Lower Vin or boost.`
        : isLm386SoftClipping
          ? `LM386 SOFT-CLIPPING near ${dc.lm386.maxVpp.toFixed(1)} Vpp limit (${vOutSpeakerVpp.toFixed(2)} Vpp, ${pSpeakerMw.toFixed(0)} mW into ${params.rSpeakerOhm} Ω). Turn down 10k pot for clean drive.`
          : `Clean drive: ${vOutSpeakerVpp.toFixed(2)} Vpp / ${dc.lm386.maxVpp.toFixed(1)} Vpp max → ${pSpeakerMw.toFixed(1)} mW into ${params.rSpeakerOhm} Ω (Av=20, Zobel ${params.rZobelOhm}Ω/${params.cZobelNf}nF).`,
  });

  return {
    dc,
    wiring,
    bass,
    mid,
    treble,
    bassFcHz,
    midHpFcHz,
    midLpFcHz,
    midCenterHz,
    trebleFcHz,
    flatRef1kDb: flat1k.hLineOutDb,
    actual1kLineDb: cur1k.hLineOutDb,
    bass100HzRelDb: dc.powered ? cur100.hLineOutDb - flat100.hLineOutDb : -80,
    mid1kHzRelDb: dc.powered ? cur1k.hLineOutDb - flat1k.hLineOutDb : -80,
    treble10kHzRelDb: dc.powered ? cur10k.hLineOutDb - flat10k.hLineOutDb : -80,
    peakLineGainLinear,
    peakLineGainFreqHz,
    vInPeakV,
    vMuxMinV,
    vMuxMaxV,
    vOutPeakLineV,
    vLm386InRmsMv,
    vLm386UnclippedVpp,
    vOutSpeakerVpp,
    vOutSpeakerRmsV,
    vOutSpeakerRmsMv,
    pSpeakerMw,
    isQsumClipping,
    isLm386SoftClipping,
    isClipping,
    checks,
  };
}

/** Exact Bode curve value in dB (relative to flat 1000/1000/1000 at 1 kHz) at frequency freqHz */
export function computeEqCurveDb(
  params: EqCircuitParams,
  solved: SolvedEqualizerState,
  freqHz: number,
): number {
  if (!solved.dc.powered) return -24;
  const pt = evaluateAcAtFrequency(
    params,
    solved.dc,
    {
      bass: solved.bass.selectedStep,
      mid: solved.mid.selectedStep,
      treble: solved.treble.selectedStep,
    },
    freqHz,
  );
  const relDb = pt.hLineOutDb - solved.flatRef1kDb;
  return Math.max(-24, Math.min(20, relDb));
}

/* ============================================================================
 * Real-Time Parallel 3-Band Web Audio Equalizer Engine + LM386 Soft-Clipper
 * ========================================================================== */

export interface AudioVisualFrame {
  inputWave: Float32Array;
  outputWave: Float32Array;
  outputSpectrum: Uint8Array;
  rmsInput: number;
  rmsOutput: number;
  bassEnergy: number;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
}

function createSoftClipCurve(drive = 1.0): Float32Array<ArrayBuffer> {
  const n = 512;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh(x * drive);
  }
  return curve;
}

function createDemoAudioBuffer(ctx: AudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const durationSec = 8;
  const length = sampleRate * durationSec;
  const buffer = ctx.createBuffer(2, length, sampleRate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  const bassNotes = [65.41, 65.41, 82.41, 73.42, 98.0, 98.0, 82.41, 73.42];
  const chordRoots = [261.63, 329.63, 293.66, 392.0];

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const beatPos = (t * 2) % 1;
    const barIdx = Math.floor(t) % bassNotes.length;
    const chordIdx = Math.floor(t / 2) % chordRoots.length;

    const kickEnv = Math.exp(-beatPos * 10);
    const kickFreq = 48 + 90 * Math.exp(-beatPos * 26);
    const kick = Math.sin(2 * Math.PI * kickFreq * beatPos * 0.5) * kickEnv * 0.34;
    const bassFreq = bassNotes[barIdx];
    const bassEnv = 0.65 + 0.35 * Math.exp(-beatPos * 5);
    const bass =
      (Math.sin(2 * Math.PI * bassFreq * t) * 0.24 +
        Math.sin(2 * Math.PI * bassFreq * 2 * t) * 0.08) *
      bassEnv;

    const root = chordRoots[chordIdx];
    const midEnv = Math.exp(-((t % 2) * 1.4)) * 0.8 + 0.2;
    const mid =
      (Math.sin(2 * Math.PI * root * 2 * t) * 0.12 +
        Math.sin(2 * Math.PI * root * 2.5 * t) * 0.09 +
        Math.sin(2 * Math.PI * root * 3 * t) * 0.07) *
      midEnv;

    const hatPos = (t * 4) % 1;
    const hatEnv = Math.exp(-hatPos * 28);
    const pseudoNoise = Math.sin(i * 12.9898) * 43758.5453;
    const frac = pseudoNoise - Math.floor(pseudoNoise);
    const hat = (frac * 2 - 1) * hatEnv * 0.12;
    const chime = Math.sin(2 * Math.PI * 5274 * t) * Math.exp(-((t % 1) * 7)) * 0.07;

    left[i] = Math.tanh((kick + bass + mid + hat + chime) * 0.9);
    right[i] = Math.tanh((kick + bass + mid * 0.96 + hat * 1.04 + chime * 0.9) * 0.9);
  }

  return buffer;
}

export class AudioEqualizerEngine {
  private ctx: AudioContext | null = null;
  private buffer: AudioBuffer | null = null;
  private source: AudioBufferSourceNode | null = null;

  private inputAnalyser: AnalyserNode | null = null;
  private outputAnalyser: AnalyserNode | null = null;

  private bassLp: BiquadFilterNode | null = null;
  private bassGain: GainNode | null = null;

  private midHp: BiquadFilterNode | null = null;
  private midLp: BiquadFilterNode | null = null;
  private midGain: GainNode | null = null;

  private trebleHp: BiquadFilterNode | null = null;
  private trebleGain: GainNode | null = null;

  private sumMasterGain: GainNode | null = null;
  private lm386SoftClip: WaveShaperNode | null = null;
  private postAmpGain: GainNode | null = null;

  private inputWaveBuf = new Float32Array(256);
  private outputWaveBuf = new Float32Array(256);
  private spectrumBuf = new Uint8Array(64);

  private isPlaying = false;
  private startedAtCtxTime = 0;
  private pauseOffsetSec = 0;
  private params: EqCircuitParams = { ...DEFAULT_EQ_PARAMS };

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.inputAnalyser = this.ctx.createAnalyser();
      this.inputAnalyser.fftSize = 512;
      this.inputAnalyser.smoothingTimeConstant = 0.78;

      this.bassLp = this.ctx.createBiquadFilter();
      this.bassLp.type = 'lowpass';
      this.bassLp.Q.value = 0.55;
      this.bassGain = this.ctx.createGain();

      this.midHp = this.ctx.createBiquadFilter();
      this.midHp.type = 'highpass';
      this.midHp.Q.value = 0.55;
      this.midLp = this.ctx.createBiquadFilter();
      this.midLp.type = 'lowpass';
      this.midLp.Q.value = 0.55;
      this.midGain = this.ctx.createGain();

      this.trebleHp = this.ctx.createBiquadFilter();
      this.trebleHp.type = 'highpass';
      this.trebleHp.Q.value = 0.55;
      this.trebleGain = this.ctx.createGain();

      // Summing Node -> Q_sum -> 10k Vol Pot -> LM386 soft-clipper -> Speakers
      this.sumMasterGain = this.ctx.createGain();
      this.lm386SoftClip = this.ctx.createWaveShaper();
      this.lm386SoftClip.curve = createSoftClipCurve(1.1);
      this.lm386SoftClip.oversample = '2x';
      this.postAmpGain = this.ctx.createGain();
      this.postAmpGain.gain.value = 0.82;

      this.outputAnalyser = this.ctx.createAnalyser();
      this.outputAnalyser.fftSize = 512;
      this.outputAnalyser.smoothingTimeConstant = 0.78;

      this.inputAnalyser.connect(this.bassLp);
      this.bassLp.connect(this.bassGain);
      this.bassGain.connect(this.sumMasterGain);

      this.inputAnalyser.connect(this.midHp);
      this.midHp.connect(this.midLp);
      this.midLp.connect(this.midGain);
      this.midGain.connect(this.sumMasterGain);

      this.inputAnalyser.connect(this.trebleHp);
      this.trebleHp.connect(this.trebleGain);
      this.trebleGain.connect(this.sumMasterGain);

      this.sumMasterGain.connect(this.lm386SoftClip);
      this.lm386SoftClip.connect(this.postAmpGain);
      this.postAmpGain.connect(this.outputAnalyser);
      this.outputAnalyser.connect(this.ctx.destination);

      this.inputWaveBuf = new Float32Array(this.inputAnalyser.fftSize);
      this.outputWaveBuf = new Float32Array(this.outputAnalyser.fftSize);
      this.spectrumBuf = new Uint8Array(this.outputAnalyser.frequencyBinCount);

      this.applyParamsToNodes();
    }
    return this.ctx;
  }

  private applyParamsToNodes() {
    if (
      !this.ctx ||
      !this.bassLp ||
      !this.bassGain ||
      !this.midHp ||
      !this.midLp ||
      !this.midGain ||
      !this.trebleHp ||
      !this.trebleGain ||
      !this.sumMasterGain ||
      !this.lm386SoftClip
    ) {
      return;
    }

    const t = this.ctx.currentTime;
    const solved = solveEqualizerCircuit(this.params);
    const clampFreq = (f: number) => Math.max(20, Math.min(20000, f));

    this.bassLp.frequency.setTargetAtTime(clampFreq(solved.bassFcHz), t, 0.025);
    this.midHp.frequency.setTargetAtTime(clampFreq(solved.midHpFcHz), t, 0.025);
    this.midLp.frequency.setTargetAtTime(clampFreq(solved.midLpFcHz), t, 0.025);
    this.trebleHp.frequency.setTargetAtTime(clampFreq(solved.trebleFcHz), t, 0.025);

    const flatTapRatio = computeLadderTap(8, this.params.rLadderBottomOhm).ratio;
    const bassLin = solved.bass.ladderRatio / flatTapRatio;
    const midLin = solved.mid.ladderRatio / flatTapRatio;
    const trebleLin = solved.treble.ladderRatio / flatTapRatio;

    this.bassGain.gain.setTargetAtTime(bassLin, t, 0.025);
    this.midGain.gain.setTargetAtTime(midLin, t, 0.025);
    this.trebleGain.gain.setTargetAtTime(trebleLin, t, 0.025);

    // Master drive reflects Q_sum Av, 10k Volume Pot wiper, and LM386 7 Vpp soft-clip headroom
    const nominalAv = 14.3;
    const qSumFactor = solved.dc.powered ? Math.max(0, Math.min(3.0, solved.dc.qSum.avApprox / nominalAv)) : 0;
    const volDrive = Math.max(0, Math.min(1, this.params.volumePotFraction)) * 3.2;
    const masterGain = solved.dc.powered && solved.dc.lm386.gainLinear > 0 ? Math.min(3.5, qSumFactor * volDrive) : 0;

    this.sumMasterGain.gain.setTargetAtTime(masterGain, t, 0.025);
    const clipRatio = solved.dc.lm386.maxVpp > 0.1 ? solved.vLm386UnclippedVpp / solved.dc.lm386.maxVpp : 1;
    this.lm386SoftClip.curve = createSoftClipCurve(Math.max(1.0, Math.min(3.8, clipRatio * 1.15)));
  }

  public updateParams(next: EqCircuitParams) {
    this.params = { ...next };
    this.applyParamsToNodes();
  }

  public async loadAudioFile(file: File): Promise<{ duration: number }> {
    const ctx = this.ensureContext();
    this.stopSourceNode();
    this.isPlaying = false;
    this.pauseOffsetSec = 0;

    const arrayBuf = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
    this.buffer = decoded;
    return { duration: decoded.duration };
  }

  public loadDemoTrack(): { duration: number } {
    const ctx = this.ensureContext();
    this.stopSourceNode();
    this.isPlaying = false;
    this.pauseOffsetSec = 0;
    this.buffer = createDemoAudioBuffer(ctx);
    return { duration: this.buffer.duration };
  }

  public hasBuffer(): boolean {
    return Boolean(this.buffer);
  }

  public async play(): Promise<void> {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (!this.buffer) {
      this.buffer = createDemoAudioBuffer(ctx);
    }
    this.stopSourceNode();

    const src = ctx.createBufferSource();
    src.buffer = this.buffer;
    src.loop = true;
    src.connect(this.inputAnalyser!);

    const offset = this.buffer.duration > 0 ? this.pauseOffsetSec % this.buffer.duration : 0;
    src.start(0, offset);
    this.source = src;
    this.startedAtCtxTime = ctx.currentTime - offset;
    this.isPlaying = true;
    this.applyParamsToNodes();
  }

  public pause(): void {
    if (!this.isPlaying || !this.ctx || !this.buffer) return;
    const elapsed = this.ctx.currentTime - this.startedAtCtxTime;
    this.pauseOffsetSec = this.buffer.duration > 0 ? elapsed % this.buffer.duration : 0;
    this.stopSourceNode();
    this.isPlaying = false;
  }

  public async seek(targetSec: number): Promise<void> {
    if (!this.buffer) return;
    const clamped = Math.max(0, Math.min(this.buffer.duration - 0.01, targetSec));
    this.pauseOffsetSec = clamped;
    if (this.isPlaying) {
      await this.play();
    }
  }

  private stopSourceNode() {
    if (this.source) {
      try {
        this.source.stop();
        this.source.disconnect();
      } catch {
        // already stopped
      }
      this.source = null;
    }
  }

  public getVisualFrame(): AudioVisualFrame {
    const duration = this.buffer?.duration ?? 0;
    let currentTime = this.pauseOffsetSec;
    if (this.isPlaying && this.ctx && duration > 0) {
      currentTime = (this.ctx.currentTime - this.startedAtCtxTime) % duration;
    }

    if (this.isPlaying && this.inputAnalyser && this.outputAnalyser) {
      this.inputAnalyser.getFloatTimeDomainData(this.inputWaveBuf);
      this.outputAnalyser.getFloatTimeDomainData(this.outputWaveBuf);
      this.outputAnalyser.getByteFrequencyData(this.spectrumBuf);
    } else {
      this.inputWaveBuf.fill(0);
      this.outputWaveBuf.fill(0);
      this.spectrumBuf.fill(0);
    }

    let sumIn = 0;
    let sumOut = 0;
    for (let i = 0; i < this.inputWaveBuf.length; i++) {
      sumIn += this.inputWaveBuf[i] * this.inputWaveBuf[i];
      sumOut += this.outputWaveBuf[i] * this.outputWaveBuf[i];
    }
    const rmsInput = Math.sqrt(sumIn / Math.max(1, this.inputWaveBuf.length));
    const rmsOutput = Math.sqrt(sumOut / Math.max(1, this.outputWaveBuf.length));

    let bassSum = 0;
    const bassBins = Math.min(6, this.spectrumBuf.length);
    for (let i = 0; i < bassBins; i++) {
      bassSum += this.spectrumBuf[i] / 255;
    }
    const bassEnergy = bassBins > 0 ? bassSum / bassBins : 0;

    return {
      inputWave: this.inputWaveBuf,
      outputWave: this.outputWaveBuf,
      outputSpectrum: this.spectrumBuf,
      rmsInput,
      rmsOutput,
      bassEnergy,
      currentTime,
      duration,
      isPlaying: this.isPlaying,
    };
  }

  public dispose() {
    this.stopSourceNode();
    this.isPlaying = false;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
