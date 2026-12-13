import React, { useMemo, useState } from 'react';
import { CurrentFlowMode } from '../../core/models/circuit';
import {
  waterLevelSimulator,
  WaterLevelInput,
  streetLightSimulator,
  StreetLightInput,
  tempMonitorSimulator,
  TempMonitorInput,
} from '../../simulator/services/miniProjectSimulator';
import { CircuitCanvas } from '../../components/circuit/CircuitCanvas';
import { CircuitWire } from '../../components/circuit/CircuitWire';
import {
  BatteryWidget,
  GroundWidget,
  LedWidget,
  ResistorWidget,
  TransistorWidget,
} from '../../components/circuit/SchematicSymbols';
import {
  ComponentControlPanel,
  MeasurementGrid,
  SliderControl,
  StatusBanner,
} from '../../components/circuit/Instruments';
import { usePublishSimulationContext } from '../ai-tutor/AiTutorContext';
import { measurementsToRecord } from '../../services/aiTutorApi';

/* ============================================================================
 * 1. Water-Level Detector Mini Project Simulator
 * ========================================================================== */
const WaterLevelSim: React.FC = () => {
  const [input, setInput] = useState<WaterLevelInput>(waterLevelSimulator.defaultInput);
  const [flowMode, setFlowMode] = useState<CurrentFlowMode>('both');
  const [paused, setPaused] = useState(false);

  const state = useMemo(() => waterLevelSimulator.evaluate(input), [input]);

  usePublishSimulationContext({
    component_values: {
      water_level_percent: input.waterLevelPercent,
    },
    simulation_state: {
      buzzer_enabled: input.buzzerEnabled,
      low_probe_submerged: state.lowProbeSubmerged,
      mid_probe_submerged: state.midProbeSubmerged,
      full_probe_submerged: state.fullProbeSubmerged,
      buzzer_alarm_active: state.buzzerActive,
      status: state.status.label,
    },
    simulation_results: {
      ...measurementsToRecord(state.measurements),
    },
  });

  const waterHeight = Math.round((input.waterLevelPercent / 100) * 190);
  const waterY = 270 - waterHeight;

  return (
    <div className="space-y-5">
      <StatusBanner status={state.status} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          <CircuitCanvas
            title="Water-Level Detector Tank & 3-Channel Transistor Indicators"
            viewBox="0 0 680 330"
            flowMode={flowMode}
            onFlowModeChange={setFlowMode}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onReset={() => setInput(waterLevelSimulator.defaultInput)}
          >
            {/* Water Tank */}
            <rect
              x="54"
              y="76"
              width="156"
              height="198"
              rx="8"
              className="fill-white dark:fill-slate-900 stroke-slate-700 dark:stroke-slate-300"
              strokeWidth="2.5"
            />
            {/* Dynamic Water Fill */}
            <rect
              x="58"
              y={waterY}
              width="148"
              height={waterHeight}
              rx="4"
              className="fill-sky-500/35 dark:fill-sky-400/30 transition-all duration-200"
            />
            <text x="132" y="62" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[12px] font-semibold">
              Water Tank ({input.waterLevelPercent}%)
            </text>

            {/* Reference +9V Probe at tank bottom */}
            <line x1="82" y1="76" x2="82" y2="262" className="stroke-red-600" strokeWidth="2.4" />
            <text x="82" y="290" textAnchor="middle" className="fill-red-600 text-[10px] font-mono font-bold">
              +9V Ref
            </text>

            {/* 3 Sensing Probes & Wires to Transistor Channels */}
            {/* Full 90% */}
            <line x1="178" y1="98" x2="178" y2="106" className="stroke-red-500" strokeWidth="3" />
            <CircuitWire d="M 178,98 L 365,98" polarity={state.fullProbeSubmerged ? 'positive' : 'signal'} active={state.fullProbeSubmerged} flowMode={flowMode} paused={paused} />
            {/* Mid 60% */}
            <line x1="146" y1="156" x2="146" y2="164" className="stroke-amber-500" strokeWidth="3" />
            <CircuitWire d="M 146,156 L 365,176" polarity={state.midProbeSubmerged ? 'high' : 'signal'} active={state.midProbeSubmerged} flowMode={flowMode} paused={paused} />
            {/* Low 25% */}
            <line x1="114" y1="224" x2="114" y2="232" className="stroke-emerald-600" strokeWidth="3" />
            <CircuitWire d="M 114,224 L 365,254" polarity={state.lowProbeSubmerged ? 'high' : 'signal'} active={state.lowProbeSubmerged} flowMode={flowMode} paused={paused} />

            {/* Transistor driver stages */}
            <TransistorWidget x={380} y={98} conducting={state.fullProbeSubmerged} label="Q3" labelPosition="top" />
            <TransistorWidget x={380} y={176} conducting={state.midProbeSubmerged} label="Q2" labelPosition="top" />
            <TransistorWidget x={380} y={254} conducting={state.lowProbeSubmerged} label="Q1" labelPosition="top" />

            {/* Indicator LEDs */}
            <CircuitWire d="M 404,98 L 516,98" polarity={state.fullProbeSubmerged ? 'positive' : 'signal'} active={state.fullProbeSubmerged} flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 404,176 L 516,176" polarity={state.midProbeSubmerged ? 'high' : 'signal'} active={state.midProbeSubmerged} flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 404,254 L 516,254" polarity={state.lowProbeSubmerged ? 'high' : 'signal'} active={state.lowProbeSubmerged} flowMode={flowMode} paused={paused} />

            <LedWidget x={542} y={98} on={state.fullProbeSubmerged} color="red" label="FULL (90%)" labelOffsetY={28} />
            <LedWidget x={542} y={176} on={state.midProbeSubmerged} color="amber" label="MID (60%)" labelOffsetY={28} />
            <LedWidget x={542} y={254} on={state.lowProbeSubmerged} color="emerald" label="LOW (25%)" labelOffsetY={28} />

            {/* Buzzer indicator */}
            <g transform="translate(634, 98)">
              <rect
                x="-28"
                y="-18"
                width="56"
                height="36"
                rx="6"
                className={
                  state.buzzerActive
                    ? 'fill-red-600 stroke-red-700'
                    : 'fill-white dark:fill-slate-900 stroke-slate-400 dark:stroke-slate-700'
                }
                strokeWidth="2"
              />
              <text
                x="0"
                y="4"
                textAnchor="middle"
                className={`text-[10px] font-mono font-bold ${
                  state.buzzerActive ? 'fill-white' : 'fill-slate-500 dark:fill-slate-400'
                }`}
              >
                {state.buzzerActive ? 'ALARM!' : 'BUZZER'}
              </text>
            </g>
          </CircuitCanvas>

          <MeasurementGrid readings={state.measurements} />
        </div>

        <div className="xl:col-span-4 space-y-4">
          <ComponentControlPanel title="Tank Environment Controls">
            <SliderControl
              id="wl-level"
              label="Tank Water Level"
              value={input.waterLevelPercent}
              min={0}
              max={100}
              step={1}
              unit="%"
              onChange={(v) => setInput((p) => ({ ...p, waterLevelPercent: v }))}
              helperText="Probes at 25%, 60%, 90%"
            />
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Overflow Buzzer</span>
              <button
                type="button"
                onClick={() => setInput((p) => ({ ...p, buzzerEnabled: !p.buzzerEnabled }))}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  input.buzzerEnabled
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {input.buzzerEnabled ? 'Enabled' : 'Muted'}
              </button>
            </div>
          </ComponentControlPanel>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. Automatic Street Light (LDR) Simulator
 * ========================================================================== */
const StreetLightSim: React.FC = () => {
  const [input, setInput] = useState<StreetLightInput>(streetLightSimulator.defaultInput);
  const [flowMode, setFlowMode] = useState<CurrentFlowMode>('both');
  const [paused, setPaused] = useState(false);

  const state = useMemo(() => streetLightSimulator.evaluate(input), [input]);

  usePublishSimulationContext({
    component_values: {
      supply_voltage_v: input.supplyVoltage,
      ambient_sunlight_percent: input.ambientLuxPercent,
      threshold_pot_kohm: input.thresholdResistorKOhm,
      ldr_resistance_kohm: state.ldrResistanceKOhm,
    },
    simulation_state: {
      transistor_driver: state.transistorOn ? 'ON' : 'OFF',
      lamp_brightness_percent: Math.round(state.lampBrightness * 100),
      status: state.status.label,
    },
    simulation_results: {
      ...measurementsToRecord(state.measurements),
    },
  });

  return (
    <div className="space-y-5">
      <StatusBanner status={state.status} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          <CircuitCanvas
            title="Automatic Street Light (LDR Divider + NPN Driver)"
            viewBox="0 0 680 320"
            flowMode={flowMode}
            onFlowModeChange={setFlowMode}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onReset={() => setInput(streetLightSimulator.defaultInput)}
          >
            <CircuitWire d="M 95,126 L 95,62 L 510,62" polarity="positive" active flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 245,62 L 245,256" polarity="signal" active flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 245,164 L 385,164" polarity={state.transistorOn ? 'high' : 'signal'} active={state.transistorOn} flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 510,62 L 510,136 L 420,136" polarity="positive" active={state.transistorOn} flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 420,192 L 420,256 L 95,256 L 95,194" polarity="ground" active={state.transistorOn} flowMode={flowMode} paused={paused} />

            <BatteryWidget x={95} y={160} label="9V DC" voltage={`${input.supplyVoltage} V`} />
            <ResistorWidget x={245} y={110} rotation={90} label="R_pot" valueText={`${input.thresholdResistorKOhm} kΩ`} labelOffsetY={-6} />

            {/* LDR Sensor symbol */}
            <g transform="translate(245, 210)">
              <circle cx="0" cy="0" r="22" className="fill-amber-400/15 stroke-amber-500" strokeWidth="2" />
              <text x="0" y="3" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[10px] font-mono font-bold">
                LDR
              </text>
              <text x="-32" y="4" textAnchor="end" className="fill-slate-600 dark:fill-slate-400 text-[10px] font-mono">
                {state.ldrResistanceKOhm} kΩ
              </text>
            </g>

            <TransistorWidget x={410} y={164} conducting={state.transistorOn} label="Q1 (Driver)" />
            <LedWidget x={510} y={108} rotation={90} on={state.transistorOn} brightness={state.lampBrightness} color="amber" label="Street Lamp" labelOffsetY={42} />

            {/* Ambient light visual sky badge */}
            <g transform="translate(610, 155)">
              <rect
                x="-46"
                y="-54"
                width="92"
                height="108"
                rx="10"
                fill={input.ambientLuxPercent > 45 ? '#bae6fd' : '#0f172a'}
                className="stroke-slate-300 dark:stroke-slate-700 transition-colors duration-300"
                strokeWidth="1.5"
              />
              <circle
                cx="0"
                cy="-18"
                r="14"
                fill={input.ambientLuxPercent > 45 ? '#f59e0b' : '#e2e8f0'}
              />
              <text
                x="0"
                y="26"
                textAnchor="middle"
                fill={input.ambientLuxPercent > 45 ? '#0f172a' : '#f8fafc'}
                className="text-[11px] font-semibold"
              >
                {input.ambientLuxPercent > 45 ? 'Daylight' : 'Dusk / Night'}
              </text>
              <text
                x="0"
                y="42"
                textAnchor="middle"
                fill={input.ambientLuxPercent > 45 ? '#334155' : '#94a3b8'}
                className="text-[10px] font-mono"
              >
                {input.ambientLuxPercent}% Sun
              </text>
            </g>

            <GroundWidget x={245} y={266} label="GND" />
          </CircuitCanvas>

          <MeasurementGrid readings={state.measurements} />
        </div>

        <div className="xl:col-span-4 space-y-4">
          <ComponentControlPanel title="Ambient Light & Sensitivity">
            <SliderControl
              id="sl-lux"
              label="Ambient Sunlight Level"
              value={input.ambientLuxPercent}
              min={0}
              max={100}
              step={1}
              unit="%"
              onChange={(v) => setInput((p) => ({ ...p, ambientLuxPercent: v }))}
              helperText="0% Night · 100% Noon"
            />
            <SliderControl
              id="sl-pot"
              label="Threshold Potentiometer (R_pot)"
              value={input.thresholdResistorKOhm}
              min={10}
              max={100}
              step={2}
              unit="kΩ"
              onChange={(v) => setInput((p) => ({ ...p, thresholdResistorKOhm: v }))}
            />
          </ComponentControlPanel>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. Temperature Monitoring Alert Simulator
 * ========================================================================== */
const TempMonitorSim: React.FC = () => {
  const [input, setInput] = useState<TempMonitorInput>(tempMonitorSimulator.defaultInput);
  const [flowMode, setFlowMode] = useState<CurrentFlowMode>('both');
  const [paused, setPaused] = useState(false);

  const state = useMemo(() => tempMonitorSimulator.evaluate(input), [input]);

  usePublishSimulationContext({
    component_values: {
      ambient_temperature_c: input.temperatureC,
      alert_threshold_c: input.alertThresholdC,
      ntc_resistance_kohm: state.ntcResistanceKOhm,
      threshold_ref_v: state.thresholdRefV,
    },
    simulation_state: {
      overheat_alert_active: state.overheatActive,
      status: state.status.label,
    },
    simulation_results: {
      ...measurementsToRecord(state.measurements),
    },
  });

  return (
    <div className="space-y-5">
      <StatusBanner status={state.status} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          <CircuitCanvas
            title="NTC Thermistor Thermal Monitor & Cooling Fan Alert"
            viewBox="0 0 680 310"
            flowMode={flowMode}
            onFlowModeChange={setFlowMode}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onReset={() => setInput(tempMonitorSimulator.defaultInput)}
          >
            <CircuitWire d="M 95,126 L 95,62 L 245,62 L 245,248 L 95,248 L 95,194" polarity="positive" active flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 245,154 L 385,154" polarity={state.overheatActive ? 'positive' : 'signal'} active flowMode={flowMode} paused={paused} />
            <CircuitWire d="M 455,154 L 560,154" polarity={state.overheatActive ? 'positive' : 'signal'} active={state.overheatActive} flowMode={flowMode} paused={paused} />

            <BatteryWidget x={95} y={160} label="5V DC" voltage="5.0 V" />

            {/* NTC Thermistor */}
            <g transform="translate(245, 108)">
              <rect x="-24" y="-14" width="48" height="28" rx="4" className="fill-white dark:fill-slate-900 stroke-sky-600" strokeWidth="2" />
              <text x="0" y="4" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[10px] font-mono font-bold">
                NTC
              </text>
              <text x="34" y="4" className="fill-slate-600 dark:fill-slate-400 text-[10px] font-mono">
                {state.ntcResistanceKOhm} kΩ
              </text>
            </g>

            <ResistorWidget x={245} y={204} rotation={90} label="10 kΩ" labelOffsetY={-6} />

            {/* Comparator Block */}
            <g transform="translate(420, 154)">
              <polygon
                points="-34,-34 -34,34 36,0"
                className={
                  state.overheatActive
                    ? 'fill-red-500/15 stroke-red-600'
                    : 'fill-white dark:fill-slate-900 stroke-slate-800 dark:stroke-slate-200'
                }
                strokeWidth="2.2"
              />
              <text x="-24" y="-8" className="fill-slate-700 dark:fill-slate-300 text-[11px] font-bold">+</text>
              <text x="-24" y="16" className="fill-slate-700 dark:fill-slate-300 text-[11px] font-bold">−</text>
              <text x="0" y="-42" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[10.5px] font-semibold">
                Comparator
              </text>
              <text x="0" y="48" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">
                Ref: {state.thresholdRefV.toFixed(2)}V
              </text>
            </g>

            <LedWidget x={580} y={118} on={state.overheatActive} color="red" label="OVERHEAT" labelOffsetY={26} />
            <LedWidget x={580} y={208} on={!state.overheatActive} color="emerald" label="NORMAL" labelOffsetY={26} />
            <GroundWidget x={245} y={258} label="GND" />
          </CircuitCanvas>

          <MeasurementGrid readings={state.measurements} />
        </div>

        <div className="xl:col-span-4 space-y-4">
          <ComponentControlPanel title="Thermal Test Controls">
            <SliderControl
              id="tm-temp"
              label="Ambient Temperature"
              value={input.temperatureC}
              min={15}
              max={85}
              step={1}
              unit="°C"
              onChange={(v) => setInput((p) => ({ ...p, temperatureC: v }))}
            />
            <SliderControl
              id="tm-thresh"
              label="Alert Trip Point"
              value={input.alertThresholdC}
              min={35}
              max={75}
              step={1}
              unit="°C"
              onChange={(v) => setInput((p) => ({ ...p, alertThresholdC: v }))}
            />
          </ComponentControlPanel>
        </div>
      </div>
    </div>
  );
};

export const MiniProjectSimulatorView: React.FC<{ projectId: string }> = ({ projectId }) => {
  switch (projectId) {
    case 'water-level-detector':
      return <WaterLevelSim />;
    case 'automatic-street-light':
      return <StreetLightSim />;
    case 'temperature-monitor':
      return <TempMonitorSim />;
    default:
      return <WaterLevelSim />;
  }
};
