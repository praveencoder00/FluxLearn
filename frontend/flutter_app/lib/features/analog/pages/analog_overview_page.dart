import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/models/circuit_models.dart';
import '../../../data/circuit_catalog.dart';
import '../../../simulator/widgets/circuit_painters.dart';

class AnalogOverviewPage extends StatefulWidget {
  const AnalogOverviewPage({super.key});

  @override
  State<AnalogOverviewPage> createState() => _AnalogOverviewPageState();
}

class _AnalogOverviewPageState extends State<AnalogOverviewPage> {
  DifficultyLevel? _selectedDifficulty;

  static const Map<String, ({String formula, String focus})> _signatures = {
    'led-resistor-calculator': (
      formula: 'I = (Vs − Vf) / R',
      focus: 'Series & parallel DC networks · LED overcurrent burst',
    ),
    'wheatstone-bridge': (
      formula: 'R1 / R2 = R3 / R4',
      focus: 'Null balance detection · Anti-parallel directional LEDs',
    ),
    'clipper-clamper': (
      formula: 'Vout = Vbias ± 0.7 V',
      focus: 'Diode wave shaping · Dual-channel AC oscilloscope',
    ),
    'voltage-multiplier': (
      formula: 'Vout ≈ N · Vp − N · Vf',
      focus: 'Cockcroft–Walton 2× & 3× charge-pump ladder',
    ),
    'zener-regulator': (
      formula: 'Iz = Is − IL · Pz ≤ 500 mW',
      focus: 'Reverse breakdown shunt clamp · Thermal overload burst',
    ),
    'dc-power-supply': (
      formula: '230 V AC → 5.0 V DC',
      focus: '5-stage transformer, bridge, filter & LM78xx regulator',
    ),
  };

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final allLabs = CircuitCatalog.byCategory(CircuitCategory.analog);
    final filtered = _selectedDifficulty == null
        ? allLabs
        : allLabs.where((c) => c.difficulty == _selectedDifficulty).toList();
    final firstRoute = allLabs.isNotEmpty
        ? allLabs.first.route
        : '/analog/led-resistor-calculator';

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // ======================== FLOATING GLASS ANALOG HERO ========================
        Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 1140),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(24, 28, 24, 0),
              child: Container(
                decoration: BoxDecoration(
                  color: isDark
                      ? const Color(0xFF0F172A).withValues(alpha: 0.54)
                      : Colors.white.withValues(alpha: 0.72),
                  borderRadius: BorderRadius.circular(24),
                  border: Border.all(
                    color: isDark
                        ? Colors.white.withValues(alpha: 0.1)
                        : Colors.white.withValues(alpha: 0.9),
                  ),
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(24),
                  child: CustomPaint(
                    painter: _AnalogSineBackdropPainter(isDark: isDark),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 36),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Quiet Breadcrumb
                      Row(
                        children: [
                          InkWell(
                            onTap: () => Navigator.pushNamed(context, '/'),
                            child: const Text(
                              'Home',
                              style: TextStyle(fontSize: 12.5, color: AppColors.slate500),
                            ),
                          ),
                          const Padding(
                            padding: EdgeInsets.symmetric(horizontal: 8),
                            child: Text('/', style: TextStyle(fontSize: 12.5, color: AppColors.slate500)),
                          ),
                          Text(
                            'Analog Electronics',
                            style: TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w600,
                              color: isDark ? Colors.white : AppColors.slate900,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 28),

                      // Headline + Start Lab 01 CTA
                      LayoutBuilder(
                        builder: (context, constraints) {
                          final wide = constraints.maxWidth >= 760;
                          final titleBlock = Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const _AnalogFadeUp(
                                delayMs: 0,
                                child: Text(
                                  'CONTINUOUS SIGNALS CURRICULUM',
                                  style: TextStyle(
                                    fontSize: 11.5,
                                    letterSpacing: 1.9,
                                    fontWeight: FontWeight.w700,
                                    color: AppColors.primarySky,
                                  ),
                                ),
                              ),
                              const SizedBox(height: 14),
                              _AnalogFadeUp(
                                delayMs: 70,
                                child: RichText(
                                  text: TextSpan(
                                    style: TextStyle(
                                      fontSize: wide ? 46 : 34,
                                      fontWeight: FontWeight.w800,
                                      height: 1.06,
                                      letterSpacing: -1.3,
                                      color: isDark ? Colors.white : AppColors.slate950,
                                    ),
                                    children: [
                                      const TextSpan(text: 'Analog electronics,\n'),
                                      TextSpan(
                                        text: 'built from first principles.',
                                        style: TextStyle(
                                          color: isDark
                                              ? AppColors.slate500
                                              : const Color(0xFF94A3B8),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                              const SizedBox(height: 16),
                              const _AnalogFadeUp(
                                delayMs: 140,
                                child: ConstrainedBox(
                                  constraints: BoxConstraints(maxWidth: 560),
                                  child: Text(
                                    'Six progressive laboratories spanning Ohm’s law, balanced bridges, diode wave shapers, voltage multipliers, and regulated linear power supplies.',
                                    style: TextStyle(
                                      fontSize: 15.5,
                                      height: 1.55,
                                      color: AppColors.slate500,
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          );

                          final cta = _AnalogFadeUp(
                            delayMs: 200,
                            child: Wrap(
                              spacing: 12,
                              runSpacing: 12,
                              children: [
                                FilledButton.icon(
                                  style: FilledButton.styleFrom(
                                    backgroundColor: const Color(0xFF22D3EE),
                                    foregroundColor: const Color(0xFF020617),
                                    padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 18),
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(12),
                                    ),
                                  ),
                                  onPressed: () => Navigator.pushNamed(context, firstRoute),
                                  icon: const Icon(Icons.north_east_rounded, size: 17),
                                  label: const Text(
                                    'Start Lab 01',
                                    style: TextStyle(fontWeight: FontWeight.w800),
                                  ),
                                ),
                                OutlinedButton.icon(
                                  style: OutlinedButton.styleFrom(
                                    padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 18),
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(12),
                                    ),
                                  ),
                                  onPressed: () => Navigator.pushNamed(context, '/analog/build-your-own'),
                                  icon: const Icon(Icons.build_rounded, size: 17),
                                  label: const Text(
                                    'Build Your Own',
                                    style: TextStyle(fontWeight: FontWeight.w800),
                                  ),
                                ),
                              ],
                            ),
                          );

                          if (wide) {
                            return Row(
                              crossAxisAlignment: CrossAxisAlignment.end,
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Expanded(child: titleBlock),
                                const SizedBox(width: 24),
                                cta,
                              ],
                            );
                          }
                          return Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              titleBlock,
                              const SizedBox(height: 24),
                              cta,
                            ],
                          );
                        },
                      ),

                      const SizedBox(height: 40),

                      // Metric Strip + Interactive Difficulty Filter
                      Container(
                        padding: const EdgeInsets.only(top: 26),
                        decoration: BoxDecoration(
                          border: Border(
                            top: BorderSide(
                              color: isDark ? AppColors.slate800 : AppColors.slate200,
                            ),
                          ),
                        ),
                        child: Wrap(
                          alignment: WrapAlignment.spaceBetween,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          spacing: 24,
                          runSpacing: 18,
                          children: [
                            Wrap(
                              spacing: 28,
                              runSpacing: 12,
                              children: [
                                _InlineMetric('0${allLabs.length}', 'Interactive Labs'),
                                const _InlineMetric('112m', 'Guided Study Time'),
                                const _InlineMetric('05', 'Stages per Circuit'),
                              ],
                            ),
                            Container(
                              padding: const EdgeInsets.all(4),
                              decoration: BoxDecoration(
                                color: isDark
                                    ? Colors.white.withValues(alpha: 0.05)
                                    : Colors.white.withValues(alpha: 0.72),
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(
                                  color: isDark
                                      ? Colors.white.withValues(alpha: 0.1)
                                      : const Color(0xFFCBD5E1),
                                ),
                              ),
                              child: Wrap(
                                spacing: 4,
                                children: [
                                  _FilterTab(
                                    label: 'All',
                                    active: _selectedDifficulty == null,
                                    onTap: () => setState(() => _selectedDifficulty = null),
                                  ),
                                  _FilterTab(
                                    label: 'Beginner',
                                    active: _selectedDifficulty == DifficultyLevel.beginner,
                                    onTap: () => setState(
                                      () => _selectedDifficulty = DifficultyLevel.beginner,
                                    ),
                                  ),
                                  _FilterTab(
                                    label: 'Intermediate',
                                    active: _selectedDifficulty == DifficultyLevel.intermediate,
                                    onTap: () => setState(
                                      () => _selectedDifficulty = DifficultyLevel.intermediate,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    ),

        // ======================== MAIN CONTENT BODY ========================
        Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 1140),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 64),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // 2-Column Editorial Lab Gallery
                  LayoutBuilder(
                    builder: (context, constraints) {
                      final cols = constraints.maxWidth >= 820 ? 2 : 1;
                      final cardWidth = cols == 2
                          ? (constraints.maxWidth - 24) / 2
                          : constraints.maxWidth;

                      return Wrap(
                        spacing: 24,
                        runSpacing: 24,
                        children: [
                          ...List.generate(filtered.length, (idx) {
                            final lab = filtered[idx];
                            final originalIdx = allLabs.indexOf(lab) + 1;
                            final sig = _signatures[lab.id];
                            return SizedBox(
                              width: cardWidth,
                              child: _AnalogFadeUp(
                                delayMs: idx * 65,
                                child: _AnalogLabCard(
                                  indexLabel: originalIdx.toString().padLeft(2, '0'),
                                  circuit: lab,
                                  formula: sig?.formula ?? '',
                                  focus: sig?.focus ?? '',
                                ),
                              ),
                            );
                          }),
                          SizedBox(
                            width: constraints.maxWidth,
                            child: Card(
                              margin: EdgeInsets.zero,
                              child: Padding(
                                padding: const EdgeInsets.all(22),
                                child: Wrap(
                                  alignment: WrapAlignment.spaceBetween,
                                  crossAxisAlignment: WrapCrossAlignment.center,
                                  spacing: 16,
                                  runSpacing: 12,
                                  children: [
                                    const Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text('Build Your Own Analog Circuit', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                                        SizedBox(height: 4),
                                        Text('Open the Tinkercad-style sandbox with all basic components in the sidebar.', style: TextStyle(fontSize: 13, color: AppColors.slate500)),
                                      ],
                                    ),
                                    FilledButton.icon(
                                      onPressed: () => Navigator.pushNamed(context, '/analog/build-your-own'),
                                      icon: const Icon(Icons.build_rounded, size: 16),
                                      label: const Text('Open Sandbox'),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ],
                      );
                    },
                  ),

                  const SizedBox(height: 84),

                  // 3-Phase Recommended Sequence
                  const _AnalogFadeUp(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'RECOMMENDED SEQUENCE',
                          style: TextStyle(
                            fontSize: 11,
                            letterSpacing: 1.8,
                            fontWeight: FontWeight.w700,
                            color: AppColors.primarySky,
                          ),
                        ),
                        SizedBox(height: 8),
                        Text(
                          'Three phases to analog fluency.',
                          style: TextStyle(
                            fontSize: 30,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.7,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 30),
                  LayoutBuilder(
                    builder: (context, constraints) {
                      final phases = [
                        _PhaseColumn(
                          phase: 'Phase I',
                          title: 'DC Foundations',
                          summary:
                              'Master current limiting, series-parallel intuition, and null bridge balance.',
                          links: const [
                            ('01', 'LED & Resistor Configurations', '/analog/led-resistor-calculator'),
                            ('02', 'Wheatstone Bridge', '/analog/wheatstone-bridge'),
                          ],
                        ),
                        _PhaseColumn(
                          phase: 'Phase II',
                          title: 'Diode Wave Shaping',
                          summary:
                              'Sculpt AC waveforms with biased clippers, clampers, and charge-pump ladders.',
                          links: const [
                            ('03', 'Clipper & Clamper Circuits', '/analog/clipper-clamper'),
                            ('04', 'Voltage Multipliers', '/analog/voltage-multiplier'),
                          ],
                        ),
                        _PhaseColumn(
                          phase: 'Phase III',
                          title: 'Power Regulation',
                          summary:
                              'Stabilize fluctuating rails from shunt Zener references to linear power supplies.',
                          links: const [
                            ('05', 'Zener Diode Voltage Regulator', '/analog/zener-regulator'),
                            ('06', 'AC-to-DC Regulated Power Supply', '/analog/dc-power-supply'),
                          ],
                        ),
                      ];

                      if (constraints.maxWidth >= 820) {
                        return Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(child: _AnalogFadeUp(delayMs: 40, child: phases[0])),
                            const SizedBox(width: 28),
                            Expanded(child: _AnalogFadeUp(delayMs: 110, child: phases[1])),
                            const SizedBox(width: 28),
                            Expanded(child: _AnalogFadeUp(delayMs: 180, child: phases[2])),
                          ],
                        );
                      }
                      return Column(
                        children: [
                          _AnalogFadeUp(delayMs: 40, child: phases[0]),
                          const SizedBox(height: 24),
                          _AnalogFadeUp(delayMs: 100, child: phases[1]),
                          const SizedBox(height: 24),
                          _AnalogFadeUp(delayMs: 160, child: phases[2]),
                        ],
                      );
                    },
                  ),

                  const SizedBox(height: 84),

                  // Signature Frosted Glass Analog Workbench Band
                  _AnalogFadeUp(
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 36, vertical: 42),
                      decoration: BoxDecoration(
                        color: isDark
                            ? const Color(0xFF0F172A).withValues(alpha: 0.56)
                            : const Color(0xFF0F172A).withValues(alpha: 0.9),
                        borderRadius: BorderRadius.circular(24),
                        border: Border.all(color: Colors.white.withValues(alpha: 0.12)),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              const Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      'INSIDE EVERY ANALOG LAB',
                                      style: TextStyle(
                                        fontSize: 11,
                                        letterSpacing: 1.8,
                                        fontWeight: FontWeight.w700,
                                        color: AppColors.primarySkyLight,
                                      ),
                                    ),
                                    SizedBox(height: 8),
                                    Text(
                                      'Built like a real benchtop instrument.',
                                      style: TextStyle(
                                        fontSize: 24,
                                        fontWeight: FontWeight.w800,
                                        letterSpacing: -0.5,
                                        color: Colors.white,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              TextButton.icon(
                                onPressed: () => Navigator.pushNamed(context, '/mini-projects'),
                                style: TextButton.styleFrom(
                                  foregroundColor: const Color(0xFFCBD5E1),
                                ),
                                icon: const Icon(Icons.north_east_rounded, size: 15),
                                label: const Text(
                                  'Apply in Mini Projects',
                                  style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 26),
                          Divider(color: Colors.white.withValues(alpha: 0.1), height: 1),
                          const SizedBox(height: 28),
                          const Wrap(
                            spacing: 36,
                            runSpacing: 26,
                            children: [
                              _WorkbenchPillar(
                                icon: Icons.show_chart_rounded,
                                title: 'Multi-Stage Oscilloscope',
                                summary:
                                    'Overlay AC inputs, clipped peaks, clamped baselines, and rectified ripple traces in real time.',
                              ),
                              _WorkbenchPillar(
                                icon: Icons.local_fire_department_rounded,
                                title: 'Safe Overvoltage Bursts',
                                summary:
                                    'Drive LEDs, Zener diodes, or LM78xx regulator ICs past safe ratings—then replace in one click.',
                              ),
                              _WorkbenchPillar(
                                icon: Icons.bolt_rounded,
                                title: 'Dual Current Polarity',
                                summary:
                                    'Switch seamlessly between physical electron drift (− → +) and conventional current (+ → −).',
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _AnalogSineBackdropPainter extends CustomPainter {
  final bool isDark;
  const _AnalogSineBackdropPainter({required this.isDark});

  @override
  void paint(Canvas canvas, Size size) {
    final p1 = Paint()
      ..color = (isDark ? AppColors.primarySkyLight : AppColors.primarySky)
          .withValues(alpha: isDark ? 0.12 : 0.08)
      ..strokeWidth = 1.4
      ..style = PaintingStyle.stroke;

    final path = Path();
    for (double x = 0; x <= size.width; x += 6) {
      final t = (x / size.width) * math.pi * 4;
      final y = size.height * 0.52 + math.sin(t) * (size.height * 0.22);
      if (x == 0) {
        path.moveTo(x, y);
      } else {
        path.lineTo(x, y);
      }
    }
    canvas.drawPath(path, p1);
  }

  @override
  bool shouldRepaint(covariant _AnalogSineBackdropPainter oldDelegate) =>
      oldDelegate.isDark != isDark;
}

class _InlineMetric extends StatelessWidget {
  final String value;
  final String label;
  const _InlineMetric(this.value, this.label);

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.baseline,
      textBaseline: TextBaseline.alphabetic,
      children: [
        Text(value, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800)),
        const SizedBox(width: 7),
        Text(label, style: const TextStyle(fontSize: 12, color: AppColors.slate500)),
      ],
    );
  }
}

class _FilterTab extends StatelessWidget {
  final String label;
  final bool active;
  final VoidCallback onTap;

  const _FilterTab({
    required this.label,
    required this.active,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return InkWell(
      borderRadius: BorderRadius.circular(8),
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
        decoration: BoxDecoration(
          color: active ? (isDark ? AppColors.slate800 : Colors.white) : Colors.transparent,
          borderRadius: BorderRadius.circular(8),
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: active
                ? (isDark ? Colors.white : AppColors.slate950)
                : AppColors.slate500,
          ),
        ),
      ),
    );
  }
}

class _AnalogLabCard extends StatefulWidget {
  final String indexLabel;
  final CircuitDefinition circuit;
  final String formula;
  final String focus;

  const _AnalogLabCard({
    required this.indexLabel,
    required this.circuit,
    required this.formula,
    required this.focus,
  });

  @override
  State<_AnalogLabCard> createState() => _AnalogLabCardState();
}

class _AnalogLabCardState extends State<_AnalogLabCard> {
  bool _hovered = false;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final diffLabel = switch (widget.circuit.difficulty) {
      DifficultyLevel.beginner => 'Beginner',
      DifficultyLevel.intermediate => 'Intermediate',
      DifficultyLevel.applied => 'Applied Build',
    };

    return MouseRegion(
      onEnter: (_) => setState(() => _hovered = true),
      onExit: (_) => setState(() => _hovered = false),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeOutCubic,
        transform: Matrix4.translationValues(0, _hovered ? -4 : 0, 0),
        decoration: BoxDecoration(
          color: isDark
              ? const Color(0xFF0F172A).withValues(alpha: 0.54)
              : Colors.white.withValues(alpha: 0.74),
          borderRadius: BorderRadius.circular(18),
          border: Border.all(
            color: _hovered
                ? const Color(0xFF10B981).withValues(alpha: 0.45)
                : (isDark
                    ? Colors.white.withValues(alpha: 0.09)
                    : Colors.white.withValues(alpha: 0.9)),
          ),
          boxShadow: _hovered
              ? [
                  BoxShadow(
                    color: const Color(0xFF10B981).withValues(alpha: isDark ? 0.2 : 0.12),
                    blurRadius: 28,
                    offset: const Offset(0, 14),
                  ),
                ]
              : null,
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(18),
          onTap: () => Navigator.pushNamed(context, widget.circuit.route),
          child: Padding(
            padding: const EdgeInsets.all(22),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Miniature Schematic Stage
                Container(
                  height: 152,
                  width: double.infinity,
                  decoration: BoxDecoration(
                    color: isDark
                        ? const Color(0xFF060C1A).withValues(alpha: 0.8)
                        : const Color(0xFFF1F5F9).withValues(alpha: 0.8),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: isDark
                          ? Colors.white.withValues(alpha: 0.09)
                          : const Color(0xFFCBD5E1).withValues(alpha: 0.7),
                    ),
                  ),
                  child: CustomPaint(
                    painter: _AnalogMiniPlatePainter(
                      circuitId: widget.circuit.id,
                      isDark: isDark,
                    ),
                  ),
                ),
                const SizedBox(height: 18),

                // Unboxed Editorial Metadata + Formula
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        Text(
                          widget.indexLabel,
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: AppColors.primarySky,
                          ),
                        ),
                        const Text(' · ', style: TextStyle(color: AppColors.slate500)),
                        Text(
                          diffLabel,
                          style: const TextStyle(fontSize: 12, color: AppColors.slate500),
                        ),
                        const Text(' · ', style: TextStyle(color: AppColors.slate500)),
                        Text(
                          widget.circuit.estimatedMinutes,
                          style: const TextStyle(fontSize: 12, color: AppColors.slate500),
                        ),
                      ],
                    ),
                    if (widget.formula.isNotEmpty)
                      Flexible(
                        child: Text(
                          widget.formula,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 11,
                            fontFamily: 'monospace',
                            color: AppColors.slate500,
                          ),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 10),
                Text(
                  widget.circuit.title,
                  style: TextStyle(
                    fontSize: 19,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.3,
                    color: _hovered
                        ? AppColors.primarySky
                        : (isDark ? Colors.white : AppColors.slate950),
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  widget.circuit.subtitle,
                  style: const TextStyle(
                    fontSize: 13.5,
                    height: 1.5,
                    color: AppColors.slate500,
                  ),
                ),
                if (widget.focus.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Text(
                    widget.focus,
                    style: const TextStyle(fontSize: 12, color: AppColors.slate500),
                  ),
                ],
                const SizedBox(height: 18),
                const Divider(height: 1),
                const SizedBox(height: 14),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text(
                      'Enter Laboratory',
                      style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700),
                    ),
                    Row(
                      children: [
                        const Text(
                          '5 Stages',
                          style: TextStyle(fontSize: 11.5, color: AppColors.slate500),
                        ),
                        const SizedBox(width: 6),
                        Icon(
                          Icons.north_east_rounded,
                          size: 16,
                          color: _hovered ? AppColors.primarySky : AppColors.slate500,
                        ),
                      ],
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _AnalogMiniPlatePainter extends CustomPainter {
  final String circuitId;
  final bool isDark;

  const _AnalogMiniPlatePainter({required this.circuitId, required this.isDark});

  @override
  void paint(Canvas canvas, Size size) {
    final strokeMain = Paint()
      ..color = isDark ? const Color(0xFF94A3B8) : const Color(0xFF334155)
      ..strokeWidth = 2
      ..style = PaintingStyle.stroke;

    final skyPaint = Paint()
      ..color = AppColors.primarySky
      ..strokeWidth = 2.2
      ..style = PaintingStyle.stroke;

    final emeraldPaint = Paint()
      ..color = AppColors.activeHigh
      ..strokeWidth = 2.4
      ..style = PaintingStyle.stroke;

    final amberPaint = Paint()
      ..color = AppColors.warningAmber
      ..strokeWidth = 2.4
      ..style = PaintingStyle.stroke;

    final w = size.width;
    final h = size.height;

    if (circuitId == 'led-resistor-calculator') {
      final rect = Rect.fromLTRB(w * 0.2, h * 0.24, w * 0.8, h * 0.78);
      canvas.drawRect(rect, strokeMain);
      SchematicPrimitives.drawBattery(canvas, Offset(w * 0.2, h * 0.51), '', '9V', isDark);
      SchematicPrimitives.drawResistor(canvas, Offset(w * 0.5, h * 0.24), '', '330 Ω', isDark, ohms: 330);
      SchematicPrimitives.drawLed(
        canvas,
        Offset(w * 0.8, h * 0.51),
        on: true,
        burst: false,
        phase: 0,
        color: AppColors.activeHigh,
        label: '',
        valueText: '',
        isDark: isDark,
      );
    } else if (circuitId == 'wheatstone-bridge') {
      final diamond = Path()
        ..moveTo(w * 0.5, h * 0.14)
        ..lineTo(w * 0.78, h * 0.5)
        ..lineTo(w * 0.5, h * 0.86)
        ..lineTo(w * 0.22, h * 0.5)
        ..close();
      canvas.drawPath(diamond, strokeMain);
      canvas.drawLine(Offset(w * 0.22, h * 0.5), Offset(w * 0.78, h * 0.5), skyPaint);
      // 4 realistic 1 kΩ resistors (Brown-Black-Red-Gold) on bridge arms
      SchematicPrimitives.drawResistor(canvas, Offset(w * 0.36, h * 0.32), '', '', isDark, ohms: 1000);
      SchematicPrimitives.drawResistor(canvas, Offset(w * 0.64, h * 0.32), '', '', isDark, ohms: 1000);
      SchematicPrimitives.drawResistor(canvas, Offset(w * 0.36, h * 0.68), '', '', isDark, ohms: 1000);
      SchematicPrimitives.drawResistor(canvas, Offset(w * 0.64, h * 0.68), '', '', isDark, ohms: 1000);
      SchematicPrimitives.drawLed(
        canvas,
        Offset(w * 0.5, h * 0.5),
        on: false,
        burst: false,
        phase: 0,
        color: AppColors.activeHigh,
        label: '',
        valueText: '',
        isDark: isDark,
      );
    } else if (circuitId == 'clipper-clamper') {
      final sine = Path();
      final clipped = Path();
      for (double x = w * 0.1; x <= w * 0.9; x += 3) {
        final t = ((x - w * 0.1) / (w * 0.8)) * math.pi * 4;
        final sy = h * 0.52 - math.sin(t) * (h * 0.34);
        final cy = math.max(h * 0.34, sy);
        if (x == w * 0.1) {
          sine.moveTo(x, sy);
          clipped.moveTo(x, cy);
        } else {
          sine.lineTo(x, sy);
          clipped.lineTo(x, cy);
        }
      }
      canvas.drawPath(sine, skyPaint..color = AppColors.primarySky.withValues(alpha: 0.45));
      canvas.drawPath(clipped, amberPaint);
    } else if (circuitId == 'voltage-multiplier') {
      final base = Path();
      for (double x = w * 0.1; x <= w * 0.9; x += 3) {
        final t = ((x - w * 0.1) / (w * 0.8)) * math.pi * 4;
        final y = h * 0.72 - math.sin(t) * (h * 0.14);
        if (x == w * 0.1) {
          base.moveTo(x, y);
        } else {
          base.lineTo(x, y);
        }
      }
      canvas.drawPath(base, skyPaint..color = AppColors.primarySky.withValues(alpha: 0.45));
      canvas.drawLine(Offset(w * 0.1, h * 0.26), Offset(w * 0.9, h * 0.26), emeraldPaint);
    } else if (circuitId == 'zener-regulator') {
      canvas.drawLine(Offset(w * 0.18, h * 0.28), Offset(w * 0.82, h * 0.28), strokeMain);
      canvas.drawLine(Offset(w * 0.18, h * 0.74), Offset(w * 0.82, h * 0.74), strokeMain);
      canvas.drawLine(Offset(w * 0.56, h * 0.28), Offset(w * 0.56, h * 0.74), skyPaint);
      canvas.drawLine(Offset(w * 0.82, h * 0.28), Offset(w * 0.82, h * 0.74), strokeMain);
      SchematicPrimitives.drawBattery(canvas, Offset(w * 0.18, h * 0.51), '', '12V', isDark);
      SchematicPrimitives.drawResistor(canvas, Offset(w * 0.38, h * 0.28), '', '', isDark, ohms: 220);
      SchematicPrimitives.drawResistor(canvas, Offset(w * 0.82, h * 0.51), '', '', isDark, vertical: true, ohms: 500);
    } else {
      // 5-stage power supply blocks
      for (int i = 0; i < 4; i++) {
        final left = w * (0.12 + i * 0.2);
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromLTWH(left, h * 0.32, w * 0.15, h * 0.36),
            const Radius.circular(6),
          ),
          i == 3 ? emeraldPaint : strokeMain,
        );
      }
    }
  }

  @override
  bool shouldRepaint(covariant _AnalogMiniPlatePainter oldDelegate) =>
      oldDelegate.circuitId != circuitId || oldDelegate.isDark != isDark;
}

class _PhaseColumn extends StatelessWidget {
  final String phase;
  final String title;
  final String summary;
  final List<(String, String, String)> links;

  const _PhaseColumn({
    required this.phase,
    required this.title,
    required this.summary,
    required this.links,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: isDark
            ? const Color(0xFF0F172A).withValues(alpha: 0.52)
            : Colors.white.withValues(alpha: 0.72),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: isDark
              ? Colors.white.withValues(alpha: 0.09)
              : Colors.white.withValues(alpha: 0.9),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            phase,
            style: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: AppColors.primarySky,
            ),
          ),
          const SizedBox(height: 6),
          Text(title, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
          const SizedBox(height: 6),
          Text(summary, style: const TextStyle(fontSize: 13.5, height: 1.5, color: AppColors.slate500)),
          const SizedBox(height: 14),
          ...links.map(
            (entry) => InkWell(
              borderRadius: BorderRadius.circular(8),
              onTap: () => Navigator.pushNamed(context, entry.$3),
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 7),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Row(
                        children: [
                          Text(
                            entry.$1,
                            style: const TextStyle(
                              fontSize: 11.5,
                              fontFamily: 'monospace',
                              color: AppColors.slate500,
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              entry.$2,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const Icon(Icons.north_east_rounded, size: 14, color: AppColors.slate500),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _WorkbenchPillar extends StatelessWidget {
  final IconData icon;
  final String title;
  final String summary;

  const _WorkbenchPillar({
    required this.icon,
    required this.title,
    required this.summary,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 310,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.08),
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: Colors.white.withValues(alpha: 0.1)),
            ),
            child: Icon(icon, color: AppColors.primarySkyLight, size: 20),
          ),
          const SizedBox(height: 14),
          Text(title, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: Colors.white)),
          const SizedBox(height: 6),
          Text(summary, style: const TextStyle(fontSize: 13.5, height: 1.5, color: Color(0xFF94A3B8))),
        ],
      ),
    );
  }
}

class _AnalogFadeUp extends StatefulWidget {
  final Widget child;
  final int delayMs;
  const _AnalogFadeUp({required this.child, this.delayMs = 0});

  @override
  State<_AnalogFadeUp> createState() => _AnalogFadeUpState();
}

class _AnalogFadeUpState extends State<_AnalogFadeUp> {
  bool _visible = false;
  ScrollPosition? _scrollPosition;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _scrollPosition?.removeListener(_checkVisibility);
    _scrollPosition = Scrollable.maybeOf(context)?.position;
    _scrollPosition?.addListener(_checkVisibility);
    WidgetsBinding.instance.addPostFrameCallback((_) => _checkVisibility());
  }

  void _checkVisibility() {
    if (_visible || !mounted) return;
    final box = context.findRenderObject() as RenderBox?;
    if (box == null || !box.hasSize) return;
    final topY = box.localToGlobal(Offset.zero).dy;
    final screenH = MediaQuery.sizeOf(context).height;
    if (topY < screenH * 0.95) {
      if (widget.delayMs == 0) {
        setState(() => _visible = true);
      } else {
        Future.delayed(Duration(milliseconds: widget.delayMs), () {
          if (mounted) setState(() => _visible = true);
        });
      }
    }
  }

  @override
  void dispose() {
    _scrollPosition?.removeListener(_checkVisibility);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedOpacity(
      opacity: _visible ? 1.0 : 0.0,
      duration: const Duration(milliseconds: 560),
      curve: Curves.easeOutCubic,
      child: AnimatedSlide(
        offset: _visible ? Offset.zero : const Offset(0, 0.07),
        duration: const Duration(milliseconds: 560),
        curve: Curves.easeOutCubic,
        child: widget.child,
      ),
    );
  }
}
