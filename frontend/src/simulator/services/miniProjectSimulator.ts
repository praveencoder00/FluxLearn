import { CircuitSimulatorService, MeasurementReading, SimulationStatus } from '../../core/models/circuit';

/* ============================================================================
 * 1. Water-Level Detector Mini Project
 * ========================================================================== */
export interface WaterLevelInput {
  waterLevelPercent: number; // 0..100
  supplyVoltage: number; // 9V typical
  buzzerEnabled: boolean;
}

export interface WaterLevelState {
  lowProbeSubmerged: boolean;
  midProbeSubmerged: boolean;
  fullProbeSubmerged: boolean;
  buzzerActive: boolean;
  totalCurrentMa: number;
  status: SimulationStatus;
  measurements: MeasurementReading[];
}

export const waterLevelSimulator: CircuitSimulatorService<WaterLevelInput, WaterLevelState> = {
  id: 'mini-water-level-detector',
  defaultInput: {
    waterLevelPercent: 55,
    supplyVoltage: 9,
    buzzerEnabled: true,
  },
  evaluate(input: WaterLevelInput): WaterLevelState {
    const { waterLevelPercent, supplyVoltage, buzzerEnabled } = input;
    const lowProbeSubmerged = waterLevelPercent >= 25;
    const midProbeSubmerged = waterLevelPercent >= 60;
    const fullProbeSubmerged = waterLevelPercent >= 90;
    const buzzerActive = fullProbeSubmerged && buzzerEnabled;

    const ledCurrent = (supplyVoltage - 2.0) / 470 * 1000;
    const activeLedCount = (lowProbeSubmerged ? 1 : 0) + (midProbeSubmerged ? 1 : 0) + (fullProbeSubmerged ? 1 : 0);
    const totalCurrentMa = activeLedCount * ledCurrent + (buzzerActive ? 18 : 0);

    let status: SimulationStatus;
    if (fullProbeSubmerged) {
      status = {
        level: 'danger',
        label: buzzerActive ? 'Tank Full — Overflow Alert Active' : 'Tank Full (90%+) — Buzzer Muted',
        detail: 'All three sensing probes conduct through the water, saturating Q1, Q2, and Q3.',
      };
    } else if (midProbeSubmerged) {
      status = {
        level: 'nominal',
        label: 'Tank Mid-Level (60%–89%)',
        detail: 'Low and Mid probes are submerged; green and amber indicator LEDs are ON.',
      };
    } else if (lowProbeSubmerged) {
      status = {
        level: 'nominal',
        label: 'Tank Low-Level (25%–59%)',
        detail: 'Only the Low probe is submerged; Q1 conducts to illuminate the Low indicator LED.',
      };
    } else {
      status = {
        level: 'idle',
        label: 'Tank Empty (<25%)',
        detail: 'No sensing probes contact the water; all transistors remain in cutoff.',
      };
    }

    return {
      lowProbeSubmerged,
      midProbeSubmerged,
      fullProbeSubmerged,
      buzzerActive,
      totalCurrentMa,
      status,
      measurements: [
        { id: 'level', label: 'Water Level', value: waterLevelPercent, unit: '%', precision: 0, kind: 'percent', status: fullProbeSubmerged ? 'danger' : 'nominal' },
        { id: 'vcc', label: 'Supply Voltage', value: supplyVoltage, unit: 'V', precision: 1, kind: 'voltage', status: 'nominal' },
        { id: 'itot', label: 'Circuit Current', value: totalCurrentMa, unit: 'mA', precision: 1, kind: 'current', status: totalCurrentMa > 0 ? 'nominal' : 'off' },
      ],
    };
  },
};

/* ============================================================================
 * 2. Automatic Street Light (LDR) Mini Project
 * ========================================================================== */
export interface StreetLightInput {
  ambientLuxPercent: number; // 0% (Night) to 100% (Bright Noon)
  thresholdResistorKOhm: number; // 10 - 100 kΩ potentiometer
  supplyVoltage: number; // 9V
}

export interface StreetLightState {
  ldrResistanceKOhm: number;
  baseVoltageV: number;
  transistorOn: boolean;
  lampBrightness: number; // 0..1
  lampCurrentMa: number;
  status: SimulationStatus;
  measurements: MeasurementReading[];
}

export const streetLightSimulator: CircuitSimulatorService<StreetLightInput, StreetLightState> = {
  id: 'mini-automatic-street-light',
  defaultInput: {
    ambientLuxPercent: 25,
    thresholdResistorKOhm: 47,
    supplyVoltage: 9,
  },
  evaluate(input: StreetLightInput): StreetLightState {
    const { ambientLuxPercent, thresholdResistorKOhm, supplyVoltage } = input;
    // LDR resistance drops sharply in bright light (~2 kΩ in sun, ~200 kΩ in dark)
    const ldrResistanceKOhm = Math.round(2 + 198 * Math.pow(1 - ambientLuxPercent / 100, 2.2));
    // Voltage divider: +Vcc -> R_pot -> Base node -> LDR -> GND
    // So dark (high R_LDR) raises V_base above 0.7V, turning NPN transistor ON!
    const baseVoltageV = supplyVoltage * (ldrResistanceKOhm / (thresholdResistorKOhm + ldrResistanceKOhm));
    const transistorOn = baseVoltageV >= 0.75;
    const lampBrightness = transistorOn ? Math.min(1, Math.max(0.2, (baseVoltageV - 0.7) / 2.2)) : 0;
    const lampCurrentMa = transistorOn ? ((supplyVoltage - 2.2) / 330) * 1000 * lampBrightness : 0;

    const status: SimulationStatus = transistorOn
      ? {
          level: 'nominal',
          label: 'Dusk / Night Detected — Street Lamp ON',
          detail: `LDR resistance rose to ${ldrResistanceKOhm} kΩ, pushing base voltage to ${baseVoltageV.toFixed(2)} V (> 0.7 V) and switching the lamp ON.`,
        }
      : {
          level: 'idle',
          label: 'Daylight Detected — Street Lamp OFF',
          detail: `Bright light lowers LDR resistance to ${ldrResistanceKOhm} kΩ, pulling base voltage to ${baseVoltageV.toFixed(2)} V (cutoff).`,
        };

    return {
      ldrResistanceKOhm,
      baseVoltageV,
      transistorOn,
      lampBrightness,
      lampCurrentMa,
      status,
      measurements: [
        { id: 'rldr', label: 'LDR Resistance', value: ldrResistanceKOhm, unit: 'kΩ', precision: 0, kind: 'resistance', status: 'nominal' },
        { id: 'vb', label: 'Divider Node V_B', value: baseVoltageV, unit: 'V', precision: 2, kind: 'voltage', status: transistorOn ? 'nominal' : 'off' },
        { id: 'ilamp', label: 'Lamp Current', value: lampCurrentMa, unit: 'mA', precision: 1, kind: 'current', status: transistorOn ? 'nominal' : 'off' },
      ],
    };
  },
};

/* ============================================================================
 * 3. Temperature Monitoring Alert Mini Project
 * ========================================================================== */
export interface TempMonitorInput {
  temperatureC: number; // 15°C - 85°C
  alertThresholdC: number; // 35°C - 75°C
  supplyVoltage: number; // 5V
}

export interface TempMonitorState {
  ntcResistanceKOhm: number;
  sensorNodeV: number;
  thresholdRefV: number;
  overheatActive: boolean;
  warningActive: boolean;
  fanRunning: boolean;
  status: SimulationStatus;
  measurements: MeasurementReading[];
}

export const tempMonitorSimulator: CircuitSimulatorService<TempMonitorInput, TempMonitorState> = {
  id: 'mini-temperature-monitor',
  defaultInput: {
    temperatureC: 32,
    alertThresholdC: 50,
    supplyVoltage: 5,
  },
  evaluate(input: TempMonitorInput): TempMonitorState {
    const { temperatureC, alertThresholdC, supplyVoltage } = input;
    // NTC Thermistor model (10kΩ at 25°C, B=3950K)
    const tK = temperatureC + 273.15;
    const t0 = 298.15;
    const ntcResistanceKOhm = Number((10 * Math.exp(3950 * (1 / tK - 1 / t0))).toFixed(2));
    // Pull-down fixed resistor 10kΩ, NTC on top so rising temp lowers R_NTC and raises V_sensor
    const sensorNodeV = supplyVoltage * (10 / (ntcResistanceKOhm + 10));

    const threshK = alertThresholdC + 273.15;
    const threshR = 10 * Math.exp(3950 * (1 / threshK - 1 / t0));
    const thresholdRefV = supplyVoltage * (10 / (threshR + 10));

    const overheatActive = temperatureC >= alertThresholdC;
    const warningActive = !overheatActive && temperatureC >= alertThresholdC - 8;
    const fanRunning = overheatActive;

    let status: SimulationStatus;
    if (overheatActive) {
      status = {
        level: 'danger',
        label: 'Overheat Alert — Cooling Fan Active',
        detail: `Sensor voltage (${sensorNodeV.toFixed(2)} V) crossed reference (${thresholdRefV.toFixed(2)} V), triggering the overheat LED and fan driver.`,
      };
    } else if (warningActive) {
      status = {
        level: 'warning',
        label: 'Temperature Approaching Threshold',
        detail: `Current temperature (${temperatureC}°C) is within 8°C of the ${alertThresholdC}°C trip point.`,
      };
    } else {
      status = {
        level: 'nominal',
        label: 'Normal Thermal Operating Band',
        detail: `Sensor voltage (${sensorNodeV.toFixed(2)} V) remains safely below comparator threshold (${thresholdRefV.toFixed(2)} V).`,
      };
    }

    return {
      ntcResistanceKOhm,
      sensorNodeV,
      thresholdRefV,
      overheatActive,
      warningActive,
      fanRunning,
      status,
      measurements: [
        { id: 'temp', label: 'Temperature', value: temperatureC, unit: '°C', precision: 0, kind: 'temperature', status: overheatActive ? 'danger' : warningActive ? 'warning' : 'nominal' },
        { id: 'rntc', label: 'NTC Resistance', value: ntcResistanceKOhm, unit: 'kΩ', precision: 2, kind: 'resistance', status: 'nominal' },
        { id: 'vsens', label: 'Sensor Voltage', value: sensorNodeV, unit: 'V', precision: 2, kind: 'voltage', status: overheatActive ? 'danger' : 'nominal' },
        { id: 'vref', label: 'Threshold V_ref', value: thresholdRefV, unit: 'V', precision: 2, kind: 'voltage', status: 'nominal' },
      ],
    };
  },
};
