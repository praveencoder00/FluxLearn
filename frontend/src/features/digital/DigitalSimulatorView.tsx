import React, { useMemo, useState } from 'react';
import { CurrentFlowMode } from '../../core/models/circuit';
import {
  logicGateSimulator,
  LogicGateInput,
  LogicGateType,
  transistorGateSimulator,
  TransistorGateInput,
  TransistorGateType,
  solveKMap,
  KMapVariables,
  BooleanForm,
  universalGateSimulator,
  UniversalGateInput,
  UniversalBaseGate,
  TargetUniversalFunction,
} from '../../simulator/services/digitalSimulator';
import { CircuitCanvas } from '../../components/circuit/CircuitCanvas';
import { CircuitWire } from '../../components/circuit/CircuitWire';
import {
  GroundWidget,
  LedWidget,
  LogicGateWidget,
  ResistorWidget,
  TransistorWidget,
} from '../../components/circuit/SchematicSymbols';
import {
  ComponentControlPanel,
  MeasurementGrid,
  SliderControl,
  StatusBanner,
} from '../../components/circuit/Instruments';
import {
  DIGITAL_ARITHMETIC_IDS,
  DigitalArithmeticSimulatorView,
} from './DigitalArithmeticSimulatorView';
import { usePublishSimulationContext } from '../ai-tutor/AiTutorContext';
import { measurementsToRecord } from '../../services/aiTutorApi';

/* ============================================================================
 * 1. Pushbutton Logic Gates Simulator
 * ========================================================================== */
const ALL_GATES: LogicGateType[] = ['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'XNOR'];

const PushbuttonGatesSim: React.FC = () => {
  const [input, setInput] = useState<LogicGateInput>(logicGateSimulator.defaultInput);
  const [flowMode, setFlowMode] = useState<CurrentFlowMode>('both');
  const [paused, setPaused] = useState(false);

  const state = useMemo(() => logicGateSimulator.evaluate(input), [input]);
  const isUnary = input.gate === 'NOT';

  usePublishSimulationContext({
    component_values: {
      gate_type: input.gate,
      vcc_v: state.vcc,
      led_series_resistor_ohm: 330,
    },
    simulation_state: {
      input_a: input.inputA ? 1 : 0,
      input_b: isUnary ? undefined : input.inputB ? 1 : 0,
      ic_burst: state.icBurst,
      status: state.status.label,
    },
    simulation_results: {
      boolean_expression: state.expression,
      output_y: state.output ? 1 : 0,
      ...measurementsToRecord(state.measurements),
    },
  });

  return (
    <div className="space-y-5">
      {/* Gate selector */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl glass-panel">
        {ALL_GATES.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setInput((prev) => ({ ...prev, gate: g }))}
            className={`px-3.5 py-1.5 text-xs font-mono font-semibold rounded-xl transition-all cursor-pointer ${
              input.gate === g
                ? 'bg-indigo-500/20 dark:bg-indigo-400/20 text-indigo-900 dark:text-indigo-200 border border-indigo-500/35'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white border border-transparent'
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      <StatusBanner status={state.status} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          <CircuitCanvas
            title={`${input.gate} Gate (${state.expression})`}
            viewBox="0 0 680 300"
            flowMode={flowMode}
            onFlowModeChange={setFlowMode}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onReset={() => setInput(logicGateSimulator.defaultInput)}
          >
            {/* Input A wire */}
            <CircuitWire
              d={isUnary ? 'M 140,150 L 296,150' : 'M 140,118 L 294,118 L 294,138 L 312,138'}
              polarity={input.inputA ? 'high' : 'signal'}
              active={input.inputA}
              flowMode={flowMode}
              paused={paused}
            />

            {/* Input B wire */}
            {!isUnary && (
              <CircuitWire
                d="M 140,182 L 294,182 L 294,162 L 312,162"
                polarity={input.inputB ? 'high' : 'signal'}
                active={input.inputB}
                flowMode={flowMode}
                paused={paused}
              />
            )}

            {/* Output wire to LED */}
            <CircuitWire
              d="M 374,150 L 540,150 L 540,235"
              polarity={state.output ? 'high' : 'signal'}
              active={state.output}
              flowMode={flowMode}
              paused={paused}
            />

            {/* Interactive SVG Pushbutton A */}
            <g
              transform={`translate(95, ${isUnary ? 150 : 118})`}
              onClick={() => setInput((p) => ({ ...p, inputA: !p.inputA }))}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label={`Toggle Input A, currently ${input.inputA ? '1' : '0'}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setInput((p) => ({ ...p, inputA: !p.inputA }));
                }
              }}
            >
              <rect
                x="-44"
                y="-20"
                width="88"
                height="40"
                rx="8"
                className={
                  input.inputA
                    ? 'fill-sky-600 stroke-sky-700'
                    : 'fill-white dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700'
                }
                strokeWidth="2"
              />
              <text
                x="0"
                y="4"
                textAnchor="middle"
                className={`text-[12px] font-mono font-bold ${
                  input.inputA ? 'fill-white' : 'fill-slate-800 dark:fill-slate-200'
                }`}
              >
                A = {input.inputA ? '1' : '0'}
              </text>
            </g>

            {/* Interactive SVG Pushbutton B */}
            {!isUnary && (
              <g
                transform="translate(95, 182)"
                onClick={() => setInput((p) => ({ ...p, inputB: !p.inputB }))}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`Toggle Input B, currently ${input.inputB ? '1' : '0'}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setInput((p) => ({ ...p, inputB: !p.inputB }));
                  }
                }}
              >
                <rect
                  x="-44"
                  y="-20"
                  width="88"
                  height="40"
                  rx="8"
                  className={
                    input.inputB
                      ? 'fill-sky-600 stroke-sky-700'
                      : 'fill-white dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700'
                  }
                  strokeWidth="2"
                />
                <text
                  x="0"
                  y="4"
                  textAnchor="middle"
                  className={`text-[12px] font-mono font-bold ${
                    input.inputB ? 'fill-white' : 'fill-slate-800 dark:fill-slate-200'
                  }`}
                >
                  B = {input.inputB ? '1' : '0'}
                </text>
              </g>
            )}

            {/* VCC Power Pin indicator on Gate IC */}
            <line x1="340" y1="88" x2="340" y2="124" className={state.icBurst ? 'stroke-red-600' : 'stroke-red-500'} strokeWidth="2.2" />
            <text x="340" y="78" textAnchor="middle" className={state.icBurst ? 'fill-red-600 dark:fill-red-400 text-[11px] font-mono font-bold' : 'fill-slate-700 dark:fill-slate-300 text-[10.5px] font-mono font-semibold'}>
              VCC = {state.vcc.toFixed(1)} V
            </text>

            <LogicGateWidget x={340} y={150} gate={input.gate} outputHigh={state.output} burst={state.icBurst} scale={1.15} />
            <ResistorWidget x={455} y={150} label="330 Ω" labelOffsetY={-20} />
            <LedWidget x={540} y={194} rotation={90} on={state.output} color="emerald" label="Output Y" valueText={state.icBurst ? 'IC BURST' : state.output ? 'HIGH (1)' : 'LOW (0)'} labelOffsetX={60} labelOffsetY={-4} />
            <GroundWidget x={540} y={248} />
          </CircuitCanvas>

          <MeasurementGrid readings={state.measurements} />
        </div>

        <div className="xl:col-span-4 space-y-4">
          <ComponentControlPanel title="Pushbutton & IC Supply Controls">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setInput((p) => ({ ...p, inputA: !p.inputA }))}
                className={`py-3 px-4 rounded-xl border text-sm font-mono font-semibold transition-colors cursor-pointer ${
                  input.inputA
                    ? 'bg-sky-600 border-sky-600 text-white'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                }`}
              >
                Button A: {input.inputA ? 'HIGH (1)' : 'LOW (0)'}
              </button>
              {!isUnary && (
                <button
                  type="button"
                  onClick={() => setInput((p) => ({ ...p, inputB: !p.inputB }))}
                  className={`py-3 px-4 rounded-xl border text-sm font-mono font-semibold transition-colors cursor-pointer ${
                    input.inputB
                      ? 'bg-sky-600 border-sky-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  Button B: {input.inputB ? 'HIGH (1)' : 'LOW (0)'}
                </button>
              )}
            </div>

            <SliderControl
              id="gate-vcc"
              label="IC Supply Voltage (VCC)"
              value={state.vcc}
              min={3.3}
              max={9.0}
              step={0.1}
              unit="V"
              onChange={(v) => setInput((p) => ({ ...p, vcc: v }))}
              helperText="5.0 V nominal · Bursts 74HC IC > 6.5 V"
            />

            {state.icBurst && (
              <button
                type="button"
                onClick={() => setInput((p) => ({ ...p, vcc: 5.0 }))}
                className="w-full py-2.5 px-3 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors cursor-pointer"
              >
                Replace Burst 74HC Logic IC (Reset VCC = 5.0 V)
              </button>
            )}
          </ComponentControlPanel>

          {/* Live Highlighted Truth Table */}
          <div className="rounded-2xl glass-panel overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-300/45 dark:border-white/10 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-950 dark:text-white">
                Truth Table ({input.gate})
              </span>
              <span className="text-xs font-mono font-semibold text-indigo-700 dark:text-indigo-300">{state.expression}</span>
            </div>
            <table className="w-full text-center font-mono text-xs">
              <thead className="bg-white/40 dark:bg-white/[0.03] text-slate-500 dark:text-slate-400 border-b border-slate-300/45 dark:border-white/10">
                <tr>
                  <th className="py-2">A</th>
                  {!isUnary && <th className="py-2">B</th>}
                  <th className="py-2">Output Y</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300/35 dark:divide-white/10">
                {state.truthTable.map((row, idx) => (
                  <tr
                    key={idx}
                    className={
                      row.isActive
                        ? 'bg-indigo-500/15 dark:bg-indigo-400/20 font-bold text-indigo-950 dark:text-indigo-100'
                        : 'text-slate-600 dark:text-slate-400'
                    }
                  >
                    <td className="py-2">{row.a}</td>
                    {!isUnary && <td className="py-2">{row.b}</td>}
                    <td className="py-2">{row.out}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. Transistor Logic Gates Simulator
 * ========================================================================== */
const TRANSISTOR_GATES: TransistorGateType[] = ['NOT', 'AND', 'OR', 'NAND'];

const TransistorGatesSim: React.FC = () => {
  const [input, setInput] = useState<TransistorGateInput>(transistorGateSimulator.defaultInput);
  const [flowMode, setFlowMode] = useState<CurrentFlowMode>('both');
  const [paused, setPaused] = useState(false);

  const state = useMemo(() => transistorGateSimulator.evaluate(input), [input]);
  const isUnary = input.gate === 'NOT';

  usePublishSimulationContext({
    component_values: {
      transistor_gate_type: input.gate,
      vcc_v: input.vcc,
      base_resistor_kohm: input.baseResistorKOhm,
      collector_resistor_ohm: input.collectorResistorOhm,
    },
    simulation_state: {
      input_a: input.inputA ? 1 : 0,
      input_b: isUnary ? undefined : input.inputB ? 1 : 0,
      q1_conducting: state.q1Conducting,
      q2_conducting: isUnary ? undefined : state.q2Conducting,
      transistor_burst: state.transistorBurst,
      led_burst: state.ledBurst,
      status: state.status.label,
    },
    simulation_results: {
      output_y: state.outputHigh ? 1 : 0,
      output_voltage_v: state.outputVoltage,
      ...measurementsToRecord(state.measurements),
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl glass-panel">
        {TRANSISTOR_GATES.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setInput((p) => ({ ...p, gate: g }))}
            className={`px-3.5 py-1.5 text-xs font-mono font-semibold rounded-xl transition-all cursor-pointer ${
              input.gate === g
                ? 'bg-indigo-500/20 dark:bg-indigo-400/20 text-indigo-900 dark:text-indigo-200 border border-indigo-500/35'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white border border-transparent'
            }`}
          >
            Transistor {g}
          </button>
        ))}
      </div>

      <StatusBanner status={state.status} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          <CircuitCanvas
            title={
              input.gate === 'AND'
                ? 'Discrete NPN Transistor AND Gate (Q1 & Q2 in Series → Emitter Output)'
                : input.gate === 'OR'
                  ? 'Discrete NPN Transistor OR Gate (Q1 & Q2 in Parallel → Emitter Output)'
                  : input.gate === 'NAND'
                    ? 'Discrete NPN Transistor NAND Gate (Q1 & Q2 in Series → Collector Pull-Down)'
                    : 'Discrete NPN Transistor NOT Gate (Inverter → Collector Pull-Down)'
            }
            viewBox="0 0 680 350"
            flowMode={flowMode}
            onFlowModeChange={setFlowMode}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onReset={() => setInput(transistorGateSimulator.defaultInput)}
          >
            {input.gate === 'NOT' && (
              <>
                {/* +VCC Top Supply */}
                <text x={340} y={30} textAnchor="middle" className="fill-red-600 dark:fill-red-400 text-[11px] font-mono font-bold">
                  +{input.vcc.toFixed(1)} V (VCC)
                </text>
                <CircuitWire d="M 340,42 L 340,148" polarity="positive" active={!state.transistorBurst} flowMode={flowMode} paused={paused} />
                <ResistorWidget x={340} y={88} rotation={90} label="Rc" valueText={`${input.collectorResistorOhm} Ω`} labelOffsetX={-44} labelOffsetY={-4} />

                {/* Input A -> Rb1 -> Q1 Base */}
                <CircuitWire d="M 105,186 L 306,186" polarity={input.inputA ? 'high' : 'signal'} active={input.inputA && !state.transistorBurst} flowMode={flowMode} paused={paused} />
                <ResistorWidget x={200} y={186} label="Rb1" valueText={`${input.baseResistorKOhm} kΩ`} labelOffsetY={-22} />
                <text x={94} y={190} textAnchor="end" className="fill-slate-800 dark:fill-slate-200 text-[11.5px] font-mono font-bold">
                  A={input.inputA ? 1 : 0}
                </text>

                {/* Q1 Collector -> Emitter -> GND */}
                <TransistorWidget x={330} y={186} conducting={state.q1Conducting} burst={state.transistorBurst} label="Q1" />
                <CircuitWire d="M 340,214 L 340,308" polarity="ground" active={!state.transistorBurst && state.q1Conducting} flowMode={flowMode} paused={paused} />
                <GroundWidget x={340} y={318} label="GND" />

                {/* Output Node Y at Collector -> LED -> GND */}
                <circle cx={340} cy={136} r="4.5" className={state.outputHigh ? 'fill-emerald-500' : 'fill-slate-500'} />
                <CircuitWire d="M 340,136 L 540,136 L 540,308" polarity={state.outputHigh ? 'high' : 'signal'} active={state.outputHigh && !state.ledBurst && !state.transistorBurst} flowMode={flowMode} paused={paused} />
                <LedWidget x={540} y={222} rotation={90} on={state.outputHigh} burst={state.ledBurst} color="emerald" label="Output Y" valueText={`${state.outputVoltage.toFixed(1)} V`} labelOffsetX={60} labelOffsetY={-4} />
                <GroundWidget x={540} y={318} />
              </>
            )}

            {input.gate === 'NAND' && (
              <>
                {/* +VCC Top Supply */}
                <text x={340} y={30} textAnchor="middle" className="fill-red-600 dark:fill-red-400 text-[11px] font-mono font-bold">
                  +{input.vcc.toFixed(1)} V (VCC)
                </text>
                <CircuitWire d="M 340,42 L 340,146" polarity="positive" active={!state.transistorBurst} flowMode={flowMode} paused={paused} />
                <ResistorWidget x={340} y={84} rotation={90} label="Rc" valueText={`${input.collectorResistorOhm} Ω`} labelOffsetX={-44} labelOffsetY={-4} />

                {/* Input A -> Q1 Base */}
                <CircuitWire d="M 105,174 L 306,174" polarity={input.inputA ? 'high' : 'signal'} active={input.inputA && !state.transistorBurst} flowMode={flowMode} paused={paused} />
                <ResistorWidget x={200} y={174} label="Rb1" valueText={`${input.baseResistorKOhm} kΩ`} labelOffsetY={-22} />
                <text x={94} y={178} textAnchor="end" className="fill-slate-800 dark:fill-slate-200 text-[11.5px] font-mono font-bold">
                  A={input.inputA ? 1 : 0}
                </text>
                <TransistorWidget x={330} y={174} conducting={state.q1Conducting} burst={state.transistorBurst} label="Q1" />

                {/* Series link Q1 Emitter -> Q2 Collector */}
                <CircuitWire d="M 340,202 L 340,226" polarity="signal" active={!state.transistorBurst && state.q1Conducting && state.q2Conducting} flowMode={flowMode} paused={paused} />

                {/* Input B -> Q2 Base */}
                <CircuitWire d="M 105,254 L 306,254" polarity={input.inputB ? 'high' : 'signal'} active={input.inputB && !state.transistorBurst} flowMode={flowMode} paused={paused} />
                <ResistorWidget x={200} y={254} label="Rb2" valueText={`${input.baseResistorKOhm} kΩ`} labelOffsetY={-22} />
                <text x={94} y={258} textAnchor="end" className="fill-slate-800 dark:fill-slate-200 text-[11.5px] font-mono font-bold">
                  B={input.inputB ? 1 : 0}
                </text>
                <TransistorWidget x={330} y={254} conducting={state.q2Conducting} burst={state.transistorBurst} label="Q2" />

                {/* Q2 Emitter -> GND */}
                <CircuitWire d="M 340,282 L 340,312" polarity="ground" active={!state.transistorBurst && state.q1Conducting && state.q2Conducting} flowMode={flowMode} paused={paused} />
                <GroundWidget x={340} y={322} label="GND" />

                {/* Output tapped above Q1 Collector (pulls LOW only when BOTH Q1 & Q2 saturate) */}
                <circle cx={340} cy={130} r="4.5" className={state.outputHigh ? 'fill-emerald-500' : 'fill-slate-500'} />
                <CircuitWire d="M 340,130 L 540,130 L 540,312" polarity={state.outputHigh ? 'high' : 'signal'} active={state.outputHigh && !state.ledBurst && !state.transistorBurst} flowMode={flowMode} paused={paused} />
                <LedWidget x={540} y={218} rotation={90} on={state.outputHigh} burst={state.ledBurst} color="emerald" label="Output Y" valueText={`${state.outputVoltage.toFixed(1)} V`} labelOffsetX={60} labelOffsetY={-4} />
                <GroundWidget x={540} y={322} />
              </>
            )}

            {input.gate === 'AND' && (
              <>
                {/* Textbook Series NPN AND Gate: +VCC -> Rc -> Q1 (C-E) -> Q2 (C-E) -> Output Node Y -> LED -> GND */}
                <text x={320} y={28} textAnchor="middle" className="fill-red-600 dark:fill-red-400 text-[11px] font-mono font-bold">
                  +{input.vcc.toFixed(1)} V (VCC)
                </text>
                <CircuitWire d="M 320,38 L 320,124" polarity="positive" active={!state.transistorBurst && state.outputHigh} flowMode={flowMode} paused={paused} />
                <ResistorWidget x={320} y={76} rotation={90} label="Rc" valueText={`${input.collectorResistorOhm} Ω`} labelOffsetX={-44} labelOffsetY={-4} />

                {/* Input A -> Rb1 -> Q1 Base */}
                <CircuitWire d="M 96,152 L 286,152" polarity={input.inputA ? 'high' : 'signal'} active={input.inputA && !state.transistorBurst} flowMode={flowMode} paused={paused} />
                <ResistorWidget x={188} y={152} label="Rb1" valueText={`${input.baseResistorKOhm} kΩ`} labelOffsetY={-22} />
                <text x={86} y={156} textAnchor="end" className="fill-slate-800 dark:fill-slate-200 text-[11.5px] font-mono font-bold">
                  A={input.inputA ? 1 : 0}
                </text>
                <TransistorWidget x={310} y={152} conducting={state.q1Conducting} burst={state.transistorBurst} label="Q1" />

                {/* Series Connection: Q1 Emitter -> Q2 Collector */}
                <CircuitWire d="M 320,180 L 320,206" polarity={state.outputHigh ? 'high' : 'signal'} active={!state.transistorBurst && state.outputHigh} flowMode={flowMode} paused={paused} />

                {/* Input B -> Rb2 -> Q2 Base */}
                <CircuitWire d="M 96,234 L 286,234" polarity={input.inputB ? 'high' : 'signal'} active={input.inputB && !state.transistorBurst} flowMode={flowMode} paused={paused} />
                <ResistorWidget x={188} y={234} label="Rb2" valueText={`${input.baseResistorKOhm} kΩ`} labelOffsetY={-22} />
                <text x={86} y={238} textAnchor="end" className="fill-slate-800 dark:fill-slate-200 text-[11.5px] font-mono font-bold">
                  B={input.inputB ? 1 : 0}
                </text>
                <TransistorWidget x={310} y={234} conducting={state.q2Conducting} burst={state.transistorBurst} label="Q2" />

                {/* Q2 Emitter -> Output Node Y (with pull-down R_pd to GND, NOT shorted to GND!) -> LED -> GND */}
                <CircuitWire
                  d="M 320,262 L 320,282 L 456,282 L 456,162 L 552,162 L 552,312"
                  polarity={state.outputHigh ? 'high' : 'signal'}
                  active={state.outputHigh && !state.ledBurst && !state.transistorBurst}
                  flowMode={flowMode}
                  paused={paused}
                />
                {/* Pull-down resistor R_pd keeps Y at 0V when either transistor is OFF */}
                <circle cx={456} cy={282} r="4" className={state.outputHigh ? 'fill-emerald-500' : 'fill-slate-500'} />
                <CircuitWire d="M 456,282 L 456,312" polarity="ground" active={false} flowMode={flowMode} paused={paused} />
                <text x={456} y={272} textAnchor="end" className="fill-emerald-600 dark:fill-emerald-400 text-[10px] font-mono font-bold">
                  Node Y
                </text>
                <GroundWidget x={456} y={322} label="Rpd 10k" />

                <LedWidget x={552} y={230} rotation={90} on={state.outputHigh} burst={state.ledBurst} color="emerald" label="Output Y" valueText={`${state.outputVoltage.toFixed(1)} V`} labelOffsetX={56} labelOffsetY={-4} />
                <GroundWidget x={552} y={322} label="GND" />
              </>
            )}

            {input.gate === 'OR' && (
              <>
                {/* Textbook Parallel NPN OR Gate: +VCC -> Rc -> Split to Q1 Collector & Q2 Collector; Q1 & Q2 Emitters joined -> Output LED -> GND */}
                <text x={310} y={26} textAnchor="middle" className="fill-red-600 dark:fill-red-400 text-[11px] font-mono font-bold">
                  +{input.vcc.toFixed(1)} V (VCC)
                </text>
                <CircuitWire d="M 310,36 L 310,104" polarity="positive" active={!state.transistorBurst && state.outputHigh} flowMode={flowMode} paused={paused} />
                <ResistorWidget x={310} y={68} rotation={90} label="Rc" valueText={`${input.collectorResistorOhm} Ω`} labelOffsetX={-44} labelOffsetY={-4} />

                {/* Parallel Collector Bus splitting left to Q1 and right to Q2 */}
                <circle cx={310} cy={104} r="4" className="fill-red-500" />
                <CircuitWire d="M 310,104 L 220,104 L 220,136" polarity="positive" active={!state.transistorBurst && state.q1Conducting} flowMode={flowMode} paused={paused} />
                <CircuitWire d="M 310,104 L 410,104 L 410,136" polarity="positive" active={!state.transistorBurst && state.q2Conducting} flowMode={flowMode} paused={paused} />

                {/* Input A -> Rb1 -> Q1 Base (left branch) */}
                <CircuitWire d="M 74,164 L 186,164" polarity={input.inputA ? 'high' : 'signal'} active={input.inputA && !state.transistorBurst} flowMode={flowMode} paused={paused} />
                <ResistorWidget x={130} y={164} label="Rb1" valueText={`${input.baseResistorKOhm} kΩ`} labelOffsetY={-22} />
                <text x={64} y={168} textAnchor="end" className="fill-slate-800 dark:fill-slate-200 text-[11.5px] font-mono font-bold">
                  A={input.inputA ? 1 : 0}
                </text>
                <TransistorWidget x={210} y={164} conducting={state.q1Conducting} burst={state.transistorBurst} label="Q1" labelPosition="top" />

                {/* Input B -> Rb2 -> Q2 Base (right parallel branch) */}
                <CircuitWire d="M 74,234 L 360,234 L 360,164 L 376,164" polarity={input.inputB ? 'high' : 'signal'} active={input.inputB && !state.transistorBurst} flowMode={flowMode} paused={paused} />
                <ResistorWidget x={130} y={234} label="Rb2" valueText={`${input.baseResistorKOhm} kΩ`} labelOffsetY={-22} />
                <text x={64} y={238} textAnchor="end" className="fill-slate-800 dark:fill-slate-200 text-[11.5px] font-mono font-bold">
                  B={input.inputB ? 1 : 0}
                </text>
                <TransistorWidget x={400} y={164} conducting={state.q2Conducting} burst={state.transistorBurst} label="Q2" labelPosition="top" />

                {/* Common Emitter Bus (Q1 Emitter + Q2 Emitter tied together -> Output Node Y -> LED -> GND) */}
                <CircuitWire d="M 220,192 L 220,272 L 486,272" polarity={state.q1Conducting ? 'high' : 'signal'} active={!state.transistorBurst && state.q1Conducting} flowMode={flowMode} paused={paused} />
                <CircuitWire d="M 410,192 L 410,272" polarity={state.q2Conducting ? 'high' : 'signal'} active={!state.transistorBurst && state.q2Conducting} flowMode={flowMode} paused={paused} />
                <circle cx={410} cy={272} r="4" className={state.outputHigh ? 'fill-emerald-500' : 'fill-slate-500'} />

                {/* Output Node Y -> LED -> GND */}
                <circle cx={486} cy={272} r="4" className={state.outputHigh ? 'fill-emerald-500' : 'fill-slate-500'} />
                <CircuitWire d="M 486,272 L 486,154 L 568,154 L 568,312" polarity={state.outputHigh ? 'high' : 'signal'} active={state.outputHigh && !state.ledBurst && !state.transistorBurst} flowMode={flowMode} paused={paused} />
                <CircuitWire d="M 486,272 L 486,312" polarity="ground" active={false} flowMode={flowMode} paused={paused} />
                <GroundWidget x={486} y={322} label="Rpd 10k" />

                <LedWidget x={568} y={226} rotation={90} on={state.outputHigh} burst={state.ledBurst} color="emerald" label="Output Y" valueText={`${state.outputVoltage.toFixed(1)} V`} labelOffsetX={54} labelOffsetY={-4} />
                <GroundWidget x={568} y={322} label="GND" />
              </>
            )}
          </CircuitCanvas>

          <MeasurementGrid readings={state.measurements} />
        </div>

        <div className="xl:col-span-4 space-y-4">
          <ComponentControlPanel title="Inputs & Bias Resistors">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setInput((p) => ({ ...p, inputA: !p.inputA }))}
                className={`py-2.5 px-3 rounded-lg border text-xs font-mono font-semibold cursor-pointer ${
                  input.inputA
                    ? 'bg-sky-600 border-sky-600 text-white'
                    : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                Input A: {input.inputA ? `${input.vcc.toFixed(0)}V (1)` : '0V (0)'}
              </button>
              {!isUnary && (
                <button
                  type="button"
                  onClick={() => setInput((p) => ({ ...p, inputB: !p.inputB }))}
                  className={`py-2.5 px-3 rounded-lg border text-xs font-mono font-semibold cursor-pointer ${
                    input.inputB
                      ? 'bg-sky-600 border-sky-600 text-white'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Input B: {input.inputB ? `${input.vcc.toFixed(0)}V (1)` : '0V (0)'}
                </button>
              )}
            </div>

            <SliderControl
              id="tg-vcc"
              label="Supply Voltage (VCC)"
              value={input.vcc}
              min={3}
              max={15}
              step={0.5}
              unit="V"
              onChange={(v) => setInput((p) => ({ ...p, vcc: v }))}
              helperText="5V nominal · High VCC with small Rc bursts BJT/LED"
            />
            <SliderControl
              id="tg-rb"
              label="Base Resistor (Rb)"
              value={input.baseResistorKOhm}
              min={0.5}
              max={100}
              step={0.5}
              unit="kΩ"
              onChange={(v) => setInput((p) => ({ ...p, baseResistorKOhm: v }))}
              helperText="Recommended: 4.7 – 22 kΩ"
            />
            <SliderControl
              id="tg-rc"
              label="Collector Resistor (Rc)"
              value={input.collectorResistorOhm}
              min={50}
              max={2200}
              step={50}
              unit="Ω"
              onChange={(v) => setInput((p) => ({ ...p, collectorResistorOhm: v }))}
            />

            {(state.transistorBurst || state.ledBurst) && (
              <button
                type="button"
                onClick={() => setInput(transistorGateSimulator.defaultInput)}
                className="w-full py-2.5 px-3 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors cursor-pointer"
              >
                Replace Burst Component (Safe 5V Preset)
              </button>
            )}
          </ComponentControlPanel>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. Reusable Interactive K-Map Grid + Generated Circuit (2, 3, or 4 variables)
 * ========================================================================== */
const GROUP_COLORS = [
  'ring-2 ring-sky-500 bg-sky-500/15',
  'ring-2 ring-emerald-500 bg-emerald-500/15',
  'ring-2 ring-amber-500 bg-amber-500/15',
  'ring-2 ring-rose-500 bg-rose-500/15',
];

const GROUP_DOTS = ['bg-sky-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500'];

export const InteractiveKMapWidget: React.FC<{
  allowedVars: KMapVariables[];
  defaultVars: KMapVariables;
  defaultCells: Array<0 | 1>;
}> = ({ allowedVars, defaultVars, defaultCells }) => {
  const [vars, setVars] = useState<KMapVariables>(defaultVars);
  const [form, setForm] = useState<BooleanForm>('SOP');
  const [cells, setCells] = useState<Array<0 | 1>>(defaultCells);

  const handleVarChange = (nextVars: KMapVariables) => {
    setVars(nextVars);
    if (nextVars === 2) setCells([0, 1, 1, 1]);
    else if (nextVars === 3) setCells([0, 0, 1, 1, 0, 1, 1, 1]);
    else setCells([1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0]);
  };

  const toggleCell = (index: number) => {
    setCells((prev) => prev.map((v, i) => (i === index ? (v === 1 ? 0 : 1) : v)));
  };

  const solution = useMemo(() => solveKMap(cells, vars, form), [cells, vars, form]);

  usePublishSimulationContext({
    component_values: {
      kmap_variables: vars,
      boolean_form: form,
    },
    simulation_state: {
      minterms_active: cells
        .map((v, i) => (v === 1 ? `m${i}` : null))
        .filter(Boolean)
        .join(', ') || 'none',
    },
    simulation_results: {
      simplified_expression: `Y = ${solution.expression}`,
      groups: solution.groups.map((g) => `${g.term} (m${g.cells.join(',m')})`).join(' | ') || 'none',
    },
  });

  // Row & column Gray-code headers and cell index mapper
  const rowLabels = vars === 2 ? ['0', '1'] : vars === 3 ? ['0', '1'] : ['00', '01', '11', '10'];
  const colLabels = vars === 2 ? ['0', '1'] : ['00', '01', '11', '10'];
  const rowAxisTitle = vars === 4 ? 'AB' : 'A';
  const colAxisTitle = vars === 2 ? 'B' : vars === 3 ? 'BC' : 'CD';

  const getCellIndex = (r: number, c: number) => {
    const rGray = parseInt(rowLabels[r], 2);
    const cGray = parseInt(colLabels[c], 2);
    const colBits = vars === 2 ? 1 : 2;
    return (rGray << colBits) | cGray;
  };

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {allowedVars.length > 1 && (
            <div className="flex items-center gap-1 p-1 rounded-xl glass-panel">
              {allowedVars.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => handleVarChange(v)}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg cursor-pointer transition-all ${
                    vars === v
                      ? 'bg-indigo-500/20 dark:bg-indigo-400/20 text-indigo-900 dark:text-indigo-200 border border-indigo-500/35'
                      : 'text-slate-600 dark:text-slate-400 border border-transparent'
                  }`}
                >
                  {v}-Variable Map
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1 p-1 rounded-xl glass-panel">
            {(['SOP', 'POS'] as BooleanForm[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setForm(f)}
                className={`px-3 py-1 text-xs font-mono font-semibold rounded-lg cursor-pointer transition-all ${
                  form === f
                    ? 'bg-indigo-500/20 dark:bg-indigo-400/20 text-indigo-900 dark:text-indigo-200 border border-indigo-500/35'
                    : 'text-slate-600 dark:text-slate-400 border border-transparent'
                }`}
              >
                {f} ({f === 'SOP' ? 'Group 1s' : 'Group 0s'})
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCells(Array(1 << vars).fill(0) as Array<0 | 1>)}
          className="px-3 py-1.5 text-xs font-semibold rounded-xl glass-subpanel text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-white/10 cursor-pointer"
        >
          Clear Map
        </button>
      </div>

      {/* Main Grid: K-Map + Truth Table + Simplified Expression */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Interactive K-Map */}
        <div className="xl:col-span-7 space-y-4">
          <div className="rounded-2xl glass-panel p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                Interactive {vars}-Variable Karnaugh Map (Click Cells to Toggle)
              </h3>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {rowAxisTitle} \ {colAxisTitle}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-2 font-mono text-center">
                <thead>
                  <tr>
                    <th className="w-16 text-xs text-slate-500 dark:text-slate-400">
                      {rowAxisTitle} \ {colAxisTitle}
                    </th>
                    {colLabels.map((col) => (
                      <th key={col} className="text-xs font-semibold text-slate-600 dark:text-slate-300 pb-1">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rowLabels.map((row, rIdx) => (
                    <tr key={row}>
                      <th className="text-xs font-semibold text-slate-600 dark:text-slate-300 pr-2">{row}</th>
                      {colLabels.map((_, cIdx) => {
                        const mIdx = getCellIndex(rIdx, cIdx);
                        const val = cells[mIdx] ?? 0;
                        const matchingGroups = solution.groups.filter((g) => g.cells.includes(mIdx));
                        const primaryGroup = matchingGroups[0];
                        return (
                          <td key={mIdx}>
                            <button
                              type="button"
                              onClick={() => toggleCell(mIdx)}
                              aria-label={`Minterm m${mIdx}, value ${val}, click to toggle`}
                              className={`w-full min-w-[58px] h-14 rounded-lg border transition-all flex flex-col items-center justify-center relative cursor-pointer ${
                                primaryGroup
                                  ? `${GROUP_COLORS[primaryGroup.colorIndex]} border-transparent`
                                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 hover:border-slate-400'
                              }`}
                            >
                              <span className="text-lg font-bold text-slate-900 dark:text-slate-100">{val}</span>
                              <span className="text-[10px] text-slate-500 dark:text-slate-400">m{mIdx}</span>
                              {matchingGroups.length > 1 && (
                                <span className="absolute top-1.5 right-1.5 flex gap-0.5">
                                  {matchingGroups.map((mg) => (
                                    <span key={mg.id} className={`w-1.5 h-1.5 rounded-full ${GROUP_DOTS[mg.colorIndex]}`} />
                                  ))}
                                </span>
                              )}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Active Groups & Simplified Expression */}
            <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Simplified {form} Expression
                </span>
                <span
                  data-testid="kmap-expression"
                  className="text-lg font-mono font-bold text-sky-700 dark:text-sky-400"
                >
                  Y = {solution.expression}
                </span>
              </div>

              {solution.groups.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                  {solution.groups.map((g) => (
                    <span key={g.id} className="inline-flex items-center gap-1.5 font-mono">
                      <span className={`w-2.5 h-2.5 rounded-sm ${GROUP_DOTS[g.colorIndex]}`} />
                      <span>
                        {g.term} (m{g.cells.join(', m')})
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Dynamically Generated Two-Level Logic Circuit */}
          <div className="rounded-2xl glass-panel p-5">
            <h4 className="text-sm font-bold text-slate-950 dark:text-white mb-3">
              Corresponding Minimal Logic Circuit ({form === 'SOP' ? 'AND–OR' : 'OR–AND'})
            </h4>
            <svg viewBox="0 0 600 180" className="w-full h-auto max-h-[190px]" role="img" aria-label="Simplified logic circuit diagram">
              {solution.groups.length === 0 || solution.expression === '0' || solution.expression === '1' ? (
                <text x="300" y="95" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[13px] font-mono">
                  Constant Output: Tie Y directly to Logic {solution.expression} ({solution.expression === '1' ? '+5 V' : 'GND'})
                </text>
              ) : solution.groups.length === 1 && /^[A-D]'?$/.test(solution.groups[0].term) ? (
                <g>
                  <text x="110" y="94" textAnchor="end" className="fill-slate-800 dark:fill-slate-200 text-[13px] font-mono font-bold">
                    {solution.groups[0].term.replace("'", '')}
                  </text>
                  {solution.groups[0].term.endsWith("'") ? (
                    <>
                      <line x1="125" y1="90" x2="268" y2="90" className="stroke-sky-600 dark:stroke-sky-400" strokeWidth="2.4" />
                      <LogicGateWidget x={300} y={90} gate="NOT" outputHigh scale={0.95} />
                      <line x1="330" y1="90" x2="490" y2="90" className="stroke-emerald-600 dark:stroke-emerald-400" strokeWidth="2.4" />
                    </>
                  ) : (
                    <>
                      <line x1="125" y1="90" x2="490" y2="90" className="stroke-emerald-600 dark:stroke-emerald-400" strokeWidth="2.6" />
                      <text x="307" y="76" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[11px] font-mono">
                        Direct wire (zero gates needed)
                      </text>
                    </>
                  )}
                  <circle cx="500" cy="90" r="8" className="fill-emerald-500" />
                  <text x="518" y="94" className="fill-slate-900 dark:fill-slate-100 text-[12px] font-mono font-bold">
                    Y
                  </text>
                </g>
              ) : (
                <g>
                  {solution.groups.slice(0, 4).map((g, idx) => {
                    const count = Math.min(4, solution.groups.length);
                    const yPos = count === 1 ? 90 : 34 + (idx * 112) / (count - 1);
                    const rawLiterals = g.term
                      .replace(/[()]/g, '')
                      .split(/\s*\+\s*/)
                      .flatMap((part) => part.match(/[A-D]'?/g) ?? []);
                    const literals = rawLiterals.length > 0 ? rawLiterals : [g.term];
                    const isSingleLiteral = literals.length === 1;
                    const outYTarget = count === 1 ? 90 : 90 + ((idx - (count - 1) / 2) * 18) / Math.max(1, (count - 1) / 2);

                    return (
                      <g key={g.id}>
                        {isSingleLiteral ? (
                          <>
                            <text x="96" y={yPos + 4} textAnchor="end" className="fill-slate-700 dark:fill-slate-300 text-[11.5px] font-mono font-bold">
                              {literals[0]}
                            </text>
                            <path
                              d={`M 106,${yPos} L 348,${yPos} L 392,${outYTarget}`}
                              fill="none"
                              className="stroke-sky-600 dark:stroke-sky-400"
                              strokeWidth="2"
                            />
                          </>
                        ) : (
                          <>
                            {literals.map((lit, lIdx) => {
                              const spread = literals.length === 2 ? [-9, 9] : literals.length === 3 ? [-11, 0, 11] : [-12, -4, 4, 12];
                              const ly = yPos + (spread[lIdx] ?? 0);
                              return (
                                <g key={`${g.id}-l-${lIdx}`}>
                                  <text x="96" y={ly + 3.5} textAnchor="end" className="fill-slate-700 dark:fill-slate-300 text-[10.5px] font-mono font-semibold">
                                    {lit}
                                  </text>
                                  <line x1="104" y1={ly} x2="226" y2={ly} className="stroke-sky-600 dark:stroke-sky-400" strokeWidth="1.8" />
                                </g>
                              );
                            })}
                            <LogicGateWidget
                              x={245}
                              y={yPos}
                              gate={form === 'SOP' ? 'AND' : 'OR'}
                              scale={0.72}
                            />
                            <path
                              d={`M 263,${yPos} L 348,${yPos} L 392,${outYTarget}`}
                              fill="none"
                              className="stroke-slate-500 dark:stroke-slate-400"
                              strokeWidth="2"
                            />
                          </>
                        )}
                      </g>
                    );
                  })}
                  {solution.groups.length > 1 ? (
                    <>
                      <LogicGateWidget x={416} y={90} gate={form === 'SOP' ? 'OR' : 'AND'} outputHigh scale={0.95} />
                      <line x1="440" y1="90" x2="530" y2="90" className="stroke-emerald-600 dark:stroke-emerald-400" strokeWidth="2.4" />
                    </>
                  ) : (
                    <line x1="392" y1="90" x2="530" y2="90" className="stroke-emerald-600 dark:stroke-emerald-400" strokeWidth="2.4" />
                  )}
                  <circle cx="540" cy="90" r="8" className="fill-emerald-500" />
                  <text x="556" y="94" className="fill-slate-900 dark:fill-slate-100 text-[12px] font-mono font-bold">
                    Y
                  </text>
                </g>
              )}
            </svg>
          </div>
        </div>

        {/* Synced Truth Table */}
        <div className="xl:col-span-5 rounded-2xl glass-panel overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-300/45 dark:border-white/10 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-950 dark:text-white">
              Synced Truth Table (Click Output)
            </span>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              {1 << vars} rows
            </span>
          </div>
          <div className="max-h-[420px] overflow-y-auto">
            <table className="w-full text-center font-mono text-xs">
              <thead className="sticky top-0 bg-slate-100/90 dark:bg-slate-900/90 backdrop-blur-md text-slate-500 dark:text-slate-400 border-b border-slate-300/45 dark:border-white/10">
                <tr>
                  <th className="py-2">Idx</th>
                  {['A', 'B', 'C', 'D'].slice(0, vars).map((v) => (
                    <th key={v} className="py-2">{v}</th>
                  ))}
                  <th className="py-2">Y</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {Array.from({ length: 1 << vars }, (_, idx) => {
                  const val = cells[idx] ?? 0;
                  return (
                    <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-1.5 text-slate-400">m{idx}</td>
                      {Array.from({ length: vars }, (_, b) => (
                        <td key={b} className="py-1.5 text-slate-700 dark:text-slate-300">
                          {(idx >> (vars - 1 - b)) & 1}
                        </td>
                      ))}
                      <td className="py-1.5">
                        <button
                          type="button"
                          onClick={() => toggleCell(idx)}
                          className={`w-8 py-0.5 rounded font-bold cursor-pointer ${
                            val === 1
                              ? 'bg-sky-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {val}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. Universal Gates (NAND/NOR) + 4-Variable K-Map Workbench
 * ========================================================================== */
const UniversalGatesSim: React.FC = () => {
  const [tab, setTab] = useState<'kmap4' | 'synthesis'>('kmap4');
  const [input, setInput] = useState<UniversalGateInput>(universalGateSimulator.defaultInput);
  const [flowMode, setFlowMode] = useState<CurrentFlowMode>('both');
  const [paused, setPaused] = useState(false);

  const state = useMemo(() => universalGateSimulator.evaluate(input), [input]);
  const isUnary = input.targetFunction === 'NOT';
  const gType = input.universalType;
  const stages = state.intermediateStages;
  const gCount = stages.length;

  usePublishSimulationContext(
    {
      component_values: {
        universal_gate_type: input.universalType,
        target_function: input.targetFunction,
        gate_count: gCount,
      },
      simulation_state: {
        active_tab: 'NAND/NOR Gate Synthesis',
        input_a: input.inputA ? 1 : 0,
        input_b: isUnary ? undefined : input.inputB ? 1 : 0,
        status: state.status.label,
      },
      simulation_results: {
        output_y: state.output ? 1 : 0,
        boolean_equivalence: state.booleanEquivalence,
        intermediate_stages: stages.map((s) => `${s.label}=${s.value ? 1 : 0}`).join(', '),
      },
    },
    tab === 'synthesis',
  );

  // Build live 4-row (or 2-row for NOT) truth table synced with A & B
  const truthRows = useMemo(() => {
    const combos = isUnary
      ? [
          { a: false, b: false },
          { a: true, b: false },
        ]
      : [
          { a: false, b: false },
          { a: false, b: true },
          { a: true, b: false },
          { a: true, b: true },
        ];
    return combos.map((c) => {
      const ev = universalGateSimulator.evaluate({ ...input, inputA: c.a, inputB: c.b });
      return {
        a: c.a ? 1 : 0,
        b: c.b ? 1 : 0,
        out: ev.output ? 1 : 0,
        isActive: c.a === input.inputA && (isUnary || c.b === input.inputB),
        rawA: c.a,
        rawB: c.b,
      };
    });
  }, [input, isUnary]);

  return (
    <div className="space-y-5">
      <div className="inline-flex items-center gap-1 p-1 rounded-2xl glass-panel">
        <button
          type="button"
          onClick={() => setTab('kmap4')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl cursor-pointer transition-all ${
            tab === 'kmap4'
              ? 'bg-indigo-500/20 dark:bg-indigo-400/20 text-indigo-900 dark:text-indigo-200 border border-indigo-500/35'
              : 'text-slate-600 dark:text-slate-400 border border-transparent'
          }`}
        >
          Interactive K-Map &amp; Circuit Solver
        </button>
        <button
          type="button"
          onClick={() => setTab('synthesis')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl cursor-pointer transition-all ${
            tab === 'synthesis'
              ? 'bg-indigo-500/20 dark:bg-indigo-400/20 text-indigo-900 dark:text-indigo-200 border border-indigo-500/35'
              : 'text-slate-600 dark:text-slate-400 border border-transparent'
          }`}
        >
          NAND / NOR Gate Synthesis
        </button>
      </div>

      {tab === 'kmap4' ? (
        <InteractiveKMapWidget
          allowedVars={[2, 3, 4]}
          defaultVars={4}
          defaultCells={[1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0]}
        />
      ) : (
        <div className="space-y-5">
          <StatusBanner status={state.status} />

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className="xl:col-span-8 space-y-4">
              <CircuitCanvas
                title={`Building ${input.targetFunction} Using Only ${gType} Gates (Every 2-Input Pin Accurately Wired)`}
                viewBox="0 0 700 320"
                flowMode={flowMode}
                onFlowModeChange={setFlowMode}
                paused={paused}
                onTogglePause={() => setPaused((p) => !p)}
                onReset={() => setInput(universalGateSimulator.defaultInput)}
              >
                {/* Clickable Input A Badge */}
                <g
                  transform={`translate(62, ${isUnary ? 160 : 106})`}
                  onClick={() => setInput((p) => ({ ...p, inputA: !p.inputA }))}
                  className="cursor-pointer"
                >
                  <rect
                    x={-26}
                    y={-20}
                    width={52}
                    height={40}
                    rx={10}
                    fill={input.inputA ? '#059669' : '#1e293b'}
                    stroke={input.inputA ? '#34d399' : '#475569'}
                    strokeWidth={2}
                  />
                  <text x={0} y={-4} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#cbd5e1" fontFamily="IBM Plex Mono, monospace">
                    INPUT A
                  </text>
                  <text x={0} y={14} textAnchor="middle" fontSize={16} fontWeight={800} fill="#ffffff" fontFamily="IBM Plex Mono, monospace">
                    {input.inputA ? 1 : 0}
                  </text>
                </g>

                {/* Clickable Input B Badge (for 2-input functions) */}
                {!isUnary && (
                  <g
                    transform="translate(62, 214)"
                    onClick={() => setInput((p) => ({ ...p, inputB: !p.inputB }))}
                    className="cursor-pointer"
                  >
                    <rect
                      x={-26}
                      y={-20}
                      width={52}
                      height={40}
                      rx={10}
                      fill={input.inputB ? '#059669' : '#1e293b'}
                      stroke={input.inputB ? '#34d399' : '#475569'}
                      strokeWidth={2}
                    />
                    <text x={0} y={-4} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#cbd5e1" fontFamily="IBM Plex Mono, monospace">
                      INPUT B
                    </text>
                    <text x={0} y={14} textAnchor="middle" fontSize={16} fontWeight={800} fill="#ffffff" fontFamily="IBM Plex Mono, monospace">
                      {input.inputB ? 1 : 0}
                    </text>
                  </g>
                )}

                {/* CASE 1: 1-Gate Inverter (NOT via 1 NAND or 1 NOR — both inputs tied to A!) */}
                {gCount === 1 && (
                  <>
                    <CircuitWire d="M 88,160 L 236,160 L 236,149 L 298,149" polarity={input.inputA ? 'high' : 'signal'} active={input.inputA} flowMode={flowMode} paused={paused} />
                    <CircuitWire d="M 236,160 L 236,171 L 298,171" polarity={input.inputA ? 'high' : 'signal'} active={input.inputA} flowMode={flowMode} paused={paused} />
                    <circle cx={236} cy={160} r="4" className={input.inputA ? 'fill-emerald-500' : 'fill-slate-500'} />
                    <LogicGateWidget x={324} y={160} gate={gType} outputHigh={stages[0]?.value} scale={0.95} label="G1" />
                    <CircuitWire d="M 356,160 L 592,160" polarity={state.output ? 'high' : 'signal'} active={state.output} flowMode={flowMode} paused={paused} />
                  </>
                )}

                {/* CASE 2: 2-Gate Synthesis (AND via 2 NANDs, OR via 2 NORs: G1(A,B) -> tied-input inverter G2(G1,G1)) */}
                {gCount === 2 && (
                  <>
                    <CircuitWire d="M 88,106 L 178,106 L 178,149 L 222,149" polarity={input.inputA ? 'high' : 'signal'} active={input.inputA} flowMode={flowMode} paused={paused} />
                    <CircuitWire d="M 88,214 L 178,214 L 178,171 L 222,171" polarity={input.inputB ? 'high' : 'signal'} active={input.inputB} flowMode={flowMode} paused={paused} />
                    <LogicGateWidget x={246} y={160} gate={gType} outputHigh={stages[0]?.value} scale={0.9} label="G1" />

                    {/* G1 output splits into BOTH inputs of G2 (inverter) */}
                    <CircuitWire d="M 277,160 L 366,160 L 366,149 L 414,149" polarity={stages[0]?.value ? 'high' : 'signal'} active={Boolean(stages[0]?.value)} flowMode={flowMode} paused={paused} />
                    <CircuitWire d="M 366,160 L 366,171 L 414,171" polarity={stages[0]?.value ? 'high' : 'signal'} active={Boolean(stages[0]?.value)} flowMode={flowMode} paused={paused} />
                    <circle cx={366} cy={160} r="4" className={stages[0]?.value ? 'fill-emerald-500' : 'fill-slate-500'} />
                    <LogicGateWidget x={438} y={160} gate={gType} outputHigh={stages[1]?.value} scale={0.9} label="G2" />

                    <CircuitWire d="M 469,160 L 592,160" polarity={state.output ? 'high' : 'signal'} active={state.output} flowMode={flowMode} paused={paused} />
                  </>
                )}

                {/* CASE 3: 3-Gate Synthesis (OR via 3 NANDs, AND via 3 NORs: G1=A', G2=B' -> G3(A',B')) */}
                {gCount === 3 && (
                  <>
                    {/* A tied into both inputs of G1 */}
                    <CircuitWire d="M 88,106 L 166,106 L 166,96 L 214,96" polarity={input.inputA ? 'high' : 'signal'} active={input.inputA} flowMode={flowMode} paused={paused} />
                    <CircuitWire d="M 166,106 L 166,116 L 214,116" polarity={input.inputA ? 'high' : 'signal'} active={input.inputA} flowMode={flowMode} paused={paused} />
                    <circle cx={166} cy={106} r="4" className={input.inputA ? 'fill-emerald-500' : 'fill-slate-500'} />
                    <LogicGateWidget x={238} y={106} gate={gType} outputHigh={stages[0]?.value} scale={0.86} label="G1 (A')" />

                    {/* B tied into both inputs of G2 */}
                    <CircuitWire d="M 88,214 L 166,214 L 166,204 L 214,204" polarity={input.inputB ? 'high' : 'signal'} active={input.inputB} flowMode={flowMode} paused={paused} />
                    <CircuitWire d="M 166,214 L 166,224 L 214,224" polarity={input.inputB ? 'high' : 'signal'} active={input.inputB} flowMode={flowMode} paused={paused} />
                    <circle cx={166} cy={214} r="4" className={input.inputB ? 'fill-emerald-500' : 'fill-slate-500'} />
                    <LogicGateWidget x={238} y={214} gate={gType} outputHigh={stages[1]?.value} scale={0.86} label="G2 (B')" />

                    {/* G1 & G2 outputs into the 2 inputs of G3 */}
                    <CircuitWire d="M 268,106 L 352,106 L 352,150 L 414,150" polarity={stages[0]?.value ? 'high' : 'signal'} active={Boolean(stages[0]?.value)} flowMode={flowMode} paused={paused} />
                    <CircuitWire d="M 268,214 L 352,214 L 352,170 L 414,170" polarity={stages[1]?.value ? 'high' : 'signal'} active={Boolean(stages[1]?.value)} flowMode={flowMode} paused={paused} />
                    <LogicGateWidget x={438} y={160} gate={gType} outputHigh={stages[2]?.value} scale={0.9} label="G3" />

                    <CircuitWire d="M 469,160 L 592,160" polarity={state.output ? 'high' : 'signal'} active={state.output} flowMode={flowMode} paused={paused} />
                  </>
                )}

                {/* CASE 4: 4-Gate NAND XOR (G1=NAND(A,B), G2=NAND(A,G1), G3=NAND(B,G1), G4=NAND(G2,G3)) */}
                {gCount === 4 && (
                  <>
                    {/* A -> G1 top input AND G2 top input */}
                    <CircuitWire d="M 88,106 L 146,106 L 146,151 L 194,151" polarity={input.inputA ? 'high' : 'signal'} active={input.inputA} flowMode={flowMode} paused={paused} />
                    <CircuitWire d="M 146,106 L 146,78 L 328,78" polarity={input.inputA ? 'high' : 'signal'} active={input.inputA} flowMode={flowMode} paused={paused} />
                    <circle cx={146} cy={106} r="4" className={input.inputA ? 'fill-emerald-500' : 'fill-slate-500'} />

                    {/* B -> G1 bottom input AND G3 bottom input */}
                    <CircuitWire d="M 88,214 L 146,214 L 146,169 L 194,169" polarity={input.inputB ? 'high' : 'signal'} active={input.inputB} flowMode={flowMode} paused={paused} />
                    <CircuitWire d="M 146,214 L 146,242 L 328,242" polarity={input.inputB ? 'high' : 'signal'} active={input.inputB} flowMode={flowMode} paused={paused} />
                    <circle cx={146} cy={214} r="4" className={input.inputB ? 'fill-emerald-500' : 'fill-slate-500'} />

                    <LogicGateWidget x={214} y={160} gate={gType} outputHigh={stages[0]?.value} scale={0.78} label="G1" />

                    {/* G1 output splits into G2 bottom input & G3 top input */}
                    <CircuitWire d="M 241,160 L 284,160 L 284,96 L 328,96" polarity={stages[0]?.value ? 'high' : 'signal'} active={Boolean(stages[0]?.value)} flowMode={flowMode} paused={paused} />
                    <CircuitWire d="M 284,160 L 284,224 L 328,224" polarity={stages[0]?.value ? 'high' : 'signal'} active={Boolean(stages[0]?.value)} flowMode={flowMode} paused={paused} />
                    <circle cx={284} cy={160} r="4" className={stages[0]?.value ? 'fill-emerald-500' : 'fill-slate-500'} />

                    <LogicGateWidget x={348} y={87} gate={gType} outputHigh={stages[1]?.value} scale={0.78} label="G2" />
                    <LogicGateWidget x={348} y={233} gate={gType} outputHigh={stages[2]?.value} scale={0.78} label="G3" />

                    {/* G2 & G3 outputs -> G4 */}
                    <CircuitWire d="M 375,87 L 434,87 L 434,151 L 474,151" polarity={stages[1]?.value ? 'high' : 'signal'} active={Boolean(stages[1]?.value)} flowMode={flowMode} paused={paused} />
                    <CircuitWire d="M 375,233 L 434,233 L 434,169 L 474,169" polarity={stages[2]?.value ? 'high' : 'signal'} active={Boolean(stages[2]?.value)} flowMode={flowMode} paused={paused} />
                    <LogicGateWidget x={494} y={160} gate={gType} outputHigh={stages[3]?.value} scale={0.8} label="G4" />

                    <CircuitWire d="M 521,160 L 592,160" polarity={state.output ? 'high' : 'signal'} active={state.output} flowMode={flowMode} paused={paused} />
                  </>
                )}

                {/* CASE 5: 5-Gate NOR XOR (G1..G4 produce XNOR, then G5 inverts XNOR -> XOR!) */}
                {gCount === 5 && (
                  <>
                    <CircuitWire d="M 88,106 L 128,106 L 128,152 L 166,152" polarity={input.inputA ? 'high' : 'signal'} active={input.inputA} flowMode={flowMode} paused={paused} />
                    <CircuitWire d="M 128,106 L 128,78 L 278,78" polarity={input.inputA ? 'high' : 'signal'} active={input.inputA} flowMode={flowMode} paused={paused} />
                    <circle cx={128} cy={106} r="3.8" className={input.inputA ? 'fill-emerald-500' : 'fill-slate-500'} />

                    <CircuitWire d="M 88,214 L 128,214 L 128,168 L 166,168" polarity={input.inputB ? 'high' : 'signal'} active={input.inputB} flowMode={flowMode} paused={paused} />
                    <CircuitWire d="M 128,214 L 128,242 L 278,242" polarity={input.inputB ? 'high' : 'signal'} active={input.inputB} flowMode={flowMode} paused={paused} />
                    <circle cx={128} cy={214} r="3.8" className={input.inputB ? 'fill-emerald-500' : 'fill-slate-500'} />

                    <LogicGateWidget x={184} y={160} gate={gType} outputHigh={stages[0]?.value} scale={0.72} label="G1" />

                    <CircuitWire d="M 209,160 L 244,160 L 244,94 L 278,94" polarity={stages[0]?.value ? 'high' : 'signal'} active={Boolean(stages[0]?.value)} flowMode={flowMode} paused={paused} />
                    <CircuitWire d="M 244,160 L 244,226 L 278,226" polarity={stages[0]?.value ? 'high' : 'signal'} active={Boolean(stages[0]?.value)} flowMode={flowMode} paused={paused} />
                    <circle cx={244} cy={160} r="3.8" className={stages[0]?.value ? 'fill-emerald-500' : 'fill-slate-500'} />

                    <LogicGateWidget x={296} y={86} gate={gType} outputHigh={stages[1]?.value} scale={0.72} label="G2" />
                    <LogicGateWidget x={296} y={234} gate={gType} outputHigh={stages[2]?.value} scale={0.72} label="G3" />

                    <CircuitWire d="M 321,86 L 366,86 L 366,152 L 398,152" polarity={stages[1]?.value ? 'high' : 'signal'} active={Boolean(stages[1]?.value)} flowMode={flowMode} paused={paused} />
                    <CircuitWire d="M 321,234 L 366,234 L 366,168 L 398,168" polarity={stages[2]?.value ? 'high' : 'signal'} active={Boolean(stages[2]?.value)} flowMode={flowMode} paused={paused} />
                    <LogicGateWidget x={416} y={160} gate={gType} outputHigh={stages[3]?.value} scale={0.72} label="G4" />

                    {/* G4 XNOR output splits into both inputs of G5 inverter */}
                    <CircuitWire d="M 441,160 L 472,160 L 472,152 L 502,152" polarity={stages[3]?.value ? 'high' : 'signal'} active={Boolean(stages[3]?.value)} flowMode={flowMode} paused={paused} />
                    <CircuitWire d="M 472,160 L 472,168 L 502,168" polarity={stages[3]?.value ? 'high' : 'signal'} active={Boolean(stages[3]?.value)} flowMode={flowMode} paused={paused} />
                    <circle cx={472} cy={160} r="3.8" className={stages[3]?.value ? 'fill-emerald-500' : 'fill-slate-500'} />
                    <LogicGateWidget x={520} y={160} gate={gType} outputHigh={stages[4]?.value} scale={0.72} label="G5" />

                    <CircuitWire d="M 545,160 L 592,160" polarity={state.output ? 'high' : 'signal'} active={state.output} flowMode={flowMode} paused={paused} />
                  </>
                )}

                <LedWidget x={622} y={160} on={state.output} color="emerald" label="Output Y" valueText={state.output ? '1' : '0'} labelOffsetY={34} />
              </CircuitCanvas>

              {/* Intermediate Stage Probes */}
              <div className="rounded-2xl glass-panel p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-950 dark:text-white">
                    Signal Propagation Through Each {gType} Gate
                  </span>
                  <span className="text-xs font-mono font-semibold text-indigo-700 dark:text-indigo-300">
                    {state.booleanEquivalence}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {stages.map((stg) => (
                    <div
                      key={stg.label}
                      className="rounded-xl glass-subpanel px-3 py-2 flex items-center justify-between text-xs font-mono"
                    >
                      <span className="text-slate-600 dark:text-slate-300 truncate">{stg.label}</span>
                      <span className={`font-bold ${stg.value ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                        {stg.value ? '1' : '0'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="xl:col-span-4 space-y-4">
              <ComponentControlPanel title="Universal Gate Builder">
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Universal Building Block</span>
                  <div className="grid grid-cols-2 gap-2">
                    {(['NAND', 'NOR'] as UniversalBaseGate[]).map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setInput((p) => ({ ...p, universalType: u }))}
                        className={`py-2 rounded-lg text-xs font-mono font-semibold border cursor-pointer ${
                          input.universalType === u
                            ? 'bg-sky-600 border-sky-600 text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {u}-Only
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Target Function to Synthesize</span>
                  <div className="grid grid-cols-2 gap-2">
                    {(['NOT', 'AND', 'OR', 'XOR'] as TargetUniversalFunction[]).map((fn) => (
                      <button
                        key={fn}
                        type="button"
                        onClick={() => setInput((p) => ({ ...p, targetFunction: fn }))}
                        className={`py-2 rounded-lg text-xs font-mono font-semibold border cursor-pointer ${
                          input.targetFunction === fn
                            ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-transparent'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        Build {fn}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setInput((p) => ({ ...p, inputA: !p.inputA }))}
                    className={`py-2.5 rounded-lg border text-xs font-mono font-semibold cursor-pointer ${
                      input.inputA
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Input A = {input.inputA ? 1 : 0}
                  </button>
                  {!isUnary && (
                    <button
                      type="button"
                      onClick={() => setInput((p) => ({ ...p, inputB: !p.inputB }))}
                      className={`py-2.5 rounded-lg border text-xs font-mono font-semibold cursor-pointer ${
                        input.inputB
                          ? 'bg-sky-600 border-sky-600 text-white'
                          : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      Input B = {input.inputB ? 1 : 0}
                    </button>
                  )}
                </div>
              </ComponentControlPanel>

              {/* Synced Live Truth Table (Click Any Row to Set Inputs) */}
              <div className="rounded-2xl glass-panel overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-300/45 dark:border-white/10 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-950 dark:text-white">
                    Truth Table ({input.targetFunction} via {gType})
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Click row</span>
                </div>
                <table className="w-full text-center font-mono text-xs">
                  <thead className="bg-white/40 dark:bg-white/[0.03] text-slate-500 dark:text-slate-400 border-b border-slate-300/45 dark:border-white/10">
                    <tr>
                      <th className="py-2">A</th>
                      {!isUnary && <th className="py-2">B</th>}
                      <th className="py-2">Output Y</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300/35 dark:divide-white/10">
                    {truthRows.map((row, idx) => (
                      <tr
                        key={idx}
                        onClick={() => setInput((p) => ({ ...p, inputA: row.rawA, inputB: row.rawB }))}
                        className={`cursor-pointer transition-colors ${
                          row.isActive
                            ? 'bg-emerald-500/18 dark:bg-emerald-500/20 font-bold text-slate-950 dark:text-white'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/40 dark:hover:bg-white/5'
                        }`}
                      >
                        <td className="py-2">{row.a}</td>
                        {!isUnary && <td className="py-2">{row.b}</td>}
                        <td className={`py-2 font-bold ${row.out === 1 ? 'text-emerald-600 dark:text-emerald-300' : ''}`}>
                          {row.out}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 0. Foundational Logic Gates Interactive Explorer (Topic 1: Logic Gates)
 * ========================================================================== */
const GATE_DETAILS: Record<
  LogicGateType,
  {
    category: 'Basic Gate' | 'Universal Gate' | 'Derived Gate';
    icNumber: string;
    rule: string;
    expression: string;
    icPins: string;
  }
> = {
  AND: {
    category: 'Basic Gate',
    icNumber: '74HC08 / 74LS08',
    rule: 'Outputs 1 ONLY when both A and B are 1.',
    expression: 'Y = A · B',
    icPins: 'Quad 2-Input AND (DIP-14)',
  },
  OR: {
    category: 'Basic Gate',
    icNumber: '74HC32 / 74LS32',
    rule: 'Outputs 1 when A is 1, B is 1, or both are 1.',
    expression: 'Y = A + B',
    icPins: 'Quad 2-Input OR (DIP-14)',
  },
  NOT: {
    category: 'Basic Gate',
    icNumber: '74HC04 / 74LS04',
    rule: 'Inverts its single input: 0 becomes 1, 1 becomes 0.',
    expression: 'Y = Ā',
    icPins: 'Hex Inverter (DIP-14)',
  },
  NAND: {
    category: 'Universal Gate',
    icNumber: '74HC00 / 74LS00',
    rule: 'Inverted AND — outputs 0 ONLY when both inputs are 1.',
    expression: 'Y = (A · B)′',
    icPins: 'Quad 2-Input NAND (DIP-14)',
  },
  NOR: {
    category: 'Universal Gate',
    icNumber: '74HC02 / 74LS02',
    rule: 'Inverted OR — outputs 1 ONLY when both inputs are 0.',
    expression: 'Y = (A + B)′',
    icPins: 'Quad 2-Input NOR (DIP-14)',
  },
  XOR: {
    category: 'Derived Gate',
    icNumber: '74HC86 / 74LS86',
    rule: 'Outputs 1 ONLY when inputs A and B are different.',
    expression: 'Y = A ⊕ B',
    icPins: 'Quad 2-Input XOR (DIP-14)',
  },
  XNOR: {
    category: 'Derived Gate',
    icNumber: '74HC266 / CD4077',
    rule: 'Equality detector — outputs 1 ONLY when A and B match.',
    expression: 'Y = (A ⊕ B)′',
    icPins: 'Quad 2-Input XNOR (DIP-14)',
  },
};

function evalSimpleGate(gate: LogicGateType, a: boolean, b: boolean): boolean {
  switch (gate) {
    case 'AND':
      return a && b;
    case 'OR':
      return a || b;
    case 'NOT':
      return !a;
    case 'NAND':
      return !(a && b);
    case 'NOR':
      return !(a || b);
    case 'XOR':
      return a !== b;
    case 'XNOR':
      return a === b;
  }
}

const LogicGatesBasicsSim: React.FC = () => {
  const [gate, setGate] = useState<LogicGateType>('AND');
  const [inputA, setInputA] = useState<boolean>(true);
  const [inputB, setInputB] = useState<boolean>(false);
  const [flowMode, setFlowMode] = useState<CurrentFlowMode>('both');
  const [paused, setPaused] = useState(false);

  const isUnary = gate === 'NOT';
  const output = evalSimpleGate(gate, inputA, inputB);
  const meta = GATE_DETAILS[gate];

  const truthRows = useMemo(() => {
    if (isUnary) {
      return [false, true].map((a) => ({
        a: a ? 1 : 0,
        b: null as number | null,
        y: evalSimpleGate(gate, a, false) ? 1 : 0,
        active: a === inputA,
        rawA: a,
        rawB: false,
      }));
    }
    return [
      [false, false],
      [false, true],
      [true, false],
      [true, true],
    ].map(([a, b]) => ({
      a: a ? 1 : 0,
      b: b ? 1 : 0,
      y: evalSimpleGate(gate, a, b) ? 1 : 0,
      active: a === inputA && b === inputB,
      rawA: a,
      rawB: b,
    }));
  }, [gate, isUnary, inputA, inputB]);

  // Build crisp 4-slot timing waveform path for A, B, and Y
  const waveSlots = useMemo(() => {
    const seq: Array<[boolean, boolean]> = isUnary
      ? [
          [false, false],
          [true, false],
          [false, false],
          [true, false],
        ]
      : [
          [false, false],
          [false, true],
          [true, false],
          [true, true],
        ];
    return seq.map(([a, b]) => ({
      a: a ? 1 : 0,
      b: b ? 1 : 0,
      y: evalSimpleGate(gate, a, b) ? 1 : 0,
      isCurrent: isUnary ? a === inputA : a === inputA && b === inputB,
    }));
  }, [gate, isUnary, inputA, inputB]);

  const buildWavePath = (vals: number[], yHigh: number, yLow: number) => {
    const startX = 52;
    const slotW = 130;
    let d = `M ${startX},${vals[0] ? yHigh : yLow}`;
    vals.forEach((v, i) => {
      const x1 = startX + i * slotW;
      const x2 = x1 + slotW;
      const y = v ? yHigh : yLow;
      if (i > 0) d += ` L ${x1},${y}`;
      d += ` L ${x2},${y}`;
    });
    return d;
  };

  usePublishSimulationContext({
    component_values: {
      gate_type: gate,
      category: meta.category,
      ic_part_number: meta.icNumber,
    },
    simulation_state: {
      input_a: inputA ? 1 : 0,
      input_b: isUnary ? undefined : inputB ? 1 : 0,
    },
    simulation_results: {
      boolean_expression: meta.expression,
      output_y: output ? 1 : 0,
      output_voltage_v: output ? 5.0 : 0.0,
    },
  });

  return (
    <div className="space-y-5">
      {/* Categorized Gate Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-2 rounded-2xl glass-panel">
        <div className="flex flex-wrap items-center gap-1.5">
          {ALL_GATES.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGate(g)}
              className={`px-3.5 py-1.5 text-xs font-mono font-semibold rounded-xl transition-all cursor-pointer ${
                gate === g
                  ? 'bg-indigo-500/20 dark:bg-indigo-400/20 text-indigo-900 dark:text-indigo-200 border border-indigo-500/35 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white border border-transparent'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
        <div className="px-2.5 text-xs font-mono text-slate-600 dark:text-slate-300 flex items-center gap-2">
          <span className="font-semibold text-indigo-700 dark:text-indigo-300">{meta.category}</span>
          <span aria-hidden="true">·</span>
          <span>{meta.icNumber}</span>
        </div>
      </div>

      {/* Live Gate Rule Summary Bar */}
      <div className="rounded-2xl glass-subpanel px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm font-bold text-indigo-700 dark:text-indigo-300">
            {meta.expression}
          </span>
          <span className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">{meta.rule}</span>
        </div>
        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">{meta.icPins}</span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          <CircuitCanvas
            title={`${gate} Logic Gate · ${meta.expression}`}
            viewBox="0 0 680 280"
            flowMode={flowMode}
            onFlowModeChange={setFlowMode}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onReset={() => {
              setGate('AND');
              setInputA(true);
              setInputB(false);
            }}
          >
            {/* Input A Wire */}
            <CircuitWire
              d={isUnary ? 'M 155,140 L 296,140' : 'M 155,108 L 286,108 L 286,128 L 312,128'}
              polarity={inputA ? 'high' : 'signal'}
              active={inputA}
              flowMode={flowMode}
              paused={paused}
            />

            {/* Input B Wire */}
            {!isUnary && (
              <CircuitWire
                d="M 155,172 L 286,172 L 286,152 L 312,152"
                polarity={inputB ? 'high' : 'signal'}
                active={inputB}
                flowMode={flowMode}
                paused={paused}
              />
            )}

            {/* Output Y Wire */}
            <CircuitWire
              d="M 374,140 L 520,140"
              polarity={output ? 'high' : 'signal'}
              active={output}
              flowMode={flowMode}
              paused={paused}
            />

            {/* Clickable Input A Toggle Block */}
            <g
              onClick={() => setInputA((v) => !v)}
              className="cursor-pointer select-none"
              role="button"
              aria-label={`Toggle Input A (currently ${inputA ? 1 : 0})`}
            >
              <rect
                x="62"
                y={isUnary ? 116 : 84}
                width="94"
                height="48"
                rx="12"
                fill={inputA ? 'rgba(99,102,241,0.22)' : 'rgba(148,163,184,0.12)'}
                stroke={inputA ? '#6366F1' : '#64748B'}
                strokeWidth="2"
              />
              <text
                x="109"
                y={isUnary ? 136 : 104}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                className="fill-slate-600 dark:fill-slate-300"
              >
                INPUT A
              </text>
              <text
                x="109"
                y={isUnary ? 155 : 123}
                textAnchor="middle"
                fontSize="15"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="700"
                fill={inputA ? '#4F46E5' : '#64748B'}
              >
                {inputA ? '1 (5V)' : '0 (0V)'}
              </text>
            </g>

            {/* Clickable Input B Toggle Block */}
            {!isUnary && (
              <g
                onClick={() => setInputB((v) => !v)}
                className="cursor-pointer select-none"
                role="button"
                aria-label={`Toggle Input B (currently ${inputB ? 1 : 0})`}
              >
                <rect
                  x="62"
                  y="148"
                  width="94"
                  height="48"
                  rx="12"
                  fill={inputB ? 'rgba(14,165,233,0.22)' : 'rgba(148,163,184,0.12)'}
                  stroke={inputB ? '#0EA5E9' : '#64748B'}
                  strokeWidth="2"
                />
                <text
                  x="109"
                  y="168"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  className="fill-slate-600 dark:fill-slate-300"
                >
                  INPUT B
                </text>
                <text
                  x="109"
                  y="187"
                  textAnchor="middle"
                  fontSize="15"
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight="700"
                  fill={inputB ? '#0284C7' : '#64748B'}
                >
                  {inputB ? '1 (5V)' : '0 (0V)'}
                </text>
              </g>
            )}

            {/* Logic Gate Symbol */}
            <LogicGateWidget x={335} y={140} gate={gate} outputHigh={output} />

            {/* Output Indicator Block */}
            <g>
              <rect
                x="520"
                y="108"
                width="108"
                height="64"
                rx="14"
                fill={output ? 'rgba(16,185,129,0.20)' : 'rgba(148,163,184,0.10)'}
                stroke={output ? '#10B981' : '#64748B'}
                strokeWidth="2.2"
              />
              <circle
                cx="545"
                cy="140"
                r="10"
                fill={output ? '#10B981' : '#334155'}
                stroke={output ? '#6EE7B7' : '#64748B'}
                strokeWidth="1.5"
              />
              <text
                x="588"
                y="134"
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="700"
                className="fill-slate-600 dark:fill-slate-300"
              >
                OUT Y
              </text>
              <text
                x="588"
                y="155"
                textAnchor="middle"
                fontSize="16"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="700"
                fill={output ? '#059669' : '#64748B'}
              >
                {output ? '1 HIGH' : '0 LOW'}
              </text>
            </g>

            {/* Interactive Hint */}
            <text
              x="340"
              y="252"
              textAnchor="middle"
              fontSize="11"
              className="fill-slate-500 dark:fill-slate-400"
            >
              Click INPUT A{!isUnary ? ' / INPUT B' : ''} or any row in the Truth Table to test all states
            </text>
          </CircuitCanvas>

          {/* Timing Diagram Waveform Preview */}
          <div className="rounded-2xl glass-panel p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Logic Timing Diagram ({gate})
              </h3>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                Highlighted slot = current input state
              </span>
            </div>
            <svg viewBox="0 0 600 148" className="w-full h-auto">
              {/* Slot highlight */}
              {waveSlots.map((slot, i) =>
                slot.isCurrent ? (
                  <rect
                    key={i}
                    x={52 + i * 130}
                    y={8}
                    width={130}
                    height={132}
                    rx={6}
                    className="fill-indigo-500/12 dark:fill-indigo-400/15"
                  />
                ) : null,
              )}

              {/* Vertical dashed slot boundaries */}
              {[0, 1, 2, 3, 4].map((i) => (
                <line
                  key={i}
                  x1={52 + i * 130}
                  y1={10}
                  x2={52 + i * 130}
                  y2={138}
                  stroke="currentColor"
                  strokeDasharray="3 4"
                  className="text-slate-300 dark:text-slate-700"
                />
              ))}

              {/* Waveform A */}
              <text x="16" y="34" fontSize="11" fontFamily="IBM Plex Mono, monospace" fontWeight="700" fill="#6366F1">
                A
              </text>
              <path
                d={buildWavePath(waveSlots.map((s) => s.a), 18, 42)}
                fill="none"
                stroke="#6366F1"
                strokeWidth="2.4"
                strokeLinejoin="miter"
              />

              {/* Waveform B (2-input gates) */}
              {!isUnary && (
                <>
                  <text x="16" y="78" fontSize="11" fontFamily="IBM Plex Mono, monospace" fontWeight="700" fill="#0EA5E9">
                    B
                  </text>
                  <path
                    d={buildWavePath(waveSlots.map((s) => s.b), 62, 86)}
                    fill="none"
                    stroke="#0EA5E9"
                    strokeWidth="2.4"
                    strokeLinejoin="miter"
                  />
                </>
              )}

              {/* Waveform Y */}
              <text
                x="16"
                y={isUnary ? 98 : 122}
                fontSize="11"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="700"
                fill="#10B981"
              >
                Y
              </text>
              <path
                d={buildWavePath(
                  waveSlots.map((s) => s.y),
                  isUnary ? 82 : 106,
                  isUnary ? 108 : 130,
                )}
                fill="none"
                stroke="#10B981"
                strokeWidth="2.6"
                strokeLinejoin="miter"
              />
            </svg>
          </div>
        </div>

        {/* Right Column: Controls & Interactive Truth Table */}
        <div className="xl:col-span-4 space-y-4">
          <ComponentControlPanel title="Binary Inputs">
            <div className={`grid ${isUnary ? 'grid-cols-1' : 'grid-cols-2'} gap-2.5`}>
              <button
                type="button"
                onClick={() => setInputA((v) => !v)}
                className={`py-2.5 rounded-xl border text-xs font-mono font-bold transition-all cursor-pointer ${
                  inputA
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                    : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                }`}
              >
                Input A = {inputA ? 1 : 0}
              </button>
              {!isUnary && (
                <button
                  type="button"
                  onClick={() => setInputB((v) => !v)}
                  className={`py-2.5 rounded-xl border text-xs font-mono font-bold transition-all cursor-pointer ${
                    inputB
                      ? 'bg-sky-600 border-sky-600 text-white shadow-sm'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-sky-400'
                  }`}
                >
                  Input B = {inputB ? 1 : 0}
                </button>
              )}
            </div>
          </ComponentControlPanel>

          {/* Live Truth Table */}
          <div className="rounded-2xl glass-panel overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-300/45 dark:border-white/10 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-950 dark:text-white">
                {gate} Truth Table
              </span>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {meta.expression}
              </span>
            </div>
            <table className="w-full text-center font-mono text-xs">
              <thead className="bg-white/40 dark:bg-white/[0.03] text-slate-500 dark:text-slate-400 border-b border-slate-300/45 dark:border-white/10">
                <tr>
                  <th className="py-2.5">A</th>
                  {!isUnary && <th className="py-2.5">B</th>}
                  <th className="py-2.5">Output Y</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300/35 dark:divide-white/10">
                {truthRows.map((row, idx) => (
                  <tr
                    key={idx}
                    onClick={() => {
                      setInputA(row.rawA);
                      if (!isUnary) setInputB(row.rawB);
                    }}
                    className={`cursor-pointer transition-colors ${
                      row.active
                        ? 'bg-emerald-500/18 dark:bg-emerald-500/20 font-bold text-slate-950 dark:text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/40 dark:hover:bg-white/5'
                    }`}
                  >
                    <td className="py-2.5">{row.a}</td>
                    {!isUnary && <td className="py-2.5">{row.b}</td>}
                    <td
                      className={`py-2.5 font-bold ${
                        row.y === 1 ? 'text-emerald-600 dark:text-emerald-300' : ''
                      }`}
                    >
                      {row.y}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export const DigitalSimulatorView: React.FC<{ circuitId: string }> = ({ circuitId }) => {
  if (DIGITAL_ARITHMETIC_IDS.has(circuitId)) {
    return <DigitalArithmeticSimulatorView circuitId={circuitId} />;
  }
  switch (circuitId) {
    case 'logic-gates-basics':
      return <LogicGatesBasicsSim />;
    case 'logic-gates':
      return <PushbuttonGatesSim />;
    case 'transistor-logic-gates':
      return <TransistorGatesSim />;
    case 'karnaugh-maps':
      return (
        <InteractiveKMapWidget
          allowedVars={[2, 3]}
          defaultVars={3}
          defaultCells={[0, 0, 1, 1, 0, 0, 1, 1]}
        />
      );
    case 'universal-gates':
      return <UniversalGatesSim />;
    default:
      return <PushbuttonGatesSim />;
  }
};
