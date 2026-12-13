import 'package:flutter/material.dart';
import '../../../core/constants/app_colors.dart';
import '../../../simulator/models/simulation_models.dart';
import '../../../simulator/services/analog_simulator_service.dart';
import '../../../simulator/widgets/circuit_canvas.dart';
import '../../../simulator/widgets/circuit_painters.dart';
import '../../../simulator/widgets/waveform_painter.dart';

class AnalogSimulatorPanel extends StatefulWidget {
  final String circuitId;
  const AnalogSimulatorPanel({super.key, required this.circuitId});

  @override
  State<AnalogSimulatorPanel> createState() => _AnalogSimulatorPanelState();
}

class _AnalogSimulatorPanelState extends State<AnalogSimulatorPanel>
    with SingleTickerProviderStateMixin {
  late final AnimationController _anim;
  CurrentFlowMode _flowMode = CurrentFlowMode.both;
  bool _paused = false;

  // Services & States
  final _ledSim = LedConfigSimulatorService();
  late LedConfigInput _ledInput = _ledSim.defaultInput;

  final _wbSim = WheatstoneSimulatorService();
  late WheatstoneInput _wbInput = _wbSim.defaultInput;

  final _ccSim = ClipperSimulatorService();
  late ClipperInput _ccInput = _ccSim.defaultInput;

  final _vmSim = MultiplierSimulatorService();
  late MultiplierInput _vmInput = _vmSim.defaultInput;

  final _znSim = ZenerSimulatorService();
  late ZenerInput _znInput = _znSim.defaultInput;

  final _psuSim = PowerSupplySimulatorService();
  late PowerSupplyInput _psuInput = _psuSim.defaultInput;

  @override
  void initState() {
    super.initState();
    _anim = AnimationController(vsync: this, duration: const Duration(milliseconds: 1400))
      ..repeat();
  }

  @override
  void dispose() {
    _anim.dispose();
    super.dispose();
  }

  void _togglePause() {
    setState(() {
      _paused = !_paused;
      if (_paused) {
        _anim.stop();
      } else {
        _anim.repeat();
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return switch (widget.circuitId) {
      'led-resistor-calculator' => _buildLedLab(isDark),
      'wheatstone-bridge' => _buildWheatstoneLab(isDark),
      'clipper-clamper' => _buildClipperLab(),
      'voltage-multiplier' => _buildMultiplierLab(),
      'zener-regulator' => _buildZenerLab(isDark),
      'dc-power-supply' => _buildPowerSupplyLab(isDark),
      _ => _buildLedLab(isDark),
    };
  }

  Widget _buildLedLab(bool isDark) {
    final state = _ledSim.evaluate(_ledInput);
    final modes = const [
      (LedConfigMode.ledsSeries, '2 LEDs Series'),
      (LedConfigMode.ledsParallel, '2 LEDs Parallel'),
      (LedConfigMode.resistorsSeries, '2 Resistors Series'),
      (LedConfigMode.resistorsParallel, '2 Resistors Parallel'),
      (LedConfigMode.batteriesSeries, '2 Batteries Series'),
      (LedConfigMode.batteriesParallel, '2 Batteries Parallel'),
    ];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: modes
              .map((m) => ChoiceChip(
                    label: Text(m.$2, style: const TextStyle(fontSize: 12)),
                    selected: _ledInput.mode == m.$1,
                    onSelected: (_) => setState(() => _ledInput = _ledInput.copyWith(mode: m.$1)),
                  ))
              .toList(),
        ),
        const SizedBox(height: 14),
        StatusBanner(status: state.status),
        const SizedBox(height: 16),
        CircuitCanvasCard(
          title: 'LED & Resistor Configuration (${modes.firstWhere((m) => m.$1 == _ledInput.mode).$2})',
          flowMode: _flowMode,
          onFlowModeChange: (m) => setState(() => _flowMode = m),
          paused: _paused,
          onTogglePause: _togglePause,
          onReset: () => setState(() => _ledInput = _ledSim.defaultInput),
          child: SizedBox(
            height: 265,
            child: AnimatedBuilder(
              animation: _anim,
              builder: (_, __) => CustomPaint(
                painter: LedCircuitPainter(
                  supplyV: state.effectiveSupplyV,
                  resistorOhm: state.equivalentResistanceOhm,
                  switchClosed: _ledInput.switchClosed,
                  ledOn: state.led1On,
                  ledBurst: state.anyBurst,
                  currentMa: state.totalCurrentMa,
                  brightness: state.led1Brightness,
                  flowMode: _flowMode,
                  phase: _anim.value,
                  isDark: isDark,
                ),
              ),
            ),
          ),
        ),
        const SizedBox(height: 14),
        MeasurementGrid(readings: state.measurements),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Main Power Switch S1', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
                  value: _ledInput.switchClosed,
                  onChanged: (v) => setState(() => _ledInput = _ledInput.copyWith(switchClosed: v)),
                ),
                SliderField(
                  label: 'Supply Voltage (Vs)',
                  value: _ledInput.supplyVoltage,
                  min: 1.5,
                  max: 12.0,
                  divisions: 21,
                  unit: 'V',
                  onChanged: (v) => setState(() => _ledInput = _ledInput.copyWith(supplyVoltage: v)),
                ),
                SliderField(
                  label: 'Resistor R1',
                  value: _ledInput.r1,
                  min: 47,
                  max: 2200,
                  divisions: 100,
                  unit: 'Ω',
                  helperText: 'Suggested ≥ ${state.recommendedResistorOhm} Ω · LED bursts > 35 mA',
                  onChanged: (v) => setState(() => _ledInput = _ledInput.copyWith(r1: v)),
                ),
                SliderField(
                  label: 'Resistor R2',
                  value: _ledInput.r2,
                  min: 47,
                  max: 2200,
                  divisions: 100,
                  unit: 'Ω',
                  onChanged: (v) => setState(() => _ledInput = _ledInput.copyWith(r2: v)),
                ),
                if (state.anyBurst) ...[
                  const SizedBox(height: 10),
                  FilledButton.icon(
                    style: FilledButton.styleFrom(backgroundColor: AppColors.burstRed),
                    onPressed: () {
                      final safeR = state.recommendedResistorOhm.clamp(330, 2200).toDouble();
                      setState(() => _ledInput = _ledInput.copyWith(r1: safeR, r2: safeR));
                    },
                    icon: const Icon(Icons.build_rounded, size: 18),
                    label: Text('Replace Burst LED (Set Safe R = ${state.recommendedResistorOhm.clamp(330, 2200)} Ω)'),
                  ),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildZenerLab(bool isDark) {
    final state = _znSim.evaluate(_znInput);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        StatusBanner(status: state.status),
        const SizedBox(height: 14),
        CircuitCanvasCard(
          title: 'Zener Diode Shunt Regulator',
          flowMode: _flowMode,
          onFlowModeChange: (m) => setState(() => _flowMode = m),
          paused: _paused,
          onTogglePause: _togglePause,
          onReset: () => setState(() => _znInput = _znSim.defaultInput),
          child: SizedBox(
            height: 245,
            child: AnimatedBuilder(
              animation: _anim,
              builder: (_, __) => CustomPaint(
                painter: _ZenerPainter(
                  input: _znInput,
                  state: state,
                  flowMode: _flowMode,
                  phase: _anim.value,
                  isDark: isDark,
                ),
              ),
            ),
          ),
        ),
        const SizedBox(height: 14),
        MeasurementGrid(readings: state.measurements),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Wrap(
                  spacing: 8,
                  children: [3.3, 5.1, 6.8, 9.1]
                      .map((vz) => ChoiceChip(
                            label: Text('${vz}V'),
                            selected: _znInput.zenerVoltage == vz,
                            onSelected: (_) => setState(() => _znInput = _znInput.copyWith(zenerVoltage: vz)),
                          ))
                      .toList(),
                ),
                const SizedBox(height: 12),
                SliderField(
                  label: 'Input Voltage (Vin)',
                  value: _znInput.inputVoltage,
                  min: 3,
                  max: 24,
                  divisions: 42,
                  unit: 'V',
                  helperText: 'Bursts Zener if power dissipation > 600 mW',
                  onChanged: (v) => setState(() => _znInput = _znInput.copyWith(inputVoltage: v)),
                ),
                SliderField(
                  label: 'Series Resistor (Rs)',
                  value: _znInput.seriesResistor,
                  min: 68,
                  max: 1000,
                  divisions: 46,
                  unit: 'Ω',
                  onChanged: (v) => setState(() => _znInput = _znInput.copyWith(seriesResistor: v)),
                ),
                SliderField(
                  label: 'Load Resistor (RL)',
                  value: _znInput.loadResistor,
                  min: 100,
                  max: 2000,
                  divisions: 38,
                  unit: 'Ω',
                  onChanged: (v) => setState(() => _znInput = _znInput.copyWith(loadResistor: v)),
                ),
                if (state.zenerBurst) ...[
                  const SizedBox(height: 10),
                  FilledButton.icon(
                    style: FilledButton.styleFrom(backgroundColor: AppColors.burstRed),
                    onPressed: () => setState(() => _znInput = _znSim.defaultInput),
                    icon: const Icon(Icons.build_rounded, size: 18),
                    label: const Text('Replace Burst Zener Diode'),
                  ),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildPowerSupplyLab(bool isDark) {
    final state = _psuSim.evaluate(_psuInput);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        StatusBanner(status: state.status),
        const SizedBox(height: 14),
        CircuitCanvasCard(
          title: '5-Stage AC-to-DC Linear Power Supply (${_psuInput.icName})',
          flowMode: _flowMode,
          onFlowModeChange: (m) => setState(() => _flowMode = m),
          paused: _paused,
          onTogglePause: _togglePause,
          onReset: () => setState(() => _psuInput = _psuSim.defaultInput),
          child: SizedBox(
            height: 250,
            child: AnimatedBuilder(
              animation: _anim,
              builder: (_, __) => CustomPaint(
                painter: _PowerSupplyPainter(
                  input: _psuInput,
                  state: state,
                  flowMode: _flowMode,
                  phase: _anim.value,
                  isDark: isDark,
                ),
              ),
            ),
          ),
        ),
        const SizedBox(height: 14),
        WaveformPanel(
          title: 'Oscilloscope — Stage Probe (${_psuInput.probeStage.name.toUpperCase()})',
          points: state.waveforms,
          inputLabel: 'Transformer Secondary AC',
          outputLabel: 'Probed Stage',
        ),
        const SizedBox(height: 14),
        MeasurementGrid(readings: state.measurements),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Wrap(
                  spacing: 8,
                  children: RegulatorIcType.values
                      .map((ic) => ChoiceChip(
                            label: Text(ic.name.toUpperCase()),
                            selected: _psuInput.regulatorIc == ic,
                            onSelected: (_) => setState(() => _psuInput = _psuInput.copyWith(regulatorIc: ic)),
                          ))
                      .toList(),
                ),
                const SizedBox(height: 10),
                SliderField(
                  label: 'Transformer Secondary Rating',
                  value: _psuInput.transformerSecV,
                  min: 9,
                  max: 24,
                  divisions: 15,
                  unit: 'Vrms',
                  helperText: '> 18 V AC or heavy load bursts LM78xx IC',
                  onChanged: (v) => setState(() => _psuInput = _psuInput.copyWith(transformerSecV: v)),
                ),
                SliderField(
                  label: 'Filter Capacitor C1',
                  value: _psuInput.filterCapacitorUf,
                  min: 100,
                  max: 2200,
                  divisions: 21,
                  unit: 'µF',
                  onChanged: (v) => setState(() => _psuInput = _psuInput.copyWith(filterCapacitorUf: v)),
                ),
                SliderField(
                  label: 'Load Resistance RL',
                  value: _psuInput.loadResistorOhm,
                  min: 25,
                  max: 1000,
                  divisions: 39,
                  unit: 'Ω',
                  onChanged: (v) => setState(() => _psuInput = _psuInput.copyWith(loadResistorOhm: v)),
                ),
                if (state.icBurst) ...[
                  const SizedBox(height: 10),
                  FilledButton.icon(
                    style: FilledButton.styleFrom(backgroundColor: AppColors.burstRed),
                    onPressed: () => setState(() => _psuInput = _psuSim.defaultInput),
                    icon: const Icon(Icons.build_rounded, size: 18),
                    label: Text('Replace Burst ${_psuInput.icName} Regulator IC'),
                  ),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildWheatstoneLab(bool isDark) {
    final state = _wbSim.evaluate(_wbInput);
    final absDiff = state.bridgeDiffV.abs();
    final progress = (absDiff / state.ledThresholdV).clamp(0.0, 1.0);
    final targetLed = state.pendingLedDirection == 'A_TO_B' ? 'LED A→B' : 'LED B→A';

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        StatusBanner(status: state.status),
        if (state.isBelowLedThreshold) ...[
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: isDark
                  ? const Color(0xFF451A03).withValues(alpha: 0.45)
                  : const Color(0xFFFFFBEB),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(
                color: isDark
                    ? const Color(0xFFD97706).withValues(alpha: 0.6)
                    : const Color(0xFFFCD34D),
              ),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Icon(
                      Icons.warning_amber_rounded,
                      size: 18,
                      color: isDark ? const Color(0xFFFBBF24) : const Color(0xFFD97706),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'Bridge Is Unbalanced — Why Are Both LEDs Still OFF?',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                          color: isDark ? const Color(0xFFFEF3C7) : const Color(0xFF78350F),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  'Even though the Wheatstone bridge is unbalanced (Node A = ${state.nodeAVoltage.toStringAsFixed(2)} V, Node B = ${state.nodeBVoltage.toStringAsFixed(2)} V), both LEDs remain OFF because the voltage difference |V_AB| = ${absDiff.toStringAsFixed(2)} V is not high enough to overcome the LED forward voltage threshold (Vf = ${state.ledThresholdV.toStringAsFixed(2)} V).',
                  style: TextStyle(
                    fontSize: 12.5,
                    height: 1.45,
                    color: isDark ? const Color(0xFFFDE68A) : const Color(0xFF92400E),
                  ),
                ),
                const SizedBox(height: 10),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '|V_AB| = ${absDiff.toStringAsFixed(2)} V (${(progress * 100).round()}% of Vf)',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                        color: isDark ? const Color(0xFFFDE68A) : const Color(0xFF92400E),
                      ),
                    ),
                    Text(
                      'Needs +${state.voltageShortfallV.toStringAsFixed(2)} V for $targetLed',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                        color: isDark ? const Color(0xFFFDE68A) : const Color(0xFF92400E),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                ClipRRect(
                  borderRadius: BorderRadius.circular(99),
                  child: LinearProgressIndicator(
                    value: progress,
                    minHeight: 7,
                    backgroundColor: isDark
                        ? const Color(0xFF78350F).withValues(alpha: 0.6)
                        : const Color(0xFFFDE68A),
                    valueColor: AlwaysStoppedAnimation<Color>(
                      isDark ? const Color(0xFFFBBF24) : const Color(0xFFD97706),
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                Align(
                  alignment: Alignment.centerRight,
                  child: FilledButton(
                    style: FilledButton.styleFrom(
                      backgroundColor: const Color(0xFFD97706),
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                    ),
                    onPressed: () {
                      setState(() {
                        if (state.pendingLedDirection == 'B_TO_A') {
                          if (_wbInput.r3 > 300) {
                            _wbInput = _wbInput.copyWith(r3: (_wbInput.r3 - 300).clamp(100, 2000));
                          } else if (_wbInput.r1 < 1700) {
                            _wbInput = _wbInput.copyWith(r1: (_wbInput.r1 + 300).clamp(100, 2000));
                          } else {
                            _wbInput = _wbInput.copyWith(
                              supplyVoltage: (_wbInput.supplyVoltage + 2).clamp(5, 12),
                            );
                          }
                        } else {
                          if (_wbInput.r1 > 300) {
                            _wbInput = _wbInput.copyWith(r1: (_wbInput.r1 - 300).clamp(100, 2000));
                          } else if (_wbInput.r3 < 1700) {
                            _wbInput = _wbInput.copyWith(r3: (_wbInput.r3 + 300).clamp(100, 2000));
                          } else {
                            _wbInput = _wbInput.copyWith(
                              supplyVoltage: (_wbInput.supplyVoltage + 2).clamp(5, 12),
                            );
                          }
                        }
                      });
                    },
                    child: Text('Push Past Vf ($targetLed)'),
                  ),
                ),
              ],
            ),
          ),
        ],
        const SizedBox(height: 14),
        MeasurementGrid(readings: state.measurements),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SliderField(label: 'Arm R1', value: _wbInput.r1, min: 100, max: 2000, divisions: 38, unit: 'Ω', onChanged: (v) => setState(() => _wbInput = _wbInput.copyWith(r1: v))),
                SliderField(label: 'Arm R2', value: _wbInput.r2, min: 100, max: 2000, divisions: 38, unit: 'Ω', onChanged: (v) => setState(() => _wbInput = _wbInput.copyWith(r2: v))),
                SliderField(label: 'Arm R3', value: _wbInput.r3, min: 100, max: 2000, divisions: 38, unit: 'Ω', onChanged: (v) => setState(() => _wbInput = _wbInput.copyWith(r3: v))),
                SliderField(label: 'Arm R4', value: _wbInput.r4, min: 100, max: 2000, divisions: 38, unit: 'Ω', onChanged: (v) => setState(() => _wbInput = _wbInput.copyWith(r4: v))),
                const SizedBox(height: 8),
                OutlinedButton(
                  onPressed: () => setState(() => _wbInput = _wbInput.copyWith(r4: state.expectedR4ForBalance.clamp(100, 2000))),
                  child: Text('Auto-Balance Bridge (Set R4 = ${state.expectedR4ForBalance.round()} Ω)'),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildClipperLab() {
    final state = _ccSim.evaluate(_ccInput);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: ClipperMode.values
              .map((m) => ChoiceChip(
                    label: Text(m.name),
                    selected: _ccInput.mode == m,
                    onSelected: (_) => setState(() => _ccInput = _ccInput.copyWith(mode: m)),
                  ))
              .toList(),
        ),
        const SizedBox(height: 14),
        StatusBanner(status: state.status),
        const SizedBox(height: 14),
        WaveformPanel(title: 'Dual-Channel Oscilloscope (V_in vs Shaped V_out)', points: state.waveforms),
        const SizedBox(height: 14),
        MeasurementGrid(readings: state.measurements),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: [
                SliderField(label: 'AC Input Peak (Vp)', value: _ccInput.peakInputV, min: 3, max: 12, divisions: 18, unit: 'V', onChanged: (v) => setState(() => _ccInput = _ccInput.copyWith(peakInputV: v))),
                SliderField(label: 'DC Bias Voltage', value: _ccInput.biasVoltage, min: -5, max: 5, divisions: 20, unit: 'V', onChanged: (v) => setState(() => _ccInput = _ccInput.copyWith(biasVoltage: v))),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildMultiplierLab() {
    final state = _vmSim.evaluate(_vmInput);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Wrap(
          spacing: 8,
          children: [
            ChoiceChip(label: const Text('Voltage Doubler (2×)'), selected: !_vmInput.isTripler, onSelected: (_) => setState(() => _vmInput = _vmInput.copyWith(isTripler: false))),
            ChoiceChip(label: const Text('Voltage Tripler (3×)'), selected: _vmInput.isTripler, onSelected: (_) => setState(() => _vmInput = _vmInput.copyWith(isTripler: true))),
          ],
        ),
        const SizedBox(height: 14),
        StatusBanner(status: state.status),
        const SizedBox(height: 14),
        WaveformPanel(title: 'AC Input vs Multiplied DC Output', points: state.waveforms),
        const SizedBox(height: 14),
        MeasurementGrid(readings: state.measurements),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: [
                SliderField(label: 'AC Input Peak (Vp)', value: _vmInput.acPeakV, min: 5, max: 20, divisions: 15, unit: 'V', onChanged: (v) => setState(() => _vmInput = _vmInput.copyWith(acPeakV: v))),
                SliderField(label: 'Stage Capacitance', value: _vmInput.capacitanceUf, min: 10, max: 470, divisions: 46, unit: 'µF', onChanged: (v) => setState(() => _vmInput = _vmInput.copyWith(capacitanceUf: v))),
                SliderField(label: 'Load Resistance', value: _vmInput.loadKOhm, min: 1, max: 20, divisions: 19, unit: 'kΩ', onChanged: (v) => setState(() => _vmInput = _vmInput.copyWith(loadKOhm: v))),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _ZenerPainter extends CustomPainter {
  final ZenerInput input;
  final ZenerState state;
  final CurrentFlowMode flowMode;
  final double phase;
  final bool isDark;

  const _ZenerPainter({
    required this.input,
    required this.state,
    required this.flowMode,
    required this.phase,
    required this.isDark,
  });

  @override
  void paint(Canvas canvas, Size size) {
    SchematicPrimitives.drawDotGrid(canvas, size, isDark);
    canvas.save();
    canvas.scale(size.width / 600.0, size.height / 245.0);

    SchematicPrimitives.drawAnimatedWire(
      canvas,
      const [Offset(90, 110), Offset(90, 60), Offset(490, 60), Offset(490, 195), Offset(90, 195), Offset(90, 154)],
      wireColor: AppColors.positiveRail,
      active: !state.zenerBurst,
      flowMode: flowMode,
      phase: phase,
    );
    SchematicPrimitives.drawAnimatedWire(
      canvas,
      const [Offset(330, 60), Offset(330, 195)],
      wireColor: AppColors.primarySky,
      active: state.isRegulating && !state.zenerBurst,
      flowMode: flowMode,
      phase: phase,
    );

    SchematicPrimitives.drawBattery(canvas, const Offset(90, 128), 'Vin', '${input.inputVoltage.toStringAsFixed(1)} V', isDark);
    SchematicPrimitives.drawResistor(canvas, const Offset(210, 60), 'Rs', '${input.seriesResistor.round()} Ω', isDark);
    SchematicPrimitives.drawResistor(canvas, const Offset(490, 128), 'RL', '${input.loadResistor.round()} Ω', isDark, vertical: true);

    // Zener diode symbol at (330, 128)
    final c = const Offset(330, 128);
    final tri = Path()
      ..moveTo(c.dx - 11, c.dy + 11)
      ..lineTo(c.dx + 11, c.dy + 11)
      ..lineTo(c.dx, c.dy - 11)
      ..close();
    canvas.drawPath(tri, Paint()..color = state.zenerBurst ? AppColors.slate700 : AppColors.primarySky.withValues(alpha: 0.25));
    canvas.drawPath(tri, Paint()..color = state.zenerBurst ? AppColors.burstRed : AppColors.primarySky..style = PaintingStyle.stroke..strokeWidth = 2.2);
    canvas.drawLine(c + const Offset(-13, -11), c + const Offset(13, -11), Paint()..color = state.zenerBurst ? AppColors.burstRed : AppColors.primarySky..strokeWidth = 2.4);

    if (state.zenerBurst) {
      SchematicPrimitives.drawBurstEffect(canvas, c, phase);
    }
    SchematicPrimitives.drawLabel(
      canvas,
      'Zener ${input.zenerVoltage}V ${state.zenerBurst ? '(BURST)' : ''}',
      c + const Offset(-72, -4),
      color: state.zenerBurst ? AppColors.burstRed : (isDark ? Colors.white : AppColors.slate900),
      bold: true,
    );
    SchematicPrimitives.drawLabel(
      canvas,
      'Vout = ${state.outputVoltage.toStringAsFixed(2)} V',
      const Offset(490, 38),
      color: state.zenerBurst ? AppColors.burstRed : AppColors.activeHigh,
      bold: true,
    );
    SchematicPrimitives.drawGround(canvas, const Offset(330, 205), isDark);
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _ZenerPainter oldDelegate) => true;
}

class _PowerSupplyPainter extends CustomPainter {
  final PowerSupplyInput input;
  final PowerSupplyState state;
  final CurrentFlowMode flowMode;
  final double phase;
  final bool isDark;

  const _PowerSupplyPainter({
    required this.input,
    required this.state,
    required this.flowMode,
    required this.phase,
    required this.isDark,
  });

  @override
  void paint(Canvas canvas, Size size) {
    SchematicPrimitives.drawDotGrid(canvas, size, isDark);
    canvas.save();
    canvas.scale(size.width / 680.0, size.height / 250.0);

    // AC Primary & Secondary wires (oscillating)
    SchematicPrimitives.drawAnimatedWire(
      canvas,
      const [Offset(70, 90), Offset(260, 90)],
      wireColor: AppColors.primarySky,
      active: true,
      flowMode: flowMode,
      phase: phase,
      isAc: true,
    );
    // Rectified bus to Regulator IC
    SchematicPrimitives.drawAnimatedWire(
      canvas,
      const [Offset(260, 90), Offset(430, 90)],
      wireColor: AppColors.positiveRail,
      active: true,
      flowMode: flowMode,
      phase: phase,
    );
    // Regulated output to Load LED
    SchematicPrimitives.drawAnimatedWire(
      canvas,
      const [Offset(468, 90), Offset(590, 90), Offset(590, 195), Offset(260, 195)],
      wireColor: AppColors.activeHigh,
      active: state.ledOn,
      flowMode: flowMode,
      phase: phase,
    );

    SchematicPrimitives.drawLabel(canvas, '230V AC\n→ ${input.transformerSecV.round()}V AC', const Offset(115, 130), color: isDark ? Colors.white : AppColors.slate900, bold: true);
    SchematicPrimitives.drawLabel(canvas, 'Bridge\n4×1N4007', const Offset(260, 130), color: isDark ? Colors.white : AppColors.slate900, bold: true);
    SchematicPrimitives.drawLabel(canvas, 'C1\n${input.filterCapacitorUf.round()} µF', const Offset(345, 140), color: AppColors.slate500, fontSize: 10);

    SchematicPrimitives.drawRegulatorIc(
      canvas,
      const Offset(430, 90),
      icName: input.icName,
      active: state.isRegulating,
      burst: state.icBurst,
      phase: phase,
      isDark: isDark,
    );

    SchematicPrimitives.drawLed(
      canvas,
      const Offset(590, 145),
      on: state.ledOn,
      burst: false,
      phase: phase,
      color: AppColors.activeHigh,
      label: 'Load',
      valueText: '${state.regulatedOutV.toStringAsFixed(1)} V',
      isDark: isDark,
      labelOffset: const Offset(-54, -4),
    );
    SchematicPrimitives.drawGround(canvas, const Offset(430, 205), isDark);
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _PowerSupplyPainter oldDelegate) => true;
}
