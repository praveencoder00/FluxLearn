import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import '../models/simulation_models.dart';

class CircuitCanvasCard extends StatelessWidget {
  final String title;
  final CurrentFlowMode flowMode;
  final ValueChanged<CurrentFlowMode> onFlowModeChange;
  final bool paused;
  final VoidCallback onTogglePause;
  final VoidCallback onReset;
  final Widget child;

  const CircuitCanvasCard({
    super.key,
    required this.title,
    required this.flowMode,
    required this.onFlowModeChange,
    required this.paused,
    required this.onTogglePause,
    required this.onReset,
    required this.child,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            child: Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 10,
              runSpacing: 8,
              children: [
                Text(title, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
                Wrap(
                  spacing: 6,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    SegmentedButton<CurrentFlowMode>(
                      showSelectedIcon: false,
                      style: const ButtonStyle(
                        visualDensity: VisualDensity.compact,
                        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      ),
                      segments: const [
                        ButtonSegment(value: CurrentFlowMode.both, label: Text('Both', style: TextStyle(fontSize: 11))),
                        ButtonSegment(value: CurrentFlowMode.electrons, label: Text('e⁻', style: TextStyle(fontSize: 11))),
                        ButtonSegment(value: CurrentFlowMode.conventional, label: Text('+→−', style: TextStyle(fontSize: 11))),
                      ],
                      selected: {flowMode},
                      onSelectionChanged: (s) => onFlowModeChange(s.first),
                    ),
                    IconButton.outlined(
                      tooltip: paused ? 'Resume Animation' : 'Pause Animation',
                      onPressed: onTogglePause,
                      icon: Icon(paused ? Icons.play_arrow : Icons.pause, size: 18),
                      visualDensity: VisualDensity.compact,
                    ),
                    IconButton.outlined(
                      tooltip: 'Reset Parameters',
                      onPressed: onReset,
                      icon: const Icon(Icons.refresh, size: 18),
                      visualDensity: VisualDensity.compact,
                    ),
                  ],
                ),
              ],
            ),
          ),
          const Divider(height: 1),
          Container(
            color: isDark ? AppColors.slate950 : AppColors.slate50,
            child: child,
          ),
          const Divider(height: 1),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
            child: Wrap(
              spacing: 16,
              runSpacing: 6,
              children: const [
                _LegendDot(color: AppColors.electronCyan, text: 'Electrons (− → +)'),
                _LegendDot(color: AppColors.conventionalAmber, text: 'Conventional (+ → −)'),
                _LegendDot(color: AppColors.positiveRail, text: '+V Rail'),
                _LegendDot(color: AppColors.groundRail, text: 'GND'),
                _LegendDot(color: AppColors.burstRed, text: 'Burst Overload'),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _LegendDot extends StatelessWidget {
  final Color color;
  final String text;
  const _LegendDot({required this.color, required this.text});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 9,
          height: 9,
          decoration: BoxDecoration(color: color, shape: BoxShape.circle),
        ),
        const SizedBox(width: 6),
        Text(text, style: const TextStyle(fontSize: 11)),
      ],
    );
  }
}

class StatusBanner extends StatelessWidget {
  final SimulationStatus status;
  const StatusBanner({super.key, required this.status});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final (bg, border, fg, icon) = switch (status.level) {
      StatusLevel.danger => (
          isDark ? const Color(0xFF450A0A) : const Color(0xFFFEF2F2),
          AppColors.burstRed,
          isDark ? const Color(0xFFFCA5A5) : const Color(0xFF991B1B),
          Icons.local_fire_department_rounded,
        ),
      StatusLevel.warning => (
          isDark ? const Color(0xFF451A03) : const Color(0xFFFFFBEB),
          AppColors.warningAmber,
          isDark ? const Color(0xFFFCD34D) : const Color(0xFF92400E),
          Icons.warning_amber_rounded,
        ),
      StatusLevel.nominal => (
          isDark ? const Color(0xFF064E3B) : const Color(0xFFECFDF5),
          AppColors.activeHigh,
          isDark ? const Color(0xFF6EE7B7) : const Color(0xFF065F46),
          Icons.check_circle_outline_rounded,
        ),
      StatusLevel.idle => (
          isDark ? AppColors.slate900 : AppColors.slate100,
          isDark ? AppColors.slate700 : AppColors.slate200,
          isDark ? AppColors.slate200 : AppColors.slate700,
          Icons.info_outline_rounded,
        ),
    };

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: border.withValues(alpha: 0.55)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: fg, size: 19),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(status.label, style: TextStyle(color: fg, fontSize: 13, fontWeight: FontWeight.w700)),
                const SizedBox(height: 2),
                Text(status.detail, style: TextStyle(color: fg.withValues(alpha: 0.9), fontSize: 12)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class MeasurementGrid extends StatelessWidget {
  final List<MeasurementReading> readings;
  const MeasurementGrid({super.key, required this.readings});

  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: 10,
      runSpacing: 10,
      children: readings.map((r) {
        final color = r.status == StatusLevel.danger
            ? AppColors.burstRed
            : r.status == StatusLevel.warning
                ? AppColors.warningAmber
                : Theme.of(context).colorScheme.onSurface;
        return SizedBox(
          width: 155,
          child: Card(
            margin: EdgeInsets.zero,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(r.label, style: const TextStyle(fontSize: 11, color: AppColors.slate500)),
                  const SizedBox(height: 4),
                  Text(
                    r.formatted,
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                      color: color,
                      fontFeatures: const [FontFeature.tabularFigures()],
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      }).toList(),
    );
  }
}

class SliderField extends StatelessWidget {
  final String label;
  final double value;
  final double min;
  final double max;
  final int? divisions;
  final String unit;
  final String? helperText;
  final ValueChanged<double> onChanged;

  const SliderField({
    super.key,
    required this.label,
    required this.value,
    required this.min,
    required this.max,
    this.divisions,
    required this.unit,
    this.helperText,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(label, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
            Text(
              '${value % 1 == 0 ? value.toStringAsFixed(0) : value.toStringAsFixed(1)} $unit',
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
            ),
          ],
        ),
        Slider(
          value: value.clamp(min, max),
          min: min,
          max: max,
          divisions: divisions,
          onChanged: onChanged,
        ),
        if (helperText != null)
          Text(helperText!, style: const TextStyle(fontSize: 11, color: AppColors.slate500)),
      ],
    );
  }
}
