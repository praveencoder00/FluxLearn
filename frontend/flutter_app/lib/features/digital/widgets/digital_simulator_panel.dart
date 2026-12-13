import 'package:flutter/material.dart';
import '../../../core/constants/app_colors.dart';
import '../../../simulator/models/simulation_models.dart';
import '../../../simulator/services/digital_simulator_service.dart';
import '../../../simulator/widgets/circuit_canvas.dart';
import '../../../simulator/widgets/circuit_painters.dart';

class DigitalSimulatorPanel extends StatefulWidget {
  final String circuitId;
  const DigitalSimulatorPanel({super.key, required this.circuitId});

  @override
  State<DigitalSimulatorPanel> createState() => _DigitalSimulatorPanelState();
}

class _DigitalSimulatorPanelState extends State<DigitalSimulatorPanel>
    with SingleTickerProviderStateMixin {
  late final AnimationController _anim;
  CurrentFlowMode _flowMode = CurrentFlowMode.both;
  bool _paused = false;

  final _gateSim = LogicGateSimulatorService();
  late LogicGateInput _gateInput = _gateSim.defaultInput;

  final _bjtSim = TransistorGateSimulatorService();
  late TransistorGateInput _bjtInput = _bjtSim.defaultInput;

  int _kmapVars = 3;
  bool _kmapPos = false;
  List<int> _kmapCells = [0, 0, 1, 1, 0, 0, 1, 1];

  @override
  void initState() {
    super.initState();
    if (widget.circuitId == 'universal-gates') {
      _kmapVars = 4;
      _kmapCells = [1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0];
    }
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
      'logic-gates' => _buildLogicGateLab(isDark),
      'transistor-logic-gates' => _buildTransistorGateLab(isDark),
      'karnaugh-maps' || 'universal-gates' => _buildKMapLab(),
      _ => _buildLogicGateLab(isDark),
    };
  }

  Widget _buildLogicGateLab(bool isDark) {
    final state = _gateSim.evaluate(_gateInput);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: LogicGateType.values
              .map((g) => ChoiceChip(
                    label: Text(g.label),
                    selected: _gateInput.gate == g,
                    onSelected: (_) => setState(() => _gateInput = _gateInput.copyWith(gate: g)),
                  ))
              .toList(),
        ),
        const SizedBox(height: 14),
        StatusBanner(status: state.status),
        const SizedBox(height: 14),
        CircuitCanvasCard(
          title: '${_gateInput.gate.label} Gate (${_gateInput.gate.expression})',
          flowMode: _flowMode,
          onFlowModeChange: (m) => setState(() => _flowMode = m),
          paused: _paused,
          onTogglePause: _togglePause,
          onReset: () => setState(() => _gateInput = _gateSim.defaultInput),
          child: SizedBox(
            height: 240,
            child: AnimatedBuilder(
              animation: _anim,
              builder: (_, __) => CustomPaint(
                painter: _LogicGatePainter(
                  input: _gateInput,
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
                  spacing: 12,
                  runSpacing: 8,
                  children: [
                    FilledButton.tonal(
                      onPressed: () => setState(() => _gateInput = _gateInput.copyWith(inputA: !_gateInput.inputA)),
                      child: Text('Button A: ${_gateInput.inputA ? 'HIGH (1)' : 'LOW (0)'}'),
                    ),
                    if (!_gateInput.gate.isUnary)
                      FilledButton.tonal(
                        onPressed: () => setState(() => _gateInput = _gateInput.copyWith(inputB: !_gateInput.inputB)),
                        child: Text('Button B: ${_gateInput.inputB ? 'HIGH (1)' : 'LOW (0)'}'),
                      ),
                  ],
                ),
                const SizedBox(height: 12),
                SliderField(
                  label: 'IC Supply Voltage (VCC)',
                  value: _gateInput.vcc,
                  min: 3.3,
                  max: 9.0,
                  divisions: 57,
                  unit: 'V',
                  helperText: '5.0 V nominal · Bursts 74HC IC > 6.5 V',
                  onChanged: (v) => setState(() => _gateInput = _gateInput.copyWith(vcc: v)),
                ),
                if (state.icBurst) ...[
                  const SizedBox(height: 10),
                  FilledButton.icon(
                    style: FilledButton.styleFrom(backgroundColor: AppColors.burstRed),
                    onPressed: () => setState(() => _gateInput = _gateInput.copyWith(vcc: 5.0)),
                    icon: const Icon(Icons.build_rounded, size: 18),
                    label: const Text('Replace Burst 74HC Logic IC (Reset VCC = 5.0 V)'),
                  ),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildTransistorGateLab(bool isDark) {
    final state = _bjtSim.evaluate(_bjtInput);
    final isUnary = _bjtInput.gate == TransistorGateType.not;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Wrap(
          spacing: 8,
          children: TransistorGateType.values
              .map((g) => ChoiceChip(
                    label: Text('Transistor ${g.name.toUpperCase()}'),
                    selected: _bjtInput.gate == g,
                    onSelected: (_) => setState(() => _bjtInput = _bjtInput.copyWith(gate: g)),
                  ))
              .toList(),
        ),
        const SizedBox(height: 14),
        StatusBanner(status: state.status),
        const SizedBox(height: 14),
        CircuitCanvasCard(
          title: 'Discrete NPN Transistor ${_bjtInput.gate.name.toUpperCase()} Gate',
          flowMode: _flowMode,
          onFlowModeChange: (m) => setState(() => _flowMode = m),
          paused: _paused,
          onTogglePause: _togglePause,
          onReset: () => setState(() => _bjtInput = _bjtSim.defaultInput),
          child: SizedBox(
            height: 245,
            child: AnimatedBuilder(
              animation: _anim,
              builder: (_, __) => CustomPaint(
                painter: _TransistorGatePainter(
                  input: _bjtInput,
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
                  spacing: 12,
                  children: [
                    FilledButton.tonal(
                      onPressed: () => setState(() => _bjtInput = _bjtInput.copyWith(inputA: !_bjtInput.inputA)),
                      child: Text('Input A: ${_bjtInput.inputA ? '1' : '0'}'),
                    ),
                    if (!isUnary)
                      FilledButton.tonal(
                        onPressed: () => setState(() => _bjtInput = _bjtInput.copyWith(inputB: !_bjtInput.inputB)),
                        child: Text('Input B: ${_bjtInput.inputB ? '1' : '0'}'),
                      ),
                  ],
                ),
                const SizedBox(height: 12),
                SliderField(
                  label: 'Supply Voltage (VCC)',
                  value: _bjtInput.vcc,
                  min: 3,
                  max: 15,
                  divisions: 24,
                  unit: 'V',
                  helperText: 'High VCC with low Rc bursts NPN transistor or LED',
                  onChanged: (v) => setState(() => _bjtInput = _bjtInput.copyWith(vcc: v)),
                ),
                SliderField(
                  label: 'Base Resistor (Rb)',
                  value: _bjtInput.rbKOhm,
                  min: 0.5,
                  max: 100,
                  divisions: 199,
                  unit: 'kΩ',
                  onChanged: (v) => setState(() => _bjtInput = _bjtInput.copyWith(rbKOhm: v)),
                ),
                SliderField(
                  label: 'Collector Resistor (Rc)',
                  value: _bjtInput.rcOhm,
                  min: 50,
                  max: 2200,
                  divisions: 43,
                  unit: 'Ω',
                  onChanged: (v) => setState(() => _bjtInput = _bjtInput.copyWith(rcOhm: v)),
                ),
                if (state.anyBurst) ...[
                  const SizedBox(height: 10),
                  FilledButton.icon(
                    style: FilledButton.styleFrom(backgroundColor: AppColors.burstRed),
                    onPressed: () => setState(() => _bjtInput = _bjtSim.defaultInput),
                    icon: const Icon(Icons.build_rounded, size: 18),
                    label: const Text('Replace Burst Component (Safe 5 V Preset)'),
                  ),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildKMapLab() {
    final solution = solveKMap(_kmapCells, _kmapVars, isPos: _kmapPos);
    final rowLabels = _kmapVars == 4 ? ['00', '01', '11', '10'] : ['0', '1'];
    final colLabels = _kmapVars == 2 ? ['0', '1'] : ['00', '01', '11', '10'];
    final colBits = _kmapVars == 2 ? 1 : 2;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Wrap(
              spacing: 10,
              runSpacing: 8,
              children: [
                if (widget.circuitId == 'karnaugh-maps') ...[
                  ChoiceChip(
                    label: const Text('2-Var Map'),
                    selected: _kmapVars == 2,
                    onSelected: (_) => setState(() {
                      _kmapVars = 2;
                      _kmapCells = [0, 1, 1, 1];
                    }),
                  ),
                  ChoiceChip(
                    label: const Text('3-Var Map'),
                    selected: _kmapVars == 3,
                    onSelected: (_) => setState(() {
                      _kmapVars = 3;
                      _kmapCells = [0, 0, 1, 1, 0, 0, 1, 1];
                    }),
                  ),
                ],
                ChoiceChip(
                  label: const Text('SOP (Group 1s)'),
                  selected: !_kmapPos,
                  onSelected: (_) => setState(() => _kmapPos = false),
                ),
                ChoiceChip(
                  label: const Text('POS (Group 0s)'),
                  selected: _kmapPos,
                  onSelected: (_) => setState(() => _kmapPos = true),
                ),
              ],
            ),
            const SizedBox(height: 16),
            Text(
              'Simplified ${_kmapPos ? 'POS' : 'SOP'} Expression:  Y = ${solution.expression}',
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: AppColors.primarySky),
            ),
            const SizedBox(height: 14),
            Table(
              border: TableBorder.all(color: AppColors.slate200),
              children: [
                TableRow(
                  children: [
                    const Padding(padding: EdgeInsets.all(8), child: Text('Gray', textAlign: TextAlign.center, style: TextStyle(fontWeight: FontWeight.w700, fontSize: 11))),
                    ...colLabels.map((c) => Padding(padding: const EdgeInsets.all(8), child: Text(c, textAlign: TextAlign.center, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12)))),
                  ],
                ),
                ...List.generate(rowLabels.length, (r) {
                  final rGray = int.parse(rowLabels[r], radix: 2);
                  return TableRow(
                    children: [
                      Padding(padding: const EdgeInsets.all(10), child: Text(rowLabels[r], textAlign: TextAlign.center, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12))),
                      ...List.generate(colLabels.length, (c) {
                        final cGray = int.parse(colLabels[c], radix: 2);
                        final idx = (rGray << colBits) | cGray;
                        final val = _kmapCells[idx];
                        return InkWell(
                          onTap: () => setState(() {
                            final next = List<int>.from(_kmapCells);
                            next[idx] = val == 1 ? 0 : 1;
                            _kmapCells = next;
                          }),
                          child: Container(
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            color: val == 1 ? AppColors.primarySky.withValues(alpha: 0.16) : null,
                            child: Column(
                              children: [
                                Text('$val', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                                Text('m$idx', style: const TextStyle(fontSize: 10, color: AppColors.slate500)),
                              ],
                            ),
                          ),
                        );
                      }),
                    ],
                  );
                }),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _LogicGatePainter extends CustomPainter {
  final LogicGateInput input;
  final LogicGateState state;
  final CurrentFlowMode flowMode;
  final double phase;
  final bool isDark;

  const _LogicGatePainter({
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
    canvas.scale(size.width / 600.0, size.height / 240.0);

    // Input wires
    SchematicPrimitives.drawAnimatedWire(
      canvas,
      input.gate.isUnary
          ? const [Offset(90, 120), Offset(250, 120)]
          : const [Offset(90, 96), Offset(250, 96)],
      wireColor: input.inputA ? AppColors.activeHigh : AppColors.slate500,
      active: input.inputA && !state.icBurst,
      flowMode: flowMode,
      phase: phase,
    );
    if (!input.gate.isUnary) {
      SchematicPrimitives.drawAnimatedWire(
        canvas,
        const [Offset(90, 144), Offset(250, 144)],
        wireColor: input.inputB ? AppColors.activeHigh : AppColors.slate500,
        active: input.inputB && !state.icBurst,
        flowMode: flowMode,
        phase: phase,
      );
    }

    // Output wire
    SchematicPrimitives.drawAnimatedWire(
      canvas,
      const [Offset(328, 120), Offset(490, 120), Offset(490, 200)],
      wireColor: state.output ? AppColors.activeHigh : AppColors.slate500,
      active: state.output && !state.icBurst,
      flowMode: flowMode,
      phase: phase,
    );

    // VCC power pin label
    canvas.drawLine(const Offset(290, 62), const Offset(290, 95), Paint()..color = AppColors.positiveRail..strokeWidth = 2.2);
    SchematicPrimitives.drawLabel(
      canvas,
      'VCC = ${input.vcc.toStringAsFixed(1)} V',
      const Offset(290, 48),
      color: state.icBurst ? AppColors.burstRed : AppColors.positiveRail,
      bold: true,
    );

    SchematicPrimitives.drawLabel(canvas, 'A=${input.inputA ? 1 : 0}', Offset(62, input.gate.isUnary ? 120 : 96), color: isDark ? Colors.white : AppColors.slate900, bold: true);
    if (!input.gate.isUnary) {
      SchematicPrimitives.drawLabel(canvas, 'B=${input.inputB ? 1 : 0}', const Offset(62, 144), color: isDark ? Colors.white : AppColors.slate900, bold: true);
    }

    SchematicPrimitives.drawLogicGate(
      canvas,
      const Offset(290, 120),
      gateLabel: input.gate.label,
      outputHigh: state.output,
      burst: state.icBurst,
      phase: phase,
      isDark: isDark,
    );

    SchematicPrimitives.drawResistor(canvas, const Offset(410, 120), '330 Ω', '', isDark);
    SchematicPrimitives.drawLed(
      canvas,
      const Offset(490, 165),
      on: state.output,
      burst: false,
      phase: phase,
      color: AppColors.activeHigh,
      label: 'Y',
      valueText: state.icBurst ? 'IC BURST' : state.output ? 'HIGH (1)' : 'LOW (0)',
      isDark: isDark,
      labelOffset: const Offset(56, 0),
    );
    SchematicPrimitives.drawGround(canvas, const Offset(490, 210), isDark);
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _LogicGatePainter oldDelegate) => true;
}

class _TransistorGatePainter extends CustomPainter {
  final TransistorGateInput input;
  final TransistorGateState state;
  final CurrentFlowMode flowMode;
  final double phase;
  final bool isDark;

  const _TransistorGatePainter({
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
      const [Offset(300, 38), Offset(490, 38)],
      wireColor: AppColors.positiveRail,
      active: !state.transistorBurst,
      flowMode: flowMode,
      phase: phase,
    );
    SchematicPrimitives.drawAnimatedWire(
      canvas,
      const [Offset(300, 38), Offset(300, 212)],
      wireColor: AppColors.positiveRail,
      active: state.q1Conducting && !state.transistorBurst,
      flowMode: flowMode,
      phase: phase,
    );
    SchematicPrimitives.drawAnimatedWire(
      canvas,
      const [Offset(300, 122), Offset(490, 122), Offset(490, 212)],
      wireColor: state.outputHigh ? AppColors.activeHigh : AppColors.slate500,
      active: state.outputHigh && !state.anyBurst,
      flowMode: flowMode,
      phase: phase,
    );

    SchematicPrimitives.drawLabel(canvas, '+${input.vcc.toStringAsFixed(1)} V (VCC)', const Offset(300, 24), color: AppColors.positiveRail, bold: true);
    SchematicPrimitives.drawResistor(canvas, const Offset(300, 78), 'Rc', '${input.rcOhm.round()} Ω', isDark, vertical: true);
    SchematicPrimitives.drawResistor(canvas, const Offset(190, 152), 'Rb', '${input.rbKOhm.toStringAsFixed(1)} kΩ', isDark);

    SchematicPrimitives.drawTransistor(
      canvas,
      const Offset(290, 152),
      conducting: state.q1Conducting,
      burst: state.transistorBurst,
      phase: phase,
      label: 'Q1',
      isDark: isDark,
    );

    SchematicPrimitives.drawLed(
      canvas,
      const Offset(490, 165),
      on: state.outputHigh,
      burst: state.ledBurst,
      phase: phase,
      color: AppColors.activeHigh,
      label: 'Y',
      valueText: '${state.outputVoltage.toStringAsFixed(1)} V',
      isDark: isDark,
      labelOffset: const Offset(56, 0),
    );
    SchematicPrimitives.drawGround(canvas, const Offset(300, 218), isDark);
    SchematicPrimitives.drawGround(canvas, const Offset(490, 218), isDark);
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _TransistorGatePainter oldDelegate) => true;
}
