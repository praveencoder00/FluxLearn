import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import '../models/simulation_models.dart';

class WaveformPanel extends StatelessWidget {
  final String title;
  final List<WaveformPoint> points;
  final String inputLabel;
  final String outputLabel;

  const WaveformPanel({
    super.key,
    required this.title,
    required this.points,
    this.inputLabel = 'Input (AC)',
    this.outputLabel = 'Output',
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Card(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            child: Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 12,
              runSpacing: 6,
              children: [
                Text(title, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    _LegendItem(color: AppColors.primarySky, label: inputLabel),
                    const SizedBox(width: 12),
                    _LegendItem(color: AppColors.conventionalAmber, label: outputLabel),
                  ],
                ),
              ],
            ),
          ),
          const Divider(height: 1),
          SizedBox(
            height: 175,
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: CustomPaint(
                painter: _OscilloscopePainter(points: points, isDark: isDark),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _LegendItem extends StatelessWidget {
  final Color color;
  final String label;
  const _LegendItem({required this.color, required this.label});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(width: 12, height: 2.5, color: color),
        const SizedBox(width: 5),
        Text(label, style: const TextStyle(fontSize: 11)),
      ],
    );
  }
}

class _OscilloscopePainter extends CustomPainter {
  final List<WaveformPoint> points;
  final bool isDark;

  const _OscilloscopePainter({required this.points, required this.isDark});

  @override
  void paint(Canvas canvas, Size size) {
    final gridPaint = Paint()
      ..color = isDark ? AppColors.slate800 : AppColors.slate200
      ..strokeWidth = 1;

    for (int i = 0; i <= 4; i++) {
      final y = size.height * i / 4;
      canvas.drawLine(Offset(0, y), Offset(size.width, y), gridPaint);
    }

    if (points.isEmpty) return;

    double maxAbs = 1.0;
    for (final p in points) {
      maxAbs = math.max(maxAbs, p.input.abs());
      maxAbs = math.max(maxAbs, p.output.abs());
    }
    maxAbs *= 1.15;

    final inPath = Path();
    final outPath = Path();
    for (int i = 0; i < points.length; i++) {
      final x = (i / (points.length - 1)) * size.width;
      final yIn = size.height / 2 - (points[i].input / maxAbs) * (size.height * 0.45);
      final yOut = size.height / 2 - (points[i].output / maxAbs) * (size.height * 0.45);
      if (i == 0) {
        inPath.moveTo(x, yIn);
        outPath.moveTo(x, yOut);
      } else {
        inPath.lineTo(x, yIn);
        outPath.lineTo(x, yOut);
      }
    }

    canvas.drawPath(
      inPath,
      Paint()
        ..color = AppColors.primarySky.withValues(alpha: 0.75)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.8,
    );
    canvas.drawPath(
      outPath,
      Paint()
        ..color = AppColors.conventionalAmber
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.4,
    );
  }

  @override
  bool shouldRepaint(covariant _OscilloscopePainter oldDelegate) => true;
}
