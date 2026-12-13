import React, { useMemo, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { CurrentFlowMode } from '../../core/models/circuit';
import {
  ledConfigSimulator,
  LedConfigInput,
  LedConfigMode,
  wheatstoneSimulator,
  WheatstoneInput,
  clipperSimulator,
  ClipperInput,
  ClipperMode,
  clamperSimulator,
  ClamperInput,
  ClamperMode,
  multiplierSimulator,
  MultiplierInput,
  zenerSimulator,
  ZenerInput,
  powerSupplySimulator,
  PowerSupplyInput,
  PowerSupplyStageProbe,
  RegulatorIC,
  passiveFilterSimulator,
  PassiveFilterInput,
  PassiveFilterNetwork,
  PassiveFilterType,
  bjtAmplifierSimulator,
  BjtAmplifierInput,
  bjtStreetLightSimulator,
  BjtStreetLightInput,
} from '../../simulator/services/analogSimulator';
import { CircuitCanvas } from '../../components/circuit/CircuitCanvas';
import { CircuitWire } from '../../components/circuit/CircuitWire';
import {
  BatteryWidget,
  CapacitorWidget,
  DiodeWidget,
  GroundWidget,
  InductorWidget,
  LedWidget,
  RegulatorWidget,
  ResistorWidget,
  SwitchWidget,
  TransformerWidget,
  TransistorWidget,
  VoltageSourceWidget,
} from '../../components/circuit/SchematicSymbols';
import {
  BodePlotPanel,
  ComponentControlPanel,
  MeasurementGrid,
  SliderControl,
  StatusBanner,
  WaveformPanel,
} from '../../components/circuit/Instruments';
import { getResistorColorCode } from '../../utils/resistorColorCode';
import { usePublishSimulationContext } from '../ai-tutor/AiTutorContext';
import { measurementsToRecord } from '../../services/aiTutorApi';

/* ============================================================================
 * 1. LED & Resistor Configurations View
 * ========================================================================== */
const LED_MODES: Array<{ id: LedConfigMode; label: string }> = [
  { id: 'leds-series', label: '2 LEDs Series' },
  { id: 'leds-parallel', label: '2 LEDs Parallel' },
  { id: 'resistors-series', label: '2 Resistors Series' },
  { id: 'resistors-parallel', label: '2 Resistors Parallel' },
  { id: 'batteries-series', label: '2 Batteries Series' },
  { id: 'batteries-parallel', label: '2 Batteries Parallel' },
];

const LedConfigSim: React.FC = () => {
  const [input, setInput] = useState<LedConfigInput>(ledConfigSimulator.defaultInput);
  const [flowMode, setFlowMode] = useState<CurrentFlowMode>('both');
  const [paused, setPaused] = useState(false);

  const state = useMemo(() => ledConfigSimulator.evaluate(input), [input]);

  usePublishSimulationContext({
    circuit_name: `LED & Resistor Lab — ${LED_MODES.find((m) => m.id === input.mode)?.label ?? input.mode}`,
    component_values: {
      supply_voltage_v: input.supplyVoltage,
      r1_ohm: input.r1,
      r2_ohm: input.r2,
      led_forward_voltage_v: input.ledVf,
    },
    simulation_state: {
      configuration_mode: input.mode,
      switch: input.switchClosed ? 'ON' : 'OFF',
      led1_on: state.led1On,
      led2_on: state.led2On,
      led1_burst: state.led1Burst,
      led2_burst: state.led2Burst,
      burst_reason: state.burstReason,
      status: state.status.label,
    },
    simulation_results: {
      effective_supply_v: state.effectiveSupplyV,
      equivalent_resistance_ohm: state.equivalentResistanceOhm,
      total_current_ma: state.totalCurrentMa,
      branch1_current_ma: state.branch1CurrentMa,
      branch2_current_ma: state.branch2CurrentMa,
      resistor_voltage_v: state.resistorDropV,
      led1_voltage_v: state.led1DropV,
      led2_voltage_v: state.led2DropV,
      power_mw: state.powerMw,
      recommended_resistor_ohm: state.recommendedResistorOhm,
      ...measurementsToRecord(state.measurements),
    },
  });

  const anyBurst = state.led1Burst || state.led2Burst;
  const flowing = input.switchClosed && state.totalCurrentMa > 0.2 && !(state.led1Burst && (input.mode !== 'leds-parallel' || state.led2Burst));
  const speed = Math.min(2, Math.max(0.4, state.totalCurrentMa / 15));

  const showSecondResistor =
    input.mode === 'leds-parallel' ||
    input.mode === 'resistors-series' ||
    input.mode === 'resistors-parallel';

  return (
    <div className="space-y-5">
      {/* Mode selector */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl glass-panel">
        {LED_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setInput((prev) => ({ ...prev, mode: m.id }))}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              input.mode === m.id
                ? 'bg-cyan-500/20 dark:bg-cyan-400/20 text-cyan-900 dark:text-cyan-200 border border-cyan-500/35'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white border border-transparent'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <StatusBanner status={state.status} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          <CircuitCanvas
            title={LED_MODES.find((m) => m.id === input.mode)?.label ?? 'LED Circuit'}
            flowMode={flowMode}
            onFlowModeChange={setFlowMode}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onReset={() => setInput(ledConfigSimulator.defaultInput)}
          >
            {/* Outer loop rails */}
            <CircuitWire
              d="M 110,160 L 110,72 L 210,72"
              polarity="positive"
              active={flowing}
              flowMode={flowMode}
              paused={paused}
              intensity={speed}
            />
            <CircuitWire
              d="M 248,72 L 560,72 L 560,118"
              polarity="positive"
              active={flowing}
              flowMode={flowMode}
              paused={paused}
              intensity={speed}
            />
            <CircuitWire
              d="M 560,262 L 560,316 L 110,316 L 110,228"
              polarity="ground"
              active={flowing}
              flowMode={flowMode}
              paused={paused}
              intensity={speed}
            />

            {/* Battery representation (1 or 2 batteries) */}
            {input.mode === 'batteries-series' ? (
              <>
                <BatteryWidget x={110} y={145} label="Bat 1" voltage={`${input.supplyVoltage.toFixed(1)} V`} />
                <BatteryWidget x={110} y={240} label="Bat 2" voltage={`${input.supplyVoltage.toFixed(1)} V`} />
                <text x={148} y={200} className="fill-sky-700 dark:fill-sky-400 text-[11px] font-mono font-semibold">
                  Series = {state.effectiveSupplyV.toFixed(1)} V
                </text>
              </>
            ) : input.mode === 'batteries-parallel' ? (
              <>
                <CircuitWire d="M 110,110 L 175,110 L 175,155" polarity="positive" active={flowing} flowMode={flowMode} paused={paused} intensity={speed * 0.6} />
                <CircuitWire d="M 175,230 L 175,275 L 110,275" polarity="ground" active={flowing} flowMode={flowMode} paused={paused} intensity={speed * 0.6} />
                <BatteryWidget x={110} y={192} label="Bat 1" voltage={`${input.supplyVoltage.toFixed(1)} V`} />
                <BatteryWidget x={175} y={192} label="Bat 2" voltage={`${input.supplyVoltage.toFixed(1)} V`} labelSide="right" />
              </>
            ) : (
              <BatteryWidget x={110} y={192} label="Vs" voltage={`${input.supplyVoltage.toFixed(1)} V`} />
            )}

            {/* Interactive Switch */}
            <SwitchWidget
              x={228}
              y={72}
              closed={input.switchClosed}
              label="S1"
              onToggle={() => setInput((prev) => ({ ...prev, switchClosed: !prev.switchClosed }))}
            />

            {/* Resistor network */}
            {input.mode === 'resistors-series' && (
              <>
                <ResistorWidget x={340} y={72} label="R1" valueText={`${input.r1} Ω`} labelOffsetY={-24} />
                <ResistorWidget x={450} y={72} label="R2" valueText={`${input.r2} Ω`} labelOffsetY={-24} />
              </>
            )}
            {input.mode === 'resistors-parallel' && (
              <>
                <CircuitWire d="M 310,72 L 310,136 L 460,136 L 460,72" polarity="positive" active={flowing} flowMode={flowMode} paused={paused} intensity={speed * 0.7} />
                <ResistorWidget x={385} y={72} label="R1" valueText={`${input.r1} Ω`} labelOffsetY={-24} />
                <ResistorWidget x={385} y={136} label="R2" valueText={`${input.r2} Ω`} labelOffsetY={24} />
              </>
            )}
            {input.mode !== 'resistors-series' && input.mode !== 'resistors-parallel' && input.mode !== 'leds-parallel' && (
              <ResistorWidget x={390} y={72} label="R1" valueText={`${input.r1} Ω`} labelOffsetY={-24} />
            )}

            {/* LED load section */}
            {input.mode === 'leds-series' ? (
              <>
                <CircuitWire d="M 560,118 L 560,262" polarity="signal" active={flowing} flowMode={flowMode} paused={paused} intensity={speed} />
                <LedWidget x={560} y={154} rotation={90} on={state.led1On} brightness={state.led1Brightness} burst={state.led1Burst} color="emerald" label="LED 1" valueText={`${state.led1DropV.toFixed(1)} V`} labelOffsetX={-58} labelOffsetY={-4} />
                <LedWidget x={560} y={232} rotation={90} on={state.led2On} brightness={state.led2Brightness} burst={state.led2Burst} color="emerald" label="LED 2" valueText={`${state.led2DropV.toFixed(1)} V`} labelOffsetX={-58} labelOffsetY={-4} />
              </>
            ) : input.mode === 'leds-parallel' ? (
              <>
                {/* Branch 1 */}
                <CircuitWire d="M 410,72 L 410,316" polarity="signal" active={input.switchClosed && state.led1On && !state.led1Burst} flowMode={flowMode} paused={paused} intensity={state.branch1CurrentMa / 15} />
                <ResistorWidget x={410} y={135} rotation={90} label="R1" valueText={`${input.r1} Ω`} labelOffsetX={-44} labelOffsetY={-4} />
                <LedWidget x={410} y={235} rotation={90} on={state.led1On} brightness={state.led1Brightness} burst={state.led1Burst} color="emerald" label="LED 1" valueText={`${state.branch1CurrentMa.toFixed(1)} mA`} labelOffsetY={42} />
                {/* Branch 2 */}
                <CircuitWire d="M 560,118 L 560,262" polarity="signal" active={input.switchClosed && state.led2On && !state.led2Burst} flowMode={flowMode} paused={paused} intensity={state.branch2CurrentMa / 15} />
                <ResistorWidget x={560} y={135} rotation={90} label="R2" valueText={`${input.r2} Ω`} labelOffsetX={-44} labelOffsetY={-4} />
                <LedWidget x={560} y={235} rotation={90} on={state.led2On} brightness={state.led2Brightness} burst={state.led2Burst} color="sky" label="LED 2" valueText={`${state.branch2CurrentMa.toFixed(1)} mA`} labelOffsetY={42} />
              </>
            ) : (
              <>
                <CircuitWire d="M 560,118 L 560,262" polarity="signal" active={flowing} flowMode={flowMode} paused={paused} intensity={speed} />
                <LedWidget x={560} y={190} rotation={90} on={state.led1On} brightness={state.led1Brightness} burst={state.led1Burst} color="emerald" label="LED" valueText={`${state.totalCurrentMa.toFixed(1)} mA`} labelOffsetX={-58} labelOffsetY={-4} />
              </>
            )}

            <GroundWidget x={335} y={326} label="0 V GND" />
          </CircuitCanvas>

          <MeasurementGrid readings={state.measurements} />
        </div>

        <div className="xl:col-span-4 space-y-4">
          <ComponentControlPanel title="Circuit Parameters">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Main Power Switch</span>
              <button
                type="button"
                onClick={() => setInput((p) => ({ ...p, switchClosed: !p.switchClosed }))}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  input.switchClosed
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {input.switchClosed ? 'Switch CLOSED (ON)' : 'Switch OPEN (OFF)'}
              </button>
            </div>

            <SliderControl
              id="led-vs"
              label={input.mode.startsWith('batteries') ? 'Per-Battery Voltage' : 'Supply Voltage (Vs)'}
              value={input.supplyVoltage}
              min={1.5}
              max={12}
              step={0.5}
              unit="V"
              onChange={(v) => setInput((p) => ({ ...p, supplyVoltage: v }))}
            />

            <SliderControl
              id="led-r1"
              label="Resistor R1"
              value={input.r1}
              min={47}
              max={2200}
              step={10}
              unit="Ω"
              onChange={(v) => setInput((p) => ({ ...p, r1: v }))}
              helperText={`Suggested ≥ ${state.recommendedResistorOhm} Ω`}
            />

            {showSecondResistor && (
              <SliderControl
                id="led-r2"
                label="Resistor R2"
                value={input.r2}
                min={47}
                max={2200}
                step={10}
                unit="Ω"
                onChange={(v) => setInput((p) => ({ ...p, r2: v }))}
              />
            )}

            <SliderControl
              id="led-vf"
              label="LED Forward Voltage (Vf)"
              value={input.ledVf}
              min={1.8}
              max={3.3}
              step={0.1}
              unit="V"
              onChange={(v) => setInput((p) => ({ ...p, ledVf: v }))}
              helperText="Red ~2.0V · Blue ~3.0V · Bursts > 35 mA"
            />

            {anyBurst && (
              <button
                type="button"
                onClick={() =>
                  setInput((p) => ({
                    ...p,
                    r1: Math.max(330, state.recommendedResistorOhm),
                    r2: Math.max(330, state.recommendedResistorOhm),
                  }))
                }
                className="w-full py-2.5 px-3 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors cursor-pointer"
              >
                Replace Burst LED (Set Safe R = {Math.max(330, state.recommendedResistorOhm)} Ω)
              </button>
            )}
          </ComponentControlPanel>

          {/* Live Calculation Readout */}
          <div className="rounded-2xl glass-panel p-4 space-y-2.5">
            <h4 className="text-xs font-bold text-slate-950 dark:text-white">Live Ohm’s Law Check</h4>
            <div className="rounded-xl glass-subpanel p-3 font-mono text-xs space-y-1 text-slate-700 dark:text-slate-300">
              <div>V_eff = {state.effectiveSupplyV.toFixed(1)} V</div>
              <div>R_eq = {state.equivalentResistanceOhm.toFixed(0)} Ω</div>
              <div>
                I = ({state.effectiveSupplyV.toFixed(1)} − {(input.mode === 'leds-series' ? input.ledVf * 2 : input.ledVf).toFixed(1)}) / {state.equivalentResistanceOhm.toFixed(0)} ={' '}
                <span className="font-bold text-cyan-700 dark:text-cyan-300">
                  {state.totalCurrentMa.toFixed(1)} mA
                </span>
              </div>
              <div>Power = {state.powerMw.toFixed(1)} mW</div>
            </div>
          </div>

          {/* Live 4-Band Resistor Color Code Readout */}
          <div className="rounded-2xl glass-panel p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-950 dark:text-white">
                Resistor Color Code (4-Band)
              </h4>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">±5%</span>
            </div>
            {[
              { name: 'R1', ohms: input.r1 },
              ...(showSecondResistor ? [{ name: 'R2', ohms: input.r2 }] : []),
            ].map((res) => {
              const code = getResistorColorCode(res.ohms);
              return (
                <div key={res.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                      {res.name} · {res.ohms} Ω
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {code.bands.slice(0, 3).map((b) => b.name).join(' · ')} · Gold
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {code.bands.map((band, idx) => (
                      <div
                        key={`${res.name}-${idx}`}
                        className="flex-1 h-2.5 rounded-xs"
                        style={{
                          backgroundColor: band.hex,
                          border: band.borderHex ? `1px solid ${band.borderHex}` : undefined,
                        }}
                        title={band.name}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. Wheatstone Bridge Simulator View
 * ========================================================================== */
const WheatstoneSim: React.FC = () => {
  const [input, setInput] = useState<WheatstoneInput>(wheatstoneSimulator.defaultInput);
  const [flowMode, setFlowMode] = useState<CurrentFlowMode>('both');
  const [paused, setPaused] = useState(false);

  const state = useMemo(() => wheatstoneSimulator.evaluate(input), [input]);

  usePublishSimulationContext({
    component_values: {
      supply_voltage_v: input.supplyVoltage,
      r1_ohm: input.r1,
      r2_ohm: input.r2,
      r3_ohm: input.r3,
      r4_ohm: input.r4,
    },
    simulation_state: {
      switch: input.switchClosed ? 'ON' : 'OFF',
      is_balanced: state.isBalanced,
      led_a_to_b_on: state.ledAtoBOn,
      led_b_to_a_on: state.ledBtoAOn,
      below_led_threshold: state.isBelowLedThreshold,
      status: state.status.label,
    },
    simulation_results: {
      node_a_voltage_v: state.nodeAVoltage,
      node_b_voltage_v: state.nodeBVoltage,
      bridge_diff_v: state.bridgeDiffV,
      bridge_current_ma: state.bridgeCurrentMa,
      ratio_left_r1_r2: state.ratioLeft,
      ratio_right_r3_r4: state.ratioRight,
      expected_r4_for_balance_ohm: state.expectedR4ForBalance,
      ...measurementsToRecord(state.measurements),
    },
  });

  const bridgeActive = input.switchClosed && (state.ledAtoBOn || state.ledBtoAOn);
  const reverseBridge = state.ledBtoAOn;

  return (
    <div className="space-y-5">
      <StatusBanner status={state.status} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          <CircuitCanvas
            title="Wheatstone Bridge with Opposite-Polarity Indicator LEDs"
            flowMode={flowMode}
            onFlowModeChange={setFlowMode}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onReset={() => setInput(wheatstoneSimulator.defaultInput)}
          >
            {/* Supply rails */}
            <CircuitWire d="M 95,155 L 95,46 L 370,46" polarity="positive" active={input.switchClosed} flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 370,334 L 95,334 L 95,225" polarity="ground" active={input.switchClosed} flowMode={flowMode} paused={paused} />

            {/* Diamond arms: Top -> A, A -> Bottom, Top -> B, B -> Bottom */}
            <CircuitWire d="M 370,46 L 230,190" polarity="positive" active={input.switchClosed} flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 230,190 L 370,334" polarity="ground" active={input.switchClosed} flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 370,46 L 510,190" polarity="positive" active={input.switchClosed} flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 510,190 L 370,334" polarity="ground" active={input.switchClosed} flowMode={flowMode} paused={paused} />

            {/* Center detector branch (Anti-parallel LEDs) */}
            <CircuitWire
              d="M 230,190 L 295,190 L 295,164 L 445,164 L 445,190 L 510,190"
              polarity="signal"
              active={bridgeActive && state.ledAtoBOn}
              flowMode={flowMode}
              paused={paused}
              reverseDirection={false}
            />
            <CircuitWire
              d="M 230,190 L 295,190 L 295,216 L 445,216 L 445,190 L 510,190"
              polarity="signal"
              active={bridgeActive && state.ledBtoAOn}
              flowMode={flowMode}
              paused={paused}
              reverseDirection={reverseBridge}
            />

            {/* Supply & Switch */}
            <BatteryWidget x={95} y={190} label="Vs" voltage={`${input.supplyVoltage.toFixed(1)} V`} />
            <SwitchWidget
              x={195}
              y={46}
              closed={input.switchClosed}
              label="S1"
              onToggle={() => setInput((p) => ({ ...p, switchClosed: !p.switchClosed }))}
            />

            {/* Four bridge resistors */}
            <ResistorWidget x={300} y={118} rotation={-45} label="R1" valueText={`${input.r1} Ω`} labelOffsetX={-44} labelOffsetY={-16} />
            <ResistorWidget x={300} y={262} rotation={45} label="R2" valueText={`${input.r2} Ω`} labelOffsetX={-44} labelOffsetY={18} />
            <ResistorWidget x={440} y={118} rotation={45} label="R3" valueText={`${input.r3} Ω`} labelOffsetX={44} labelOffsetY={-16} />
            <ResistorWidget x={440} y={262} rotation={-45} label="R4" valueText={`${input.r4} Ω`} labelOffsetX={44} labelOffsetY={18} />

            {/* Anti-parallel LEDs in the center */}
            <LedWidget x={370} y={164} rotation={0} on={state.ledAtoBOn} brightness={state.ledAtoBBrightness} color="emerald" label="LED A→B" labelOffsetY={-26} />
            <LedWidget x={370} y={216} rotation={180} on={state.ledBtoAOn} brightness={state.ledBtoABrightness} color="amber" label="LED B→A" labelOffsetY={32} />

            {/* Node markers A & B */}
            <circle cx={230} cy={190} r="5.5" className="fill-sky-600" />
            <text x={214} y={185} textAnchor="end" className="fill-slate-900 dark:fill-slate-100 text-[11px] font-bold">
              Node A
            </text>
            <text x={214} y={199} textAnchor="end" className="fill-sky-700 dark:fill-sky-400 text-[10.5px] font-mono">
              {state.nodeAVoltage.toFixed(2)} V
            </text>

            <circle cx={510} cy={190} r="5.5" className="fill-sky-600" />
            <text x={526} y={185} className="fill-slate-900 dark:fill-slate-100 text-[11px] font-bold">
              Node B
            </text>
            <text x={526} y={199} className="fill-sky-700 dark:fill-sky-400 text-[10.5px] font-mono">
              {state.nodeBVoltage.toFixed(2)} V
            </text>

            <GroundWidget x={370} y={346} />

            {/* Inline Schematic Indicator when unbalanced yet below LED Vf */}
            {state.isBelowLedThreshold && (
              <g transform="translate(446, 16)" role="note" aria-label="Bridge unbalanced below LED forward voltage threshold">
                <rect
                  x="0"
                  y="0"
                  width="222"
                  height="42"
                  rx="7"
                  className="fill-amber-50/95 dark:fill-amber-950/90 stroke-amber-400/90 dark:stroke-amber-500/70"
                  strokeWidth="1.2"
                />
                <text x="11" y="17" className="fill-amber-900 dark:fill-amber-200 text-[10px] font-bold">
                  Unbalanced · Below LED Vf
                </text>
                <text x="11" y="32" className="fill-amber-800 dark:fill-amber-300/90 text-[9.5px] font-mono">
                  |V_AB| {Math.abs(state.bridgeDiffV).toFixed(2)}V &lt; Vf {state.ledThresholdV.toFixed(2)}V · OFF
                </text>
              </g>
            )}
          </CircuitCanvas>

          {/* Dedicated Sub-Threshold Diagnostic Callout directly beneath the bridge circuit */}
          {state.isBelowLedThreshold && (() => {
            const absDiff = Math.abs(state.bridgeDiffV);
            const pct = Math.min(100, Math.round((absDiff / state.ledThresholdV) * 100));
            const targetLed = state.pendingLedDirection === 'A_TO_B' ? 'LED A→B' : 'LED B→A';
            const handlePushPastThreshold = () => {
              setInput((prev) => {
                if (state.pendingLedDirection === 'B_TO_A') {
                  // Increase V_B relative to V_A: lower R3 or raise R1 / Vs
                  if (prev.r3 > 300) return { ...prev, r3: Math.max(100, prev.r3 - 300) };
                  if (prev.r1 < 1700) return { ...prev, r1: Math.min(2000, prev.r1 + 300) };
                  return { ...prev, supplyVoltage: Math.min(12, prev.supplyVoltage + 2) };
                }
                // Increase V_A relative to V_B: lower R1 or raise R3 / Vs
                if (prev.r1 > 300) return { ...prev, r1: Math.max(100, prev.r1 - 300) };
                if (prev.r3 < 1700) return { ...prev, r3: Math.min(2000, prev.r3 + 300) };
                return { ...prev, supplyVoltage: Math.min(12, prev.supplyVoltage + 2) };
              });
            };

            return (
              <div
                data-testid="wheatstone-threshold-callout"
                role="status"
                className="rounded-xl border border-amber-300/90 dark:border-amber-700/70 bg-amber-50/90 dark:bg-amber-950/35 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h4 className="text-xs sm:text-sm font-semibold text-amber-950 dark:text-amber-100">
                        Bridge Is Unbalanced — Why Are Both LEDs Still OFF?
                      </h4>
                      <p className="text-xs leading-relaxed text-amber-900/90 dark:text-amber-200/90">
                        Even though the Wheatstone bridge is unbalanced (Node A ={' '}
                        <span className="font-mono font-semibold">{state.nodeAVoltage.toFixed(2)} V</span>, Node B ={' '}
                        <span className="font-mono font-semibold">{state.nodeBVoltage.toFixed(2)} V</span>), both LEDs
                        remain OFF because the voltage difference{' '}
                        <span className="font-mono font-semibold">|V_AB| = {absDiff.toFixed(2)} V</span> is not high
                        enough to overcome the LED forward voltage threshold (
                        <span className="font-mono font-semibold">Vf = {state.ledThresholdV.toFixed(2)} V</span>).
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handlePushPastThreshold}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Push Past Vf ({targetLed})
                  </button>
                </div>

                {/* Live Threshold Progress Bar */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-[11px] font-mono text-amber-900 dark:text-amber-200">
                    <span>
                      Current |V_AB|: <strong>{absDiff.toFixed(2)} V</strong> ({pct}% of Vf)
                    </span>
                    <span>
                      Needs <strong>+{state.voltageShortfallV.toFixed(2)} V</strong> more to light {targetLed} (Vf ={' '}
                      {state.ledThresholdV.toFixed(2)} V)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-amber-200/80 dark:bg-amber-900/60 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-500 dark:bg-amber-400 transition-all duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })()}

          <MeasurementGrid readings={state.measurements} />
        </div>

        <div className="xl:col-span-4 space-y-4">
          <ComponentControlPanel title="Bridge Arm Resistors">
            <SliderControl id="wb-r1" label="Arm R1 (Top-Left)" value={input.r1} min={100} max={2000} step={50} unit="Ω" onChange={(v) => setInput((p) => ({ ...p, r1: v }))} />
            <SliderControl id="wb-r2" label="Arm R2 (Bottom-Left)" value={input.r2} min={100} max={2000} step={50} unit="Ω" onChange={(v) => setInput((p) => ({ ...p, r2: v }))} />
            <SliderControl id="wb-r3" label="Arm R3 (Top-Right)" value={input.r3} min={100} max={2000} step={50} unit="Ω" onChange={(v) => setInput((p) => ({ ...p, r3: v }))} />
            <SliderControl id="wb-r4" label="Arm R4 (Bottom-Right)" value={input.r4} min={100} max={2000} step={50} unit="Ω" onChange={(v) => setInput((p) => ({ ...p, r4: v }))} />
            <SliderControl id="wb-vs" label="Supply Voltage (Vs)" value={input.supplyVoltage} min={5} max={12} step={0.5} unit="V" onChange={(v) => setInput((p) => ({ ...p, supplyVoltage: v }))} />

            <button
              type="button"
              onClick={() =>
                setInput((p) => ({
                  ...p,
                  r4: Math.min(2000, Math.max(100, Math.round((p.r2 * p.r3) / p.r1 / 50) * 50)),
                }))
              }
              className="w-full py-2 px-3 rounded-xl glass-subpanel text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-white/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              Auto-Balance Bridge (Set R4 = {Math.round(state.expectedR4ForBalance)} Ω)
            </button>
          </ComponentControlPanel>

          <div className="rounded-2xl glass-panel p-4 space-y-2">
            <h4 className="text-xs font-bold text-slate-950 dark:text-white">Balance Ratio Check</h4>
            <div className="font-mono text-xs space-y-1 text-slate-700 dark:text-slate-300">
              <div>R1 / R2 = {state.ratioLeft.toFixed(2)}</div>
              <div>R3 / R4 = {state.ratioRight.toFixed(2)}</div>
              <div className="pt-1 font-bold text-cyan-700 dark:text-cyan-300">
                Required R4 for Null: {state.expectedR4ForBalance.toFixed(0)} Ω
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3A. Clipper Circuits Simulator View (Series, Shunt, +ve/-ve Bias & Dual)
 * ========================================================================== */
const CLIPPER_MODE_OPTIONS: Array<{ id: ClipperMode; label: string }> = [
  { id: 'series-pos', label: 'Series Positive' },
  { id: 'series-neg', label: 'Series Negative' },
  { id: 'shunt-pos', label: 'Shunt Positive' },
  { id: 'shunt-neg', label: 'Shunt Negative' },
  { id: 'shunt-pos-bias-pos', label: 'Shunt + (+ve Bias)' },
  { id: 'shunt-pos-bias-neg', label: 'Shunt + (−ve Bias)' },
  { id: 'shunt-neg-bias-pos', label: 'Shunt − (+ve Bias)' },
  { id: 'shunt-neg-bias-neg', label: 'Shunt − (−ve Bias)' },
  { id: 'dual-clipper', label: 'Dual Clipper' },
];

/** Compact DC Bias Cell for shunt clipper/clamper legs (shows +ve vs −ve polarity clearly) */
const ShuntBiasBattery: React.FC<{
  x: number;
  y: number;
  polarity: 'pos' | 'neg';
  voltageText: string;
  label?: string;
}> = ({ x, y, polarity, voltageText, label = 'V_bias' }) => {
  const isPosUp = polarity === 'pos';
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x="-16" y="-14" width="32" height="28" className="fill-slate-100 dark:fill-[#071022]" />
      {/* Top terminal plate */}
      <line
        x1={isPosUp ? -14 : -8}
        y1="-5"
        x2={isPosUp ? 14 : 8}
        y2="-5"
        stroke={isPosUp ? '#ef4444' : '#64748b'}
        strokeWidth={isPosUp ? 3 : 2.6}
        strokeLinecap="round"
      />
      {/* Bottom terminal plate */}
      <line
        x1={isPosUp ? -8 : -14}
        y1="5"
        x2={isPosUp ? 8 : 14}
        y2="5"
        stroke={isPosUp ? '#64748b' : '#ef4444'}
        strokeWidth={isPosUp ? 2.6 : 3}
        strokeLinecap="round"
      />
      <text x="-20" y="-3" textAnchor="end" className="fill-slate-700 dark:fill-slate-200 text-[10px] font-mono font-bold">
        {isPosUp ? '+' : '−'}
      </text>
      <text x="-20" y="9" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono font-bold">
        {isPosUp ? '−' : '+'}
      </text>
      <text x="20" y="-1" className="fill-slate-700 dark:fill-slate-200 text-[9.5px] font-mono font-semibold">
        {label}
      </text>
      <text x="20" y="10" className="fill-amber-600 dark:fill-amber-400 text-[9.5px] font-mono font-bold">
        {voltageText}
      </text>
    </g>
  );
};

const ClipperSim: React.FC = () => {
  const [input, setInput] = useState<ClipperInput>(clipperSimulator.defaultInput);
  const [flowMode, setFlowMode] = useState<CurrentFlowMode>('both');
  const [paused, setPaused] = useState(false);

  const state = useMemo(() => clipperSimulator.evaluate(input), [input]);

  usePublishSimulationContext({
    component_values: {
      peak_input_v: input.peakInputV,
      bias_voltage_v: input.biasVoltage,
      negative_bias_voltage_v: input.biasVoltageNeg,
      diode_drop_v: input.diodeDropV,
    },
    simulation_state: {
      clipper_mode: input.mode,
      status: state.status.label,
    },
    simulation_results: {
      vout_max_v: state.vOutMax,
      vout_min_v: state.vOutMin,
      clip_upper_v: state.clipUpperV,
      clip_lower_v: state.clipLowerV,
      ...measurementsToRecord(state.measurements),
    },
  });

  const isSeries = input.mode === 'series-pos' || input.mode === 'series-neg';
  const isDual = input.mode === 'dual-clipper';
  const hasBias = input.mode.includes('bias') || isDual;
  const isPosBias = input.mode.endsWith('bias-pos');
  const isShuntPositiveDiode =
    input.mode === 'shunt-pos' ||
    input.mode === 'shunt-pos-bias-pos' ||
    input.mode === 'shunt-pos-bias-neg';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl glass-panel">
        {CLIPPER_MODE_OPTIONS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setInput((prev) => ({ ...prev, mode: m.id }))}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              input.mode === m.id
                ? 'bg-cyan-500/20 dark:bg-cyan-400/20 text-cyan-900 dark:text-cyan-200 border border-cyan-500/35'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white border border-transparent'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <StatusBanner status={state.status} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          <CircuitCanvas
            title={CLIPPER_MODE_OPTIONS.find((m) => m.id === input.mode)?.label ?? 'Clipper Circuit'}
            viewBox="0 0 680 310"
            flowMode={flowMode}
            onFlowModeChange={setFlowMode}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onReset={() => setInput(clipperSimulator.defaultInput)}
            hasAcPath
          >
            {/* Main AC loop */}
            <CircuitWire d="M 100,120 L 100,72 L 560,72" polarity="positive" active isAc flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 560,72 L 560,242 L 100,242 L 100,188" polarity="ground" active isAc flowMode={flowMode} paused={paused} />

            {/* Shunt diode leg(s) */}
            {!isSeries && !isDual && (
              <CircuitWire d="M 380,72 L 380,242" polarity="signal" active isAc flowMode={flowMode} paused={paused} />
            )}
            {isDual && (
              <>
                <CircuitWire d="M 340,72 L 340,242" polarity="signal" active isAc flowMode={flowMode} paused={paused} />
                <CircuitWire d="M 450,72 L 450,242" polarity="signal" active isAc flowMode={flowMode} paused={paused} />
              </>
            )}

            <VoltageSourceWidget x={100} y={154} label="V_in (AC)" voltage={`±${input.peakInputV} Vp`} />

            {/* Series element along top rail */}
            {isSeries ? (
              <DiodeWidget
                x={250}
                y={72}
                rotation={input.mode === 'series-pos' ? 180 : 0}
                active
                label={input.mode === 'series-pos' ? 'D1 (Blocks +)' : 'D1 (Blocks −)'}
                valueText="0.7 V"
              />
            ) : (
              <ResistorWidget x={225} y={72} label="R1" valueText="10 kΩ" />
            )}

            {/* Single Shunt Clipper Branch */}
            {!isSeries && !isDual && (
              <>
                <DiodeWidget
                  x={380}
                  y={hasBias ? 124 : 156}
                  rotation={isShuntPositiveDiode ? 90 : -90}
                  active
                  label="D1"
                  labelOffsetX={-34}
                  labelOffsetY={-4}
                />
                {hasBias && (
                  <ShuntBiasBattery
                    x={380}
                    y={196}
                    polarity={isPosBias ? 'pos' : 'neg'}
                    voltageText={`${isPosBias ? '+' : '−'}${input.biasVoltage.toFixed(1)} V`}
                  />
                )}
              </>
            )}

            {/* Dual Biased Clipper Branches */}
            {isDual && (
              <>
                <DiodeWidget x={340} y={124} rotation={90} active label="D1" labelOffsetX={-30} labelOffsetY={-4} />
                <ShuntBiasBattery x={340} y={196} polarity="pos" voltageText={`+${input.biasVoltage.toFixed(1)} V`} label="V_b1" />
                <DiodeWidget x={450} y={124} rotation={-90} active label="D2" labelOffsetX={-30} labelOffsetY={-4} />
                <ShuntBiasBattery x={450} y={196} polarity="neg" voltageText={`−${input.biasVoltageNeg.toFixed(1)} V`} label="V_b2" />
              </>
            )}

            <ResistorWidget x={560} y={156} rotation={90} label="R_load" valueText="10 kΩ" labelOffsetX={46} labelOffsetY={-4} />
            <circle cx={560} cy={72} r="4.5" className="fill-amber-500" />
            <text x={576} y={76} className="fill-amber-600 dark:fill-amber-400 text-[11px] font-mono font-bold">
              V_out
            </text>
            <GroundWidget x={310} y={252} label="GND" />
          </CircuitCanvas>

          <WaveformPanel
            title="Live Dual-Channel Oscilloscope (AC Input vs. Clipped Output)"
            points={state.waveforms}
            inputLabel="V_in (AC Sine)"
            outputLabel="V_out (Clipped)"
          />

          <MeasurementGrid readings={state.measurements} />
        </div>

        <div className="xl:col-span-4 space-y-4">
          <ComponentControlPanel title="Clipper Controls">
            <SliderControl
              id="clip-vp"
              label="AC Input Peak (Vp)"
              value={input.peakInputV}
              min={3}
              max={12}
              step={0.5}
              unit="V"
              onChange={(v) => setInput((p) => ({ ...p, peakInputV: v }))}
            />
            {hasBias && (
              <SliderControl
                id="clip-vb1"
                label={isDual ? 'Positive Bias (+V_b1)' : isPosBias ? '+ve Bias Voltage (+V_bias)' : '−ve Bias Magnitude (|−V_bias|)'}
                value={input.biasVoltage}
                min={0.5}
                max={6}
                step={0.5}
                unit="V"
                onChange={(v) => setInput((p) => ({ ...p, biasVoltage: v }))}
              />
            )}
            {isDual && (
              <SliderControl
                id="clip-vb2"
                label="Negative Bias (|−V_b2|)"
                value={input.biasVoltageNeg}
                min={0.5}
                max={6}
                step={0.5}
                unit="V"
                onChange={(v) => setInput((p) => ({ ...p, biasVoltageNeg: v }))}
              />
            )}
          </ComponentControlPanel>

          <div className="rounded-2xl glass-panel p-4 space-y-2">
            <h4 className="text-xs font-bold text-slate-950 dark:text-white">Active Clipping Threshold</h4>
            <div className="rounded-xl glass-subpanel p-3 font-mono text-xs space-y-1 text-slate-700 dark:text-slate-300">
              {state.clipUpperV !== undefined && (
                <div>
                  Upper Limit: <strong className="text-amber-600 dark:text-amber-400">{state.clipUpperV >= 0 ? '+' : ''}{state.clipUpperV.toFixed(2)} V</strong>
                </div>
              )}
              {state.clipLowerV !== undefined && (
                <div>
                  Lower Limit: <strong className="text-cyan-700 dark:text-cyan-300">{state.clipLowerV >= 0 ? '+' : ''}{state.clipLowerV.toFixed(2)} V</strong>
                </div>
              )}
              <div>Silicon Drop (Vf): 0.70 V</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3B. Clamper Circuits Simulator View (Shunt +/-, +ve Bias & -ve Bias)
 * ========================================================================== */
const CLAMPER_MODE_OPTIONS: Array<{ id: ClamperMode; label: string }> = [
  { id: 'shunt-pos', label: 'Shunt Positive Clamper' },
  { id: 'shunt-neg', label: 'Shunt Negative Clamper' },
  { id: 'pos-bias-pos', label: '+ Clamper (+ve Bias)' },
  { id: 'pos-bias-neg', label: '+ Clamper (−ve Bias)' },
  { id: 'neg-bias-pos', label: '− Clamper (+ve Bias)' },
  { id: 'neg-bias-neg', label: '− Clamper (−ve Bias)' },
];

const ClamperSim: React.FC = () => {
  const [input, setInput] = useState<ClamperInput>(clamperSimulator.defaultInput);
  const [flowMode, setFlowMode] = useState<CurrentFlowMode>('both');
  const [paused, setPaused] = useState(false);

  const state = useMemo(() => clamperSimulator.evaluate(input), [input]);

  usePublishSimulationContext({
    component_values: {
      peak_input_v: input.peakInputV,
      bias_voltage_v: input.biasVoltage,
      diode_drop_v: input.diodeDropV,
    },
    simulation_state: {
      clamper_mode: input.mode,
      status: state.status.label,
    },
    simulation_results: {
      vout_max_v: state.vOutMax,
      vout_min_v: state.vOutMin,
      dc_shift_v: state.dcShiftV,
      capacitor_voltage_v: state.capacitorVoltageV,
      clamp_reference_v: state.clampReferenceV,
      ...measurementsToRecord(state.measurements),
    },
  });

  const isPositiveClamper = input.mode === 'shunt-pos' || input.mode.startsWith('pos-');
  const hasBias = input.mode.includes('bias');
  const isPosBias = input.mode.endsWith('bias-pos');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl glass-panel">
        {CLAMPER_MODE_OPTIONS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setInput((prev) => ({ ...prev, mode: m.id }))}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              input.mode === m.id
                ? 'bg-emerald-500/20 dark:bg-emerald-400/20 text-emerald-900 dark:text-emerald-200 border border-emerald-500/35'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white border border-transparent'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <StatusBanner status={state.status} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          <CircuitCanvas
            title={CLAMPER_MODE_OPTIONS.find((m) => m.id === input.mode)?.label ?? 'Clamper Circuit'}
            viewBox="0 0 680 310"
            flowMode={flowMode}
            onFlowModeChange={setFlowMode}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onReset={() => setInput(clamperSimulator.defaultInput)}
            hasAcPath
          >
            {/* Main AC-coupled clamper loop */}
            <CircuitWire d="M 100,120 L 100,72 L 555,72" polarity="positive" active isAc flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 555,72 L 555,242 L 100,242 L 100,188" polarity="ground" active isAc flowMode={flowMode} paused={paused} />
            {/* Shunt diode (+ optional bias) leg */}
            <CircuitWire d="M 380,72 L 380,242" polarity="signal" active isAc flowMode={flowMode} paused={paused} />

            <VoltageSourceWidget x={100} y={154} label="V_in (AC)" voltage={`±${input.peakInputV} Vp`} />
            <CapacitorWidget x={240} y={72} label="C1 (DC Shift)" valueText={`V_C=${state.capacitorVoltageV.toFixed(1)}V`} />

            {/* Diode points UP (-90) for Positive Clamper, DOWN (+90) for Negative Clamper */}
            <DiodeWidget
              x={380}
              y={hasBias ? 124 : 156}
              rotation={isPositiveClamper ? -90 : 90}
              active
              label="D1"
              labelOffsetX={-34}
              labelOffsetY={-4}
            />

            {hasBias && (
              <ShuntBiasBattery
                x={380}
                y={196}
                polarity={isPosBias ? 'pos' : 'neg'}
                voltageText={`${isPosBias ? '+' : '−'}${input.biasVoltage.toFixed(1)} V`}
              />
            )}

            <ResistorWidget x={555} y={156} rotation={90} label="R_load" valueText="100 kΩ" labelOffsetX={48} labelOffsetY={-4} />
            <circle cx={555} cy={72} r="4.5" className="fill-emerald-500" />
            <text x={570} y={76} className="fill-emerald-600 dark:fill-emerald-400 text-[11px] font-mono font-bold">
              V_out
            </text>
            <GroundWidget x={310} y={252} label="GND" />
          </CircuitCanvas>

          <WaveformPanel
            title="Live Dual-Channel Oscilloscope (AC Input vs. DC-Shifted Output)"
            points={state.waveforms}
            inputLabel="V_in (0 V Centered)"
            outputLabel="V_out (Clamped)"
          />

          <MeasurementGrid readings={state.measurements} />
        </div>

        <div className="xl:col-span-4 space-y-4">
          <ComponentControlPanel title="Clamper Controls">
            <SliderControl
              id="clamp-vp"
              label="AC Input Peak (Vp)"
              value={input.peakInputV}
              min={3}
              max={10}
              step={0.5}
              unit="V"
              onChange={(v) => setInput((p) => ({ ...p, peakInputV: v }))}
            />
            {hasBias && (
              <SliderControl
                id="clamp-vb"
                label={isPosBias ? '+ve Bias Voltage (+V_bias)' : '−ve Bias Magnitude (|−V_bias|)'}
                value={input.biasVoltage}
                min={0.5}
                max={5}
                step={0.5}
                unit="V"
                onChange={(v) => setInput((p) => ({ ...p, biasVoltage: v }))}
              />
            )}
          </ComponentControlPanel>

          <div className="rounded-2xl glass-panel p-4 space-y-2">
            <h4 className="text-xs font-bold text-slate-950 dark:text-white">DC Restoration Summary</h4>
            <div className="rounded-xl glass-subpanel p-3 font-mono text-xs space-y-1 text-slate-700 dark:text-slate-300">
              <div>
                Reference Level:{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {state.clampReferenceV >= 0 ? '+' : ''}{state.clampReferenceV.toFixed(2)} V
                </strong>
              </div>
              <div>
                Net DC Shift:{' '}
                <strong className="text-cyan-700 dark:text-cyan-300">
                  {state.dcShiftV >= 0 ? '+' : ''}{state.dcShiftV.toFixed(2)} V
                </strong>
              </div>
              <div>Peak-to-Peak Preserved: {(2 * input.peakInputV).toFixed(1)} Vpp</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. Voltage Multiplier Simulator View
 * ========================================================================== */
const MultiplierSim: React.FC = () => {
  const [input, setInput] = useState<MultiplierInput>(multiplierSimulator.defaultInput);
  const [flowMode, setFlowMode] = useState<CurrentFlowMode>('both');
  const [paused, setPaused] = useState(false);

  const state = useMemo(() => multiplierSimulator.evaluate(input), [input]);

  usePublishSimulationContext({
    component_values: {
      ac_peak_v: input.acPeakV,
      capacitance_uf: input.capacitanceUf,
      load_resistance_kohm: input.loadResistanceKOhm,
    },
    simulation_state: {
      multiplier_mode: input.mode,
      status: state.status.label,
    },
    simulation_results: {
      stage1_v: state.stage1V,
      output_dc_v: state.outputDcV,
      ripple_vpp: state.rippleVpp,
      multiplication_factor: state.multiplicationFactor,
      ...measurementsToRecord(state.measurements),
    },
  });

  const isTripler = input.mode === 'tripler';

  return (
    <div className="space-y-5">
      <div className="inline-flex items-center gap-1 p-1 rounded-2xl glass-panel">
        {(['doubler', 'tripler'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setInput((p) => ({ ...p, mode: m }))}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
              input.mode === m
                ? 'bg-cyan-500/20 dark:bg-cyan-400/20 text-cyan-900 dark:text-cyan-200 border border-cyan-500/35'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white border border-transparent'
            }`}
          >
            {m === 'doubler' ? 'Voltage Doubler (2×)' : 'Voltage Tripler (3×)'}
          </button>
        ))}
      </div>

      <StatusBanner status={state.status} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          <CircuitCanvas
            title={isTripler ? '3× Voltage Tripler Ladder' : '2× Voltage Doubler Ladder'}
            viewBox="0 0 680 300"
            flowMode={flowMode}
            onFlowModeChange={setFlowMode}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onReset={() => setInput(multiplierSimulator.defaultInput)}
            hasAcPath
          >
            {/* AC input to C1 */}
            <CircuitWire d="M 95,120 L 95,78 L 285,78" polarity="positive" active isAc flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 95,188 L 95,234 L 580,234" polarity="ground" active flowMode={flowMode} paused={paused} />
            {/* Stage 1 & 2 ladder */}
            <CircuitWire d="M 285,78 L 285,234" polarity="signal" active flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 285,78 L 435,78 L 435,234" polarity="positive" active flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 435,78 L 580,78 L 580,234" polarity="positive" active flowMode={flowMode} paused={paused} />
            {isTripler && (
              <CircuitWire d="M 520,78 L 520,234" polarity="signal" active flowMode={flowMode} paused={paused} />
            )}

            <VoltageSourceWidget x={95} y={154} label="AC In" voltage={`${input.acPeakV} Vp`} />
            <CapacitorWidget x={195} y={78} label="C1" valueText={`${input.capacitanceUf} µF`} />
            <DiodeWidget x={285} y={156} rotation={-90} active label="D1" labelOffsetX={-30} labelOffsetY={-4} />
            <DiodeWidget x={360} y={78} active label="D2" />
            <CapacitorWidget x={435} y={156} rotation={90} label="C2" valueText={`${input.capacitanceUf} µF`} labelOffsetX={-44} labelOffsetY={-4} />
            {isTripler && (
              <>
                <DiodeWidget x={478} y={78} active label="D3" />
                <CapacitorWidget x={520} y={156} rotation={90} label="C3" valueText={`${input.capacitanceUf} µF`} labelOffsetX={-38} labelOffsetY={-4} />
              </>
            )}
            <ResistorWidget x={580} y={156} rotation={90} label="R_load" valueText={`${input.loadResistanceKOhm} kΩ`} labelOffsetX={46} labelOffsetY={-4} />
            <text x={580} y={54} textAnchor="middle" className="fill-emerald-600 dark:fill-emerald-400 text-[12px] font-mono font-bold">
              V_out = {state.outputDcV.toFixed(1)} V DC
            </text>
            <GroundWidget x={340} y={244} />
          </CircuitCanvas>

          <WaveformPanel
            title="High-Accuracy Charge-Pump Oscilloscope (AC Crest Recharging & RC Decay)"
            points={state.waveforms}
            inputLabel="AC Input (Vin)"
            outputLabel={isTripler ? '3× DC Output (Vout)' : '2× DC Output (Vout)'}
            secondaryLabel={isTripler ? 'Stage 2 Bus (C2)' : 'Stage 1 Clamped (Node 1)'}
          />

          <MeasurementGrid readings={state.measurements} />
        </div>

        <div className="xl:col-span-4 space-y-4">
          <ComponentControlPanel title="Multiplier Parameters">
            <SliderControl id="vm-vp" label="AC Input Peak (Vp)" value={input.acPeakV} min={5} max={20} step={1} unit="V" onChange={(v) => setInput((p) => ({ ...p, acPeakV: v }))} />
            <SliderControl id="vm-c" label="Stage Capacitors (C)" value={input.capacitanceUf} min={10} max={470} step={10} unit="µF" onChange={(v) => setInput((p) => ({ ...p, capacitanceUf: v }))} />
            <SliderControl id="vm-rl" label="Load Resistance (RL)" value={input.loadResistanceKOhm} min={1} max={20} step={1} unit="kΩ" onChange={(v) => setInput((p) => ({ ...p, loadResistanceKOhm: v }))} />
          </ComponentControlPanel>

          <div className="rounded-2xl glass-panel p-4 space-y-2">
            <h4 className="text-xs font-bold text-slate-950 dark:text-white">Charge-Pump Physics</h4>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Watch how the output curve climbs cleanly along each positive AC crest while diodes conduct, then decays exponentially between peaks according to τ = R_L · C.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 5. Zener Diode Regulator Simulator View (with Live Line Regulation Graph)
 * ========================================================================== */
const ZenerSim: React.FC = () => {
  const [input, setInput] = useState<ZenerInput>(zenerSimulator.defaultInput);
  const [flowMode, setFlowMode] = useState<CurrentFlowMode>('both');
  const [paused, setPaused] = useState(false);

  const state = useMemo(() => zenerSimulator.evaluate(input), [input]);

  usePublishSimulationContext({
    component_values: {
      input_voltage_v: input.inputVoltage,
      series_resistor_ohm: input.seriesResistor,
      zener_voltage_v: input.zenerVoltage,
      load_resistance_ohm: input.loadResistor,
    },
    simulation_state: {
      is_regulating: state.isRegulating,
      is_overloaded: state.isOverloaded,
      zener_burst: state.zenerBurst,
      status: state.status.label,
    },
    simulation_results: {
      output_voltage_v: state.outputVoltage,
      source_current_ma: state.sourceCurrentMa,
      load_current_ma: state.loadCurrentMa,
      zener_current_ma: state.zenerCurrentMa,
      zener_power_mw: state.zenerPowerMw,
      knee_vin_v: state.kneeVin,
      max_safe_vin_v: state.maxSafeVin,
      ...measurementsToRecord(state.measurements),
    },
  });

  // Build SVG coordinates for Line Regulation Graph (Vin: 0..24V, Vout: 0..12V, Iz: 0..160mA)
  const graphW = 640;
  const graphH = 220;
  const padL = 52;
  const padR = 54;
  const padT = 20;
  const padB = 34;
  const plotW = graphW - padL - padR;
  const plotH = graphH - padT - padB;
  const maxVin = 24;
  const maxVout = 12;
  const maxIz = 160;

  const toX = (vin: number) => padL + (Math.min(maxVin, Math.max(0, vin)) / maxVin) * plotW;
  const toYv = (vout: number) => padT + (1 - Math.min(maxVout, Math.max(0, vout)) / maxVout) * plotH;
  const toYi = (iz: number) => padT + (1 - Math.min(maxIz, Math.max(0, iz)) / maxIz) * plotH;

  const voutPath = state.regulationCurve
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(pt.vin).toFixed(1)},${toYv(pt.vout).toFixed(1)}`)
    .join(' ');
  const izPath = state.regulationCurve
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(pt.vin).toFixed(1)},${toYi(pt.izMa).toFixed(1)}`)
    .join(' ');

  const kneeX = toX(state.kneeVin);
  const maxSafeX = toX(state.maxSafeVin);
  const curX = toX(input.inputVoltage);
  const curYv = toYv(state.outputVoltage);
  const curYi = toYi(state.zenerCurrentMa);

  return (
    <div className="space-y-5">
      <StatusBanner status={state.status} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          <CircuitCanvas
            title="Zener Diode Shunt Voltage Regulator"
            viewBox="0 0 680 320"
            flowMode={flowMode}
            onFlowModeChange={setFlowMode}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onReset={() => setInput(zenerSimulator.defaultInput)}
          >
            <CircuitWire d="M 110,126 L 110,76 L 545,76" polarity="positive" active={!state.zenerBurst} flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 380,76 L 380,250" polarity="signal" active={state.isRegulating && !state.zenerBurst} flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 545,76 L 545,250 L 110,250 L 110,194" polarity="ground" active={!state.zenerBurst} flowMode={flowMode} paused={paused} />

            <BatteryWidget x={110} y={160} label="V_in" voltage={`${input.inputVoltage.toFixed(1)} V`} />
            <ResistorWidget x={245} y={76} label="R_s" valueText={`${input.seriesResistor} Ω`} />
            <DiodeWidget
              x={380}
              y={162}
              rotation={-90}
              isZener
              active={state.isRegulating}
              burst={state.zenerBurst}
              label={`Zener (${input.zenerVoltage}V)`}
              valueText={`Iz=${state.zenerCurrentMa.toFixed(1)} mA`}
              labelOffsetX={-68}
              labelOffsetY={-4}
            />
            <ResistorWidget x={545} y={162} rotation={90} label="R_load" valueText={`${input.loadResistor} Ω`} labelOffsetX={56} labelOffsetY={-4} />
            <text x={545} y={54} textAnchor="middle" className={state.zenerBurst ? 'fill-red-600 dark:fill-red-400 text-[12px] font-mono font-bold' : 'fill-emerald-600 dark:fill-emerald-400 text-[12px] font-mono font-bold'}>
              V_out = {state.outputVoltage.toFixed(2)} V
            </text>
            <GroundWidget x={380} y={260} label="0 V GND" />
          </CircuitCanvas>

          {/* Live Zener Line Regulation Transfer Characteristic Graph */}
          <div className="rounded-2xl glass-panel p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                  Live Zener Regulation Graph (V_out &amp; I_Z vs. Input Voltage V_in)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  V_out rises linearly until V_in reaches the breakdown knee ({state.kneeVin.toFixed(1)} V), then clamps flat at {input.zenerVoltage.toFixed(1)} V while I_Z absorbs extra current.
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-mono">
                <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-semibold">
                  <span className="w-3 h-0.5 bg-emerald-500 inline-block" /> V_out (V)
                </span>
                <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-semibold">
                  <span className="w-3 h-0.5 bg-amber-500 inline-block" /> I_Z (mA)
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-300/60 dark:border-white/10 bg-white/80 dark:bg-[#050b18]/90 p-2 overflow-x-auto">
              <svg viewBox={`0 0 ${graphW} ${graphH}`} className="w-full h-auto min-w-[480px]" role="img" aria-label="Zener Line Regulation Graph">
                {/* Safe Regulation Region Shading */}
                {state.kneeVin < maxVin && (
                  <rect
                    x={kneeX}
                    y={padT}
                    width={Math.max(0, Math.min(toX(maxVin), maxSafeX) - kneeX)}
                    height={plotH}
                    className="fill-emerald-500/10 dark:fill-emerald-400/12"
                  />
                )}
                {/* Overload Region Shading */}
                {state.maxSafeVin < maxVin && (
                  <rect
                    x={Math.max(padL, maxSafeX)}
                    y={padT}
                    width={Math.max(0, toX(maxVin) - Math.max(padL, maxSafeX))}
                    height={plotH}
                    className="fill-rose-500/12 dark:fill-rose-500/15"
                  />
                )}

                {/* Horizontal Grid & Left V_out Ticks */}
                {[0, 3, 6, 9, 12].map((v) => {
                  const y = toYv(v);
                  return (
                    <g key={`v-${v}`}>
                      <line x1={padL} y1={y} x2={padL + plotW} y2={y} className="stroke-slate-200 dark:stroke-slate-800" strokeWidth="1" />
                      <text x={padL - 8} y={y + 3.5} textAnchor="end" className="fill-emerald-700 dark:fill-emerald-300 text-[9.5px] font-mono">
                        {v}V
                      </text>
                    </g>
                  );
                })}

                {/* Right I_Z Ticks */}
                {[0, 40, 80, 120, 160].map((ma) => {
                  const y = toYi(ma);
                  return (
                    <text key={`i-${ma}`} x={padL + plotW + 8} y={y + 3.5} className="fill-amber-600 dark:fill-amber-400 text-[9.5px] font-mono">
                      {ma}mA
                    </text>
                  );
                })}

                {/* Vertical Grid & Bottom V_in Ticks */}
                {[0, 4, 8, 12, 16, 20, 24].map((vin) => {
                  const x = toX(vin);
                  return (
                    <g key={`x-${vin}`}>
                      <line x1={x} y1={padT} x2={x} y2={padT + plotH} className="stroke-slate-200/80 dark:stroke-slate-800/80" strokeWidth="1" />
                      <text x={x} y={padT + plotH + 15} textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[9.5px] font-mono">
                        {vin}V
                      </text>
                    </g>
                  );
                })}

                {/* Axes Frame */}
                <rect x={padL} y={padT} width={plotW} height={plotH} fill="none" className="stroke-slate-400 dark:stroke-slate-600" strokeWidth="1.2" />

                {/* Breakdown Knee Marker */}
                {state.kneeVin <= maxVin && (
                  <>
                    <line x1={kneeX} y1={padT} x2={kneeX} y2={padT + plotH} className="stroke-cyan-500/80" strokeWidth="1.3" strokeDasharray="4 3" />
                    <text x={kneeX + 4} y={padT + 12} className="fill-cyan-700 dark:fill-cyan-300 text-[9px] font-mono font-bold">
                      Knee ({state.kneeVin.toFixed(1)}V)
                    </text>
                  </>
                )}

                {/* Zener Vz Reference Line */}
                <line x1={padL} y1={toYv(input.zenerVoltage)} x2={padL + plotW} y2={toYv(input.zenerVoltage)} className="stroke-emerald-500/40" strokeWidth="1.1" strokeDasharray="3 3" />

                {/* Curves */}
                <path d={izPath} fill="none" className="stroke-amber-500" strokeWidth="2" strokeDasharray="5 3" strokeLinecap="round" />
                <path d={voutPath} fill="none" className="stroke-emerald-500" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />

                {/* Current Operating Point Crosshair & Dots */}
                <line x1={curX} y1={padT} x2={curX} y2={padT + plotH} className="stroke-slate-500/60 dark:stroke-slate-300/50" strokeWidth="1.1" strokeDasharray="2 2" />
                <circle cx={curX} cy={curYi} r="4" className="fill-amber-500 stroke-white dark:stroke-slate-950" strokeWidth="1.5" />
                <circle
                  cx={curX}
                  cy={curYv}
                  r="5.5"
                  className={state.zenerBurst ? 'fill-rose-500 stroke-white dark:stroke-slate-950' : 'fill-emerald-500 stroke-white dark:stroke-slate-950'}
                  strokeWidth="2"
                />
                <text
                  x={curX + (input.inputVoltage > 18 ? -10 : 10)}
                  y={Math.max(padT + 14, curYv - 10)}
                  textAnchor={input.inputVoltage > 18 ? 'end' : 'start'}
                  className="fill-slate-900 dark:fill-white text-[10px] font-mono font-bold"
                >
                  ({input.inputVoltage.toFixed(1)}V, {state.outputVoltage.toFixed(2)}V)
                </text>

                {/* Bottom X-axis Title */}
                <text x={padL + plotW / 2} y={graphH - 5} textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[10px] font-mono font-semibold">
                  Unregulated Input Voltage V_in (V)
                </text>
              </svg>
            </div>
          </div>

          <MeasurementGrid readings={state.measurements} />
        </div>

        <div className="xl:col-span-4 space-y-4">
          <ComponentControlPanel title="Regulator Controls">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Zener Breakdown Voltage (Vz)</span>
              <div className="grid grid-cols-4 gap-1.5">
                {[3.3, 5.1, 6.8, 9.1].map((vz) => (
                  <button
                    key={vz}
                    type="button"
                    onClick={() => setInput((p) => ({ ...p, zenerVoltage: vz }))}
                    className={`py-1.5 rounded-lg text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                      input.zenerVoltage === vz
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {vz}V
                  </button>
                ))}
              </div>
            </div>

            <SliderControl id="zn-vin" label="Unregulated Input (Vin)" value={input.inputVoltage} min={3} max={24} step={0.5} unit="V" onChange={(v) => setInput((p) => ({ ...p, inputVoltage: v }))} helperText="Bursts Zener if Pz > 600 mW" />
            <SliderControl id="zn-rs" label="Series Resistor (Rs)" value={input.seriesResistor} min={68} max={1000} step={20} unit="Ω" onChange={(v) => setInput((p) => ({ ...p, seriesResistor: v }))} />
            <SliderControl id="zn-rl" label="Load Resistor (RL)" value={input.loadResistor} min={100} max={2000} step={50} unit="Ω" onChange={(v) => setInput((p) => ({ ...p, loadResistor: v }))} />

            {state.zenerBurst && (
              <button
                type="button"
                onClick={() => setInput(zenerSimulator.defaultInput)}
                className="w-full py-2.5 px-3 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors cursor-pointer"
              >
                Replace Burst Zener Diode (Safe Defaults)
              </button>
            )}
          </ComponentControlPanel>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 6. AC-to-DC Power Supply Simulator View (230V AC -> 5V DC)
 * ========================================================================== */
const PROBE_STAGES: Array<{ id: PowerSupplyStageProbe; label: string }> = [
  { id: 'transformer', label: '1. Transformer AC' },
  { id: 'rectifier', label: '2. Bridge Rectifier' },
  { id: 'filter', label: '3. Filter Capacitor' },
  { id: 'regulator', label: '4. Regulated DC' },
];

const PowerSupplySim: React.FC = () => {
  const [input, setInput] = useState<PowerSupplyInput>(powerSupplySimulator.defaultInput);
  const [flowMode, setFlowMode] = useState<CurrentFlowMode>('both');
  const [paused, setPaused] = useState(false);

  const state = useMemo(() => powerSupplySimulator.evaluate(input), [input]);

  usePublishSimulationContext({
    component_values: {
      mains_rms_v: input.mainsRmsV,
      transformer_secondary_nominal_v: input.transformerRatio,
      filter_capacitor_uf: input.filterCapacitorUf,
      regulator_ic: input.regulatorIc,
      load_resistor_ohm: input.loadResistorOhm,
    },
    simulation_state: {
      probe_stage: input.probeStage,
      is_regulating: state.isRegulating,
      ic_burst: state.icBurst,
      led_on: state.ledOn,
      status: state.status.label,
    },
    simulation_results: {
      secondary_rms_v: state.secondaryRmsV,
      secondary_peak_v: state.secondaryPeakV,
      rectified_peak_v: state.rectifiedPeakV,
      filtered_avg_v: state.filteredAvgV,
      ripple_vpp: state.rippleVpp,
      regulated_out_v: state.regulatedOutV,
      load_current_ma: state.loadCurrentMa,
      regulator_power_w: state.regulatorPowerW,
      ...measurementsToRecord(state.measurements),
    },
  });

  // Helper to draw a small oriented diode along a bridge diamond edge
  const BridgeDiode: React.FC<{ x: number; y: number; angleDeg: number }> = ({ x, y, angleDeg }) => (
    <g transform={`translate(${x}, ${y}) rotate(${angleDeg})`}>
      <polygon points="-6,-5 5,0 -6,5" className="fill-cyan-500/30 stroke-slate-800 dark:stroke-cyan-200" strokeWidth="1.6" />
      <line x1="5" y1="-5.5" x2="5" y2="5.5" className="stroke-slate-800 dark:stroke-cyan-200" strokeWidth="1.9" strokeLinecap="round" />
    </g>
  );

  return (
    <div className="space-y-5">
      <StatusBanner status={state.status} />

      {/* 5-Stage Voltage Pipeline Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {[
          { step: 'Stage 1', name: 'Mains AC', val: `${state.stageVoltages.mainsRms.toFixed(0)} Vrms` },
          { step: 'Stage 2', name: 'Transformer', val: `${state.stageVoltages.transformerRms.toFixed(1)} Vrms` },
          { step: 'Stage 3', name: 'Rectifier Peak', val: `${state.stageVoltages.rectifierPeak.toFixed(1)} Vpk` },
          { step: 'Stage 4', name: 'Filtered Bus', val: `${state.stageVoltages.filterAvg.toFixed(1)} V DC` },
          { step: 'Stage 5', name: `LM${input.regulatorIc} Out`, val: `${state.stageVoltages.regulatorDc.toFixed(2)} V DC` },
        ].map((st) => (
          <div
            key={st.step}
            className="rounded-xl glass-panel px-3 py-2"
          >
            <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
              {st.step} · {st.name}
            </div>
            <div className="text-sm font-mono font-bold text-slate-950 dark:text-cyan-200 mt-0.5 tabular-nums">
              {st.val}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          <CircuitCanvas
            title="5-Stage Linear Power Supply (230 V AC → Regulated DC)"
            viewBox="0 0 820 315"
            flowMode={flowMode}
            onFlowModeChange={setFlowMode}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onReset={() => setInput(powerSupplySimulator.defaultInput)}
            hasAcPath
          >
            {/* Stage 1: Mains AC Primary Loop */}
            <CircuitWire d="M 68,120 L 68,104 L 164,104" polarity="positive" active isAc flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 68,188 L 68,204 L 164,204" polarity="ground" active isAc flowMode={flowMode} paused={paused} />

            {/* Stage 2: Transformer Secondary connected DIRECTLY to Bridge Top (~) & Bottom (~) AC nodes */}
            <CircuitWire d="M 224,104 L 344,104" polarity="signal" active isAc flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 224,204 L 344,204" polarity="signal" active isAc flowMode={flowMode} paused={paused} />

            {/* Stage 3: Bridge (+) Right Node (394,154) -> Filtered Bus Rail (y=104) -> LM78xx IN (Pin 1) */}
            <CircuitWire d="M 394,154 L 418,154 L 418,104 L 548,104" polarity="positive" active flowMode={flowMode} paused={paused} />

            {/* Bridge (−) Left Node (294,154) -> hops over lower AC wire (y=204) cleanly -> Common GND Bus (y=252) */}
            <CircuitWire
              d="M 294,154 L 274,154 L 274,196 A 8,8 0 0,0 274,212 L 274,252 L 748,252"
              polarity="ground"
              active
              flowMode={flowMode}
              paused={paused}
            />

            {/* Stage 4: Reservoir Filter Capacitor C_filter across DC Bus (+) and GND (−) */}
            <CircuitWire d="M 472,104 L 472,252" polarity="signal" active flowMode={flowMode} paused={paused} />

            {/* Stage 5: LM78xx GND Pin (Pin 2) to Common GND Bus */}
            <CircuitWire d="M 584,130 L 584,252" polarity="ground" active flowMode={flowMode} paused={paused} />

            {/* Stage 5 Regulated Output: LM78xx OUT (Pin 3) -> Series R_load + Indicator LED -> Common GND Bus */}
            <CircuitWire
              d="M 620,104 L 748,104 L 748,252"
              polarity="high"
              active={state.ledOn}
              flowMode={flowMode}
              paused={paused}
            />

            {/* Junction Dots at clean T-connections */}
            <circle cx={472} cy={104} r="3.5" className="fill-red-500" />
            <circle cx={472} cy={252} r="3.5" className="fill-slate-600 dark:fill-slate-300" />
            <circle cx={584} cy={252} r="3.5" className="fill-slate-600 dark:fill-slate-300" />

            {/* Components */}
            <VoltageSourceWidget x={68} y={154} label="Mains AC" voltage="" />
            <text x={68} y={232} textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[10.5px] font-mono">
              {input.mainsRmsV} Vrms
            </text>

            <TransformerWidget x={194} y={154} ratioLabel={`230:${input.transformerRatio}V`} />

            {/* Properly Wired 4-Diode Full-Wave Bridge Rectifier Diamond centered at (344, 154) */}
            <g>
              {/* Diamond perimeter wires */}
              <polygon
                points="344,104 394,154 344,204 294,154"
                fill="none"
                className="stroke-slate-700 dark:stroke-slate-300"
                strokeWidth="2.2"
              />
              {/* 4 Oriented 1N4007 Diodes pointing from (−) Left toward (+) Right */}
              {/* Top-left (− to AC1): anode at Left, cathode at Top => angle -45° */}
              <BridgeDiode x={319} y={129} angleDeg={-45} />
              {/* Top-right (AC1 to +): anode at Top, cathode at Right => angle +45° */}
              <BridgeDiode x={369} y={129} angleDeg={45} />
              {/* Bottom-left (− to AC2): anode at Left, cathode at Bottom => angle +45° */}
              <BridgeDiode x={319} y={179} angleDeg={45} />
              {/* Bottom-right (AC2 to +): anode at Bottom, cathode at Right => angle -45° */}
              <BridgeDiode x={369} y={179} angleDeg={-45} />

              {/* Bridge Terminal Nodes */}
              <circle cx={344} cy={104} r="4" className="fill-sky-500" />
              <circle cx={344} cy={204} r="4" className="fill-sky-500" />
              <circle cx={394} cy={154} r="4" className="fill-red-500" />
              <circle cx={294} cy={154} r="4" className="fill-slate-600 dark:fill-slate-300" />

              {/* Terminal Symbols */}
              <text x={344} y={94} textAnchor="middle" className="fill-sky-600 dark:fill-sky-300 text-[10px] font-mono font-bold">~ AC</text>
              <text x={344} y={221} textAnchor="middle" className="fill-sky-600 dark:fill-sky-300 text-[10px] font-mono font-bold">~ AC</text>
              <text x={407} y={148} className="fill-red-600 dark:fill-red-400 text-[11px] font-mono font-bold">+</text>
              <text x={282} y={148} textAnchor="end" className="fill-slate-700 dark:fill-slate-300 text-[11px] font-mono font-bold">−</text>
              <text x={344} y={152} textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[8.5px] font-bold">Bridge</text>
              <text x={344} y={163} textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[8px] font-mono">4×1N4007</text>
            </g>

            <CapacitorWidget x={472} y={178} rotation={90} label="C_filter" valueText={`${input.filterCapacitorUf} µF`} labelOffsetX={46} labelOffsetY={-4} />

            {/* LM78xx Voltage Regulator IC (IN at x=548, GND at x=584, OUT at x=620) */}
            <RegulatorWidget x={584} y={104} ic={input.regulatorIc} active={state.isRegulating} burst={state.icBurst} />
            <text x={542} y={92} textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[8.5px] font-mono">IN</text>
            <text x={626} y={92} className="fill-emerald-600 dark:fill-emerald-400 text-[8.5px] font-mono font-bold">OUT</text>

            {/* Output Series Load Resistor + Regulated DC Indicator LED */}
            <ResistorWidget x={684} y={104} label="R_load" valueText={`${input.loadResistorOhm} Ω`} labelOffsetY={-22} />
            <LedWidget x={748} y={178} rotation={90} on={state.ledOn} color="emerald" label="DC Load" valueText={`${state.regulatedOutV.toFixed(2)} V`} labelOffsetX={-58} labelOffsetY={-4} />
            <GroundWidget x={584} y={264} label="0 V GND" />
          </CircuitCanvas>

          {/* Oscilloscope Stage Selector */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Oscilloscope Probe Point
              </span>
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl glass-panel">
                {PROBE_STAGES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setInput((p) => ({ ...p, probeStage: st.id }))}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                      input.probeStage === st.id
                        ? 'bg-cyan-500/20 dark:bg-cyan-400/20 text-cyan-900 dark:text-cyan-200 border border-cyan-500/35'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white border border-transparent'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            <WaveformPanel
              title={`Oscilloscope — Probing ${PROBE_STAGES.find((s) => s.id === input.probeStage)?.label}`}
              points={state.waveforms}
              inputLabel="Transformer Secondary AC"
              outputLabel="Selected Stage Probe"
              secondaryLabel={`LM${input.regulatorIc} Final Output`}
            />
          </div>

          <MeasurementGrid readings={state.measurements} />
        </div>

        <div className="xl:col-span-4 space-y-4">
          <ComponentControlPanel title="Power Supply Tuning">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Voltage Regulator IC</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['7805', '7809', '7812'] as RegulatorIC[]).map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setInput((p) => ({ ...p, regulatorIc: ic }))}
                    className={`py-1.5 rounded-lg text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                      input.regulatorIc === ic
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    LM{ic}
                  </button>
                ))}
              </div>
            </div>

            <SliderControl id="psu-mains" label="Virtual Mains AC (RMS)" value={input.mainsRmsV} min={180} max={250} step={5} unit="V" onChange={(v) => setInput((p) => ({ ...p, mainsRmsV: v }))} />
            <SliderControl id="psu-sec" label="Transformer Secondary Rating" value={input.transformerRatio} min={9} max={24} step={1} unit="V" onChange={(v) => setInput((p) => ({ ...p, transformerRatio: v }))} helperText="> 18 V AC or heavy load bursts LM78xx IC" />
            <SliderControl id="psu-cap" label="Filter Capacitor (C1)" value={input.filterCapacitorUf} min={100} max={2200} step={100} unit="µF" onChange={(v) => setInput((p) => ({ ...p, filterCapacitorUf: v }))} />
            <SliderControl id="psu-load" label="Load Resistance (RL)" value={input.loadResistorOhm} min={25} max={1000} step={25} unit="Ω" onChange={(v) => setInput((p) => ({ ...p, loadResistorOhm: v }))} />

            {state.icBurst && (
              <button
                type="button"
                onClick={() => setInput(powerSupplySimulator.defaultInput)}
                className="w-full py-2.5 px-3 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors cursor-pointer"
              >
                Replace Burst LM{input.regulatorIc} Regulator IC
              </button>
            )}
          </ComponentControlPanel>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 7. Passive Filters Simulator View (Low-Pass, High-Pass, Band-Pass, Band-Stop · RC/RL/RLC)
 * ========================================================================== */
const FILTER_TYPES: Array<{ id: PassiveFilterType; label: string }> = [
  { id: 'low-pass', label: 'Low-Pass (LPF)' },
  { id: 'high-pass', label: 'High-Pass (HPF)' },
  { id: 'band-pass', label: 'Band-Pass (BPF)' },
  { id: 'band-stop', label: 'Band-Stop (Notch)' },
];

const FILTER_NETWORKS: Array<{ id: PassiveFilterNetwork; label: string }> = [
  { id: 'RC', label: 'RC Network' },
  { id: 'RL', label: 'RL Network' },
  { id: 'RLC', label: 'RLC Resonant' },
];

const PassiveFiltersSim: React.FC = () => {
  const [input, setInput] = useState<PassiveFilterInput>(passiveFilterSimulator.defaultInput);
  const [flowMode, setFlowMode] = useState<CurrentFlowMode>('both');
  const [paused, setPaused] = useState(false);

  const state = useMemo(() => passiveFilterSimulator.evaluate(input), [input]);

  usePublishSimulationContext({
    component_values: {
      resistance_ohm: input.resistanceOhm,
      capacitance_nf: input.capacitanceNf,
      inductance_mh: input.inductanceMh,
      signal_frequency_hz: input.signalFreqHz,
      input_peak_v: input.inputPeakV,
    },
    simulation_state: {
      filter_type: input.filterType,
      network_topology: input.network,
      status: state.status.label,
    },
    simulation_results: {
      cutoff_or_center_hz: state.cutoffHz,
      bandwidth_hz: state.bandwidthHz,
      q_factor: state.qFactor,
      gain_magnitude: state.gainMag,
      gain_db: state.gainDb,
      phase_deg: state.phaseDeg,
      output_peak_v: state.outputPeakV,
      ...measurementsToRecord(state.measurements),
    },
  });

  const capLabel =
    input.capacitanceNf >= 1000
      ? `${(input.capacitanceNf / 1000).toFixed(2)} µF`
      : `${input.capacitanceNf} nF`;

  const freqLabel =
    input.signalFreqHz >= 1000
      ? `${(input.signalFreqHz / 1000).toFixed(2)} kHz`
      : `${input.signalFreqHz} Hz`;

  // Log slider helper for smooth sweeping across 20 Hz .. 100 kHz
  const logFreq = Math.log10(Math.max(20, input.signalFreqHz));
  const handleLogFreqChange = (val: number) => {
    const hz = Math.round(Math.pow(10, val));
    setInput((p) => ({ ...p, signalFreqHz: Math.max(20, Math.min(100000, hz)) }));
  };

  const isTwinT =
    (input.network === 'RC' || input.network === 'RL') && input.filterType === 'band-stop';
  const isTwoStageBpf =
    (input.network === 'RC' || input.network === 'RL') && input.filterType === 'band-pass';

  return (
    <div className="space-y-5">
      {/* Filter Type & Network Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl glass-panel">
          {FILTER_TYPES.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setInput((p) => ({ ...p, filterType: f.id }))}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                input.filterType === f.id
                  ? 'bg-cyan-500/20 dark:bg-cyan-400/20 text-cyan-900 dark:text-cyan-200 border border-cyan-500/35'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white border border-transparent'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-1 p-1.5 rounded-2xl glass-panel">
          {FILTER_NETWORKS.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setInput((p) => ({ ...p, network: n.id }))}
              className={`px-3 py-1.5 text-xs font-mono font-bold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                input.network === n.id
                  ? 'bg-emerald-500/20 dark:bg-emerald-400/20 text-emerald-900 dark:text-emerald-200 border border-emerald-500/35'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white border border-transparent'
              }`}
            >
              {n.label}
            </button>
          ))}
        </div>
      </div>

      <StatusBanner status={state.status} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          <CircuitCanvas
            title={`${input.network} ${FILTER_TYPES.find((f) => f.id === input.filterType)?.label}`}
            viewBox="0 0 680 305"
            flowMode={flowMode}
            onFlowModeChange={setFlowMode}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onReset={() => setInput(passiveFilterSimulator.defaultInput)}
            hasAcPath
          >
            {/* Common Ground Return Rail (OPEN at x=540 — never shorts V_out to GND!) */}
            <CircuitWire d="M 540,244 L 94,244 L 94,186" polarity="ground" active isAc flowMode={flowMode} paused={paused} />

            {/* Topology-Specific Signal Wiring */}
            {isTwinT ? (
              <>
                {/* Input splits cleanly into Upper T (y=64) and Lower T (y=156), rejoining at x=474 -> V_out */}
                <CircuitWire d="M 94,118 L 94,110 L 154,110" polarity="positive" active isAc flowMode={flowMode} paused={paused} />
                <CircuitWire d="M 154,110 L 154,64 L 474,64 L 474,110 L 540,110" polarity="positive" active isAc flowMode={flowMode} paused={paused} />
                <CircuitWire d="M 154,110 L 154,156 L 474,156 L 474,110" polarity="signal" active isAc flowMode={flowMode} paused={paused} />
                {/* Upper T Shunt Branch (x=286, hops over y=156 cleanly down to GND) */}
                <CircuitWire d="M 286,64 L 286,148 A 8,8 0 0,1 286,164 L 286,244" polarity="signal" active isAc flowMode={flowMode} paused={paused} />
                {/* Lower T Shunt Branch (x=342, down to GND) */}
                <CircuitWire d="M 342,156 L 342,244" polarity="signal" active isAc flowMode={flowMode} paused={paused} />
              </>
            ) : isTwoStageBpf ? (
              <>
                {/* Two-Stage Cascaded Band-Pass (Stage 1 HPF at x=280 -> Stage 2 LPF at x=456 -> open V_out at 540) */}
                <CircuitWire d="M 94,118 L 94,76 L 540,76" polarity="positive" active isAc flowMode={flowMode} paused={paused} />
                <CircuitWire d="M 280,76 L 280,244" polarity="signal" active isAc flowMode={flowMode} paused={paused} />
                <CircuitWire d="M 456,76 L 456,244" polarity="signal" active isAc flowMode={flowMode} paused={paused} />
              </>
            ) : (
              <>
                {/* Standard Single-Stage LPF / HPF / RLC Series-Shunt Filter (open V_out at x=540) */}
                <CircuitWire d="M 94,118 L 94,76 L 540,76" polarity="positive" active isAc flowMode={flowMode} paused={paused} />
                <CircuitWire d="M 426,76 L 426,244" polarity="signal" active isAc flowMode={flowMode} paused={paused} />
              </>
            )}

            <VoltageSourceWidget x={94} y={152} label="AC Vin" voltage={`${input.inputPeakV}V · ${freqLabel}`} />

            {/* ================= RC NETWORKS ================= */}
            {input.network === 'RC' && input.filterType === 'low-pass' && (
              <>
                <ResistorWidget x={260} y={76} label="R" valueText={`${input.resistanceOhm} Ω`} labelOffsetY={-24} />
                <CapacitorWidget x={426} y={160} rotation={90} label="C (Vout)" valueText={capLabel} labelOffsetX={-52} labelOffsetY={-4} />
              </>
            )}
            {input.network === 'RC' && input.filterType === 'high-pass' && (
              <>
                <CapacitorWidget x={260} y={76} label="C" valueText={capLabel} labelOffsetY={-24} />
                <ResistorWidget x={426} y={160} rotation={90} label="R (Vout)" valueText={`${input.resistanceOhm} Ω`} labelOffsetX={-52} labelOffsetY={-4} />
              </>
            )}
            {input.network === 'RC' && input.filterType === 'band-pass' && (
              <>
                {/* Stage 1: High-Pass (C1 series, R1 shunt) + Stage 2: Low-Pass (R2 series, C2 shunt) */}
                <CapacitorWidget x={196} y={76} label="C1 (HP)" valueText={capLabel} labelOffsetY={-24} />
                <ResistorWidget x={280} y={160} rotation={90} label="R1" valueText={`${input.resistanceOhm} Ω`} labelOffsetX={-44} labelOffsetY={-4} />
                <ResistorWidget x={368} y={76} label="R2 (LP)" valueText={`${input.resistanceOhm} Ω`} labelOffsetY={-24} />
                <CapacitorWidget x={456} y={160} rotation={90} label="C2" valueText={capLabel} labelOffsetX={-42} labelOffsetY={-4} />
              </>
            )}
            {input.network === 'RC' && input.filterType === 'band-stop' && (
              <>
                {/* Textbook Twin-T RC Notch Filter: Upper R-R + 2C shunt, Lower C-C + R/2 shunt */}
                <ResistorWidget x={218} y={64} label="R" valueText={`${input.resistanceOhm} Ω`} labelOffsetY={-22} />
                <ResistorWidget x={392} y={64} label="R" valueText={`${input.resistanceOhm} Ω`} labelOffsetY={-22} />
                <CapacitorWidget x={286} y={114} rotation={90} label="2C" valueText="" labelOffsetX={-24} labelOffsetY={-2} />
                <CapacitorWidget x={218} y={156} label="C" valueText={capLabel} labelOffsetY={-22} />
                <CapacitorWidget x={410} y={156} label="C" valueText={capLabel} labelOffsetY={-22} />
                <ResistorWidget x={342} y={202} rotation={90} label="R/2" valueText="" labelOffsetX={34} labelOffsetY={-2} />
                <text x={314} y={28} textAnchor="middle" className="fill-cyan-700 dark:fill-cyan-300 text-[10px] font-mono font-bold">
                  Twin-T RC Band-Stop (Notch) Network
                </text>
              </>
            )}

            {/* ================= RL NETWORKS ================= */}
            {input.network === 'RL' && input.filterType === 'low-pass' && (
              <>
                <InductorWidget x={260} y={76} label="L" valueText={`${input.inductanceMh} mH`} labelOffsetY={-26} />
                <ResistorWidget x={426} y={160} rotation={90} label="R (Vout)" valueText={`${input.resistanceOhm} Ω`} labelOffsetX={-52} labelOffsetY={-4} />
              </>
            )}
            {input.network === 'RL' && input.filterType === 'high-pass' && (
              <>
                <ResistorWidget x={260} y={76} label="R" valueText={`${input.resistanceOhm} Ω`} labelOffsetY={-24} />
                <InductorWidget x={426} y={160} rotation={90} label="L (Vout)" valueText={`${input.inductanceMh} mH`} labelOffsetX={-52} labelOffsetY={-4} />
              </>
            )}
            {input.network === 'RL' && input.filterType === 'band-pass' && (
              <>
                {/* Stage 1: RL High-Pass (R1 series, L1 shunt) + Stage 2: RL Low-Pass (L2 series, R2 shunt) */}
                <ResistorWidget x={196} y={76} label="R1 (HP)" valueText={`${input.resistanceOhm} Ω`} labelOffsetY={-24} />
                <InductorWidget x={280} y={160} rotation={90} label="L1" valueText={`${input.inductanceMh} mH`} labelOffsetX={-48} labelOffsetY={-4} />
                <InductorWidget x={368} y={76} label="L2 (LP)" valueText={`${input.inductanceMh} mH`} labelOffsetY={-26} />
                <ResistorWidget x={456} y={160} rotation={90} label="R2" valueText={`${input.resistanceOhm} Ω`} labelOffsetX={-44} labelOffsetY={-4} />
              </>
            )}
            {input.network === 'RL' && input.filterType === 'band-stop' && (
              <>
                {/* Twin-T RL Notch Filter: Upper R-R + L/2 shunt, Lower L-L + 2R shunt */}
                <ResistorWidget x={218} y={64} label="R" valueText={`${input.resistanceOhm} Ω`} labelOffsetY={-22} />
                <ResistorWidget x={392} y={64} label="R" valueText={`${input.resistanceOhm} Ω`} labelOffsetY={-22} />
                <InductorWidget x={286} y={114} rotation={90} label="L/2" valueText="" labelOffsetX={-28} labelOffsetY={-2} />
                <InductorWidget x={218} y={156} label="L" valueText={`${input.inductanceMh} mH`} labelOffsetY={-24} />
                <InductorWidget x={410} y={156} label="L" valueText={`${input.inductanceMh} mH`} labelOffsetY={-24} />
                <ResistorWidget x={342} y={202} rotation={90} label="2R" valueText="" labelOffsetX={34} labelOffsetY={-2} />
                <text x={314} y={28} textAnchor="middle" className="fill-cyan-700 dark:fill-cyan-300 text-[10px] font-mono font-bold">
                  Twin-T RL Band-Stop (Notch) Network
                </text>
              </>
            )}

            {/* ================= RLC RESONANT NETWORKS ================= */}
            {input.network === 'RLC' && input.filterType === 'low-pass' && (
              <>
                <ResistorWidget x={208} y={76} label="R" valueText={`${input.resistanceOhm} Ω`} labelOffsetY={-24} />
                <InductorWidget x={324} y={76} label="L" valueText={`${input.inductanceMh} mH`} labelOffsetY={-26} />
                <CapacitorWidget x={426} y={160} rotation={90} label="C (Vout)" valueText={capLabel} labelOffsetX={-52} labelOffsetY={-4} />
              </>
            )}
            {input.network === 'RLC' && input.filterType === 'high-pass' && (
              <>
                <ResistorWidget x={208} y={76} label="R" valueText={`${input.resistanceOhm} Ω`} labelOffsetY={-24} />
                <CapacitorWidget x={324} y={76} label="C" valueText={capLabel} labelOffsetY={-24} />
                <InductorWidget x={426} y={160} rotation={90} label="L (Vout)" valueText={`${input.inductanceMh} mH`} labelOffsetX={-52} labelOffsetY={-4} />
              </>
            )}
            {input.network === 'RLC' && input.filterType === 'band-pass' && (
              <>
                {/* Series LC resonator on top rail, output taken across shunt R */}
                <InductorWidget x={208} y={76} label="L" valueText={`${input.inductanceMh} mH`} labelOffsetY={-26} />
                <CapacitorWidget x={324} y={76} label="C" valueText={capLabel} labelOffsetY={-24} />
                <ResistorWidget x={426} y={160} rotation={90} label="R (Vout)" valueText={`${input.resistanceOhm} Ω`} labelOffsetX={-52} labelOffsetY={-4} />
              </>
            )}
            {input.network === 'RLC' && input.filterType === 'band-stop' && (
              <>
                {/* Series R on top rail, series LC tank shunting resonant frequency f0 to GND */}
                <ResistorWidget x={260} y={76} label="R" valueText={`${input.resistanceOhm} Ω`} labelOffsetY={-24} />
                <InductorWidget x={426} y={124} rotation={90} label="L" valueText={`${input.inductanceMh} mH`} labelOffsetX={-52} labelOffsetY={-4} />
                <CapacitorWidget x={426} y={200} rotation={90} label="C (Notch)" valueText={capLabel} labelOffsetX={-56} labelOffsetY={-4} />
              </>
            )}

            {/* Open Output Probe Terminals (+V_out and GND −) */}
            <circle cx={540} cy={isTwinT ? 110 : 76} r="5.5" className="fill-white dark:fill-slate-950 stroke-amber-500" strokeWidth="2.5" />
            <circle cx={540} cy={244} r="5.5" className="fill-white dark:fill-slate-950 stroke-slate-500 dark:stroke-slate-400" strokeWidth="2.2" />
            <text x={556} y={(isTwinT ? 110 : 76) - 2} className="fill-amber-600 dark:fill-amber-400 text-[11px] font-mono font-bold">
              + V_out
            </text>
            <text x={556} y={(isTwinT ? 110 : 76) + 14} className="fill-slate-600 dark:fill-slate-300 text-[10.5px] font-mono">
              {state.outputPeakV.toFixed(2)} Vpk
            </text>
            <text x={556} y={(isTwinT ? 110 : 76) + 28} className="fill-cyan-700 dark:fill-cyan-300 text-[10px] font-mono">
              {state.gainDb.toFixed(1)} dB
            </text>
            <text x={556} y={248} className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">
              − GND
            </text>

            <GroundWidget x={210} y={256} label="0 V GND" />
          </CircuitCanvas>

          {/* High-Accuracy Logarithmic Bode Frequency Response Plot */}
          <BodePlotPanel
            title={`Bode Magnitude Response — ${input.network} ${FILTER_TYPES.find((f) => f.id === input.filterType)?.label}`}
            points={state.bodePoints}
            cutoffHz={state.cutoffHz}
            cutoffLabel={input.network === 'RLC' ? 'f₀' : 'fc'}
            activeFreqHz={input.signalFreqHz}
          />

          {/* High-Accuracy 360-Point Oscilloscope Trace */}
          <WaveformPanel
            title={`Live Oscilloscope at f = ${freqLabel} (Attenuation & Phase Shift)`}
            points={state.waveforms}
            inputLabel="V_in (Source)"
            outputLabel="V_out (Filtered)"
            timeSpanMs={state.timeSpanMs}
          />

          <MeasurementGrid readings={state.measurements} />
        </div>

        <div className="xl:col-span-4 space-y-4">
          <ComponentControlPanel title="Filter Tuning Controls">
            {/* Logarithmic Signal Frequency Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="pf-freq" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Input Signal Frequency (f)
                </label>
                <span className="text-xs font-bold font-mono tabular-nums text-cyan-700 dark:text-cyan-300">
                  {freqLabel}
                </span>
              </div>
              <input
                id="pf-freq"
                type="range"
                min={1.301}
                max={5}
                step={0.01}
                value={logFreq}
                onChange={(e) => handleLogFreqChange(Number(e.target.value))}
                className="lab-slider w-full cursor-pointer"
              />
              <div className="flex items-center justify-between text-[10.5px] font-mono text-slate-400">
                <span>20 Hz</span>
                <button
                  type="button"
                  onClick={() =>
                    setInput((p) => ({
                      ...p,
                      signalFreqHz: Math.max(20, Math.min(100000, Math.round(state.cutoffHz))),
                    }))
                  }
                  className="text-cyan-700 dark:text-cyan-300 hover:underline font-sans font-semibold cursor-pointer"
                >
                  Jump to {input.network === 'RLC' ? 'f₀' : 'fc'}
                </button>
                <span>100 kHz</span>
              </div>
            </div>

            <SliderControl
              id="pf-r"
              label="Resistor (R)"
              value={input.resistanceOhm}
              min={100}
              max={10000}
              step={100}
              unit="Ω"
              onChange={(v) => setInput((p) => ({ ...p, resistanceOhm: v }))}
            />

            {(input.network === 'RC' || input.network === 'RLC') && (
              <SliderControl
                id="pf-c"
                label="Capacitor (C)"
                value={input.capacitanceNf}
                min={10}
                max={2000}
                step={10}
                unit="nF"
                onChange={(v) => setInput((p) => ({ ...p, capacitanceNf: v }))}
                helperText={capLabel}
              />
            )}

            {(input.network === 'RL' || input.network === 'RLC') && (
              <SliderControl
                id="pf-l"
                label="Inductor (L)"
                value={input.inductanceMh}
                min={1}
                max={500}
                step={1}
                unit="mH"
                onChange={(v) => setInput((p) => ({ ...p, inductanceMh: v }))}
              />
            )}

            <SliderControl
              id="pf-vin"
              label="AC Input Amplitude (Vp)"
              value={input.inputPeakV}
              min={1}
              max={12}
              step={0.5}
              unit="V"
              onChange={(v) => setInput((p) => ({ ...p, inputPeakV: v }))}
            />
          </ComponentControlPanel>

          <div className="rounded-2xl glass-panel p-4 space-y-2">
            <h4 className="text-xs font-bold text-slate-950 dark:text-white">Live Filter Formulas</h4>
            <div className="rounded-xl glass-subpanel p-3 font-mono text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
              {input.network === 'RC' && <div>fc = 1 / (2π·R·C) = {Math.round(state.cutoffHz)} Hz</div>}
              {input.network === 'RL' && <div>fc = R / (2π·L) = {Math.round(state.cutoffHz)} Hz</div>}
              {input.network === 'RLC' && (
                <>
                  <div>f₀ = 1 / (2π√LC) = {Math.round(state.cutoffHz)} Hz</div>
                  <div>Q-Factor = {state.qFactor?.toFixed(2)}</div>
                  <div>Bandwidth (BW) = {Math.round(state.bandwidthHz ?? 0)} Hz</div>
                </>
              )}
              <div>|H(jω)| = {(state.gainMag * 100).toFixed(1)}% ({state.gainDb.toFixed(1)} dB)</div>
              <div>Phase φ = {state.phaseDeg.toFixed(1)}°</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 8. BJT Common-Emitter Amplifier with Voltage-Divider Biasing View
 * ========================================================================== */
const BjtAmplifierSim: React.FC = () => {
  const [input, setInput] = useState<BjtAmplifierInput>(bjtAmplifierSimulator.defaultInput);
  const [flowMode, setFlowMode] = useState<CurrentFlowMode>('both');
  const [paused, setPaused] = useState(false);

  const state = useMemo(() => bjtAmplifierSimulator.evaluate(input), [input]);

  usePublishSimulationContext({
    component_values: {
      vcc_v: input.vcc,
      r1_kohm: input.r1KOhm,
      r2_kohm: input.r2KOhm,
      rc_kohm: input.rcKOhm,
      re_ohm: input.reOhm,
      beta_hfe: input.beta,
      vin_ac_peak_mv: input.vinMv,
    },
    simulation_state: {
      emitter_bypass_capacitor_ce: input.bypassCe ? 'Connected' : 'Removed',
      operating_region: state.operatingRegion,
      is_clipping: state.isClipping,
      status: state.status.label,
    },
    simulation_results: {
      v_thevenin_v: state.vTh,
      r_thevenin_kohm: state.rThKOhm,
      base_current_ua: state.ibUa,
      collector_current_icq_ma: state.icqMa,
      vceq_v: state.vceqV,
      voltage_gain_av: state.voltageGainAv,
      ac_output_peak_v: state.vOutPeakV,
      ...measurementsToRecord(state.measurements),
    },
  });

  const conducting = state.operatingRegion !== 'Cutoff (OFF)';

  // Coordinates for compact DC Load-Line SVG
  const llW = 300;
  const llH = 165;
  const llPadL = 42;
  const llPadR = 16;
  const llPadT = 16;
  const llPadB = 28;
  const llPlotW = llW - llPadL - llPadR;
  const llPlotH = llH - llPadT - llPadB;
  const qX = llPadL + (Math.min(input.vcc, state.vceqV) / Math.max(1, input.vcc)) * llPlotW;
  const qY = llPadT + (1 - Math.min(state.icMaxMa, state.icqMa) / Math.max(0.1, state.icMaxMa)) * llPlotH;

  return (
    <div className="space-y-5">
      <StatusBanner status={state.status} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          <CircuitCanvas
            title="Common-Emitter BJT Amplifier (Voltage-Divider Bias)"
            viewBox="0 0 700 340"
            flowMode={flowMode}
            onFlowModeChange={setFlowMode}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onReset={() => setInput(bjtAmplifierSimulator.defaultInput)}
            hasAcPath
          >
            {/* +Vcc Supply Rail */}
            <CircuitWire d="M 220,44 L 460,44" polarity="positive" active flowMode={flowMode} paused={paused} />
            <text x={340} y={32} textAnchor="middle" className="fill-red-600 dark:fill-red-400 text-[12px] font-mono font-bold">
              +Vcc ({input.vcc.toFixed(1)} V)
            </text>

            {/* Ground Rail */}
            <CircuitWire d="M 100,292 L 600,292" polarity="ground" active flowMode={flowMode} paused={paused} />

            {/* Input AC branch -> Cin -> Base */}
            <CircuitWire d="M 100,292 L 100,174 L 220,174 L 330,174" polarity="signal" active isAc flowMode={flowMode} paused={paused} />
            {/* Bias Divider R1 & R2 */}
            <CircuitWire d="M 220,44 L 220,292" polarity="positive" active flowMode={flowMode} paused={paused} />
            {/* Collector branch RC & Output Cout */}
            <CircuitWire d="M 420,44 L 420,148" polarity="positive" active={conducting} flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 420,124 L 600,124" polarity="signal" active={conducting} isAc flowMode={flowMode} paused={paused} />
            {/* Emitter branch RE & optional CE */}
            <CircuitWire d="M 420,200 L 420,292" polarity="ground" active={conducting} flowMode={flowMode} paused={paused} />
            {input.bypassCe && (
              <CircuitWire d="M 420,214 L 510,214 L 510,292" polarity="signal" active isAc flowMode={flowMode} paused={paused} />
            )}

            <VoltageSourceWidget x={100} y={232} label="V_in (AC)" voltage={`${input.vinMv} mVpk`} />
            <CapacitorWidget x={160} y={174} label="C_in" valueText="10 µF" labelOffsetY={-22} />

            <ResistorWidget x={220} y={108} rotation={90} label="R1" valueText={`${input.r1KOhm} kΩ`} labelOffsetX={-44} labelOffsetY={-4} />
            <ResistorWidget x={220} y={236} rotation={90} label="R2" valueText={`${input.r2KOhm} kΩ`} labelOffsetX={-44} labelOffsetY={-4} />

            <ResistorWidget x={420} y={84} rotation={90} label="R_C" valueText={`${input.rcKOhm} kΩ`} labelOffsetX={-44} labelOffsetY={-4} />
            <TransistorWidget x={402} y={174} conducting={conducting} label="Q1 (NPN)" />
            <ResistorWidget x={420} y={248} rotation={90} label="R_E" valueText={`${input.reOhm} Ω`} labelOffsetX={-44} labelOffsetY={-4} />

            {input.bypassCe && (
              <CapacitorWidget x={510} y={252} rotation={90} label="C_E" valueText="100 µF" labelOffsetX={42} labelOffsetY={-4} />
            )}

            <CapacitorWidget x={510} y={124} label="C_out" valueText="10 µF" labelOffsetY={-22} />
            <circle cx={600} cy={124} r="5" className="fill-amber-500" />
            <text x={614} y={120} className="fill-amber-600 dark:fill-amber-400 text-[11px] font-mono font-bold">
              V_out
            </text>
            <text x={614} y={135} className="fill-slate-600 dark:fill-slate-300 text-[10px] font-mono">
              {state.vOutPeakV.toFixed(2)} Vpk
            </text>
            <text x={614} y={149} className="fill-emerald-600 dark:fill-emerald-400 text-[10px] font-mono">
              Av={state.voltageGainAv.toFixed(1)}×
            </text>

            <GroundWidget x={340} y={304} label="0 V GND" />
          </CircuitCanvas>

          {/* High-Accuracy 360-Point Input vs. Amplified Inverted Output Scope */}
          <WaveformPanel
            title="Amplifier Oscilloscope — Input (V_in) vs. Inverted Amplified Output (V_out)"
            subtitle={`Region: ${state.operatingRegion}`}
            points={state.waveforms}
            inputLabel="V_in (Base AC)"
            outputLabel="V_out (Collector AC)"
          />

          <MeasurementGrid readings={state.measurements} />
        </div>

        <div className="xl:col-span-4 space-y-4">
          <ComponentControlPanel title="Bias & Gain Controls">
            <div className="flex items-center justify-between gap-2 pb-1">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Emitter Bypass Capacitor (C_E)
              </span>
              <button
                type="button"
                onClick={() => setInput((p) => ({ ...p, bypassCe: !p.bypassCe }))}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  input.bypassCe
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {input.bypassCe ? 'C_E CONNECTED (High Gain)' : 'C_E OFF (Stabilized)'}
              </button>
            </div>

            <SliderControl id="amp-vin" label="AC Input Signal (V_in)" value={input.vinMv} min={5} max={150} step={5} unit="mV" onChange={(v) => setInput((p) => ({ ...p, vinMv: v }))} />
            <SliderControl id="amp-r1" label="Upper Bias Resistor (R1)" value={input.r1KOhm} min={10} max={100} step={1} unit="kΩ" onChange={(v) => setInput((p) => ({ ...p, r1KOhm: v }))} />
            <SliderControl id="amp-r2" label="Lower Bias Resistor (R2)" value={input.r2KOhm} min={2} max={47} step={1} unit="kΩ" onChange={(v) => setInput((p) => ({ ...p, r2KOhm: v }))} />
            <SliderControl id="amp-rc" label="Collector Resistor (R_C)" value={input.rcKOhm} min={1} max={10} step={0.2} unit="kΩ" onChange={(v) => setInput((p) => ({ ...p, rcKOhm: v }))} />
            <SliderControl id="amp-re" label="Emitter Resistor (R_E)" value={input.reOhm} min={100} max={2200} step={50} unit="Ω" onChange={(v) => setInput((p) => ({ ...p, reOhm: v }))} />
            <SliderControl id="amp-vcc" label="Supply Voltage (Vcc)" value={input.vcc} min={9} max={24} step={1} unit="V" onChange={(v) => setInput((p) => ({ ...p, vcc: v }))} />
          </ComponentControlPanel>

          {/* Live DC Load Line & Q-Point Visualizer */}
          <div className="rounded-2xl glass-panel p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-950 dark:text-white">DC Load Line &amp; Q-Point</h4>
              <span className="text-[11px] font-mono text-cyan-700 dark:text-cyan-300">
                {state.operatingRegion}
              </span>
            </div>
            <svg viewBox={`0 0 ${llW} ${llH}`} className="w-full h-auto rounded-xl bg-slate-100/75 dark:bg-[#050b18]/85 p-1">
              {/* Axes */}
              <line x1={llPadL} y1={llPadT} x2={llPadL} y2={llH - llPadB} className="stroke-slate-400 dark:stroke-slate-600" strokeWidth="1.2" />
              <line x1={llPadL} y1={llH - llPadB} x2={llW - llPadR} y2={llH - llPadB} className="stroke-slate-400 dark:stroke-slate-600" strokeWidth="1.2" />
              {/* DC Load Line */}
              <line
                x1={llPadL}
                y1={llPadT}
                x2={llW - llPadR}
                y2={llH - llPadB}
                className="stroke-cyan-500"
                strokeWidth="2.2"
              />
              {/* Ideal center midpoint crosshair */}
              <circle
                cx={llPadL + llPlotW / 2}
                cy={llPadT + llPlotH / 2}
                r="3.5"
                fill="none"
                className="stroke-emerald-500/70"
                strokeWidth="1.2"
                strokeDasharray="2 2"
              />
              {/* Live Q-Point */}
              <line x1={qX} y1={qY} x2={qX} y2={llH - llPadB} className="stroke-amber-500/60" strokeDasharray="3 2" strokeWidth="1" />
              <line x1={llPadL} y1={qY} x2={qX} y2={qY} className="stroke-amber-500/60" strokeDasharray="3 2" strokeWidth="1" />
              <circle cx={qX} cy={qY} r="5.5" className="fill-amber-400 stroke-slate-950" strokeWidth="1.5" />
              <text x={Math.min(llW - 56, qX + 8)} y={Math.max(26, qY - 6)} className="fill-amber-600 dark:fill-amber-300 text-[9.5px] font-mono font-bold">
                Q ({state.vceqV.toFixed(1)}V)
              </text>
              {/* Axis labels */}
              <text x={llPadL - 5} y={llPadT + 4} textAnchor="end" className="fill-slate-500 text-[8.5px] font-mono">
                {state.icMaxMa.toFixed(1)}mA
              </text>
              <text x={llW - llPadR} y={llH - 10} textAnchor="end" className="fill-slate-500 text-[8.5px] font-mono">
                Vcc={input.vcc}V
              </text>
              <text x={llPadL + llPlotW / 2} y={llH - 10} textAnchor="middle" className="fill-slate-500 text-[8.5px] font-mono">
                V_CE (V)
              </text>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 9. BJT Switching Circuit — Automatic Street Light Simulator View
 * ========================================================================== */
const BjtStreetLightSim: React.FC = () => {
  const [input, setInput] = useState<BjtStreetLightInput>(bjtStreetLightSimulator.defaultInput);
  const [flowMode, setFlowMode] = useState<CurrentFlowMode>('both');
  const [paused, setPaused] = useState(false);

  const state = useMemo(() => bjtStreetLightSimulator.evaluate(input), [input]);

  usePublishSimulationContext({
    component_values: {
      vcc_v: input.vcc,
      ambient_light_percent: input.ambientLightPct,
      sensitivity_pot_kohm: input.potKOhm,
      led_resistor_ohm: input.ledResistorOhm,
      ldr_resistance_ohm: state.ldrOhm,
    },
    simulation_state: {
      operating_region: state.region,
      street_lamp: state.lampOn ? 'ON' : 'OFF',
      status: state.status.label,
    },
    simulation_results: {
      base_voltage_v: state.vBase,
      base_current_ua: state.ibUa,
      collector_current_ma: state.icMa,
      vce_v: state.vce,
      lamp_brightness_percent: Math.round(state.lampBrightness * 100),
      ...measurementsToRecord(state.measurements),
    },
  });

  const isNight = input.ambientLightPct < 40;

  return (
    <div className="space-y-5">
      <StatusBanner status={state.status} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          <CircuitCanvas
            title="Automatic Street Light — LDR + NPN Transistor Switching Circuit"
            viewBox="0 0 700 330"
            flowMode={flowMode}
            onFlowModeChange={setFlowMode}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onReset={() => setInput(bjtStreetLightSimulator.defaultInput)}
          >
            {/* Sky / Street Lamp Visual Preview Window on Right Side */}
            <g transform="translate(530, 36)">
              <rect
                x="0"
                y="0"
                width="142"
                height="218"
                rx="14"
                fill={isNight ? '#0a1228' : '#38bdf8'}
                fillOpacity={isNight ? 0.92 : Math.max(0.2, input.ambientLightPct / 120)}
                stroke="#475569"
                strokeWidth="1.4"
              />
              {/* Sun or Moon */}
              <circle
                cx={34 + (input.ambientLightPct / 100) * 74}
                cy={34}
                r={isNight ? 10 : 14}
                fill={isNight ? '#e2e8f0' : '#fbbf24'}
                opacity={0.92}
              />
              {/* Street Lamp Pole */}
              <path d="M 32,204 L 32,78 L 88,78" fill="none" stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              {/* Lamp Head */}
              <rect x="74" y="74" width="28" height="10" rx="4" fill={state.lampOn ? '#fbbf24' : '#64748b'} />
              {/* Warm Light Cone when Street Lamp is ON */}
              {state.lampOn && (
                <polygon
                  points="76,84 100,84 130,204 46,204"
                  fill="#fbbf24"
                  opacity={0.18 + state.lampBrightness * 0.28}
                />
              )}
              <rect x="8" y="200" width="126" height="10" rx="4" fill="#334155" />
              <text x="71" y="192" textAnchor="middle" className="fill-white text-[10px] font-mono font-bold">
                {state.lampOn ? 'STREET LIGHT: ON' : 'STREET LIGHT: OFF'}
              </text>
            </g>

            {/* Circuit Wires */}
            <CircuitWire d="M 88,130 L 88,52 L 420,52" polarity="positive" active flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 220,52 L 220,276" polarity="positive" active flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 220,174 L 360,174" polarity="signal" active={state.vBase >= 0.65} flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 420,52 L 420,148" polarity="positive" active={state.lampOn} flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 420,200 L 420,276 L 88,276 L 88,200" polarity="ground" active={state.lampOn} flowMode={flowMode} paused={paused} />

            <BatteryWidget x={88} y={165} label="Vcc" voltage={`${input.vcc.toFixed(1)} V`} />
            <ResistorWidget x={220} y={112} rotation={90} label="R_pot" valueText={`${input.potKOhm} kΩ`} labelOffsetX={-46} labelOffsetY={-4} />

            {/* LDR Sensor Block */}
            <g transform="translate(220, 224)">
              <circle cx="0" cy="0" r="20" className="fill-amber-500/15 stroke-amber-500" strokeWidth="2" />
              <path d="M -10,-6 L 10,-6 L -10,0 L 10,0 L -10,6 L 10,6" fill="none" stroke="#f59e0b" strokeWidth="1.8" />
              <text x="-30" y="-4" textAnchor="end" className="fill-slate-900 dark:fill-slate-100 text-[11px] font-bold">LDR</text>
              <text x="-30" y="10" textAnchor="end" className="fill-amber-600 dark:fill-amber-300 text-[10px] font-mono">
                {state.ldrOhm >= 1000 ? `${(state.ldrOhm / 1000).toFixed(1)} kΩ` : `${Math.round(state.ldrOhm)} Ω`}
              </text>
            </g>

            {/* Base Resistor + NPN Transistor + Collector LED Lamp */}
            <ResistorWidget x={294} y={174} label="R_b" valueText="1 kΩ" labelOffsetY={-22} />
            <TransistorWidget x={402} y={174} conducting={state.lampOn} label="Q1 (Switch)" />
            <ResistorWidget x={420} y={86} rotation={90} label="R_L" valueText={`${input.ledResistorOhm} Ω`} labelOffsetX={-44} labelOffsetY={-4} />
            <LedWidget
              x={420}
              y={132}
              rotation={90}
              on={state.lampOn}
              brightness={state.lampBrightness}
              color="amber"
              label="Lamp"
              labelOffsetX={42}
              labelOffsetY={-4}
            />

            <GroundWidget x={290} y={288} label="0 V GND" />
          </CircuitCanvas>

          {/* 360-Point Light-to-Lamp Switching Transfer Curve */}
          <WaveformPanel
            title="Switching Transfer Curve — Ambient Light (0% Night → 100% Day)"
            subtitle={state.region}
            points={state.transferCurve}
            inputLabel="Base Voltage V_B (V)"
            outputLabel="Lamp Current I_C (mA)"
            unit=""
            xAxisLabels={['0% Night', '25% Dusk', '50% Cloudy', '75% Bright', '100% Sun']}
          />

          <MeasurementGrid readings={state.measurements} />
        </div>

        <div className="xl:col-span-4 space-y-4">
          <ComponentControlPanel title="Environment & Sensitivity">
            <SliderControl
              id="sl-lux"
              label="Ambient Sunlight Level"
              value={input.ambientLightPct}
              min={0}
              max={100}
              step={1}
              unit="%"
              onChange={(v) => setInput((p) => ({ ...p, ambientLightPct: v }))}
              helperText="0% Pitch Night · 100% Bright Sun"
            />
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { label: 'Night (10%)', val: 10 },
                { label: 'Dusk (42%)', val: 42 },
                { label: 'Noon (90%)', val: 90 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setInput((p) => ({ ...p, ambientLightPct: preset.val }))}
                  className="py-1.5 px-2 rounded-lg glass-subpanel text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/10 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <SliderControl
              id="sl-pot"
              label="Sensitivity Potentiometer (R_pot)"
              value={input.potKOhm}
              min={2}
              max={50}
              step={1}
              unit="kΩ"
              onChange={(v) => setInput((p) => ({ ...p, potKOhm: v }))}
              helperText="Sets exact dusk turn-on point"
            />
            <SliderControl
              id="sl-vcc"
              label="Supply Voltage (Vcc)"
              value={input.vcc}
              min={5}
              max={12}
              step={0.5}
              unit="V"
              onChange={(v) => setInput((p) => ({ ...p, vcc: v }))}
            />
            <SliderControl
              id="sl-rl"
              label="Lamp Limiting Resistor"
              value={input.ledResistorOhm}
              min={150}
              max={680}
              step={10}
              unit="Ω"
              onChange={(v) => setInput((p) => ({ ...p, ledResistorOhm: v }))}
            />
          </ComponentControlPanel>

          <div className="rounded-2xl glass-panel p-4 space-y-2">
            <h4 className="text-xs font-bold text-slate-950 dark:text-white">Transistor Switching State</h4>
            <div className="rounded-xl glass-subpanel p-3 font-mono text-xs space-y-1 text-slate-700 dark:text-slate-300">
              <div>Mode: <strong className="text-cyan-700 dark:text-cyan-300">{state.region}</strong></div>
              <div>Base Current I_B = {state.ibUa.toFixed(1)} µA</div>
              <div>Collector Current I_C = {state.icMa.toFixed(1)} mA</div>
              <div>V_CE Drop = {state.vce.toFixed(2)} V</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AnalogSimulatorView: React.FC<{ circuitId: string }> = ({ circuitId }) => {
  switch (circuitId) {
    case 'led-resistor-calculator':
      return <LedConfigSim />;
    case 'wheatstone-bridge':
      return <WheatstoneSim />;
    case 'clipper-circuits':
    case 'clipper-clamper':
      return <ClipperSim />;
    case 'clamper-circuits':
      return <ClamperSim />;
    case 'voltage-multiplier':
      return <MultiplierSim />;
    case 'zener-regulator':
      return <ZenerSim />;
    case 'dc-power-supply':
      return <PowerSupplySim />;
    case 'passive-filters':
      return <PassiveFiltersSim />;
    case 'bjt-amplifier':
      return <BjtAmplifierSim />;
    case 'bjt-street-light':
      return <BjtStreetLightSim />;
    default:
      return <LedConfigSim />;
  }
};
