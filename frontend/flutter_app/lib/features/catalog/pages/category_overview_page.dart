import 'package:flutter/material.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/models/circuit_models.dart';
import '../../../data/circuit_catalog.dart';

class CategoryOverviewPage extends StatelessWidget {
  final CircuitCategory category;
  const CategoryOverviewPage({super.key, required this.category});

  @override
  Widget build(BuildContext context) {
    final circuits = CircuitCatalog.byCategory(category);
    final isDigital = category == CircuitCategory.digital;

    final (title, subtitle) = switch (category) {
      CircuitCategory.analog => (
          'Analog Electronics',
          'Master DC Ohm’s Law networks, precision Wheatstone bridges, diode wave shapers, voltage multipliers, Zener regulation, and linear AC-to-DC power supplies.',
        ),
      CircuitCategory.digital => (
          'Digital Electronics',
          'Explore Boolean logic gates, discrete NPN transistor switches, 2–4 variable Karnaugh maps, and universal NAND/NOR gate synthesis.',
        ),
      CircuitCategory.miniProjects => (
          'Mini Projects',
          'Independent, practical real-world builds that combine sensors, transistors, and visual/audio indicators.',
        ),
    };

    final buildRoute = switch (category) {
      CircuitCategory.analog => '/analog/build-your-own',
      CircuitCategory.digital => '/digital/build-logic-diagram',
      CircuitCategory.miniProjects => '/mini-projects/build-your-own',
    };

    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 1200),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 32),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Wrap(
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.start,
                spacing: 16,
                runSpacing: 14,
                children: [
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 680),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(title, style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w800)),
                        const SizedBox(height: 8),
                        Text(subtitle, style: const TextStyle(fontSize: 14.5, color: AppColors.slate500, height: 1.5)),
                      ],
                    ),
                  ),
                  if (isDigital)
                    Wrap(
                      spacing: 10,
                      runSpacing: 10,
                      children: [
                        FilledButton.icon(
                          onPressed: () => Navigator.pushNamed(context, '/digital/build-logic-diagram'),
                          icon: const Icon(Icons.account_tree_rounded, size: 16),
                          label: const Text('Logic Gate Diagram'),
                        ),
                        OutlinedButton.icon(
                          onPressed: () => Navigator.pushNamed(context, '/digital/build-board-sim'),
                          icon: const Icon(Icons.developer_board_rounded, size: 16),
                          label: const Text('Board Simulation'),
                        ),
                      ],
                    )
                  else
                    FilledButton.icon(
                      onPressed: () => Navigator.pushNamed(context, buildRoute),
                      icon: const Icon(Icons.build_rounded, size: 16),
                      label: const Text('Build Your Own'),
                    ),
                ],
              ),
              const SizedBox(height: 26),
              Wrap(
                spacing: 18,
                runSpacing: 18,
                children: [
                  ...circuits.map((c) {
                    final diffLabel = switch (c.difficulty) {
                      DifficultyLevel.beginner => 'Beginner',
                      DifficultyLevel.intermediate => 'Intermediate',
                      DifficultyLevel.applied => 'Applied Build',
                    };
                    return SizedBox(
                      width: 370,
                      child: Card(
                        margin: EdgeInsets.zero,
                        child: InkWell(
                          borderRadius: BorderRadius.circular(12),
                          onTap: () => Navigator.pushNamed(context, c.route),
                          child: Padding(
                            padding: const EdgeInsets.all(20),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    Text(diffLabel, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: AppColors.primarySky)),
                                    Text(c.estimatedMinutes, style: const TextStyle(fontSize: 11, color: AppColors.slate500)),
                                  ],
                                ),
                                const SizedBox(height: 10),
                                Text(c.title, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                                const SizedBox(height: 8),
                                Text(c.subtitle, style: const TextStyle(fontSize: 13, height: 1.45, color: AppColors.slate500)),
                                const SizedBox(height: 16),
                                Align(
                                  alignment: Alignment.centerRight,
                                  child: TextButton.icon(
                                    onPressed: () => Navigator.pushNamed(context, c.route),
                                    icon: const Icon(Icons.arrow_forward_rounded, size: 16),
                                    label: const Text('Open Lab'),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    );
                  }),
                  if (isDigital) ...[
                    _SandboxOptionCard(
                      badge: 'BUILD YOUR OWN · OPTION 1',
                      badgeColor: AppColors.primarySky,
                      title: 'Logic Gate Diagram',
                      description:
                          'Drag IEEE logic gates (AND, OR, NOT, NAND, NOR, XOR), toggle switches, clocks, and bulbs with live signal wires and auto truth tables.',
                      buttonLabel: 'Open Logic Diagram',
                      icon: Icons.account_tree_rounded,
                      onTap: () => Navigator.pushNamed(context, '/digital/build-logic-diagram'),
                    ),
                    _SandboxOptionCard(
                      badge: 'BUILD YOUR OWN · OPTION 2',
                      badgeColor: AppColors.activeHigh,
                      title: 'Board Simulation (Breadboard + Gate ICs)',
                      description:
                          'Snap real 74xx DIP-14 logic gate ICs (7408, 7432, 7404, 7400, 7402, 7486) across a solderless breadboard, wire +5V/GND & jumpers, and test live LEDs.',
                      buttonLabel: 'Open Board Simulation',
                      icon: Icons.developer_board_rounded,
                      onTap: () => Navigator.pushNamed(context, '/digital/build-board-sim'),
                    ),
                  ] else
                    _SandboxOptionCard(
                      badge: 'SANDBOX · ALL BASIC COMPONENTS',
                      badgeColor: AppColors.activeHigh,
                      title: 'Build Your Own $title',
                      description:
                          'Assemble basic components from the sidebar, wire them together, and see live simulated outputs.',
                      buttonLabel: 'Open Sandbox',
                      icon: Icons.build_rounded,
                      onTap: () => Navigator.pushNamed(context, buildRoute),
                    ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SandboxOptionCard extends StatelessWidget {
  final String badge;
  final Color badgeColor;
  final String title;
  final String description;
  final String buttonLabel;
  final IconData icon;
  final VoidCallback onTap;

  const _SandboxOptionCard({
    required this.badge,
    required this.badgeColor,
    required this.title,
    required this.description,
    required this.buttonLabel,
    required this.icon,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 370,
      child: Card(
        margin: EdgeInsets.zero,
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(badge, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: badgeColor)),
                const SizedBox(height: 10),
                Text(title, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                const SizedBox(height: 8),
                Text(description, style: const TextStyle(fontSize: 13, height: 1.45, color: AppColors.slate500)),
                const SizedBox(height: 16),
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton.icon(
                    onPressed: onTap,
                    icon: Icon(icon, size: 16),
                    label: Text(buttonLabel),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
