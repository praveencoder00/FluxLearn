import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import '../../core/models/circuit_models.dart';
import 'breadboard_ic_workbench.dart';
import 'circuit_builder_workbench.dart';
import 'logic_diagram_workbench.dart';

enum DigitalBuildMode { logicDiagram, boardSim }

class BuilderPage extends StatefulWidget {
  final CircuitCategory category;
  final DigitalBuildMode initialDigitalMode;

  const BuilderPage({
    super.key,
    required this.category,
    this.initialDigitalMode = DigitalBuildMode.logicDiagram,
  });

  @override
  State<BuilderPage> createState() => _BuilderPageState();
}

class _BuilderPageState extends State<BuilderPage> {
  late DigitalBuildMode _digitalMode;

  @override
  void initState() {
    super.initState();
    _digitalMode = widget.initialDigitalMode;
  }

  @override
  void didUpdateWidget(covariant BuilderPage oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.initialDigitalMode != widget.initialDigitalMode) {
      _digitalMode = widget.initialDigitalMode;
    }
  }

  @override
  Widget build(BuildContext context) {
    final (title, backRoute) = switch (widget.category) {
      CircuitCategory.analog => ('Analog Electronics', '/analog'),
      CircuitCategory.digital => ('Digital Electronics', '/digital'),
      CircuitCategory.miniProjects => ('Mini Projects', '/mini-projects'),
    };

    final isDigital = widget.category == CircuitCategory.digital;

    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 1220),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Align(
                alignment: Alignment.centerLeft,
                child: TextButton.icon(
                  onPressed: () => Navigator.pushNamed(context, backRoute),
                  icon: const Icon(Icons.arrow_back_rounded, size: 16),
                  label: Text('Back to $title'),
                ),
              ),
              const SizedBox(height: 6),
              Wrap(
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: 16,
                runSpacing: 12,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        isDigital
                            ? (_digitalMode == DigitalBuildMode.logicDiagram
                                ? 'Digital — Logic Gate Diagram'
                                : 'Digital — Board Simulation (Breadboard + Gate ICs)')
                            : 'Build Your Own — $title',
                        style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        isDigital
                            ? (_digitalMode == DigitalBuildMode.logicDiagram
                                ? 'Assemble logic gates, toggle switches, clocks, and displays to test live Boolean circuits.'
                                : 'Place 74xx DIP-14 Gate ICs onto a realistic solderless breadboard, wire Vcc/GND & jumpers, and test live outputs.')
                            : 'Pick basic components from the sidebar, wire them onto the workbench, and simulate live outputs.',
                        style: const TextStyle(fontSize: 13.5, color: AppColors.slate500),
                      ),
                    ],
                  ),
                  if (isDigital)
                    SegmentedButton<DigitalBuildMode>(
                      segments: const [
                        ButtonSegment(
                          value: DigitalBuildMode.logicDiagram,
                          icon: Icon(Icons.account_tree_rounded, size: 16),
                          label: Text('Logic Gate Diagram'),
                        ),
                        ButtonSegment(
                          value: DigitalBuildMode.boardSim,
                          icon: Icon(Icons.developer_board_rounded, size: 16),
                          label: Text('Board Simulation'),
                        ),
                      ],
                      selected: {_digitalMode},
                      onSelectionChanged: (s) => setState(() => _digitalMode = s.first),
                    ),
                ],
              ),
              const SizedBox(height: 18),
              if (isDigital)
                (_digitalMode == DigitalBuildMode.logicDiagram
                    ? const LogicDiagramWorkbench()
                    : const BreadboardIcWorkbench())
              else
                CircuitBuilderWorkbench(category: widget.category, title: '$title Workbench'),
            ],
          ),
        ),
      ),
    );
  }
}
