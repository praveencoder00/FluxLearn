import { CategoryId } from '../../core/models/circuit';
import { SandboxCircuit } from './types';

export interface SandboxTemplate {
  id: string;
  name: string;
  category: CategoryId;
  topicId?: string;
  description: string;
  circuit: SandboxCircuit;
}

export const SANDBOX_TEMPLATES: SandboxTemplate[] = [
  {
    id: 'led-resistor-basic',
    name: '9V Battery + Resistor + LED',
    category: 'analog',
    topicId: 'led-resistor-calculator',
    description: 'Classic current-limited LED circuit with live voltmeter across the LED.',
    circuit: {
      components: [
        { id: 'bat1', type: 'battery-9v', label: 'BAT1', x: 160, y: 260, rotation: 0, props: { voltage: 9 } },
        { id: 'sw1', type: 'switch', label: 'SW1', x: 260, y: 140, rotation: 0, props: { closed: true } },
        { id: 'r1', type: 'resistor', label: 'R1', x: 400, y: 140, rotation: 0, props: { resistance: 330 } },
        { id: 'led1', type: 'led', label: 'LED1', x: 540, y: 240, rotation: 0, props: { ledColor: 'emerald' } },
        { id: 'dmm1', type: 'multimeter', label: 'DMM1', x: 680, y: 220, rotation: 0, props: { multimeterMode: 'voltage' } },
      ],
      wires: [
        { id: 'w1', fromComponentId: 'bat1', fromPinId: 'pos', toComponentId: 'sw1', toPinId: 'p1', color: '#ef4444' },
        { id: 'w2', fromComponentId: 'sw1', fromPinId: 'p2', toComponentId: 'r1', toPinId: 'p1', color: '#ef4444' },
        { id: 'w3', fromComponentId: 'r1', fromPinId: 'p2', toComponentId: 'led1', toPinId: 'anode', color: '#22c55e' },
        { id: 'w4', fromComponentId: 'led1', fromPinId: 'cathode', toComponentId: 'bat1', toPinId: 'neg', color: '#334155' },
        { id: 'w5', fromComponentId: 'led1', fromPinId: 'anode', toComponentId: 'dmm1', toPinId: 'pos', color: '#f59e0b' },
        { id: 'w6', fromComponentId: 'led1', fromPinId: 'cathode', toComponentId: 'dmm1', toPinId: 'neg', color: '#334155' },
      ],
    },
  },
  {
    id: 'wheatstone-sandbox',
    name: 'Wheatstone Bridge & Meter',
    category: 'analog',
    topicId: 'wheatstone-bridge',
    description: 'Four-resistor diamond bridge with a center multimeter measuring V_AB.',
    circuit: {
      components: [
        { id: 'psu1', type: 'dc-supply', label: 'PSU1', x: 140, y: 220, rotation: 0, props: { voltage: 10 } },
        { id: 'r1', type: 'resistor', label: 'R1', x: 340, y: 120, rotation: 0, props: { resistance: 1000 } },
        { id: 'r2', type: 'resistor', label: 'R2', x: 340, y: 300, rotation: 0, props: { resistance: 1000 } },
        { id: 'r3', type: 'resistor', label: 'R3', x: 540, y: 120, rotation: 0, props: { resistance: 1000 } },
        { id: 'r4', type: 'resistor', label: 'R4', x: 540, y: 300, rotation: 0, props: { resistance: 2200 } },
        { id: 'dmm1', type: 'multimeter', label: 'V_AB', x: 700, y: 200, rotation: 0, props: { multimeterMode: 'voltage' } },
      ],
      wires: [
        { id: 'w1', fromComponentId: 'psu1', fromPinId: 'pos', toComponentId: 'r1', toPinId: 'p1', color: '#ef4444' },
        { id: 'w2', fromComponentId: 'psu1', fromPinId: 'pos', toComponentId: 'r2', toPinId: 'p1', color: '#ef4444' },
        { id: 'w3', fromComponentId: 'r1', fromPinId: 'p2', toComponentId: 'r3', toPinId: 'p1', color: '#0ea5e9' },
        { id: 'w4', fromComponentId: 'r2', fromPinId: 'p2', toComponentId: 'r4', toPinId: 'p1', color: '#f59e0b' },
        { id: 'w5', fromComponentId: 'r3', fromPinId: 'p2', toComponentId: 'psu1', toPinId: 'neg', color: '#334155' },
        { id: 'w6', fromComponentId: 'r4', fromPinId: 'p2', toComponentId: 'psu1', toPinId: 'neg', color: '#334155' },
        { id: 'w7', fromComponentId: 'r1', fromPinId: 'p2', toComponentId: 'dmm1', toPinId: 'pos', color: '#0ea5e9' },
        { id: 'w8', fromComponentId: 'r2', fromPinId: 'p2', toComponentId: 'dmm1', toPinId: 'neg', color: '#f59e0b' },
      ],
    },
  },
  {
    id: 'zener-sandbox',
    name: '5.1V Zener Voltage Regulator',
    category: 'analog',
    topicId: 'zener-regulator',
    description: '12V input regulated down to 5.1V across a shunt Zener diode and load resistor.',
    circuit: {
      components: [
        { id: 'psu1', type: 'dc-supply', label: 'PSU1', x: 140, y: 220, rotation: 0, props: { voltage: 12 } },
        { id: 'rs', type: 'resistor', label: 'Rs', x: 320, y: 140, rotation: 0, props: { resistance: 220 } },
        { id: 'zd1', type: 'zener', label: 'ZD1', x: 460, y: 240, rotation: 270, props: { zenerVoltage: 5.1 } },
        { id: 'rl', type: 'resistor', label: 'RL', x: 580, y: 240, rotation: 90, props: { resistance: 1000 } },
        { id: 'dmm1', type: 'multimeter', label: 'Vout', x: 700, y: 220, rotation: 0, props: { multimeterMode: 'voltage' } },
      ],
      wires: [
        { id: 'w1', fromComponentId: 'psu1', fromPinId: 'pos', toComponentId: 'rs', toPinId: 'p1', color: '#ef4444' },
        { id: 'w2', fromComponentId: 'rs', fromPinId: 'p2', toComponentId: 'zd1', toPinId: 'cathode', color: '#22c55e' },
        { id: 'w3', fromComponentId: 'zd1', fromPinId: 'cathode', toComponentId: 'rl', toPinId: 'p1', color: '#22c55e' },
        { id: 'w4', fromComponentId: 'zd1', fromPinId: 'anode', toComponentId: 'psu1', toPinId: 'neg', color: '#334155' },
        { id: 'w5', fromComponentId: 'rl', fromPinId: 'p2', toComponentId: 'psu1', toPinId: 'neg', color: '#334155' },
        { id: 'w6', fromComponentId: 'rl', fromPinId: 'p1', toComponentId: 'dmm1', toPinId: 'pos', color: '#0ea5e9' },
        { id: 'w7', fromComponentId: 'rl', fromPinId: 'p2', toComponentId: 'dmm1', toPinId: 'neg', color: '#334155' },
      ],
    },
  },
  {
    id: 'pot-dimmer',
    name: 'Potentiometer Voltage Divider',
    category: 'analog',
    description: 'Adjust the rotary potentiometer to vary voltage and LED brightness.',
    circuit: {
      components: [
        { id: 'bat1', type: 'battery-9v', label: 'BAT1', x: 160, y: 240, rotation: 0, props: { voltage: 9 } },
        { id: 'pot1', type: 'potentiometer', label: 'POT1', x: 340, y: 200, rotation: 0, props: { resistance: 1000, wiper: 0.35 } },
        { id: 'r1', type: 'resistor', label: 'R1', x: 500, y: 180, rotation: 0, props: { resistance: 220 } },
        { id: 'led1', type: 'led', label: 'LED1', x: 620, y: 240, rotation: 0, props: { ledColor: 'amber' } },
      ],
      wires: [
        { id: 'w1', fromComponentId: 'bat1', fromPinId: 'pos', toComponentId: 'pot1', toPinId: 't1', color: '#ef4444' },
        { id: 'w2', fromComponentId: 'pot1', fromPinId: 't2', toComponentId: 'bat1', toPinId: 'neg', color: '#334155' },
        { id: 'w3', fromComponentId: 'pot1', fromPinId: 'wiper', toComponentId: 'r1', toPinId: 'p1', color: '#f59e0b' },
        { id: 'w4', fromComponentId: 'r1', fromPinId: 'p2', toComponentId: 'led1', toPinId: 'anode', color: '#22c55e' },
        { id: 'w5', fromComponentId: 'led1', fromPinId: 'cathode', toComponentId: 'bat1', toPinId: 'neg', color: '#334155' },
      ],
    },
  },
  {
    id: 'digital-logic-gate',
    name: 'AND Gate + LED Indicator',
    category: 'digital',
    topicId: 'logic-gates',
    description: 'Toggle Logic Inputs A and B to test the AND gate driving a 5mm LED.',
    circuit: {
      components: [
        { id: 'inA', type: 'logic-input', label: 'A', x: 140, y: 160, rotation: 0, props: { logicHigh: true, voltage: 5 } },
        { id: 'inB', type: 'logic-input', label: 'B', x: 140, y: 260, rotation: 0, props: { logicHigh: true, voltage: 5 } },
        { id: 'g1', type: 'gate-and', label: 'AND1', x: 340, y: 210, rotation: 0, props: {} },
        { id: 'r1', type: 'resistor', label: 'R1', x: 500, y: 210, rotation: 0, props: { resistance: 220 } },
        { id: 'led1', type: 'led', label: 'OUT', x: 640, y: 200, rotation: 0, props: { ledColor: 'emerald' } },
        { id: 'gnd1', type: 'ground', label: 'GND', x: 652, y: 310, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', fromComponentId: 'inA', fromPinId: 'out', toComponentId: 'g1', toPinId: 'a', color: '#0ea5e9' },
        { id: 'w2', fromComponentId: 'inB', fromPinId: 'out', toComponentId: 'g1', toPinId: 'b', color: '#a855f7' },
        { id: 'w3', fromComponentId: 'g1', fromPinId: 'y', toComponentId: 'r1', toPinId: 'p1', color: '#22c55e' },
        { id: 'w4', fromComponentId: 'r1', fromPinId: 'p2', toComponentId: 'led1', toPinId: 'anode', color: '#22c55e' },
        { id: 'w5', fromComponentId: 'led1', fromPinId: 'cathode', toComponentId: 'gnd1', toPinId: 'gnd', color: '#334155' },
      ],
    },
  },
  {
    id: 'digital-transistor-switch',
    name: 'NPN Transistor Switch',
    category: 'digital',
    topicId: 'transistor-logic',
    description: 'Drive a 9V LED load from a low-current base control input via a 2N2222 NPN transistor.',
    circuit: {
      components: [
        { id: 'bat1', type: 'battery-9v', label: 'VCC', x: 140, y: 240, rotation: 0, props: { voltage: 9 } },
        { id: 'inA', type: 'logic-input', label: 'BASE IN', x: 140, y: 360, rotation: 0, props: { logicHigh: true, voltage: 5 } },
        { id: 'rb', type: 'resistor', label: 'Rb', x: 300, y: 280, rotation: 0, props: { resistance: 4700 } },
        { id: 'q1', type: 'npn-transistor', label: 'Q1', x: 460, y: 280, rotation: 0, props: {} },
        { id: 'rc', type: 'resistor', label: 'Rc', x: 340, y: 140, rotation: 0, props: { resistance: 330 } },
        { id: 'led1', type: 'led', label: 'LOAD', x: 480, y: 140, rotation: 0, props: { ledColor: 'sky' } },
        { id: 'gnd1', type: 'ground', label: 'GND', x: 480, y: 370, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', fromComponentId: 'bat1', fromPinId: 'pos', toComponentId: 'rc', toPinId: 'p1', color: '#ef4444' },
        { id: 'w2', fromComponentId: 'rc', fromPinId: 'p2', toComponentId: 'led1', toPinId: 'anode', color: '#ef4444' },
        { id: 'w3', fromComponentId: 'led1', fromPinId: 'cathode', toComponentId: 'q1', toPinId: 'c', color: '#0ea5e9' },
        { id: 'w4', fromComponentId: 'inA', fromPinId: 'out', toComponentId: 'rb', toPinId: 'p1', color: '#f59e0b' },
        { id: 'w5', fromComponentId: 'rb', fromPinId: 'p2', toComponentId: 'q1', toPinId: 'b', color: '#f59e0b' },
        { id: 'w6', fromComponentId: 'q1', fromPinId: 'e', toComponentId: 'gnd1', toPinId: 'gnd', color: '#334155' },
        { id: 'w7', fromComponentId: 'bat1', fromPinId: 'neg', toComponentId: 'gnd1', toPinId: 'gnd', color: '#334155' },
      ],
    },
  },
  {
    id: 'digital-universal-nand',
    name: 'Universal NAND Inverter & Logic',
    category: 'digital',
    topicId: 'universal-gates',
    description: 'Chain two NAND gates to synthesize an AND gate using universal gates.',
    circuit: {
      components: [
        { id: 'inA', type: 'logic-input', label: 'A', x: 120, y: 160, rotation: 0, props: { logicHigh: true, voltage: 5 } },
        { id: 'inB', type: 'logic-input', label: 'B', x: 120, y: 260, rotation: 0, props: { logicHigh: true, voltage: 5 } },
        { id: 'g1', type: 'gate-nand', label: 'NAND1', x: 300, y: 210, rotation: 0, props: {} },
        { id: 'g2', type: 'gate-nand', label: 'NAND2', x: 480, y: 210, rotation: 0, props: {} },
        { id: 'prb1', type: 'logic-probe', label: 'OUT', x: 650, y: 210, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', fromComponentId: 'inA', fromPinId: 'out', toComponentId: 'g1', toPinId: 'a', color: '#0ea5e9' },
        { id: 'w2', fromComponentId: 'inB', fromPinId: 'out', toComponentId: 'g1', toPinId: 'b', color: '#a855f7' },
        { id: 'w3', fromComponentId: 'g1', fromPinId: 'y', toComponentId: 'g2', toPinId: 'a', color: '#f59e0b' },
        { id: 'w4', fromComponentId: 'g1', fromPinId: 'y', toComponentId: 'g2', toPinId: 'b', color: '#f59e0b' },
        { id: 'w5', fromComponentId: 'g2', fromPinId: 'y', toComponentId: 'prb1', toPinId: 'in', color: '#22c55e' },
      ],
    },
  },
  {
    id: 'mini-street-light',
    name: 'Automatic LDR Night Lamp',
    category: 'mini-projects',
    topicId: 'street-light',
    description: 'Lower the LDR ambient light slider in dark mode to automatically switch on the lamp via an NPN transistor.',
    circuit: {
      components: [
        { id: 'bat1', type: 'battery-9v', label: '9V', x: 130, y: 240, rotation: 0, props: { voltage: 9 } },
        { id: 'r1', type: 'resistor', label: 'R_pull', x: 290, y: 130, rotation: 0, props: { resistance: 10000 } },
        { id: 'ldr1', type: 'ldr', label: 'LDR1', x: 290, y: 310, rotation: 0, props: { lightLevel: 15 } },
        { id: 'q1', type: 'npn-transistor', label: 'Q1', x: 470, y: 260, rotation: 0, props: {} },
        { id: 'rLed', type: 'resistor', label: 'R2', x: 470, y: 120, rotation: 0, props: { resistance: 330 } },
        { id: 'led1', type: 'led', label: 'LAMP', x: 610, y: 160, rotation: 0, props: { ledColor: 'amber' } },
      ],
      wires: [
        { id: 'w1', fromComponentId: 'bat1', fromPinId: 'pos', toComponentId: 'r1', toPinId: 'p1', color: '#ef4444' },
        { id: 'w2', fromComponentId: 'bat1', fromPinId: 'pos', toComponentId: 'rLed', toPinId: 'p1', color: '#ef4444' },
        { id: 'w3', fromComponentId: 'r1', fromPinId: 'p2', toComponentId: 'ldr1', toPinId: 'p1', color: '#f59e0b' },
        { id: 'w4', fromComponentId: 'r1', fromPinId: 'p2', toComponentId: 'q1', toPinId: 'b', color: '#f59e0b' },
        { id: 'w5', fromComponentId: 'ldr1', fromPinId: 'p2', toComponentId: 'bat1', toPinId: 'neg', color: '#334155' },
        { id: 'w6', fromComponentId: 'rLed', fromPinId: 'p2', toComponentId: 'led1', toPinId: 'anode', color: '#22c55e' },
        { id: 'w7', fromComponentId: 'led1', fromPinId: 'cathode', toComponentId: 'q1', toPinId: 'c', color: '#22c55e' },
        { id: 'w8', fromComponentId: 'q1', fromPinId: 'e', toComponentId: 'bat1', toPinId: 'neg', color: '#334155' },
      ],
    },
  },
  {
    id: 'mini-thermal-alert',
    name: 'Thermistor Heat Alert Buzzer',
    category: 'mini-projects',
    topicId: 'temperature-monitor',
    description: 'Raise the NTC thermistor temperature slider to trigger the buzzer & warning LED.',
    circuit: {
      components: [
        { id: 'bat1', type: 'battery-9v', label: '9V', x: 130, y: 240, rotation: 0, props: { voltage: 9 } },
        { id: 'ntc1', type: 'thermistor', label: 'NTC1', x: 290, y: 140, rotation: 0, props: { temperature: 65 } },
        { id: 'r1', type: 'resistor', label: 'R_ref', x: 290, y: 310, rotation: 0, props: { resistance: 2200 } },
        { id: 'q1', type: 'npn-transistor', label: 'Q1', x: 470, y: 250, rotation: 0, props: {} },
        { id: 'bz1', type: 'buzzer', label: 'ALARM', x: 600, y: 150, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', fromComponentId: 'bat1', fromPinId: 'pos', toComponentId: 'ntc1', toPinId: 'p1', color: '#ef4444' },
        { id: 'w2', fromComponentId: 'bat1', fromPinId: 'pos', toComponentId: 'bz1', toPinId: 'pos', color: '#ef4444' },
        { id: 'w3', fromComponentId: 'ntc1', fromPinId: 'p2', toComponentId: 'r1', toPinId: 'p1', color: '#f59e0b' },
        { id: 'w4', fromComponentId: 'ntc1', fromPinId: 'p2', toComponentId: 'q1', toPinId: 'b', color: '#f59e0b' },
        { id: 'w5', fromComponentId: 'r1', fromPinId: 'p2', toComponentId: 'bat1', toPinId: 'neg', color: '#334155' },
        { id: 'w6', fromComponentId: 'bz1', fromPinId: 'neg', toComponentId: 'q1', toPinId: 'c', color: '#0ea5e9' },
        { id: 'w7', fromComponentId: 'q1', fromPinId: 'e', toComponentId: 'bat1', toPinId: 'neg', color: '#334155' },
      ],
    },
  },
  {
    id: 'mini-motor-switch',
    name: 'Pushbutton DC Motor Driver',
    category: 'mini-projects',
    topicId: 'water-level-detector',
    description: 'Control a DC pump motor with a pushbutton and monitor voltage live.',
    circuit: {
      components: [
        { id: 'bat1', type: 'battery-9v', label: 'BAT1', x: 160, y: 240, rotation: 0, props: { voltage: 9 } },
        { id: 'btn1', type: 'pushbutton', label: 'PUMP', x: 340, y: 140, rotation: 0, props: { closed: true } },
        { id: 'm1', type: 'dc-motor', label: 'M1', x: 540, y: 220, rotation: 0, props: { ratedVoltage: 9 } },
        { id: 'dmm1', type: 'multimeter', label: 'DMM1', x: 700, y: 210, rotation: 0, props: { multimeterMode: 'voltage' } },
      ],
      wires: [
        { id: 'w1', fromComponentId: 'bat1', fromPinId: 'pos', toComponentId: 'btn1', toPinId: 'p1', color: '#ef4444' },
        { id: 'w2', fromComponentId: 'btn1', fromPinId: 'p2', toComponentId: 'm1', toPinId: 'pos', color: '#22c55e' },
        { id: 'w3', fromComponentId: 'm1', fromPinId: 'neg', toComponentId: 'bat1', toPinId: 'neg', color: '#334155' },
        { id: 'w4', fromComponentId: 'm1', fromPinId: 'pos', toComponentId: 'dmm1', toPinId: 'pos', color: '#0ea5e9' },
        { id: 'w5', fromComponentId: 'm1', fromPinId: 'neg', toComponentId: 'dmm1', toPinId: 'neg', color: '#334155' },
      ],
    },
  },
  {
    id: 'clipper-sandbox',
    name: 'Shunt Diode Clipper (+Bias)',
    category: 'analog',
    topicId: 'clipper-circuits',
    description: 'AC sine source through series resistor Rs with a biased shunt diode clipping positive peaks.',
    circuit: {
      components: [
        { id: 'ac1', type: 'ac-source', label: 'Vin', x: 130, y: 220, rotation: 0, props: { voltage: 8, frequency: 100, waveformType: 'sine' } },
        { id: 'rs', type: 'resistor', label: 'Rs', x: 310, y: 140, rotation: 0, props: { resistance: 1000 } },
        { id: 'd1', type: 'diode', label: 'D1', x: 460, y: 210, rotation: 90, props: {} },
        { id: 'vbias', type: 'dc-supply', label: 'Vbias', x: 460, y: 340, rotation: 0, props: { voltage: 2.0 } },
        { id: 'rl', type: 'resistor', label: 'RL', x: 600, y: 240, rotation: 90, props: { resistance: 10000 } },
        { id: 'osc1', type: 'oscilloscope', label: 'OSC1', x: 740, y: 180, rotation: 0, props: { timebaseMs: 5 } },
      ],
      wires: [
        { id: 'w1', fromComponentId: 'ac1', fromPinId: 'pos', toComponentId: 'rs', toPinId: 'p1', color: '#ef4444' },
        { id: 'w2', fromComponentId: 'rs', fromPinId: 'p2', toComponentId: 'd1', toPinId: 'anode', color: '#22c55e' },
        { id: 'w3', fromComponentId: 'd1', fromPinId: 'cathode', toComponentId: 'vbias', toPinId: 'pos', color: '#f59e0b' },
        { id: 'w4', fromComponentId: 'vbias', fromPinId: 'neg', toComponentId: 'ac1', toPinId: 'neg', color: '#334155' },
        { id: 'w5', fromComponentId: 'rs', fromPinId: 'p2', toComponentId: 'rl', toPinId: 'p1', color: '#22c55e' },
        { id: 'w6', fromComponentId: 'rl', fromPinId: 'p2', toComponentId: 'ac1', toPinId: 'neg', color: '#334155' },
        { id: 'w7', fromComponentId: 'ac1', fromPinId: 'pos', toComponentId: 'osc1', toPinId: 'ch1', color: '#0ea5e9' },
        { id: 'w8', fromComponentId: 'rl', fromPinId: 'p1', toComponentId: 'osc1', toPinId: 'ch2', color: '#22c55e' },
        { id: 'w9', fromComponentId: 'ac1', fromPinId: 'neg', toComponentId: 'osc1', toPinId: 'gnd', color: '#334155' },
      ],
    },
  },
  {
    id: 'clamper-sandbox',
    name: 'Positive Diode Clamper (DC Restorer)',
    category: 'analog',
    topicId: 'clamper-circuits',
    description: 'Series coupling capacitor C1 and shunt diode D1 shift the AC waveform upward into the positive region.',
    circuit: {
      components: [
        { id: 'ac1', type: 'ac-source', label: 'Vin', x: 130, y: 220, rotation: 0, props: { voltage: 6, frequency: 100, waveformType: 'sine' } },
        { id: 'c1', type: 'capacitor', label: 'C1', x: 310, y: 150, rotation: 0, props: { capacitance: 47 } },
        { id: 'd1', type: 'diode', label: 'D1', x: 460, y: 240, rotation: 270, props: {} },
        { id: 'rl', type: 'resistor', label: 'RL', x: 580, y: 240, rotation: 90, props: { resistance: 10000 } },
        { id: 'osc1', type: 'oscilloscope', label: 'OSC1', x: 730, y: 180, rotation: 0, props: { timebaseMs: 5 } },
      ],
      wires: [
        { id: 'w1', fromComponentId: 'ac1', fromPinId: 'pos', toComponentId: 'c1', toPinId: 'pos', color: '#ef4444' },
        { id: 'w2', fromComponentId: 'c1', fromPinId: 'neg', toComponentId: 'd1', toPinId: 'cathode', color: '#22c55e' },
        { id: 'w3', fromComponentId: 'd1', fromPinId: 'anode', toComponentId: 'ac1', toPinId: 'neg', color: '#334155' },
        { id: 'w4', fromComponentId: 'c1', fromPinId: 'neg', toComponentId: 'rl', toPinId: 'p1', color: '#22c55e' },
        { id: 'w5', fromComponentId: 'rl', fromPinId: 'p2', toComponentId: 'ac1', toPinId: 'neg', color: '#334155' },
        { id: 'w6', fromComponentId: 'ac1', fromPinId: 'pos', toComponentId: 'osc1', toPinId: 'ch1', color: '#0ea5e9' },
        { id: 'w7', fromComponentId: 'rl', fromPinId: 'p1', toComponentId: 'osc1', toPinId: 'ch2', color: '#22c55e' },
        { id: 'w8', fromComponentId: 'ac1', fromPinId: 'neg', toComponentId: 'osc1', toPinId: 'gnd', color: '#334155' },
      ],
    },
  },
  {
    id: 'voltage-multiplier-sandbox',
    name: 'Half-Wave Voltage Doubler (2× Vp)',
    category: 'analog',
    topicId: 'voltage-multiplier',
    description: 'Two-stage diode-capacitor charge pump boosting peak AC voltage toward 2·Vp − 2·Vf.',
    circuit: {
      components: [
        { id: 'ac1', type: 'ac-source', label: 'Vac', x: 120, y: 220, rotation: 0, props: { voltage: 6, frequency: 100, waveformType: 'sine' } },
        { id: 'c1', type: 'capacitor', label: 'C1', x: 260, y: 140, rotation: 0, props: { capacitance: 100 } },
        { id: 'd1', type: 'diode', label: 'D1', x: 370, y: 240, rotation: 270, props: {} },
        { id: 'd2', type: 'diode', label: 'D2', x: 470, y: 140, rotation: 0, props: {} },
        { id: 'c2', type: 'capacitor', label: 'C2', x: 580, y: 240, rotation: 0, props: { capacitance: 100 } },
        { id: 'rl', type: 'resistor', label: 'RL', x: 690, y: 240, rotation: 90, props: { resistance: 10000 } },
        { id: 'osc1', type: 'oscilloscope', label: 'OSC1', x: 770, y: 130, rotation: 0, props: { timebaseMs: 5 } },
      ],
      wires: [
        { id: 'w1', fromComponentId: 'ac1', fromPinId: 'pos', toComponentId: 'c1', toPinId: 'pos', color: '#ef4444' },
        { id: 'w2', fromComponentId: 'c1', fromPinId: 'neg', toComponentId: 'd1', toPinId: 'cathode', color: '#f59e0b' },
        { id: 'w3', fromComponentId: 'd1', fromPinId: 'anode', toComponentId: 'ac1', toPinId: 'neg', color: '#334155' },
        { id: 'w4', fromComponentId: 'c1', fromPinId: 'neg', toComponentId: 'd2', toPinId: 'anode', color: '#f59e0b' },
        { id: 'w5', fromComponentId: 'd2', fromPinId: 'cathode', toComponentId: 'c2', toPinId: 'pos', color: '#22c55e' },
        { id: 'w6', fromComponentId: 'c2', fromPinId: 'neg', toComponentId: 'ac1', toPinId: 'neg', color: '#334155' },
        { id: 'w7', fromComponentId: 'd2', fromPinId: 'cathode', toComponentId: 'rl', toPinId: 'p1', color: '#22c55e' },
        { id: 'w8', fromComponentId: 'rl', fromPinId: 'p2', toComponentId: 'ac1', toPinId: 'neg', color: '#334155' },
        { id: 'w9', fromComponentId: 'ac1', fromPinId: 'pos', toComponentId: 'osc1', toPinId: 'ch1', color: '#0ea5e9' },
        { id: 'w10', fromComponentId: 'rl', fromPinId: 'p1', toComponentId: 'osc1', toPinId: 'ch2', color: '#22c55e' },
        { id: 'w11', fromComponentId: 'ac1', fromPinId: 'neg', toComponentId: 'osc1', toPinId: 'gnd', color: '#334155' },
      ],
    },
  },
  {
    id: 'dc-power-supply-sandbox',
    name: 'Rectified & Regulated 5V DC Supply',
    category: 'analog',
    topicId: 'dc-power-supply',
    description: 'Stepped-down AC input rectified by D1, smoothed by filter capacitor C1, and regulated to 5.1V across RL.',
    circuit: {
      components: [
        { id: 'ac1', type: 'ac-source', label: '12Vac', x: 115, y: 220, rotation: 0, props: { voltage: 12, frequency: 60, waveformType: 'sine' } },
        { id: 'd1', type: 'diode', label: 'D1', x: 255, y: 140, rotation: 0, props: {} },
        { id: 'c1', type: 'capacitor', label: 'C_filt', x: 355, y: 245, rotation: 0, props: { capacitance: 220 } },
        { id: 'rs', type: 'resistor', label: 'Rs', x: 465, y: 140, rotation: 0, props: { resistance: 180 } },
        { id: 'zd1', type: 'zener', label: '5.1V', x: 570, y: 245, rotation: 270, props: { zenerVoltage: 5.1 } },
        { id: 'rl', type: 'resistor', label: 'RL', x: 665, y: 245, rotation: 90, props: { resistance: 1000 } },
        { id: 'osc1', type: 'oscilloscope', label: 'OSC1', x: 770, y: 145, rotation: 0, props: { timebaseMs: 8 } },
      ],
      wires: [
        { id: 'w1', fromComponentId: 'ac1', fromPinId: 'pos', toComponentId: 'd1', toPinId: 'anode', color: '#ef4444' },
        { id: 'w2', fromComponentId: 'd1', fromPinId: 'cathode', toComponentId: 'c1', toPinId: 'pos', color: '#f59e0b' },
        { id: 'w3', fromComponentId: 'c1', fromPinId: 'neg', toComponentId: 'ac1', toPinId: 'neg', color: '#334155' },
        { id: 'w4', fromComponentId: 'd1', fromPinId: 'cathode', toComponentId: 'rs', toPinId: 'p1', color: '#f59e0b' },
        { id: 'w5', fromComponentId: 'rs', fromPinId: 'p2', toComponentId: 'zd1', toPinId: 'cathode', color: '#22c55e' },
        { id: 'w6', fromComponentId: 'zd1', fromPinId: 'anode', toComponentId: 'ac1', toPinId: 'neg', color: '#334155' },
        { id: 'w7', fromComponentId: 'rs', fromPinId: 'p2', toComponentId: 'rl', toPinId: 'p1', color: '#22c55e' },
        { id: 'w8', fromComponentId: 'rl', fromPinId: 'p2', toComponentId: 'ac1', toPinId: 'neg', color: '#334155' },
        { id: 'w9', fromComponentId: 'ac1', fromPinId: 'pos', toComponentId: 'osc1', toPinId: 'ch1', color: '#0ea5e9' },
        { id: 'w10', fromComponentId: 'rl', fromPinId: 'p1', toComponentId: 'osc1', toPinId: 'ch2', color: '#22c55e' },
        { id: 'w11', fromComponentId: 'ac1', fromPinId: 'neg', toComponentId: 'osc1', toPinId: 'gnd', color: '#334155' },
      ],
    },
  },
  {
    id: 'passive-filters-sandbox',
    name: 'RC Low-Pass Passive Filter',
    category: 'analog',
    topicId: 'passive-filters',
    description: 'Series resistor R1 and shunt capacitor C1 attenuate high-frequency AC signals above fc = 1/(2πRC).',
    circuit: {
      components: [
        { id: 'ac1', type: 'ac-source', label: 'Vin', x: 130, y: 220, rotation: 0, props: { voltage: 5, frequency: 120, waveformType: 'sine' } },
        { id: 'r1', type: 'resistor', label: 'R1', x: 320, y: 150, rotation: 0, props: { resistance: 1000 } },
        { id: 'c1', type: 'capacitor', label: 'C1', x: 480, y: 250, rotation: 0, props: { capacitance: 10 } },
        { id: 'rl', type: 'resistor', label: 'RL', x: 600, y: 250, rotation: 90, props: { resistance: 10000 } },
        { id: 'osc1', type: 'oscilloscope', label: 'OSC1', x: 740, y: 180, rotation: 0, props: { timebaseMs: 5 } },
      ],
      wires: [
        { id: 'w1', fromComponentId: 'ac1', fromPinId: 'pos', toComponentId: 'r1', toPinId: 'p1', color: '#ef4444' },
        { id: 'w2', fromComponentId: 'r1', fromPinId: 'p2', toComponentId: 'c1', toPinId: 'pos', color: '#22c55e' },
        { id: 'w3', fromComponentId: 'c1', fromPinId: 'neg', toComponentId: 'ac1', toPinId: 'neg', color: '#334155' },
        { id: 'w4', fromComponentId: 'r1', fromPinId: 'p2', toComponentId: 'rl', toPinId: 'p1', color: '#22c55e' },
        { id: 'w5', fromComponentId: 'rl', fromPinId: 'p2', toComponentId: 'ac1', toPinId: 'neg', color: '#334155' },
        { id: 'w6', fromComponentId: 'ac1', fromPinId: 'pos', toComponentId: 'osc1', toPinId: 'ch1', color: '#0ea5e9' },
        { id: 'w7', fromComponentId: 'c1', fromPinId: 'pos', toComponentId: 'osc1', toPinId: 'ch2', color: '#22c55e' },
        { id: 'w8', fromComponentId: 'ac1', fromPinId: 'neg', toComponentId: 'osc1', toPinId: 'gnd', color: '#334155' },
      ],
    },
  },
  {
    id: 'bjt-amplifier-sandbox',
    name: 'Common-Emitter BJT Amplifier (Voltage-Divider Bias)',
    category: 'analog',
    topicId: 'bjt-amplifier',
    description: 'NPN transistor biased with R1/R2 divider and RC/RE load resistors; right-click any resistor to shift the Q-point live.',
    circuit: {
      components: [
        { id: 'psu1', type: 'dc-supply', label: 'VCC', x: 115, y: 220, rotation: 0, props: { voltage: 12 } },
        { id: 'r1', type: 'resistor', label: 'R1', x: 270, y: 120, rotation: 90, props: { resistance: 22000 } },
        { id: 'r2', type: 'resistor', label: 'R2', x: 270, y: 310, rotation: 90, props: { resistance: 4700 } },
        { id: 'rc', type: 'resistor', label: 'Rc', x: 470, y: 110, rotation: 90, props: { resistance: 2200 } },
        { id: 'q1', type: 'npn-transistor', label: 'Q1', x: 450, y: 230, rotation: 0, props: {} },
        { id: 're', type: 'resistor', label: 'Re', x: 470, y: 345, rotation: 90, props: { resistance: 470 } },
        { id: 'dmm1', type: 'multimeter', label: 'V_C', x: 675, y: 215, rotation: 0, props: { multimeterMode: 'voltage' } },
      ],
      wires: [
        { id: 'w1', fromComponentId: 'psu1', fromPinId: 'pos', toComponentId: 'r1', toPinId: 'p1', color: '#ef4444' },
        { id: 'w2', fromComponentId: 'psu1', fromPinId: 'pos', toComponentId: 'rc', toPinId: 'p1', color: '#ef4444' },
        { id: 'w3', fromComponentId: 'r1', fromPinId: 'p2', toComponentId: 'r2', toPinId: 'p1', color: '#f59e0b' },
        { id: 'w4', fromComponentId: 'r1', fromPinId: 'p2', toComponentId: 'q1', toPinId: 'b', color: '#f59e0b' },
        { id: 'w5', fromComponentId: 'rc', fromPinId: 'p2', toComponentId: 'q1', toPinId: 'c', color: '#22c55e' },
        { id: 'w6', fromComponentId: 'q1', fromPinId: 'e', toComponentId: 're', toPinId: 'p1', color: '#0ea5e9' },
        { id: 'w7', fromComponentId: 'r2', fromPinId: 'p2', toComponentId: 'psu1', toPinId: 'neg', color: '#334155' },
        { id: 'w8', fromComponentId: 're', fromPinId: 'p2', toComponentId: 'psu1', toPinId: 'neg', color: '#334155' },
        { id: 'w9', fromComponentId: 'q1', fromPinId: 'c', toComponentId: 'dmm1', toPinId: 'pos', color: '#22c55e' },
        { id: 'w10', fromComponentId: 'psu1', fromPinId: 'neg', toComponentId: 'dmm1', toPinId: 'neg', color: '#334155' },
      ],
    },
  },
  {
    id: 'bjt-street-light-sandbox',
    name: 'BJT Automatic Street Light (LDR Switch)',
    category: 'analog',
    topicId: 'bjt-street-light',
    description: 'Dark-activated NPN transistor switch using an LDR divider — lower ambient light or tweak R_bias to trigger the street lamp.',
    circuit: {
      components: [
        { id: 'psu1', type: 'dc-supply', label: '9V', x: 120, y: 235, rotation: 0, props: { voltage: 9 } },
        { id: 'r1', type: 'resistor', label: 'R_bias', x: 280, y: 130, rotation: 0, props: { resistance: 10000 } },
        { id: 'ldr1', type: 'ldr', label: 'LDR1', x: 280, y: 315, rotation: 0, props: { lightLevel: 12 } },
        { id: 'q1', type: 'npn-transistor', label: 'Q1', x: 470, y: 255, rotation: 0, props: {} },
        { id: 'rLed', type: 'resistor', label: 'R_led', x: 470, y: 120, rotation: 0, props: { resistance: 330 } },
        { id: 'led1', type: 'led', label: 'LAMP', x: 620, y: 165, rotation: 0, props: { ledColor: 'amber' } },
      ],
      wires: [
        { id: 'w1', fromComponentId: 'psu1', fromPinId: 'pos', toComponentId: 'r1', toPinId: 'p1', color: '#ef4444' },
        { id: 'w2', fromComponentId: 'psu1', fromPinId: 'pos', toComponentId: 'rLed', toPinId: 'p1', color: '#ef4444' },
        { id: 'w3', fromComponentId: 'r1', fromPinId: 'p2', toComponentId: 'ldr1', toPinId: 'p1', color: '#f59e0b' },
        { id: 'w4', fromComponentId: 'r1', fromPinId: 'p2', toComponentId: 'q1', toPinId: 'b', color: '#f59e0b' },
        { id: 'w5', fromComponentId: 'ldr1', fromPinId: 'p2', toComponentId: 'psu1', toPinId: 'neg', color: '#334155' },
        { id: 'w6', fromComponentId: 'rLed', fromPinId: 'p2', toComponentId: 'led1', toPinId: 'anode', color: '#22c55e' },
        { id: 'w7', fromComponentId: 'led1', fromPinId: 'cathode', toComponentId: 'q1', toPinId: 'c', color: '#22c55e' },
        { id: 'w8', fromComponentId: 'q1', fromPinId: 'e', toComponentId: 'psu1', toPinId: 'neg', color: '#334155' },
      ],
    },
  },
];

export function getExactTopicTemplate(topicId?: string): SandboxTemplate | undefined {
  if (!topicId) return undefined;
  return SANDBOX_TEMPLATES.find((t) => t.topicId === topicId);
}

export function getTemplatesForContext(
  category?: CategoryId | 'electro-ground',
  topicId?: string
): SandboxTemplate[] {
  if ((!category || category === 'electro-ground') && !topicId) return SANDBOX_TEMPLATES;
  const effectiveCategory = category === 'electro-ground' ? undefined : category;
  const exact = topicId ? SANDBOX_TEMPLATES.filter((t) => t.topicId === topicId) : [];
  const sameCategory = effectiveCategory
    ? SANDBOX_TEMPLATES.filter((t) => t.category === effectiveCategory && t.topicId !== topicId)
    : [];
  const rest = SANDBOX_TEMPLATES.filter(
    (t) => t.topicId !== topicId && (!effectiveCategory || t.category !== effectiveCategory)
  );
  return [...exact, ...sameCategory, ...rest];
}
