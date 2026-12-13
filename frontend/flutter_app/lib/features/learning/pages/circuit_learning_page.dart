import 'package:flutter/material.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/models/circuit_models.dart';
import '../../analog/widgets/analog_simulator_panel.dart';
import '../../builder/breadboard_ic_workbench.dart';
import '../../builder/circuit_builder_workbench.dart';
import '../../builder/logic_diagram_workbench.dart';
import '../../digital/widgets/digital_simulator_panel.dart';
import '../../mini_projects/widgets/mini_project_simulator_panel.dart';

class CircuitLearningPage extends StatefulWidget {
  final CircuitDefinition circuit;
  const CircuitLearningPage({super.key, required this.circuit});

  @override
  State<CircuitLearningPage> createState() => _CircuitLearningPageState();
}

class _CircuitLearningPageState extends State<CircuitLearningPage> {
  LearningStage _stage = LearningStage.understand;
  bool _digitalBoardMode = false;
  final Map<String, int> _selectedAnswers = {};

  @override
  Widget build(BuildContext context) {
    final c = widget.circuit;
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 1200),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 28),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(c.title, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w800)),
                        const SizedBox(height: 6),
                        Text(c.subtitle, style: const TextStyle(fontSize: 14, color: AppColors.slate500)),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  FilledButton.icon(
                    onPressed: () => setState(() => _stage = LearningStage.build),
                    icon: const Icon(Icons.build_rounded, size: 16),
                    label: const Text('Build Your Own'),
                  ),
                ],
              ),
              const SizedBox(height: 20),

              // 5-Stage Learning Stepper
              SegmentedButton<LearningStage>(
                segments: const [
                  ButtonSegment(value: LearningStage.understand, label: Text('1. Understand')),
                  ButtonSegment(value: LearningStage.construct, label: Text('2. Construct')),
                  ButtonSegment(value: LearningStage.simulate, label: Text('3. Simulate')),
                  ButtonSegment(value: LearningStage.master, label: Text('4. Master')),
                  ButtonSegment(value: LearningStage.build, label: Text('5. Build Your Own')),
                ],
                selected: {_stage},
                onSelectionChanged: (s) => setState(() => _stage = s.first),
              ),
              const SizedBox(height: 24),

              switch (_stage) {
                LearningStage.understand => _buildUnderstand(c),
                LearningStage.construct => _buildConstruct(c),
                LearningStage.simulate => _buildSimulate(c),
                LearningStage.master => _buildMaster(c),
                LearningStage.build => _buildCustomSandbox(c),
              },
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildCustomSandbox(CircuitDefinition c) {
    if (c.category != CircuitCategory.digital) {
      return CircuitBuilderWorkbench(
        category: c.category,
        topicId: c.id,
        title: '${c.shortTitle} — Build Your Own',
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Align(
          alignment: Alignment.centerLeft,
          child: SegmentedButton<bool>(
            segments: const [
              ButtonSegment(
                value: false,
                icon: Icon(Icons.account_tree_rounded, size: 16),
                label: Text('Logic Gate Diagram'),
              ),
              ButtonSegment(
                value: true,
                icon: Icon(Icons.developer_board_rounded, size: 16),
                label: Text('Board Simulation (Breadboard + Gate ICs)'),
              ),
            ],
            selected: {_digitalBoardMode},
            onSelectionChanged: (s) => setState(() => _digitalBoardMode = s.first),
          ),
        ),
        const SizedBox(height: 14),
        if (_digitalBoardMode)
          BreadboardIcWorkbench(title: '${c.shortTitle} — Board Simulation')
        else
          LogicDiagramWorkbench(title: '${c.shortTitle} — Logic Gate Diagram'),
      ],
    );
  }

  Widget _buildUnderstand(CircuitDefinition c) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _InfoCard('What It Is', c.whatItIs),
        const SizedBox(height: 12),
        _InfoCard('Why Engineers Use It', c.whyUsed),
        const SizedBox(height: 12),
        _InfoCard('How It Works', c.howItWorks),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Real-World Applications & Key Concepts', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
                const SizedBox(height: 10),
                ...c.realWorldApplications.map((a) => Padding(
                      padding: const EdgeInsets.only(bottom: 4),
                      child: Text('• $a', style: const TextStyle(fontSize: 13)),
                    )),
                const Divider(height: 24),
                ...c.keyConcepts.map((k) => Padding(
                      padding: const EdgeInsets.only(bottom: 4),
                      child: Text('✓ $k', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                    )),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        Align(
          alignment: Alignment.centerRight,
          child: FilledButton.icon(
            onPressed: () => setState(() => _stage = LearningStage.construct),
            icon: const Icon(Icons.arrow_forward_rounded, size: 18),
            label: const Text('Next: Stage 2 — Construct & Calculate'),
          ),
        ),
      ],
    );
  }

  Widget _buildConstruct(CircuitDefinition c) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Components & Wiring Steps', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                const SizedBox(height: 12),
                ...c.components.map((comp) => ListTile(
                      contentPadding: EdgeInsets.zero,
                      dense: true,
                      leading: CircleAvatar(
                        radius: 18,
                        backgroundColor: AppColors.primarySky.withValues(alpha: 0.14),
                        child: Text(comp.symbolCode, style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w800, color: AppColors.primarySky)),
                      ),
                      title: Text('${comp.name} (${comp.typicalValue})', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
                      subtitle: Text(comp.role, style: const TextStyle(fontSize: 12)),
                    )),
                const Divider(height: 24),
                ...List.generate(
                  c.connectionSteps.length,
                  (i) => Padding(
                    padding: const EdgeInsets.only(bottom: 6),
                    child: Text('${i + 1}. ${c.connectionSteps[i]}', style: const TextStyle(fontSize: 13)),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        // Structured Calculation Panel (Given -> Formula -> Substitution -> Result)
        ...c.calculations.map(
          (calc) => Card(
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Calculation Guide: ${calc.title}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 6),
                  Text(calc.problemStatement, style: const TextStyle(fontSize: 13, color: AppColors.slate500)),
                  const SizedBox(height: 12),
                  Text('Given: ${calc.given.join('  ·  ')}', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600)),
                  const SizedBox(height: 8),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: AppColors.primarySky.withValues(alpha: 0.08),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text('Formula:  ${calc.formula}', style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800, color: AppColors.primarySky)),
                  ),
                  const SizedBox(height: 10),
                  ...calc.substitutionSteps.map((s) => Text('→ $s', style: const TextStyle(fontSize: 13))),
                  const SizedBox(height: 10),
                  Text('Final Result: ${calc.finalResult}', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: AppColors.activeHigh)),
                  const SizedBox(height: 6),
                  Text('Standard Component Choice: ${calc.standardPartChoice}', style: const TextStyle(fontSize: 12.5)),
                  Text('Parameter Effect: ${calc.parameterEffect}', style: const TextStyle(fontSize: 12.5, color: AppColors.slate500)),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(height: 16),
        Align(
          alignment: Alignment.centerRight,
          child: FilledButton.icon(
            onPressed: () => setState(() => _stage = LearningStage.simulate),
            icon: const Icon(Icons.play_arrow_rounded, size: 18),
            label: const Text('Next: Stage 3 — Interactive Simulator'),
          ),
        ),
      ],
    );
  }

  Widget _buildSimulate(CircuitDefinition c) {
    final simWidget = switch (c.category) {
      CircuitCategory.analog => AnalogSimulatorPanel(circuitId: c.id),
      CircuitCategory.digital => DigitalSimulatorPanel(circuitId: c.id),
      CircuitCategory.miniProjects => MiniProjectSimulatorPanel(circuitId: c.id),
    };
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        simWidget,
        const SizedBox(height: 18),
        Align(
          alignment: Alignment.centerRight,
          child: FilledButton.icon(
            onPressed: () => setState(() => _stage = LearningStage.master),
            icon: const Icon(Icons.verified_outlined, size: 18),
            label: const Text('Next: Stage 4 — Master & Quiz'),
          ),
        ),
      ],
    );
  }

  Widget _buildMaster(CircuitDefinition c) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const Text('What-If Guided Experiments', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
        const SizedBox(height: 10),
        ...c.whatIfExperiments.map(
          (exp) => Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(exp.title, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800)),
                    const SizedBox(height: 4),
                    Text('Try This: ${exp.action}', style: const TextStyle(fontSize: 13, color: AppColors.primarySky, fontWeight: FontWeight.w600)),
                    const SizedBox(height: 4),
                    Text(exp.predictionPrompt, style: const TextStyle(fontSize: 13)),
                    const SizedBox(height: 6),
                    Text('Expected Outcome: ${exp.expectedObservation}', style: const TextStyle(fontSize: 12.5, color: AppColors.slate500)),
                  ],
                ),
              ),
            ),
          ),
        ),
        const SizedBox(height: 16),
        const Text('Self-Check Concept Quiz', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
        const SizedBox(height: 10),
        ...c.quiz.map((q) {
          final chosen = _selectedAnswers[q.id];
          final answered = chosen != null;
          final isCorrect = chosen == q.correctIndex;
          return Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(q.prompt, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 10),
                  ...List.generate(q.options.length, (i) {
                    return RadioListTile<int>(
                      contentPadding: EdgeInsets.zero,
                      dense: true,
                      value: i,
                      groupValue: chosen,
                      title: Text(q.options[i], style: const TextStyle(fontSize: 13)),
                      onChanged: (v) {
                        if (v != null) setState(() => _selectedAnswers[q.id] = v);
                      },
                    );
                  }),
                  if (answered) ...[
                    const Divider(),
                    Text(
                      isCorrect ? 'Correct! ${q.explanation}' : 'Not quite. ${q.explanation}',
                      style: TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w700,
                        color: isCorrect ? AppColors.activeHigh : AppColors.burstRed,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text('Simulator Verification: ${q.expectedSimulatorOutcome}', style: const TextStyle(fontSize: 12, color: AppColors.slate500)),
                  ],
                ],
              ),
            ),
          );
        }),
      ],
    );
  }
}

class _InfoCard extends StatelessWidget {
  final String title;
  final String body;
  const _InfoCard(this.title, this.body);

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
            const SizedBox(height: 6),
            Text(body, style: const TextStyle(fontSize: 13.5, height: 1.55)),
          ],
        ),
      ),
    );
  }
}
