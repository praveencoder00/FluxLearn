import { CircuitSimulatorService, MeasurementReading, SimulationStatus, WaveformPoint } from '../../core/models/circuit';
import type { BodePoint } from '../../components/circuit/Instruments';

/* ============================================================================
 * 1. LED & Resistor Configurations Simulator
 * ========================================================================== */
export type LedConfigMode =
  | 'leds-series'
  | 'leds-parallel'
  | 'resistors-series'
  | 'resistors-parallel'
  | 'batteries-series'
  | 'batteries-parallel';

export interface LedConfigInput {
  mode: LedConfigMode;
  supplyVoltage: number; // V per battery (1.5V - 12V)
  r1: number; // Ohms (47 - 2200)
  r2: number; // Ohms (47 - 2200)
  ledVf: number; // Forward voltage per LED (1.8V - 3.3V)
  switchClosed: boolean;
}

export interface LedConfigState {
  effectiveSupplyV: number;
  equivalentResistanceOhm: number;
  totalCurrentMa: number;
  branch1CurrentMa: number;
  branch2CurrentMa: number;
  resistorDropV: number;
  led1DropV: number;
  led2DropV: number;
  led1On: boolean;
  led2On: boolean;
  led1Burst: boolean;
  led2Burst: boolean;
  burstReason?: string;
  led1Brightness: number; // 0..1
  led2Brightness: number; // 0..1
  powerMw: number;
  recommendedResistorOhm: number;
  status: SimulationStatus;
  measurements: MeasurementReading[];
}

export const ledConfigSimulator: CircuitSimulatorService<LedConfigInput, LedConfigState> = {
  id: 'analog-led-resistor-config',
  defaultInput: {
    mode: 'leds-series',
    supplyVoltage: 9,
    r1: 330,
    r2: 330,
    ledVf: 2.0,
    switchClosed: true,
  },
  evaluate(input: LedConfigInput): LedConfigState {
    const { mode, supplyVoltage, r1, r2, ledVf, switchClosed } = input;
    const safeR1 = Math.max(10, r1);
    const safeR2 = Math.max(10, r2);

    let effectiveSupplyV = supplyVoltage;
    let equivalentResistanceOhm = safeR1;
    let totalCurrentMa = 0;
    let branch1CurrentMa = 0;
    let branch2CurrentMa = 0;
    let resistorDropV = 0;
    let led1DropV = 0;
    let led2DropV = 0;
    let led1On = false;
    let led2On = false;

    if (mode === 'batteries-series') {
      effectiveSupplyV = supplyVoltage * 2;
    } else if (mode === 'batteries-parallel') {
      effectiveSupplyV = supplyVoltage;
    }

    if (mode === 'resistors-series') {
      equivalentResistanceOhm = safeR1 + safeR2;
    } else if (mode === 'resistors-parallel') {
      equivalentResistanceOhm = (safeR1 * safeR2) / (safeR1 + safeR2);
    }

    const targetCurrentA = 0.015; // 15 mA safe nominal LED current

    if (switchClosed) {
      if (mode === 'leds-series') {
        const totalVf = ledVf * 2;
        if (effectiveSupplyV > totalVf) {
          resistorDropV = effectiveSupplyV - totalVf;
          totalCurrentMa = (resistorDropV / safeR1) * 1000;
          branch1CurrentMa = totalCurrentMa;
          branch2CurrentMa = totalCurrentMa;
          led1DropV = ledVf;
          led2DropV = ledVf;
          led1On = totalCurrentMa >= 0.5;
          led2On = totalCurrentMa >= 0.5;
        } else {
          led1DropV = effectiveSupplyV / 2;
          led2DropV = effectiveSupplyV / 2;
        }
      } else if (mode === 'leds-parallel') {
        if (effectiveSupplyV > ledVf) {
          resistorDropV = effectiveSupplyV - ledVf;
          branch1CurrentMa = (resistorDropV / safeR1) * 1000;
          branch2CurrentMa = (resistorDropV / safeR2) * 1000;
          totalCurrentMa = branch1CurrentMa + branch2CurrentMa;
          led1DropV = ledVf;
          led2DropV = ledVf;
          led1On = branch1CurrentMa >= 0.5;
          led2On = branch2CurrentMa >= 0.5;
          equivalentResistanceOhm = (safeR1 * safeR2) / (safeR1 + safeR2);
        } else {
          led1DropV = effectiveSupplyV;
          led2DropV = effectiveSupplyV;
        }
      } else {
        // resistors-series, resistors-parallel, batteries-series, batteries-parallel (single LED load)
        if (effectiveSupplyV > ledVf) {
          resistorDropV = effectiveSupplyV - ledVf;
          totalCurrentMa = (resistorDropV / equivalentResistanceOhm) * 1000;
          if (mode === 'resistors-parallel') {
            branch1CurrentMa = (resistorDropV / safeR1) * 1000;
            branch2CurrentMa = (resistorDropV / safeR2) * 1000;
          } else {
            branch1CurrentMa = totalCurrentMa;
            branch2CurrentMa = mode === 'batteries-parallel' ? totalCurrentMa / 2 : totalCurrentMa;
          }
          led1DropV = ledVf;
          led1On = totalCurrentMa >= 0.5;
        } else {
          led1DropV = effectiveSupplyV;
        }
      }
    }

    const led1Burst = switchClosed && branch1CurrentMa > 35;
    const led2Burst =
      switchClosed &&
      (mode === 'leds-series' || mode === 'leds-parallel') &&
      branch2CurrentMa > 35;
    const anyBurst = led1Burst || led2Burst;
    const maxLedCurrent =
      mode === 'leds-parallel'
        ? Math.max(branch1CurrentMa, branch2CurrentMa)
        : totalCurrentMa;

    // Once an LED bursts, it fails open (stops emitting light)
    const effectiveLed1On = led1On && !led1Burst;
    const effectiveLed2On = led2On && !led2Burst;
    const led1Brightness = effectiveLed1On ? Math.min(1, Math.max(0.15, branch1CurrentMa / 20)) : 0;
    const led2Brightness = effectiveLed2On ? Math.min(1, Math.max(0.15, branch2CurrentMa / 20)) : 0;
    const powerMw = anyBurst ? 0 : effectiveSupplyV * totalCurrentMa;
    const neededVf = mode === 'leds-series' ? ledVf * 2 : ledVf;
    const recommendedResistorOhm = Math.max(
      47,
      Math.round(Math.max(0, effectiveSupplyV - neededVf) / targetCurrentA)
    );

    const burstReason = anyBurst
      ? `Current surged to ${maxLedCurrent.toFixed(1)} mA (absolute max 35 mA). Increase resistance to at least ${recommendedResistorOhm} Ω or reduce supply voltage.`
      : undefined;

    let status: SimulationStatus;
    if (!switchClosed) {
      status = {
        level: 'idle',
        label: 'Circuit Open',
        detail: 'Switch is open — zero current flows through the loop.',
      };
    } else if (anyBurst) {
      status = {
        level: 'danger',
        label: 'COMPONENT BURST — LED Destroyed by Overcurrent!',
        detail: burstReason!,
      };
    } else if (!effectiveLed1On && !effectiveLed2On) {
      status = {
        level: 'warning',
        label: 'Below Forward Voltage',
        detail: `Supply (${effectiveSupplyV.toFixed(1)} V) must exceed required LED drop (${neededVf.toFixed(1)} V) to conduct.`,
      };
    } else if (maxLedCurrent > 25) {
      status = {
        level: 'warning',
        label: 'Overcurrent Caution (Near Burst Limit)',
        detail: `LED current (${maxLedCurrent.toFixed(1)} mA) exceeds typical 20 mA rating and will burst above 35 mA. Increase resistance toward ${recommendedResistorOhm} Ω.`,
      };
    } else {
      status = {
        level: 'nominal',
        label: 'Safe Operating Region',
        detail: `Current is properly regulated at ${totalCurrentMa.toFixed(1)} mA with clean LED illumination.`,
      };
    }

    return {
      effectiveSupplyV,
      equivalentResistanceOhm,
      totalCurrentMa,
      branch1CurrentMa,
      branch2CurrentMa,
      resistorDropV,
      led1DropV,
      led2DropV,
      led1On: effectiveLed1On,
      led2On: effectiveLed2On,
      led1Burst,
      led2Burst,
      burstReason,
      led1Brightness,
      led2Brightness,
      powerMw,
      recommendedResistorOhm,
      status,
      measurements: [
        { id: 'v-supply', label: 'Effective Supply', value: effectiveSupplyV, unit: 'V', precision: 2, kind: 'voltage', status: 'nominal' },
        { id: 'r-eq', label: 'Equivalent R', value: equivalentResistanceOhm, unit: 'Ω', precision: 0, kind: 'resistance', status: 'nominal' },
        {
          id: 'i-total',
          label: anyBurst ? 'Surge Current' : 'Total Current',
          value: totalCurrentMa,
          unit: 'mA',
          precision: 1,
          kind: 'current',
          status: anyBurst ? 'danger' : maxLedCurrent > 25 ? 'warning' : totalCurrentMa > 0 ? 'nominal' : 'off',
        },
        { id: 'v-res', label: 'Resistor Drop', value: resistorDropV, unit: 'V', precision: 2, kind: 'voltage', status: 'nominal' },
      ],
    };
  },
};

/* ============================================================================
 * 2. Wheatstone Bridge Simulator (Dual Opposite-Polarity LEDs)
 * ========================================================================== */
export interface WheatstoneInput {
  supplyVoltage: number; // V (5V - 12V)
  r1: number; // Top-left arm (100 - 2000 Ω)
  r2: number; // Bottom-left arm (100 - 2000 Ω)
  r3: number; // Top-right arm (100 - 2000 Ω)
  r4: number; // Bottom-right arm (100 - 2000 Ω)
  switchClosed: boolean;
}

export interface WheatstoneState {
  nodeAVoltage: number;
  nodeBVoltage: number;
  bridgeDiffV: number; // VA - VB
  bridgeCurrentMa: number; // signed: >0 means A->B, <0 means B->A
  ledAtoBOn: boolean; // Green LED conducts when VA - VB > threshold
  ledBtoAOn: boolean; // Amber/Red LED conducts when VB - VA > threshold
  ledAtoBBrightness: number;
  ledBtoABrightness: number;
  ledThresholdV: number; // Forward voltage threshold Vf required for either LED to conduct
  isBalanced: boolean;
  isBelowLedThreshold: boolean; // True when unbalanced (|V_AB| >= 0.08V) yet |V_AB| <= Vf so both LEDs stay OFF
  voltageShortfallV: number; // Additional voltage needed to reach Vf when isBelowLedThreshold is true
  pendingLedDirection: 'A_TO_B' | 'B_TO_A' | null;
  ratioLeft: number; // R1 / R2
  ratioRight: number; // R3 / R4
  expectedR4ForBalance: number;
  status: SimulationStatus;
  measurements: MeasurementReading[];
}

export const wheatstoneSimulator: CircuitSimulatorService<WheatstoneInput, WheatstoneState> = {
  id: 'analog-wheatstone-bridge',
  defaultInput: {
    supplyVoltage: 9,
    r1: 1000,
    r2: 1000,
    r3: 1000,
    r4: 1000,
    switchClosed: true,
  },
  evaluate(input: WheatstoneInput): WheatstoneState {
    const { supplyVoltage, r1, r2, r3, r4, switchClosed } = input;
    const ratioLeft = r1 / r2;
    const ratioRight = r3 / r4;
    const expectedR4ForBalance = (r2 * r3) / r1;
    const ledThresholdV = 1.6;

    if (!switchClosed) {
      return {
        nodeAVoltage: 0,
        nodeBVoltage: 0,
        bridgeDiffV: 0,
        bridgeCurrentMa: 0,
        ledAtoBOn: false,
        ledBtoAOn: false,
        ledAtoBBrightness: 0,
        ledBtoABrightness: 0,
        ledThresholdV,
        isBalanced: Math.abs(ratioLeft - ratioRight) < 0.02,
        isBelowLedThreshold: false,
        voltageShortfallV: 0,
        pendingLedDirection: null,
        ratioLeft,
        ratioRight,
        expectedR4ForBalance,
        status: {
          level: 'idle',
          label: 'Power Disconnected',
          detail: 'Close the supply switch to energize the bridge arms.',
        },
        measurements: [
          { id: 'va', label: 'Node A Voltage', value: 0, unit: 'V', precision: 2, kind: 'voltage', status: 'off' },
          { id: 'vb', label: 'Node B Voltage', value: 0, unit: 'V', precision: 2, kind: 'voltage', status: 'off' },
          { id: 'vab', label: 'Bridge Diff (V_AB)', value: 0, unit: 'V', precision: 2, kind: 'voltage', status: 'off' },
          { id: 'ib', label: 'Bridge Current', value: 0, unit: 'mA', precision: 2, kind: 'current', status: 'off' },
        ],
      };
    }

    // Open-circuit Thevenin voltages at A (between R1 & R2) and B (between R3 & R4)
    const nodeAVoltage = supplyVoltage * (r2 / (r1 + r2));
    const nodeBVoltage = supplyVoltage * (r4 / (r3 + r4));
    const bridgeDiffV = nodeAVoltage - nodeBVoltage;
    const absDiffV = Math.abs(bridgeDiffV);
    const rThevenin = (r1 * r2) / (r1 + r2) + (r3 * r4) / (r3 + r4);

    let bridgeCurrentMa = 0;
    let ledAtoBOn = false;
    let ledBtoAOn = false;

    if (bridgeDiffV > ledThresholdV) {
      bridgeCurrentMa = ((bridgeDiffV - ledThresholdV) / (rThevenin + 100)) * 1000;
      ledAtoBOn = true;
    } else if (bridgeDiffV < -ledThresholdV) {
      bridgeCurrentMa = ((bridgeDiffV + ledThresholdV) / (rThevenin + 100)) * 1000;
      ledBtoAOn = true;
    }

    const isBalanced = absDiffV < 0.08;
    const isBelowLedThreshold = !isBalanced && !ledAtoBOn && !ledBtoAOn;
    const voltageShortfallV = isBelowLedThreshold ? Math.max(0, ledThresholdV - absDiffV) : 0;
    const pendingLedDirection: 'A_TO_B' | 'B_TO_A' | null = isBalanced
      ? null
      : bridgeDiffV > 0
      ? 'A_TO_B'
      : 'B_TO_A';
    const ledAtoBBrightness = ledAtoBOn ? Math.min(1, Math.max(0.25, Math.abs(bridgeCurrentMa) / 8)) : 0;
    const ledBtoABrightness = ledBtoAOn ? Math.min(1, Math.max(0.25, Math.abs(bridgeCurrentMa) / 8)) : 0;

    let status: SimulationStatus;
    if (isBalanced) {
      status = {
        level: 'nominal',
        label: 'Bridge Balanced (R1/R2 = R3/R4)',
        detail: 'Node A and Node B are at equal potential. Zero current flows through the center branch; both LEDs remain OFF.',
      };
    } else if (ledAtoBOn) {
      status = {
        level: 'warning',
        label: 'Unbalanced: Current Flows A → B',
        detail: `Node A (${nodeAVoltage.toFixed(2)} V) exceeds Node B (${nodeBVoltage.toFixed(2)} V). LED A→B illuminates to show rightward conventional current.`,
      };
    } else if (ledBtoAOn) {
      status = {
        level: 'warning',
        label: 'Unbalanced: Current Flows B → A',
        detail: `Node B (${nodeBVoltage.toFixed(2)} V) exceeds Node A (${nodeAVoltage.toFixed(2)} V). LED B→A illuminates to show leftward conventional current.`,
      };
    } else {
      const targetLed = pendingLedDirection === 'A_TO_B' ? 'LED A→B' : 'LED B→A';
      status = {
        level: 'warning',
        label: 'Unbalanced, but Both LEDs Remain OFF (Below LED Vf)',
        detail: `Even though the bridge is unbalanced (|V_AB| = ${absDiffV.toFixed(2)} V), the voltage difference is below the ${ledThresholdV.toFixed(2)} V LED forward threshold (Vf). Increase imbalance by +${voltageShortfallV.toFixed(2)} V to light ${targetLed}.`,
      };
    }

    return {
      nodeAVoltage,
      nodeBVoltage,
      bridgeDiffV,
      bridgeCurrentMa,
      ledAtoBOn,
      ledBtoAOn,
      ledAtoBBrightness,
      ledBtoABrightness,
      ledThresholdV,
      isBalanced,
      isBelowLedThreshold,
      voltageShortfallV,
      pendingLedDirection,
      ratioLeft,
      ratioRight,
      expectedR4ForBalance,
      status,
      measurements: [
        { id: 'va', label: 'Node A (V_A)', value: nodeAVoltage, unit: 'V', precision: 2, kind: 'voltage', status: 'nominal' },
        { id: 'vb', label: 'Node B (V_B)', value: nodeBVoltage, unit: 'V', precision: 2, kind: 'voltage', status: 'nominal' },
        {
          id: 'vab',
          label: 'Bridge V_A − V_B',
          value: bridgeDiffV,
          unit: 'V',
          precision: 2,
          kind: 'voltage',
          status: isBalanced ? 'nominal' : 'warning',
        },
        {
          id: 'ib',
          label: 'Center Current',
          value: bridgeCurrentMa,
          unit: 'mA',
          precision: 2,
          kind: 'current',
          status: isBalanced ? 'nominal' : 'warning',
        },
      ],
    };
  },
};

/* ============================================================================
 * 3A. Clipper Circuits Simulator (Series, Shunt, +ve/-ve Bias & Dual Clipper)
 * ========================================================================== */
export type ClipperMode =
  | 'series-pos'
  | 'series-neg'
  | 'shunt-pos'
  | 'shunt-neg'
  | 'shunt-pos-bias-pos'
  | 'shunt-pos-bias-neg'
  | 'shunt-neg-bias-pos'
  | 'shunt-neg-bias-neg'
  | 'dual-clipper';

export interface ClipperInput {
  mode: ClipperMode;
  peakInputV: number; // Vp (3V - 12V)
  biasVoltage: number; // |V_bias| (0.5V - 6V)
  biasVoltageNeg: number; // |V_bias2| for dual clipper (0.5V - 6V)
  diodeDropV: number; // 0.7V silicon
}

export interface ClipperState {
  waveforms: WaveformPoint[];
  vOutMax: number;
  vOutMin: number;
  clipUpperV?: number;
  clipLowerV?: number;
  status: SimulationStatus;
  measurements: MeasurementReading[];
}

export const clipperSimulator: CircuitSimulatorService<ClipperInput, ClipperState> = {
  id: 'analog-clipper',
  defaultInput: {
    mode: 'shunt-pos',
    peakInputV: 8,
    biasVoltage: 2.5,
    biasVoltageNeg: 2.5,
    diodeDropV: 0.7,
  },
  evaluate(input: ClipperInput): ClipperState {
    const { mode, peakInputV, biasVoltage, biasVoltageNeg, diodeDropV } = input;
    const samples = 360;
    const waveforms: WaveformPoint[] = [];
    let vOutMax = -Infinity;
    let vOutMin = Infinity;
    let clipUpperV: number | undefined;
    let clipLowerV: number | undefined;

    switch (mode) {
      case 'series-pos':
        clipUpperV = 0;
        break;
      case 'series-neg':
        clipLowerV = 0;
        break;
      case 'shunt-pos':
        clipUpperV = diodeDropV;
        break;
      case 'shunt-neg':
        clipLowerV = -diodeDropV;
        break;
      case 'shunt-pos-bias-pos':
        clipUpperV = biasVoltage + diodeDropV;
        break;
      case 'shunt-pos-bias-neg':
        clipUpperV = -biasVoltage + diodeDropV;
        break;
      case 'shunt-neg-bias-pos':
        clipLowerV = biasVoltage - diodeDropV;
        break;
      case 'shunt-neg-bias-neg':
        clipLowerV = -biasVoltage - diodeDropV;
        break;
      case 'dual-clipper':
        clipUpperV = biasVoltage + diodeDropV;
        clipLowerV = -(biasVoltageNeg + diodeDropV);
        break;
    }

    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const vIn = peakInputV * Math.sin(2 * Math.PI * 2 * t);
      let vOut = vIn;

      switch (mode) {
        case 'series-pos':
          // Blocks positive half-cycle, passes negative half-cycle (minus Vf)
          vOut = vIn < -diodeDropV ? vIn + diodeDropV : 0;
          break;
        case 'series-neg':
          // Passes positive half-cycle (minus Vf), blocks negative half-cycle at 0V
          vOut = vIn > diodeDropV ? vIn - diodeDropV : 0;
          break;
        case 'shunt-pos':
          // Shunt diode clips positive peaks at +Vf
          vOut = vIn > diodeDropV ? diodeDropV : vIn;
          break;
        case 'shunt-neg':
          // Shunt diode clips negative peaks at -Vf
          vOut = vIn < -diodeDropV ? -diodeDropV : vIn;
          break;
        case 'shunt-pos-bias-pos': {
          const lim = biasVoltage + diodeDropV;
          vOut = vIn > lim ? lim : vIn;
          break;
        }
        case 'shunt-pos-bias-neg': {
          const lim = -biasVoltage + diodeDropV;
          vOut = vIn > lim ? lim : vIn;
          break;
        }
        case 'shunt-neg-bias-pos': {
          const lim = biasVoltage - diodeDropV;
          vOut = vIn < lim ? lim : vIn;
          break;
        }
        case 'shunt-neg-bias-neg': {
          const lim = -biasVoltage - diodeDropV;
          vOut = vIn < lim ? lim : vIn;
          break;
        }
        case 'dual-clipper': {
          const hi = biasVoltage + diodeDropV;
          const lo = -(biasVoltageNeg + diodeDropV);
          vOut = Math.max(lo, Math.min(hi, vIn));
          break;
        }
      }

      if (vOut > vOutMax) vOutMax = vOut;
      if (vOut < vOutMin) vOutMin = vOut;
      waveforms.push({ t, input: vIn, output: vOut });
    }

    const vppOut = vOutMax - vOutMin;
    const thresholdText =
      clipUpperV !== undefined && clipLowerV !== undefined
        ? `Window limited to [${clipLowerV.toFixed(1)} V, +${clipUpperV.toFixed(1)} V]`
        : clipUpperV !== undefined
          ? `Upper clip threshold at ${clipUpperV >= 0 ? '+' : ''}${clipUpperV.toFixed(2)} V`
          : `Lower clip threshold at ${(clipLowerV ?? 0) >= 0 ? '+' : ''}${(clipLowerV ?? 0).toFixed(2)} V`;

    const status: SimulationStatus = {
      level: 'nominal',
      label: 'Diode Waveform Clipping Active',
      detail: `${thresholdText}. Output is bounded between ${vOutMin.toFixed(2)} V and ${vOutMax.toFixed(2)} V (${vppOut.toFixed(1)} Vpp).`,
    };

    return {
      waveforms,
      vOutMax,
      vOutMin,
      clipUpperV,
      clipLowerV,
      status,
      measurements: [
        { id: 'vin-pk', label: 'Input Peak (±Vp)', value: peakInputV, unit: 'V', precision: 1, kind: 'voltage', status: 'nominal' },
        { id: 'vout-max', label: 'Output Max', value: vOutMax, unit: 'V', precision: 2, kind: 'voltage', status: 'nominal' },
        { id: 'vout-min', label: 'Output Min', value: vOutMin, unit: 'V', precision: 2, kind: 'voltage', status: 'nominal' },
        { id: 'vout-pp', label: 'Output Swing (Vpp)', value: vppOut, unit: 'V', precision: 2, kind: 'voltage', status: 'nominal' },
      ],
    };
  },
};

/* ============================================================================
 * 3B. Clamper Circuits Simulator (Shunt Positive/Negative & +ve/-ve Bias)
 * ========================================================================== */
export type ClamperMode =
  | 'shunt-pos'
  | 'shunt-neg'
  | 'pos-bias-pos'
  | 'pos-bias-neg'
  | 'neg-bias-pos'
  | 'neg-bias-neg';

export interface ClamperInput {
  mode: ClamperMode;
  peakInputV: number; // Vp (3V - 12V)
  biasVoltage: number; // |V_bias| (0.5V - 5V)
  diodeDropV: number; // 0.7V silicon
}

export interface ClamperState {
  waveforms: WaveformPoint[];
  vOutMax: number;
  vOutMin: number;
  dcShiftV: number;
  capacitorVoltageV: number;
  clampReferenceV: number;
  status: SimulationStatus;
  measurements: MeasurementReading[];
}

export const clamperSimulator: CircuitSimulatorService<ClamperInput, ClamperState> = {
  id: 'analog-clamper',
  defaultInput: {
    mode: 'shunt-pos',
    peakInputV: 6,
    biasVoltage: 2.5,
    diodeDropV: 0.7,
  },
  evaluate(input: ClamperInput): ClamperState {
    const { mode, peakInputV, biasVoltage, diodeDropV } = input;
    const samples = 360;
    const waveforms: WaveformPoint[] = [];

    // Compute steady-state capacitor voltage V_C (polarity: left plate - right plate)
    // and DC shift added to V_in(t)
    let dcShiftV = 0;
    let clampReferenceV = 0;
    switch (mode) {
      case 'shunt-pos':
        // Negative peak clamped to -Vf => shift = +(Vp - Vf)
        clampReferenceV = -diodeDropV;
        dcShiftV = peakInputV - diodeDropV;
        break;
      case 'shunt-neg':
        // Positive peak clamped to +Vf => shift = -(Vp - Vf)
        clampReferenceV = diodeDropV;
        dcShiftV = -(peakInputV - diodeDropV);
        break;
      case 'pos-bias-pos':
        // Negative peak clamped to (+Vbias - Vf) => shift = Vp + Vbias - Vf
        clampReferenceV = biasVoltage - diodeDropV;
        dcShiftV = peakInputV + biasVoltage - diodeDropV;
        break;
      case 'pos-bias-neg':
        // Negative peak clamped to (-Vbias - Vf) => shift = Vp - Vbias - Vf
        clampReferenceV = -biasVoltage - diodeDropV;
        dcShiftV = peakInputV - biasVoltage - diodeDropV;
        break;
      case 'neg-bias-pos':
        // Positive peak clamped to (+Vbias + Vf) => shift = -Vp + Vbias + Vf
        clampReferenceV = biasVoltage + diodeDropV;
        dcShiftV = -peakInputV + biasVoltage + diodeDropV;
        break;
      case 'neg-bias-neg':
        // Positive peak clamped to (-Vbias + Vf) => shift = -Vp - Vbias + Vf
        clampReferenceV = -biasVoltage + diodeDropV;
        dcShiftV = -peakInputV - biasVoltage + diodeDropV;
        break;
    }

    let vOutMax = -Infinity;
    let vOutMin = Infinity;
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const vIn = peakInputV * Math.sin(2 * Math.PI * 2 * t);
      const vOut = vIn + dcShiftV;
      if (vOut > vOutMax) vOutMax = vOut;
      if (vOut < vOutMin) vOutMin = vOut;
      waveforms.push({ t, input: vIn, output: vOut });
    }

    const isPositiveClamper = mode === 'shunt-pos' || mode.startsWith('pos-');
    const status: SimulationStatus = {
      level: 'nominal',
      label: isPositiveClamper ? 'Positive DC Clamping Active' : 'Negative DC Clamping Active',
      detail: `Original ${(2 * peakInputV).toFixed(1)} Vpp swing is preserved while the ${
        isPositiveClamper ? 'negative trough' : 'positive crest'
      } locks to ${clampReferenceV >= 0 ? '+' : ''}${clampReferenceV.toFixed(2)} V (DC shift ${
        dcShiftV >= 0 ? '+' : ''
      }${dcShiftV.toFixed(2)} V).`,
    };

    return {
      waveforms,
      vOutMax,
      vOutMin,
      dcShiftV,
      capacitorVoltageV: Math.abs(dcShiftV),
      clampReferenceV,
      status,
      measurements: [
        { id: 'vin-pp', label: 'Preserved Swing', value: 2 * peakInputV, unit: 'Vpp', precision: 1, kind: 'voltage', status: 'nominal' },
        { id: 'vout-max', label: 'Clamped Peak Max', value: vOutMax, unit: 'V', precision: 2, kind: 'voltage', status: 'nominal' },
        { id: 'vout-min', label: 'Clamped Peak Min', value: vOutMin, unit: 'V', precision: 2, kind: 'voltage', status: 'nominal' },
        { id: 'v-dc', label: 'DC Shift (V_C)', value: dcShiftV, unit: 'V', precision: 2, kind: 'voltage', status: 'nominal' },
      ],
    };
  },
};

/* ============================================================================
 * 3C. Legacy Combined Clipper & Clamper Export (backwards compatibility)
 * ========================================================================== */
export type ClipperClamperMode =
  | 'series-clipper'
  | 'shunt-clipper'
  | 'biased-clipper'
  | 'series-clamper'
  | 'shunt-clamper'
  | 'biased-clamper';

export interface ClipperClamperInput {
  mode: ClipperClamperMode;
  peakInputV: number;
  biasVoltage: number;
  diodeDropV: number;
}

export interface ClipperClamperState {
  waveforms: WaveformPoint[];
  vOutMax: number;
  vOutMin: number;
  dcShiftV: number;
  status: SimulationStatus;
  measurements: MeasurementReading[];
}

export const clipperClamperSimulator: CircuitSimulatorService<ClipperClamperInput, ClipperClamperState> = {
  id: 'analog-clipper-clamper',
  defaultInput: {
    mode: 'series-clipper',
    peakInputV: 8,
    biasVoltage: 2.5,
    diodeDropV: 0.7,
  },
  evaluate(input: ClipperClamperInput): ClipperClamperState {
    const { mode, peakInputV, biasVoltage, diodeDropV } = input;
    if (mode === 'series-clamper' || mode === 'shunt-clamper' || mode === 'biased-clamper') {
      const mapped: ClamperMode =
        mode === 'series-clamper'
          ? 'shunt-pos'
          : mode === 'shunt-clamper'
            ? 'shunt-neg'
            : biasVoltage >= 0
              ? 'pos-bias-pos'
              : 'pos-bias-neg';
      const res = clamperSimulator.evaluate({
        mode: mapped,
        peakInputV,
        biasVoltage: Math.abs(biasVoltage),
        diodeDropV,
      });
      return {
        waveforms: res.waveforms,
        vOutMax: res.vOutMax,
        vOutMin: res.vOutMin,
        dcShiftV: res.dcShiftV,
        status: res.status,
        measurements: res.measurements,
      };
    }
    const mapped: ClipperMode =
      mode === 'series-clipper'
        ? 'series-neg'
        : mode === 'shunt-clipper'
          ? 'shunt-pos'
          : biasVoltage >= 0
            ? 'shunt-pos-bias-pos'
            : 'shunt-pos-bias-neg';
    const res = clipperSimulator.evaluate({
      mode: mapped,
      peakInputV,
      biasVoltage: Math.abs(biasVoltage),
      biasVoltageNeg: Math.abs(biasVoltage),
      diodeDropV,
    });
    const avg = res.waveforms.reduce((a, p) => a + p.output, 0) / res.waveforms.length;
    return {
      waveforms: res.waveforms,
      vOutMax: res.vOutMax,
      vOutMin: res.vOutMin,
      dcShiftV: avg,
      status: res.status,
      measurements: res.measurements,
    };
  },
};

/* ============================================================================
 * 4. Voltage Multiplier Simulator (High-Accuracy Time-Stepped Doubler & Tripler)
 * ========================================================================== */
export type MultiplierMode = 'doubler' | 'tripler';

export interface MultiplierInput {
  mode: MultiplierMode;
  acPeakV: number; // Vp (5V - 20V)
  capacitanceUf: number; // 10 - 470 uF
  loadResistanceKOhm: number; // 1 - 20 kΩ
}

export interface MultiplierState {
  stage1V: number;
  outputDcV: number;
  rippleVpp: number;
  multiplicationFactor: number;
  waveforms: WaveformPoint[];
  status: SimulationStatus;
  measurements: MeasurementReading[];
}

export const multiplierSimulator: CircuitSimulatorService<MultiplierInput, MultiplierState> = {
  id: 'analog-voltage-multiplier',
  defaultInput: {
    mode: 'doubler',
    acPeakV: 10,
    capacitanceUf: 100,
    loadResistanceKOhm: 10,
  },
  evaluate(input: MultiplierInput): MultiplierState {
    const { mode, acPeakV, capacitanceUf, loadResistanceKOhm } = input;
    const vf = 0.7;
    const freqHz = 50;
    const period = 1 / freqHz;
    const C = Math.max(10, capacitanceUf) * 1e-6;
    const rLoad = Math.max(0.5, loadResistanceKOhm) * 1000;
    const rDiode = 12; // Realistic forward conduction resistance (Ω)

    // High-resolution sub-stepping for exact rounded charging & exponential RC decay
    const displayCycles = 2;
    const warmupCycles = 28;
    const samplesPerCycle = 180;
    const subSteps = 6;
    const dt = period / (samplesPerCycle * subSteps);

    const waveforms: WaveformPoint[] = [];
    let vOutMin = Infinity;
    let vOutMax = -Infinity;
    let vOutSum = 0;

    if (mode === 'doubler') {
      // Greinacher / Villard 2× Voltage Doubler:
      // C1 clamps AC input via D1 -> node1 swings [-Vf, 2Vp - Vf]
      // D2 rectifies node1 peaks onto filter capacitor C2 across R_load
      let vC1 = Math.max(0, acPeakV - vf);
      let vC2 = Math.max(0, 2 * acPeakV - 2 * vf);

      const totalSteps = (warmupCycles + displayCycles) * samplesPerCycle;
      const startRecord = warmupCycles * samplesPerCycle;

      for (let s = 0; s <= totalSteps; s++) {
        for (let k = 0; k < subSteps; k++) {
          const time = (s * subSteps + k) * dt;
          const vIn = acPeakV * Math.sin(2 * Math.PI * freqHz * time);
          let vNode1 = vIn + vC1;

          // Negative half-cycle: D1 conducts from GND to node1, charging C1
          if (vNode1 < -vf) {
            const iD1 = (-vf - vNode1) / rDiode;
            vC1 += (iD1 * dt) / C;
            vNode1 = vIn + vC1;
          }

          // Positive half-cycle: D2 conducts from node1 to C2
          if (vNode1 > vC2 + vf) {
            const iD2 = (vNode1 - vC2 - vf) / (rDiode * 1.4);
            const dq = iD2 * dt;
            vC1 -= dq / C;
            vC2 += dq / C;
          }

          // Exponential RC discharge through load resistor
          vC2 *= Math.exp(-dt / (rLoad * C));
        }

        if (s >= startRecord) {
          const idx = s - startRecord;
          const t = idx / (displayCycles * samplesPerCycle);
          const vIn = acPeakV * Math.sin(2 * Math.PI * displayCycles * t);
          const vNode1 = vIn + vC1;
          const vOut = Math.max(0, vC2);
          if (vOut < vOutMin) vOutMin = vOut;
          if (vOut > vOutMax) vOutMax = vOut;
          vOutSum += vOut;
          waveforms.push({ t, input: vIn, output: vOut, secondary: vNode1 });
        }
      }
    } else {
      // 3-Stage Cockcroft-Walton / Series Voltage Tripler:
      // +ve peak: D1 charges C1 to (Vp - Vf)
      // -ve peak: vIn + C1 charge C2 via D2 to ~(2Vp - 2Vf)
      // +ve peak: vIn + C2 charge C3 via D3 to ~(2Vp - 2Vf)
      // Output across series stack C1 + C3 => ~(3Vp - 3Vf)
      let vC1 = Math.max(0, acPeakV - vf);
      let vC2 = Math.max(0, 2 * acPeakV - 2 * vf);
      let vC3 = Math.max(0, 2 * acPeakV - 2 * vf);

      const totalSteps = (warmupCycles + displayCycles) * samplesPerCycle;
      const startRecord = warmupCycles * samplesPerCycle;

      for (let s = 0; s <= totalSteps; s++) {
        for (let k = 0; k < subSteps; k++) {
          const time = (s * subSteps + k) * dt;
          const vIn = acPeakV * Math.sin(2 * Math.PI * freqHz * time);

          // Stage 1: D1 conducts on positive crest
          if (vIn > vC1 + vf) {
            const i1 = (vIn - vC1 - vf) / rDiode;
            vC1 += (i1 * dt) / C;
          }

          // Stage 2: D2 conducts on negative trough (vC1 - vIn > vC2 + Vf)
          if (vC1 - vIn > vC2 + vf) {
            const i2 = (vC1 - vIn - vC2 - vf) / (rDiode * 1.4);
            const dq = i2 * dt;
            vC1 -= dq / C;
            vC2 += dq / C;
          }

          // Stage 3: D3 conducts on positive crest (vIn + vC2 > vC1 + vC3 + Vf)
          if (vIn + vC2 > vC1 + vC3 + vf) {
            const i3 = (vIn + vC2 - vC1 - vC3 - vf) / (rDiode * 1.8);
            const dq = i3 * dt;
            vC2 -= dq / C;
            vC3 += dq / C;
          }

          // Load discharges series stack (C1 + C3) exponentially
          const vStack = Math.max(0, vC1 + vC3);
          const iLoad = vStack / rLoad;
          const dvLoad = (iLoad * dt) / C;
          vC1 = Math.max(0, vC1 - dvLoad);
          vC3 = Math.max(0, vC3 - dvLoad);
        }

        if (s >= startRecord) {
          const idx = s - startRecord;
          const t = idx / (displayCycles * samplesPerCycle);
          const vIn = acPeakV * Math.sin(2 * Math.PI * displayCycles * t);
          const vOut = Math.max(0, vC1 + vC3);
          const vStage2 = Math.max(0, vC2);
          if (vOut < vOutMin) vOutMin = vOut;
          if (vOut > vOutMax) vOutMax = vOut;
          vOutSum += vOut;
          waveforms.push({ t, input: vIn, output: vOut, secondary: vStage2 });
        }
      }
    }

    const outputDcV = waveforms.length > 0 ? vOutSum / waveforms.length : 0;
    const rippleVpp = Math.max(0, vOutMax - vOutMin);
    const stage1V = Math.max(0, acPeakV - vf);
    const multiplicationFactor = acPeakV > 0 ? outputDcV / acPeakV : 0;

    const status: SimulationStatus =
      rippleVpp > outputDcV * 0.14
        ? {
            level: 'warning',
            label: 'High Output Ripple & Droop',
            detail: `Heavy load (${loadResistanceKOhm} kΩ) or small capacitors (${capacitanceUf} µF) cause ${rippleVpp.toFixed(2)} Vpp exponential droop between AC charging crests.`,
          }
        : {
            level: 'nominal',
            label: mode === 'doubler' ? '2× Voltage Doubler Active' : '3× Voltage Tripler Active',
            detail: `Stacked capacitors recharge at each AC crest and hold ${outputDcV.toFixed(2)} V DC (${multiplicationFactor.toFixed(2)}× Vp) with ${rippleVpp.toFixed(2)} Vpp ripple.`,
          };

    return {
      stage1V,
      outputDcV,
      rippleVpp,
      multiplicationFactor,
      waveforms,
      status,
      measurements: [
        { id: 'vin', label: 'AC Input Peak', value: acPeakV, unit: 'V', precision: 1, kind: 'voltage', status: 'nominal' },
        { id: 'vout', label: 'Average DC Output', value: outputDcV, unit: 'V', precision: 2, kind: 'voltage', status: 'nominal' },
        { id: 'gain', label: 'Effective Gain', value: multiplicationFactor, unit: '×', precision: 2, kind: 'voltage', status: 'nominal' },
        { id: 'ripple', label: 'Ripple (Vpp)', value: rippleVpp, unit: 'V', precision: 2, kind: 'voltage', status: rippleVpp > 2 ? 'warning' : 'nominal' },
      ],
    };
  },
};

/* ============================================================================
 * 5. Zener Diode Voltage Regulator Simulator
 * ========================================================================== */
export interface ZenerInput {
  inputVoltage: number; // 3V - 24V
  seriesResistor: number; // 68 - 1000 Ω
  zenerVoltage: number; // 3.3, 5.1, 6.8, 9.1 V
  loadResistor: number; // 100 - 2000 Ω
}

export interface ZenerCurvePoint {
  vin: number;
  vout: number;
  izMa: number;
}

export interface ZenerState {
  outputVoltage: number;
  sourceCurrentMa: number;
  loadCurrentMa: number;
  zenerCurrentMa: number;
  zenerPowerMw: number;
  isRegulating: boolean;
  isOverloaded: boolean;
  zenerBurst: boolean;
  kneeVin: number;
  maxSafeVin: number;
  regulationCurve: ZenerCurvePoint[];
  status: SimulationStatus;
  measurements: MeasurementReading[];
}

export const zenerSimulator: CircuitSimulatorService<ZenerInput, ZenerState> = {
  id: 'analog-zener-regulator',
  defaultInput: {
    inputVoltage: 12,
    seriesResistor: 220,
    zenerVoltage: 5.1,
    loadResistor: 500,
  },
  evaluate(input: ZenerInput): ZenerState {
    const { inputVoltage, seriesResistor, zenerVoltage, loadResistor } = input;
    const dividerRatio = loadResistor / (seriesResistor + loadResistor);
    const kneeVin = zenerVoltage / dividerRatio;
    const izMaxSafeA = 0.5 / Math.max(1, zenerVoltage); // 500 mW safe limit
    const maxSafeVin = zenerVoltage + seriesResistor * (izMaxSafeA + zenerVoltage / loadResistor);

    // Open-circuit divider voltage without Zener conduction
    const vThevenin = inputVoltage * dividerRatio;
    let outputVoltage: number;
    let sourceCurrentMa: number;
    let loadCurrentMa: number;
    let zenerCurrentMa: number;
    let isRegulating = false;

    if (vThevenin >= zenerVoltage) {
      isRegulating = true;
      outputVoltage = zenerVoltage;
      sourceCurrentMa = ((inputVoltage - zenerVoltage) / seriesResistor) * 1000;
      loadCurrentMa = (zenerVoltage / loadResistor) * 1000;
      zenerCurrentMa = Math.max(0, sourceCurrentMa - loadCurrentMa);
    } else {
      outputVoltage = vThevenin;
      sourceCurrentMa = (inputVoltage / (seriesResistor + loadResistor)) * 1000;
      loadCurrentMa = sourceCurrentMa;
      zenerCurrentMa = 0;
    }

    // Build high-resolution Line Regulation Curve (Vin: 0V -> 24V)
    const regulationCurve: ZenerCurvePoint[] = [];
    for (let i = 0; i <= 120; i++) {
      const vin = (i / 120) * 24;
      const vTh = vin * dividerRatio;
      if (vTh >= zenerVoltage) {
        const isMa = ((vin - zenerVoltage) / seriesResistor) * 1000;
        const ilMa = (zenerVoltage / loadResistor) * 1000;
        regulationCurve.push({ vin, vout: zenerVoltage, izMa: Math.max(0, isMa - ilMa) });
      } else {
        regulationCurve.push({ vin, vout: vTh, izMa: 0 });
      }
    }

    const zenerPowerMw = outputVoltage * zenerCurrentMa;
    const isOverloaded = zenerPowerMw > 500; // Typical 0.5W Zener diode limit
    const zenerBurst = zenerPowerMw > 600;

    let status: SimulationStatus;
    if (zenerBurst) {
      status = {
        level: 'danger',
        label: 'COMPONENT BURST — Zener Diode Overheated!',
        detail: `Power dissipation hit ${zenerPowerMw.toFixed(0)} mW (exceeds 500 mW package limit). Raise series resistor Rs or lower Vin, then reset.`,
      };
    } else if (isOverloaded) {
      status = {
        level: 'warning',
        label: 'Zener Thermal Limit Warning',
        detail: `Zener dissipation (${zenerPowerMw.toFixed(0)} mW) exceeds 500 mW rating and will burst above 600 mW.`,
      };
    } else if (isRegulating) {
      status = {
        level: 'nominal',
        label: `Regulating at ${zenerVoltage.toFixed(1)} V`,
        detail: `Zener diode conducts ${zenerCurrentMa.toFixed(1)} mA in reverse breakdown, holding V_out steady despite input/load changes.`,
      };
    } else {
      status = {
        level: 'warning',
        label: 'Not Regulating (Below Breakdown)',
        detail: `Unloaded divider voltage (${vThevenin.toFixed(2)} V) is below Vz (${zenerVoltage.toFixed(1)} V). Raise Vin above ${kneeVin.toFixed(1)} V to enter regulation.`,
      };
    }

    return {
      outputVoltage: zenerBurst ? 0 : outputVoltage,
      sourceCurrentMa,
      loadCurrentMa,
      zenerCurrentMa,
      zenerPowerMw,
      isRegulating: isRegulating && !zenerBurst,
      isOverloaded,
      zenerBurst,
      kneeVin,
      maxSafeVin,
      regulationCurve,
      status,
      measurements: [
        { id: 'vout', label: 'Regulated Output', value: zenerBurst ? 0 : outputVoltage, unit: 'V', precision: 2, kind: 'voltage', status: zenerBurst ? 'danger' : isRegulating ? 'nominal' : 'warning' },
        { id: 'is', label: 'Source Current (Is)', value: sourceCurrentMa, unit: 'mA', precision: 1, kind: 'current', status: 'nominal' },
        { id: 'iz', label: 'Zener Current (Iz)', value: zenerCurrentMa, unit: 'mA', precision: 1, kind: 'current', status: zenerBurst || isOverloaded ? 'danger' : isRegulating ? 'nominal' : 'off' },
        { id: 'pz', label: 'Zener Power (Pz)', value: zenerPowerMw, unit: 'mW', precision: 0, kind: 'power', status: zenerBurst || isOverloaded ? 'danger' : 'nominal' },
      ],
    };
  },
};

/* ============================================================================
 * 6. AC-to-DC Regulated Power Supply Simulator (230V AC -> 5V DC)
 * ========================================================================== */
export type PowerSupplyStageProbe = 'transformer' | 'rectifier' | 'filter' | 'regulator';
export type RegulatorIC = '7805' | '7809' | '7812';

export interface PowerSupplyInput {
  mainsRmsV: number; // 180V - 250V AC (virtual)
  transformerRatio: number; // e.g. 230:12 -> secondary RMS = mains * (ratio/230)
  filterCapacitorUf: number; // 100 - 2200 uF
  regulatorIc: RegulatorIC;
  loadResistorOhm: number; // 50 - 1000 Ω
  probeStage: PowerSupplyStageProbe;
}

export interface PowerSupplyState {
  secondaryRmsV: number;
  secondaryPeakV: number;
  rectifiedPeakV: number;
  filteredAvgV: number;
  rippleVpp: number;
  regulatedOutV: number;
  loadCurrentMa: number;
  regulatorPowerW: number;
  icBurst: boolean;
  ledOn: boolean;
  isRegulating: boolean;
  waveforms: WaveformPoint[];
  stageVoltages: {
    mainsRms: number;
    transformerRms: number;
    rectifierPeak: number;
    filterAvg: number;
    regulatorDc: number;
  };
  status: SimulationStatus;
  measurements: MeasurementReading[];
}

export const powerSupplySimulator: CircuitSimulatorService<PowerSupplyInput, PowerSupplyState> = {
  id: 'analog-dc-power-supply',
  defaultInput: {
    mainsRmsV: 230,
    transformerRatio: 12, // 12V secondary at 230V primary
    filterCapacitorUf: 1000,
    regulatorIc: '7805',
    loadResistorOhm: 220,
    probeStage: 'filter',
  },
  evaluate(input: PowerSupplyInput): PowerSupplyState {
    const { mainsRmsV, transformerRatio, filterCapacitorUf, regulatorIc, loadResistorOhm, probeStage } = input;
    const targetV = regulatorIc === '7805' ? 5.0 : regulatorIc === '7809' ? 9.0 : 12.0;
    const dropoutV = 2.0;

    const secondaryRmsV = (mainsRmsV / 230) * transformerRatio;
    const secondaryPeakV = secondaryRmsV * Math.SQRT2;
    // Full-wave bridge rectifier drops across 2 silicon diodes (~1.4V)
    const rectifiedPeakV = Math.max(0, secondaryPeakV - 1.4);

    // Estimate load current for ripple calculation (100Hz full-wave ripple for 50Hz mains)
    const approxLoadI = targetV / Math.max(20, loadResistorOhm) + 0.012; // load + LED indicator
    const rippleVpp = Math.min(rectifiedPeakV * 0.85, approxLoadI / (100 * filterCapacitorUf * 1e-6));
    const filteredMinV = Math.max(0, rectifiedPeakV - rippleVpp);
    const filteredAvgV = Math.max(0, rectifiedPeakV - rippleVpp / 2);

    const isRegulatingRaw = filteredMinV >= targetV + dropoutV;
    const rawOutV = isRegulatingRaw ? targetV : Math.max(0, filteredAvgV - dropoutV);
    const rawLoadI = rawOutV / Math.max(10, loadResistorOhm);
    const regulatorPowerW = Math.max(0, (filteredAvgV - rawOutV) * rawLoadI);

    // Overvoltage (> 26V on standard 25V bus / regulator stress) OR thermal runaway (> 1.8W without heatsink)
    const icBurst = rectifiedPeakV > 26 || regulatorPowerW > 1.8;
    const isRegulating = isRegulatingRaw && !icBurst;
    const regulatedOutV = icBurst ? 0 : rawOutV;
    const loadCurrentMa = icBurst ? 0 : rawLoadI * 1000;
    const ledOn = !icBurst && regulatedOutV >= 2.1;

    const samples = 360;
    const waveforms: WaveformPoint[] = [];
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const angle = 2 * Math.PI * 2 * t; // 2 AC cycles
      const secWave = secondaryPeakV * Math.sin(angle);
      const rectWave = Math.max(0, Math.abs(secWave) - 1.4);

      // Sawtooth-approximated capacitor discharge between rectified peaks
      const halfCyclePos = (4 * t + 0.75) % 1;
      const filterWave = Math.max(rectWave, rectifiedPeakV - rippleVpp * halfCyclePos);

      const regWave = icBurst
        ? 0
        : isRegulating
          ? targetV + 0.02 * Math.sin(angle * 2)
          : Math.max(0, filterWave - dropoutV);

      let probedOutput = filterWave;
      if (probeStage === 'transformer') probedOutput = secWave;
      else if (probeStage === 'rectifier') probedOutput = rectWave;
      else if (probeStage === 'filter') probedOutput = filterWave;
      else if (probeStage === 'regulator') probedOutput = regWave;

      waveforms.push({
        t,
        input: secWave,
        output: probedOutput,
        secondary: regWave,
      });
    }

    let status: SimulationStatus;
    if (icBurst) {
      status = {
        level: 'danger',
        label: `IC BURST — LM${regulatorIc} Regulator Failed!`,
        detail:
          rectifiedPeakV > 26
            ? `Filtered peak (${rectifiedPeakV.toFixed(1)} V) exceeded safe 26 V input/capacitor limit. Lower transformer secondary or mains voltage.`
            : `Regulator thermal dissipation (${regulatorPowerW.toFixed(2)} W) exceeded 1.8 W bare-package limit. Increase load resistance or lower secondary voltage.`,
      };
    } else if (isRegulating) {
      status = {
        level: 'nominal',
        label: `LM${regulatorIc} Regulating Clean ${targetV.toFixed(1)} V DC`,
        detail: `Filtered trough (${filteredMinV.toFixed(1)} V) stays safely above ${(targetV + dropoutV).toFixed(1)} V minimum headroom.`,
      };
    } else {
      status = {
        level: 'warning',
        label: 'Regulator Dropout — Increase Headroom',
        detail: `Filtered minimum (${filteredMinV.toFixed(1)} V) dropped below ${(targetV + dropoutV).toFixed(1)} V. Increase capacitor or transformer secondary voltage.`,
      };
    }

    return {
      secondaryRmsV,
      secondaryPeakV,
      rectifiedPeakV,
      filteredAvgV,
      rippleVpp,
      regulatedOutV,
      loadCurrentMa,
      regulatorPowerW,
      icBurst,
      ledOn,
      isRegulating,
      waveforms,
      stageVoltages: {
        mainsRms: mainsRmsV,
        transformerRms: secondaryRmsV,
        rectifierPeak: rectifiedPeakV,
        filterAvg: filteredAvgV,
        regulatorDc: regulatedOutV,
      },
      status,
      measurements: [
        { id: 'sec-rms', label: 'Secondary AC', value: secondaryRmsV, unit: 'Vrms', precision: 1, kind: 'voltage', status: 'nominal' },
        { id: 'filt-dc', label: 'Filtered Bus', value: filteredAvgV, unit: 'V', precision: 2, kind: 'voltage', status: icBurst ? 'danger' : isRegulating ? 'nominal' : 'warning' },
        { id: 'ripple', label: 'Ripple (Vpp)', value: rippleVpp, unit: 'V', precision: 2, kind: 'voltage', status: rippleVpp > 2.5 ? 'warning' : 'nominal' },
        { id: 'reg-out', label: 'Regulated Out', value: regulatedOutV, unit: 'V', precision: 2, kind: 'voltage', status: icBurst ? 'danger' : isRegulating ? 'nominal' : 'warning' },
        { id: 'i-load', label: 'Load Current', value: loadCurrentMa, unit: 'mA', precision: 1, kind: 'current', status: icBurst ? 'danger' : 'nominal' },
      ],
    };
  },
};

/* ============================================================================
 * 7. Passive Filters Simulator (Low-Pass, High-Pass, Band-Pass, Band-Stop · RC / RL / RLC)
 * ========================================================================== */
export type PassiveFilterType = 'low-pass' | 'high-pass' | 'band-pass' | 'band-stop';
export type PassiveFilterNetwork = 'RC' | 'RL' | 'RLC';

export interface PassiveFilterInput {
  filterType: PassiveFilterType;
  network: PassiveFilterNetwork;
  resistanceOhm: number; // 100 - 10000 Ω
  capacitanceNf: number; // 10 - 10000 nF (0.01 uF - 10 uF)
  inductanceMh: number; // 1 - 500 mH
  signalFreqHz: number; // 20 - 100000 Hz
  inputPeakV: number; // 1 - 12 V
}

export interface PassiveFilterState {
  cutoffHz: number;
  bandwidthHz: number | null;
  qFactor: number | null;
  gainMag: number; // |H(jw)| 0..1+
  gainDb: number; // 20 log10 |H|
  phaseDeg: number; // degrees
  outputPeakV: number;
  timeSpanMs: number;
  bodePoints: BodePoint[];
  waveforms: WaveformPoint[];
  status: SimulationStatus;
  measurements: MeasurementReading[];
}

function evalFilterResponse(
  filterType: PassiveFilterType,
  network: PassiveFilterNetwork,
  freqHz: number,
  R: number,
  C: number,
  L: number
): { mag: number; phaseDeg: number } {
  const w = 2 * Math.PI * Math.max(1, freqHz);

  // Complex division helper: (ar + j ai) / (br + j bi)
  const cdiv = (ar: number, ai: number, br: number, bi: number) => {
    const denom = Math.max(1e-24, br * br + bi * bi);
    const re = (ar * br + ai * bi) / denom;
    const im = (ai * br - ar * bi) / denom;
    return {
      mag: Math.hypot(re, im),
      phaseDeg: (Math.atan2(im, re) * 180) / Math.PI,
    };
  };

  if (network === 'RC') {
    const x = w * R * C; // w / w_c
    if (filterType === 'low-pass') {
      return cdiv(1, 0, 1, x);
    }
    if (filterType === 'high-pass') {
      return cdiv(0, x, 1, x);
    }
    if (filterType === 'band-pass') {
      // Cascaded RC HPF (fc1 = fc/2.5) + RC LPF (fc2 = fc*2.5) with passive buffer approximation
      const x1 = x * 2.5;
      const x2 = x / 2.5;
      // H = (j*x1 / (1 + j*x1)) * (1 / (1 + j*x2)) = j*x1 / ((1 - x1*x2) + j*(x1 + x2))
      // Normalize so passband peaks cleanly near ~0.71 (-3 dB passive insertion)
      return cdiv(0, x1, 1 - x1 * x2, x1 + x2);
    }
    // RC Band-Stop (Twin-T passive notch at w0 = 1/(RC)): H = (1 - x^2) / ((1 - x^2) + j*4*x)
    return cdiv(1 - x * x, 0, 1 - x * x, 4 * x);
  }

  if (network === 'RL') {
    const x = (w * L) / Math.max(1, R); // w / w_c where wc = R/L
    if (filterType === 'low-pass') {
      return cdiv(1, 0, 1, x);
    }
    if (filterType === 'high-pass') {
      return cdiv(0, x, 1, x);
    }
    if (filterType === 'band-pass') {
      const x1 = x * 2.5;
      const x2 = x / 2.5;
      return cdiv(0, x1, 1 - x1 * x2, x1 + x2);
    }
    // RL Dual-section Band-Stop notch
    return cdiv(1 - x * x, 0, 1 - x * x, 4 * x);
  }

  // Series RLC network: Z_total = R + j(wL - 1/(wC))
  const xl = w * L;
  const xc = 1 / Math.max(1e-18, w * C);
  const netX = xl - xc;

  if (filterType === 'low-pass') {
    // Output taken across Capacitor C: H = (-j Xc) / (R + j(Xl - Xc))
    return cdiv(0, -xc, R, netX);
  }
  if (filterType === 'high-pass') {
    // Output taken across Inductor L: H = (j Xl) / (R + j(Xl - Xc))
    return cdiv(0, xl, R, netX);
  }
  if (filterType === 'band-pass') {
    // Output taken across Resistor R: H = R / (R + j(Xl - Xc))
    return cdiv(R, 0, R, netX);
  }
  // Band-Stop (Notch): Output taken across L + C combination: H = j(Xl - Xc) / (R + j(Xl - Xc))
  return cdiv(0, netX, R, netX);
}

export const passiveFilterSimulator: CircuitSimulatorService<PassiveFilterInput, PassiveFilterState> = {
  id: 'analog-passive-filters',
  defaultInput: {
    filterType: 'low-pass',
    network: 'RC',
    resistanceOhm: 1000,
    capacitanceNf: 100, // 0.1 uF -> fc = 1591 Hz
    inductanceMh: 47,
    signalFreqHz: 1000,
    inputPeakV: 5,
  },
  evaluate(input: PassiveFilterInput): PassiveFilterState {
    const { filterType, network, resistanceOhm, capacitanceNf, inductanceMh, signalFreqHz, inputPeakV } = input;
    const R = Math.max(10, resistanceOhm);
    const C = Math.max(1e-9, capacitanceNf * 1e-9);
    const L = Math.max(1e-4, inductanceMh * 1e-3);

    let cutoffHz: number;
    let qFactor: number | null = null;
    let bandwidthHz: number | null = null;

    if (network === 'RC') {
      cutoffHz = 1 / (2 * Math.PI * R * C);
    } else if (network === 'RL') {
      cutoffHz = R / (2 * Math.PI * L);
    } else {
      cutoffHz = 1 / (2 * Math.PI * Math.sqrt(L * C));
      qFactor = (1 / R) * Math.sqrt(L / C);
      bandwidthHz = cutoffHz / Math.max(0.05, qFactor);
    }

    const resp = evalFilterResponse(filterType, network, signalFreqHz, R, C, L);
    const gainMag = resp.mag;
    const gainDb = 20 * Math.log10(Math.max(1e-4, gainMag));
    const phaseDeg = resp.phaseDeg;
    const outputPeakV = inputPeakV * gainMag;

    // Generate 240 logarithmically spaced Bode points (10 Hz to 1 MHz)
    const bodePoints: BodePoint[] = [];
    const bodeCount = 240;
    const logMin = Math.log10(10);
    const logMax = Math.log10(1_000_000);
    for (let i = 0; i <= bodeCount; i++) {
      const f = Math.pow(10, logMin + (i / bodeCount) * (logMax - logMin));
      const r = evalFilterResponse(filterType, network, f, R, C, L);
      bodePoints.push({
        freqHz: f,
        gainDb: Math.max(-42, Math.min(6, 20 * Math.log10(Math.max(1e-4, r.mag)))),
        phaseDeg: r.phaseDeg,
      });
    }

    // Generate 360 high-accuracy time-domain waveform points (2 full cycles)
    const samples = 360;
    const waveforms: WaveformPoint[] = [];
    const phaseRad = (phaseDeg * Math.PI) / 180;
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const angle = 2 * Math.PI * 2 * t;
      const vIn = inputPeakV * Math.sin(angle);
      const vOut = outputPeakV * Math.sin(angle + phaseRad);
      waveforms.push({ t, input: vIn, output: vOut });
    }

    const timeSpanMs = (2 / Math.max(1, signalFreqHz)) * 1000;
    const isPassband = gainDb >= -3.1;

    const filterTitle =
      filterType === 'low-pass'
        ? 'Low-Pass'
        : filterType === 'high-pass'
          ? 'High-Pass'
          : filterType === 'band-pass'
            ? 'Band-Pass'
            : 'Band-Stop (Notch)';

    const status: SimulationStatus = isPassband
      ? {
          level: 'nominal',
          label: `${network} ${filterTitle} — Signal in Passband (${gainDb.toFixed(1)} dB)`,
          detail: `At ${signalFreqHz} Hz, ${(gainMag * 100).toFixed(0)}% of the input amplitude reaches V_out with ${phaseDeg.toFixed(1)}° phase shift.`,
        }
      : {
          level: 'warning',
          label: `${network} ${filterTitle} — Signal Attenuated (${gainDb.toFixed(1)} dB)`,
          detail: `Signal at ${signalFreqHz} Hz lies in the stopband/roll-off region relative to ${network === 'RLC' ? 'f₀' : 'fc'} = ${cutoffHz >= 1000 ? `${(cutoffHz / 1000).toFixed(2)} kHz` : `${Math.round(cutoffHz)} Hz`}.`,
        };

    return {
      cutoffHz,
      bandwidthHz,
      qFactor,
      gainMag,
      gainDb,
      phaseDeg,
      outputPeakV,
      timeSpanMs,
      bodePoints,
      waveforms,
      status,
      measurements: [
        {
          id: 'fc',
          label: network === 'RLC' ? 'Resonant Freq (f₀)' : 'Cutoff Freq (fc)',
          value: cutoffHz >= 1000 ? cutoffHz / 1000 : cutoffHz,
          unit: cutoffHz >= 1000 ? 'kHz' : 'Hz',
          precision: cutoffHz >= 1000 ? 2 : 0,
          kind: 'voltage',
          status: 'nominal',
        },
        { id: 'vout-pk', label: 'Output Peak (Vout)', value: outputPeakV, unit: 'V', precision: 2, kind: 'voltage', status: isPassband ? 'nominal' : 'warning' },
        { id: 'gain-db', label: 'Gain |H(jω)|', value: gainDb, unit: 'dB', precision: 1, kind: 'voltage', status: isPassband ? 'nominal' : 'warning' },
        { id: 'phase', label: 'Phase Shift (φ)', value: phaseDeg, unit: '°', precision: 1, kind: 'voltage', status: 'nominal' },
      ],
    };
  },
};

/* ============================================================================
 * 8. BJT Common-Emitter Amplifier with Voltage-Divider Biasing Simulator
 * ========================================================================== */
export interface BjtAmplifierInput {
  vcc: number; // 9 - 24 V
  r1KOhm: number; // 10 - 100 kΩ (upper bias divider)
  r2KOhm: number; // 2 - 47 kΩ (lower bias divider)
  rcKOhm: number; // 1 - 10 kΩ (collector load)
  reOhm: number; // 100 - 2200 Ω (emitter stabilizing resistor)
  bypassCe: boolean; // emitter bypass capacitor CE connected
  beta: number; // 50 - 300 hFE
  vinMv: number; // 5 - 150 mV peak AC input
}

export interface BjtAmplifierState {
  vTh: number;
  rThKOhm: number;
  ibUa: number;
  icqMa: number;
  vceqV: number;
  icMaxMa: number; // DC load-line saturation intercept
  rePrimeOhm: number;
  voltageGainAv: number;
  vOutPeakV: number;
  operatingRegion: 'Active (Linear)' | 'Cutoff (OFF)' | 'Saturation (Clipped)';
  isClipping: boolean;
  waveforms: WaveformPoint[];
  status: SimulationStatus;
  measurements: MeasurementReading[];
}

export const bjtAmplifierSimulator: CircuitSimulatorService<BjtAmplifierInput, BjtAmplifierState> = {
  id: 'analog-bjt-amplifier',
  defaultInput: {
    vcc: 12,
    r1KOhm: 33,
    r2KOhm: 10,
    rcKOhm: 2.2,
    reOhm: 1000,
    bypassCe: false,
    beta: 150,
    vinMv: 40,
  },
  evaluate(input: BjtAmplifierInput): BjtAmplifierState {
    const { vcc, r1KOhm, r2KOhm, rcKOhm, reOhm, bypassCe, beta, vinMv } = input;
    const R1 = r1KOhm * 1000;
    const R2 = r2KOhm * 1000;
    const RC = rcKOhm * 1000;
    const RE = Math.max(10, reOhm);

    // Exact Thevenin DC bias calculation
    const vTh = vcc * (R2 / (R1 + R2));
    const rTh = (R1 * R2) / (R1 + R2);
    const vbe = 0.7;
    const icMaxA = (vcc - 0.2) / (RC + RE);

    let ibA = 0;
    let icqA = 0;
    let vceqV = vcc;
    let operatingRegion: BjtAmplifierState['operatingRegion'] = 'Cutoff (OFF)';

    if (vTh > vbe) {
      ibA = (vTh - vbe) / (rTh + (beta + 1) * RE);
      const icUnsat = beta * ibA;
      if (icUnsat >= icMaxA * 0.98) {
        icqA = icMaxA;
        vceqV = 0.2;
        operatingRegion = 'Saturation (Clipped)';
      } else {
        icqA = icUnsat;
        vceqV = vcc - icqA * (RC + RE);
        operatingRegion = 'Active (Linear)';
      }
    }

    const rePrimeOhm = icqA > 1e-6 ? 0.025 / icqA : 1e6;
    const rawGain =
      operatingRegion === 'Active (Linear)'
        ? bypassCe
          ? -(RC / Math.max(1, rePrimeOhm))
          : -(RC / (rePrimeOhm + RE))
        : 0;
    // Cap displayed small-signal gain to realistic physical BJT CE bounds
    const voltageGainAv = Math.max(-250, Math.min(0, rawGain));

    // Generate 360-point AC input (scaled x10 mV->V visual or direct V) & inverted amplified output
    const samples = 360;
    const waveforms: WaveformPoint[] = [];
    const vinPeakV = vinMv / 1000;
    let isClipping = operatingRegion !== 'Active (Linear)';
    let maxOutAc = 0;

    // Available voltage headroom at collector before hitting Vcc or Vce_sat + Ve
    const veQ = icqA * RE;
    const vCollectorQ = vcc - icqA * RC;
    const vMinRail = veQ + 0.2;
    const vMaxRail = vcc;

    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const angle = 2 * Math.PI * 2 * t;
      const vIn = vinPeakV * Math.sin(angle);
      const vColIdeal = vCollectorQ + voltageGainAv * vIn;
      let vColActual = vColIdeal;
      if (vColActual > vMaxRail) {
        vColActual = vMaxRail;
        isClipping = true;
      } else if (vColActual < vMinRail) {
        vColActual = vMinRail;
        isClipping = true;
      }
      // AC-coupled output across coupling capacitor C_out removes DC offset vCollectorQ
      const vOutAc = operatingRegion === 'Active (Linear)' ? vColActual - vCollectorQ : 0;
      maxOutAc = Math.max(maxOutAc, Math.abs(vOutAc));
      waveforms.push({
        t,
        input: vIn,
        output: vOutAc,
      });
    }

    let status: SimulationStatus;
    if (operatingRegion === 'Cutoff (OFF)') {
      status = {
        level: 'danger',
        label: 'Transistor in CUTOFF — Increase Base Bias (R2 / R1)',
        detail: `Thevenin base voltage (${vTh.toFixed(2)} V) is below 0.7 V V_BE threshold. Zero collector current flows, so AC signals cannot be amplified.`,
      };
    } else if (operatingRegion === 'Saturation (Clipped)') {
      status = {
        level: 'danger',
        label: 'Transistor in SATURATION — Output Flat-Lined',
        detail: `V_CE collapsed to 0.20 V because base bias is too strong. Reduce R2 or raise R1 to move the Q-point toward Vcc/2 (${(vcc / 2).toFixed(1)} V).`,
      };
    } else if (isClipping) {
      status = {
        level: 'warning',
        label: 'Active Region — Output Waveform Clipping Detected',
        detail: `High gain (Av = ${voltageGainAv.toFixed(1)}×) or an off-center Q-point (V_CEQ = ${vceqV.toFixed(2)} V) drove V_out into the supply rails. Lower Vin or center V_CEQ near ${(vcc / 2).toFixed(1)} V.`,
      };
    } else {
      status = {
        level: 'nominal',
        label: `Clean Linear Amplification — Av = ${voltageGainAv.toFixed(1)}× (180° Inverted)`,
        detail: `Q-point is centered in the Active region (V_CEQ = ${vceqV.toFixed(2)} V, I_CQ = ${(icqA * 1000).toFixed(2)} mA) producing an undistorted inverted output.`,
      };
    }

    return {
      vTh,
      rThKOhm: rTh / 1000,
      ibUa: ibA * 1e6,
      icqMa: icqA * 1000,
      vceqV,
      icMaxMa: icMaxA * 1000,
      rePrimeOhm,
      voltageGainAv,
      vOutPeakV: maxOutAc,
      operatingRegion,
      isClipping,
      waveforms,
      status,
      measurements: [
        { id: 'vceq', label: 'Q-Point V_CEQ', value: vceqV, unit: 'V', precision: 2, kind: 'voltage', status: operatingRegion === 'Active (Linear)' ? 'nominal' : 'danger' },
        { id: 'icq', label: 'Collector I_CQ', value: icqA * 1000, unit: 'mA', precision: 2, kind: 'current', status: operatingRegion === 'Active (Linear)' ? 'nominal' : 'warning' },
        { id: 'av', label: 'Voltage Gain (Av)', value: Math.abs(voltageGainAv), unit: '×', precision: 1, kind: 'voltage', status: isClipping ? 'warning' : 'nominal' },
        { id: 'vout', label: 'AC Output Peak', value: maxOutAc, unit: 'V', precision: 2, kind: 'voltage', status: isClipping ? 'warning' : 'nominal' },
      ],
    };
  },
};

/* ============================================================================
 * 9. BJT Switching Circuit — Automatic Street Light (LDR + NPN Transistor)
 * ========================================================================== */
export interface BjtStreetLightInput {
  vcc: number; // 5 - 12 V
  ambientLightPct: number; // 0% (Pitch Dark Night) to 100% (Bright Daylight)
  potKOhm: number; // 2 - 50 kΩ sensitivity potentiometer
  ledResistorOhm: number; // 150 - 680 Ω
}

export interface BjtStreetLightState {
  ldrOhm: number;
  vBase: number;
  ibUa: number;
  icMa: number;
  vce: number;
  region: 'Cutoff (Day — Lamp OFF)' | 'Active (Dusk Transition)' | 'Saturation (Night — Lamp ON)';
  lampOn: boolean;
  lampBrightness: number; // 0..1
  transferCurve: WaveformPoint[]; // x=ambient light 0..1, input=Vbase, output=Lamp Current (mA / 2)
  status: SimulationStatus;
  measurements: MeasurementReading[];
}

function evalStreetLightPoint(
  vcc: number,
  lightPct: number,
  potKOhm: number,
  ledResistorOhm: number
) {
  // Real CdS LDR: ~400 Ω in bright sun (100%), ~120 kΩ in total darkness (0%)
  const ldrOhm = 400 * Math.pow(300, 1 - lightPct / 100);
  const rPot = potKOhm * 1000;
  const vDiv = vcc * (ldrOhm / (rPot + ldrOhm));
  const rTh = (rPot * ldrOhm) / (rPot + ldrOhm);
  const rBaseLim = 1000;
  const beta = 150;
  const ledVf = 2.2;
  const icSatMa = Math.max(0, ((vcc - ledVf - 0.2) / Math.max(47, ledResistorOhm)) * 1000);

  let vBase = vDiv;
  let ibUa = 0;
  let icMa = 0;
  let vce = vcc;
  let region: BjtStreetLightState['region'] = 'Cutoff (Day — Lamp OFF)';

  if (vDiv > 0.65) {
    const ibA = (vDiv - 0.7) / (rTh + rBaseLim);
    ibUa = Math.max(0, ibA * 1e6);
    vBase = Math.min(0.75, 0.65 + (vDiv - 0.65) * 0.08);
    const icUnsatMa = (ibA * beta) * 1000;
    if (icUnsatMa >= icSatMa * 0.95) {
      icMa = icSatMa;
      vce = 0.2;
      region = 'Saturation (Night — Lamp ON)';
    } else if (icUnsatMa > 0.3) {
      icMa = icUnsatMa;
      vce = Math.max(0.2, vcc - ledVf - (icMa / 1000) * ledResistorOhm);
      region = 'Active (Dusk Transition)';
    }
  }

  return { ldrOhm, vBase, ibUa, icMa, vce, icSatMa, region };
}

export const bjtStreetLightSimulator: CircuitSimulatorService<BjtStreetLightInput, BjtStreetLightState> = {
  id: 'analog-bjt-street-light',
  defaultInput: {
    vcc: 9,
    ambientLightPct: 18, // Evening / Night -> Street light ON by default
    potKOhm: 22,
    ledResistorOhm: 330,
  },
  evaluate(input: BjtStreetLightInput): BjtStreetLightState {
    const { vcc, ambientLightPct, potKOhm, ledResistorOhm } = input;
    const pt = evalStreetLightPoint(vcc, ambientLightPct, potKOhm, ledResistorOhm);

    const lampOn = pt.icMa >= 1.0;
    const lampBrightness = lampOn ? Math.min(1, Math.max(0.15, pt.icMa / Math.max(10, pt.icSatMa))) : 0;

    // 360-point transfer curve across ambient light 0% (Night) -> 100% (Day)
    const samples = 360;
    const transferCurve: WaveformPoint[] = [];
    for (let i = 0; i <= samples; i++) {
      const frac = i / samples;
      const lux = frac * 100;
      const p = evalStreetLightPoint(vcc, lux, potKOhm, ledResistorOhm);
      transferCurve.push({
        t: frac,
        input: p.vBase,
        output: p.icMa,
      });
    }

    let status: SimulationStatus;
    if (pt.region === 'Saturation (Night — Lamp ON)') {
      status = {
        level: 'nominal',
        label: 'NIGHT DETECTED — BJT Saturated · Street Light ON',
        detail: `Darkness raised LDR resistance to ${(pt.ldrOhm / 1000).toFixed(1)} kΩ, pushing V_B above 0.7 V and closing the transistor switch (V_CE = 0.20 V).`,
      };
    } else if (pt.region === 'Active (Dusk Transition)') {
      status = {
        level: 'warning',
        label: 'DUSK THRESHOLD — BJT in Partial Conduction',
        detail: `Light level (${ambientLightPct}%) is right at the switching knee. Adjust the sensitivity potentiometer to shift the exact dusk turn-on point.`,
      };
    } else {
      status = {
        level: 'idle',
        label: 'DAYLIGHT DETECTED — BJT in Cutoff · Street Light OFF',
        detail: `Sunlight lowered LDR resistance to ${pt.ldrOhm >= 1000 ? `${(pt.ldrOhm / 1000).toFixed(1)} kΩ` : `${Math.round(pt.ldrOhm)} Ω`}, pulling base voltage below 0.7 V to save energy.`,
      };
    }

    return {
      ldrOhm: pt.ldrOhm,
      vBase: pt.vBase,
      ibUa: pt.ibUa,
      icMa: pt.icMa,
      vce: pt.vce,
      region: pt.region,
      lampOn,
      lampBrightness,
      transferCurve,
      status,
      measurements: [
        {
          id: 'r-ldr',
          label: 'LDR Resistance',
          value: pt.ldrOhm >= 1000 ? pt.ldrOhm / 1000 : pt.ldrOhm,
          unit: pt.ldrOhm >= 1000 ? 'kΩ' : 'Ω',
          precision: 1,
          kind: 'resistance',
          status: 'nominal',
        },
        { id: 'vb', label: 'Base Voltage (V_B)', value: pt.vBase, unit: 'V', precision: 2, kind: 'voltage', status: pt.vBase >= 0.65 ? 'nominal' : 'off' },
        { id: 'ic', label: 'Lamp Current (I_C)', value: pt.icMa, unit: 'mA', precision: 1, kind: 'current', status: lampOn ? 'nominal' : 'off' },
        { id: 'vce', label: 'Switch Drop (V_CE)', value: pt.vce, unit: 'V', precision: 2, kind: 'voltage', status: lampOn ? 'nominal' : 'off' },
      ],
    };
  },
};
