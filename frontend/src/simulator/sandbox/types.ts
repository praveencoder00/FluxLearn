export type SandboxComponentType =
  | 'battery-9v'
  | 'dc-supply'
  | 'ac-source'
  | 'coin-cell'
  | 'ground'
  | 'logic-input'
  | 'resistor'
  | 'potentiometer'
  | 'capacitor'
  | 'inductor'
  | 'diode'
  | 'zener'
  | 'pushbutton'
  | 'switch'
  | 'ldr'
  | 'thermistor'
  | 'led'
  | 'bulb'
  | 'buzzer'
  | 'speaker'
  | 'dc-motor'
  | 'logic-probe'
  | 'npn-transistor'
  | 'gate-and'
  | 'gate-or'
  | 'gate-not'
  | 'gate-nand'
  | 'gate-nor'
  | 'gate-xor'
  | 'ic-7408'
  | 'ic-7432'
  | 'ic-7404'
  | 'ic-7400'
  | 'ic-7402'
  | 'ic-7486'
  | 'multimeter'
  | 'oscilloscope'
  | 'breadboard'
  | 'junction';

export type ComponentCategory =
  | 'power'
  | 'passive'
  | 'inputs'
  | 'outputs'
  | 'logic'
  | 'instruments';

export interface PinDefinition {
  id: string;
  label: string;
  /** Offset from component center in unrotated SVG coordinates */
  dx: number;
  dy: number;
  polarity?: 'pos' | 'neg' | 'signal' | 'in' | 'out';
}

export type LedColorOption = 'red' | 'emerald' | 'amber' | 'sky' | 'white';
export type MultimeterMode = 'voltage' | 'current' | 'resistance';
export type WaveformShape = 'sine' | 'square' | 'triangle';

export interface SandboxComponentProps {
  voltage?: number;
  resistance?: number; // Ohms
  capacitance?: number; // microfarads (uF)
  inductance?: number; // millihenries (mH)
  frequency?: number; // Hz for AC function generator
  waveformType?: WaveformShape;
  zenerVoltage?: number;
  ledColor?: LedColorOption;
  closed?: boolean; // switch / pushbutton
  logicHigh?: boolean; // logic-input
  wiper?: number; // potentiometer 0..1
  lightLevel?: number; // LDR 0..100 %
  temperature?: number; // NTC thermistor 0..100 C
  multimeterMode?: MultimeterMode;
  ratedVoltage?: number; // bulb / motor
  timebaseMs?: number; // oscilloscope ms/div
}

export interface SandboxComponent {
  id: string;
  type: SandboxComponentType;
  label: string;
  x: number;
  y: number;
  rotation: 0 | 90 | 180 | 270;
  props: SandboxComponentProps;
}

export type WireColor =
  | '#ef4444' // Red (+V)
  | '#334155' // Charcoal/Black (GND)
  | '#22c55e' // Green
  | '#0ea5e9' // Blue
  | '#f59e0b' // Amber/Yellow
  | '#a855f7'; // Purple

export interface SandboxWire {
  id: string;
  fromComponentId: string;
  fromPinId: string;
  toComponentId: string;
  toPinId: string;
  color: WireColor;
  /** Optional intermediate bend points in SVG coordinates */
  waypoints?: Array<{ x: number; y: number }>;
}

export interface SandboxCircuit {
  components: SandboxComponent[];
  wires: SandboxWire[];
}

export interface ComponentSimState {
  componentId: string;
  voltageAcross: number; // Volts (primary terminal difference)
  currentMa: number; // Milliamps
  powerMw: number; // Milliwatts
  active: boolean;
  intensity: number; // 0..1 normalized brightness/speed/activation
  burst: boolean;
  burstReason?: string;
  direction?: 1 | -1 | 0; // motor spin or current direction
  logicHigh?: boolean;
  rpm?: number;
  readingText?: string; // multimeter / probe / supply / scope readout
  capacitorVoltage?: number;
  ch1Voltage?: number;
  ch2Voltage?: number;
}

export interface WireSimState {
  wireId: string;
  voltage: number;
  currentMa: number;
  active: boolean;
  reverseDirection: boolean;
}

export interface CircuitDiagnostic {
  level: 'info' | 'warning' | 'danger';
  message: string;
}

export interface SandboxSimResult {
  nodeVoltages: Record<string, number>; // keyed by `${componentId}:${pinId}`
  components: Record<string, ComponentSimState>;
  wires: Record<string, WireSimState>;
  totalSupplyCurrentMa: number;
  totalPowerMw: number;
  diagnostics: CircuitDiagnostic[];
  capacitorVoltages: Record<string, number>;
}

export interface ComponentCatalogItem {
  type: SandboxComponentType;
  name: string;
  shortName: string;
  category: ComponentCategory;
  description: string;
  width: number;
  height: number;
  pins: PinDefinition[];
  defaultProps: SandboxComponentProps;
  labelPrefix: string;
}
