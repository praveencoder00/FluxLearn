import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import '../models/simulation_models.dart';

/// Shared schematic primitives + Tinkercad-style animated component burst renderer
/// used by all Flutter CustomPainter circuit diagrams.
class SchematicPrimitives {
  SchematicPrimitives._();

  static void drawDotGrid(Canvas canvas, Size size, bool isDark) {
    final paint = Paint()
      ..color = isDark
          ? AppColors.slate800.withValues(alpha: 0.9)
          : AppColors.slate200.withValues(alpha: 0.85);
    const step = 20.0;
    for (double x = step; x < size.width; x += step) {
      for (double y = step; y < size.height; y += step) {
        canvas.drawCircle(Offset(x, y), 1.0, paint);
      }
    }
  }

  /// Draws a circuit wire with optional animated electron (- -> +),
  /// conventional (+ -> -), or AC oscillating flow markers.
  static void drawAnimatedWire(
    Canvas canvas,
    List<Offset> points, {
    required Color wireColor,
    required bool active,
    required CurrentFlowMode flowMode,
    required double phase,
    bool isAc = false,
  }) {
    if (points.length < 2) return;
    final path = Path()..moveTo(points.first.dx, points.first.dy);
    for (int i = 1; i < points.length; i++) {
      path.lineTo(points[i].dx, points[i].dy);
    }

    final basePaint = Paint()
      ..color = wireColor
      ..strokeWidth = 2.6
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    canvas.drawPath(path, basePaint);

    if (!active) return;

    final metrics = path.computeMetrics().toList();
    const spacing = 34.0;
    final showElectrons =
        flowMode == CurrentFlowMode.both || flowMode == CurrentFlowMode.electrons;
    final showConventional = flowMode == CurrentFlowMode.both ||
        flowMode == CurrentFlowMode.conventional;

    for (final metric in metrics) {
      final len = metric.length;
      if (len < 6) continue;

      if (isAc) {
        final osc = math.sin(phase * 2 * math.pi) * 9.0;
        final acPaint = Paint()..color = AppColors.electronCyan;
        for (double d = 16; d < len - 12; d += spacing) {
          final pos = (d + osc).clamp(2.0, len - 2.0);
          final tangent = metric.getTangentForOffset(pos);
          if (tangent != null) {
            canvas.drawCircle(tangent.position, 3.3, acPaint);
          }
        }
        continue;
      }

      if (showElectrons) {
        // Electrons physically drift opposite to conventional (+ -> -) path direction
        final ePaint = Paint()..color = AppColors.electronCyan;
        final offset = (1.0 - phase) * spacing;
        for (double d = offset; d < len; d += spacing) {
          final tangent = metric.getTangentForOffset(d);
          if (tangent != null) {
            canvas.drawCircle(tangent.position, 3.2, ePaint);
          }
        }
      }

      if (showConventional) {
        // Conventional current arrows move forward (+ -> -)
        final cPaint = Paint()
          ..color = AppColors.conventionalAmber
          ..strokeWidth = 2.0
          ..style = PaintingStyle.stroke
          ..strokeCap = StrokeCap.round;
        final offset = phase * spacing;
        for (double d = offset; d < len; d += spacing) {
          final tangent = metric.getTangentForOffset(d);
          if (tangent != null) {
            final p = tangent.position;
            final angle = tangent.angle;
            const sz = 5.0;
            final p1 = Offset(
              p.dx - sz * math.cos(angle - 0.55),
              p.dy + sz * math.sin(angle - 0.55),
            );
            final p2 = Offset(
              p.dx - sz * math.cos(angle + 0.55),
              p.dy + sz * math.sin(angle + 0.55),
            );
            canvas.drawLine(p1, p, cPaint);
            canvas.drawLine(p2, p, cPaint);
          }
        }
      }
    }
  }

  /// Tinkercad-style animated component burst (red/orange starburst, incandescent
  /// yellow core, rising smoke puffs, scorch crack, and clear "BURST!" label).
  static void drawBurstEffect(
    Canvas canvas,
    Offset center,
    double phase, {
    double scale = 1.0,
  }) {
    canvas.save();
    canvas.translate(center.dx, center.dy);
    canvas.scale(scale);

    // Rising charcoal smoke plumes
    for (int i = 0; i < 3; i++) {
      final p = (phase + i * 0.33) % 1.0;
      final dy = -12.0 - p * 26.0;
      final dx = (i - 1) * 8.0 + math.sin(p * math.pi * 2) * 3.0;
      final radius = 5.0 + p * 4.5;
      final smokePaint = Paint()
        ..color = AppColors.slate700.withValues(alpha: (1.0 - p) * 0.55);
      canvas.drawCircle(Offset(dx, dy), radius, smokePaint);
    }

    // Pulsing starburst polygon
    final pulse = 0.94 + 0.10 * math.sin(phase * 2 * math.pi);
    canvas.save();
    canvas.scale(pulse);

    final outerStar = _starPath(10, 24.0, 10.5);
    canvas.drawPath(outerStar, Paint()..color = AppColors.burstRed);
    canvas.drawPath(
      outerStar,
      Paint()
        ..color = AppColors.burstDarkRed
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.5,
    );

    final innerStar = _starPath(10, 15.5, 6.5);
    canvas.drawPath(innerStar, Paint()..color = AppColors.burstOrange);

    canvas.drawCircle(Offset.zero, 5.5, Paint()..color = AppColors.burstYellow);

    // Scorch X
    final scorch = Paint()
      ..color = const Color(0xFF450A0A)
      ..strokeWidth = 1.8
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(const Offset(-5.5, -5.5), const Offset(5.5, 5.5), scorch);
    canvas.drawLine(const Offset(5.5, -5.5), const Offset(-5.5, 5.5), scorch);
    canvas.restore();

    // Accessible dual-coded "BURST!" badge above component
    final badgeRect = RRect.fromRectAndRadius(
      const Rect.fromLTWH(-27, -42, 54, 17),
      const Radius.circular(4),
    );
    canvas.drawRRect(badgeRect, Paint()..color = const Color(0xFFDC2626));
    drawLabel(
      canvas,
      'BURST!',
      const Offset(0, -33.5),
      color: Colors.white,
      fontSize: 9.5,
      bold: true,
    );

    canvas.restore();
  }

  static Path _starPath(int spikes, double outerR, double innerR) {
    final path = Path();
    final step = math.pi / spikes;
    for (int i = 0; i < spikes * 2; i++) {
      final r = i.isEven ? outerR : innerR;
      final angle = -math.pi / 2 + i * step;
      final pt = Offset(math.cos(angle) * r, math.sin(angle) * r);
      if (i == 0) {
        path.moveTo(pt.dx, pt.dy);
      } else {
        path.lineTo(pt.dx, pt.dy);
      }
    }
    path.close();
    return path;
  }

  /// Computes exact IEC 60062 4-band resistor colors (1st digit, 2nd digit, multiplier, ±5% gold).
  static List<Color> resistorColorBands(double ohms) {
    const digits = <Color>[
      Color(0xFF1C1917), // 0 Black
      Color(0xFF7C3F1D), // 1 Brown
      Color(0xFFDC2626), // 2 Red
      Color(0xFFF97316), // 3 Orange
      Color(0xFFFACC15), // 4 Yellow
      Color(0xFF16A34A), // 5 Green
      Color(0xFF2563EB), // 6 Blue
      Color(0xFF7C3AED), // 7 Violet
      Color(0xFF64748B), // 8 Grey
      Color(0xFFF8FAFC), // 9 White
    ];
    const gold = Color(0xFFD4AF37);
    const silver = Color(0xFFCBD5E1);

    final safe = ohms.clamp(0.1, 99000000.0);
    int exp = (math.log(safe) / math.ln10).floor() - 1;
    int sig = (safe / math.pow(10, exp)).round();
    if (sig >= 100) {
      sig = (sig / 10).round();
      exp += 1;
    } else if (sig < 10) {
      sig *= 10;
      exp -= 1;
    }
    final d1 = (sig ~/ 10).clamp(1, 9);
    final d2 = (sig % 10).clamp(0, 9);
    final Color multColor = switch (exp.clamp(-2, 7)) {
      -2 => silver,
      -1 => gold,
      final e => digits[e],
    };
    return [digits[d1], digits[d2], multColor, gold];
  }

  static double parseOhmsText(String valueText) {
    final cleaned = valueText.replaceAll(',', '').trim();
    final match = RegExp(r'(\d+(?:\.\d+)?)\s*(M|k|K)?').firstMatch(cleaned);
    if (match == null) return 330.0;
    final numVal = double.tryParse(match.group(1) ?? '') ?? 330.0;
    final prefix = match.group(2);
    if (prefix == 'M') return numVal * 1000000.0;
    if (prefix == 'k' || prefix == 'K') return numVal * 1000.0;
    return numVal;
  }

  /// Realistic Tinkercad-style 9V / Industrial DC Battery casing
  static void drawBattery(
    Canvas canvas,
    Offset center,
    String label,
    String voltageText,
    bool isDark,
  ) {
    canvas.save();
    canvas.translate(center.dx, center.dy);

    // Metallic top (+) button terminal & bottom (−) contact
    canvas.drawRRect(
      RRect.fromRectAndRadius(const Rect.fromLTWH(-6, -27, 12, 4.5), const Radius.circular(1.4)),
      Paint()..color = const Color(0xFFCBD5E1),
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(const Rect.fromLTWH(-7.5, 23, 15, 3), const Radius.circular(1)),
      Paint()..color = const Color(0xFF94A3B8),
    );

    // Main matte obsidian battery body
    final bodyRect = RRect.fromRectAndRadius(
      const Rect.fromLTWH(-17, -23, 34, 46),
      const Radius.circular(4.5),
    );
    canvas.drawRRect(bodyRect, Paint()..color = const Color(0xFF0F172A));

    // Copper/amber positive top cap
    final capRect = RRect.fromRectAndCorners(
      const Rect.fromLTWH(-16.4, -22.4, 32.8, 14.4),
      topLeft: const Radius.circular(4),
      topRight: const Radius.circular(4),
    );
    canvas.drawRRect(capRect, Paint()..color = const Color(0xFFD97706));

    // Subtle specular highlight
    canvas.drawRRect(
      RRect.fromRectAndRadius(const Rect.fromLTWH(-13, -20, 4.5, 10), const Radius.circular(1)),
      Paint()..color = const Color(0xFFFBBF24).withValues(alpha: 0.45),
    );
    canvas.drawRRect(
      bodyRect,
      Paint()
        ..color = const Color(0xFF334155)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.4,
    );

    drawLabel(canvas, '+', const Offset(0, -15), color: Colors.white, fontSize: 10, bold: true);
    drawLabel(
      canvas,
      voltageText.replaceAll(' ', ''),
      const Offset(0, 4),
      color: const Color(0xFFFCD34D),
      fontSize: 8.5,
      bold: true,
    );
    drawLabel(canvas, '−', const Offset(0, 16), color: const Color(0xFF94A3B8), fontSize: 10, bold: true);
    canvas.restore();

    drawLabel(canvas, label, center + const Offset(-42, -2), color: isDark ? Colors.white : AppColors.slate900, bold: true);
    drawLabel(canvas, voltageText, center + const Offset(-42, 12), color: AppColors.slate500, fontSize: 10);
  }

  /// Realistic Tinkercad-style 4-band axial carbon-film resistor with exact IEC 60062 color code
  static void drawResistor(
    Canvas canvas,
    Offset center,
    String label,
    String valueText,
    bool isDark, {
    bool vertical = false,
    double? ohms,
  }) {
    final resolvedOhms = ohms ?? parseOhmsText(valueText);
    final bands = resistorColorBands(resolvedOhms);

    canvas.save();
    canvas.translate(center.dx, center.dy);
    if (vertical) canvas.rotate(math.pi / 2);

    // Metallic axial leads
    final leadPaint = Paint()
      ..color = const Color(0xFF94A3B8)
      ..strokeWidth = 3.0
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(const Offset(-34, 0), const Offset(-20, 0), leadPaint);
    canvas.drawLine(const Offset(20, 0), const Offset(34, 0), leadPaint);

    // Sculpted beige ceramic body
    final body = RRect.fromRectAndRadius(
      const Rect.fromLTWH(-21, -8.5, 42, 17),
      const Radius.circular(5.5),
    );
    canvas.drawRRect(body, Paint()..color = const Color(0xFFE6C794));

    // Exact 4 color bands
    const bandXs = [-16.5, -8.5, -0.5, 12.0];
    for (int i = 0; i < 4; i++) {
      canvas.drawRect(
        Rect.fromLTWH(bandXs[i], -8.0, 4.2, 16.0),
        Paint()..color = bands[i],
      );
    }

    // Specular highlight & warm ceramic outline
    canvas.drawRRect(
      RRect.fromRectAndRadius(const Rect.fromLTWH(-18.5, -5.8, 37, 2.8), const Radius.circular(1.4)),
      Paint()..color = Colors.white.withValues(alpha: 0.35),
    );
    canvas.drawRRect(
      body,
      Paint()
        ..color = const Color(0xFF8C6D43)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.25,
    );
    canvas.restore();

    final labelOffset = vertical ? const Offset(-44, -6) : const Offset(0, -24);
    drawLabel(canvas, label, center + labelOffset, color: isDark ? Colors.white : AppColors.slate900, bold: true);
    drawLabel(canvas, valueText, center + labelOffset + const Offset(0, 12), color: AppColors.slate500, fontSize: 10);
  }

  /// Realistic Tinkercad-style 5mm translucent epoxy dome LED with glow & burst state
  static void drawLed(
    Canvas canvas,
    Offset center, {
    required bool on,
    required bool burst,
    required double phase,
    required Color color,
    required String label,
    required String valueText,
    required bool isDark,
    double brightness = 0.85,
    Offset labelOffset = const Offset(-62, -6),
  }) {
    final lit = on && !burst;
    if (lit) {
      canvas.drawCircle(
        center,
        24 + brightness * 7,
        Paint()..color = color.withValues(alpha: 0.22 + brightness * 0.20),
      );
      canvas.drawCircle(
        center,
        15 + brightness * 3,
        Paint()..color = color.withValues(alpha: 0.35 + brightness * 0.22),
      );
    }

    canvas.save();
    canvas.translate(center.dx, center.dy);

    // Metallic anode (top) & cathode (bottom) leads
    final leadPaint = Paint()
      ..color = const Color(0xFF94A3B8)
      ..strokeWidth = 2.8
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(const Offset(0, -24), const Offset(0, -12), leadPaint);
    canvas.drawLine(const Offset(0, 12), const Offset(0, 24), leadPaint);

    // 5mm dome capsule (top rounded dome -> flat cathode flange at bottom)
    final dome = Path()
      ..moveTo(-10.5, 9)
      ..lineTo(-10.5, -2)
      ..cubicTo(-10.5, -11, -5.5, -14.5, 0, -14.5)
      ..cubicTo(5.5, -14.5, 10.5, -11, 10.5, -2)
      ..lineTo(10.5, 9)
      ..close();

    canvas.drawPath(
      dome,
      Paint()
        ..color = burst
            ? AppColors.slate700
            : lit
                ? color
                : color.withValues(alpha: 0.55),
    );
    canvas.drawPath(
      dome,
      Paint()
        ..color = burst ? AppColors.burstRed : color.withValues(alpha: 0.9)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.4,
    );

    // Flat cathode flange collar
    canvas.drawRRect(
      RRect.fromRectAndRadius(const Rect.fromLTWH(-12.5, 8.5, 25, 3.8), const Radius.circular(1.2)),
      Paint()..color = burst ? AppColors.slate800 : color,
    );

    if (!burst) {
      // Internal metallic anvil & bright core when lit
      canvas.drawRect(
        const Rect.fromLTWH(-3, -2, 6, 8),
        Paint()..color = const Color(0xFFCBD5E1).withValues(alpha: lit ? 0.5 : 0.72),
      );
      if (lit) {
        canvas.drawCircle(
          const Offset(0, -3),
          4.5,
          Paint()..color = Colors.white.withValues(alpha: 0.85),
        );
      }
      // Glossy specular dome highlight
      final gloss = Path()
        ..moveTo(-6.5, 2)
        ..cubicTo(-7.2, -5, -4.2, -9.5, -1.2, -10.5);
      canvas.drawPath(
        gloss,
        Paint()
          ..color = Colors.white.withValues(alpha: lit ? 0.85 : 0.55)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.0
          ..strokeCap = StrokeCap.round,
      );
    }
    canvas.restore();

    if (burst) {
      drawBurstEffect(canvas, center, phase, scale: 1.0);
    }

    drawLabel(
      canvas,
      '$label ${burst ? '(BURST)' : lit ? '(ON)' : '(OFF)'}',
      center + labelOffset,
      color: burst
          ? AppColors.burstRed
          : (isDark ? Colors.white : AppColors.slate900),
      bold: true,
    );
    drawLabel(
      canvas,
      valueText,
      center + labelOffset + const Offset(0, 12),
      color: burst ? AppColors.burstRed : AppColors.slate500,
      fontSize: 10,
    );
  }

  static void drawRegulatorIc(
    Canvas canvas,
    Offset center, {
    required String icName,
    required bool active,
    required bool burst,
    required double phase,
    required bool isDark,
  }) {
    final rect = RRect.fromRectAndRadius(
      Rect.fromCenter(center: center, width: 76, height: 48),
      const Radius.circular(6),
    );
    canvas.drawRRect(
      rect,
      Paint()
        ..color = burst
            ? AppColors.slate900
            : active
                ? AppColors.activeHigh.withValues(alpha: 0.12)
                : AppColors.warningAmber.withValues(alpha: 0.14),
    );
    canvas.drawRRect(
      rect,
      Paint()
        ..color = burst
            ? AppColors.burstRed
            : active
                ? AppColors.activeHigh
                : AppColors.warningAmber
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.2,
    );
    drawLabel(
      canvas,
      icName,
      center + const Offset(0, -6),
      color: burst ? const Color(0xFFFECACA) : (isDark ? Colors.white : AppColors.slate900),
      bold: true,
    );
    drawLabel(
      canvas,
      burst ? 'IC BURST!' : 'IN · GND · OUT',
      center + const Offset(0, 10),
      color: burst ? const Color(0xFFFCA5A5) : AppColors.slate500,
      fontSize: 9.5,
      bold: burst,
    );
    if (burst) {
      drawBurstEffect(canvas, center, phase, scale: 1.12);
    }
  }

  static void drawLogicGate(
    Canvas canvas,
    Offset center, {
    required String gateLabel,
    required bool outputHigh,
    required bool burst,
    required double phase,
    required bool isDark,
  }) {
    final rect = RRect.fromRectAndRadius(
      Rect.fromCenter(center: center, width: 76, height: 50),
      const Radius.circular(10),
    );
    canvas.drawRRect(
      rect,
      Paint()
        ..color = burst
            ? AppColors.slate900
            : outputHigh
                ? AppColors.activeHigh.withValues(alpha: 0.14)
                : (isDark ? AppColors.slate900 : Colors.white),
    );
    canvas.drawRRect(
      rect,
      Paint()
        ..color = burst
            ? AppColors.burstRed
            : outputHigh
                ? AppColors.activeHigh
                : (isDark ? AppColors.slate200 : AppColors.slate800)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.4,
    );
    drawLabel(
      canvas,
      gateLabel,
      center,
      color: burst ? const Color(0xFFFECACA) : (isDark ? Colors.white : AppColors.slate900),
      fontSize: 12,
      bold: true,
    );
    if (burst) {
      drawBurstEffect(canvas, center, phase, scale: 1.1);
    }
  }

  static void drawTransistor(
    Canvas canvas,
    Offset center, {
    required bool conducting,
    required bool burst,
    required double phase,
    required String label,
    required bool isDark,
  }) {
    canvas.drawCircle(
      center,
      22,
      Paint()
        ..color = burst
            ? AppColors.burstRed.withValues(alpha: 0.18)
            : conducting
                ? AppColors.activeHigh.withValues(alpha: 0.14)
                : (isDark ? AppColors.slate900 : Colors.white),
    );
    canvas.drawCircle(
      center,
      22,
      Paint()
        ..color = burst
            ? AppColors.burstRed
            : conducting
                ? AppColors.activeHigh
                : (isDark ? AppColors.slate200 : AppColors.slate700)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.0,
    );
    final p = Paint()
      ..color = isDark ? AppColors.slate100 : AppColors.slate900
      ..strokeWidth = 2.4;
    canvas.drawLine(center + const Offset(-7, -12), center + const Offset(-7, 12), p);
    canvas.drawLine(center + const Offset(-7, -5), center + const Offset(10, -16), p);
    canvas.drawLine(center + const Offset(-7, 5), center + const Offset(10, 16), p);

    if (burst) {
      drawBurstEffect(canvas, center, phase, scale: 1.0);
    }
    drawLabel(
      canvas,
      '$label ${burst ? '(BURST)' : conducting ? '(ON)' : '(OFF)'}',
      center + const Offset(48, 0),
      color: burst
          ? AppColors.burstRed
          : conducting
              ? AppColors.activeHigh
              : AppColors.slate500,
      bold: true,
    );
  }

  static void drawGround(Canvas canvas, Offset center, bool isDark) {
    final p = Paint()
      ..color = isDark ? AppColors.slate200 : AppColors.slate700
      ..strokeWidth = 2.2
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(center + const Offset(0, -10), center, p);
    canvas.drawLine(center + const Offset(-12, 0), center + const Offset(12, 0), p);
    canvas.drawLine(center + const Offset(-7, 5), center + const Offset(7, 5), p);
    canvas.drawLine(center + const Offset(-3, 10), center + const Offset(3, 10), p);
  }

  static void drawLabel(
    Canvas canvas,
    String text,
    Offset center, {
    required Color color,
    double fontSize = 11,
    bool bold = false,
  }) {
    final tp = TextPainter(
      text: TextSpan(
        text: text,
        style: TextStyle(
          color: color,
          fontSize: fontSize,
          fontWeight: bold ? FontWeight.w700 : FontWeight.w500,
        ),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    tp.paint(canvas, center - Offset(tp.width / 2, tp.height / 2));
  }
}

/// Interactive Hero / LED Resistor Lab Schematic Painter
class LedCircuitPainter extends CustomPainter {
  final double supplyV;
  final double resistorOhm;
  final bool switchClosed;
  final bool ledOn;
  final bool ledBurst;
  final double currentMa;
  final double brightness;
  final CurrentFlowMode flowMode;
  final double phase;
  final bool isDark;

  const LedCircuitPainter({
    required this.supplyV,
    required this.resistorOhm,
    required this.switchClosed,
    required this.ledOn,
    required this.ledBurst,
    required this.currentMa,
    required this.brightness,
    required this.flowMode,
    required this.phase,
    required this.isDark,
  });

  @override
  void paint(Canvas canvas, Size size) {
    SchematicPrimitives.drawDotGrid(canvas, size, isDark);
    final sx = size.width / 540.0;
    final sy = size.height / 245.0;
    canvas.save();
    canvas.scale(sx, sy);

    final flowing = switchClosed && ledOn && !ledBurst;
    SchematicPrimitives.drawAnimatedWire(
      canvas,
      const [Offset(96, 100), Offset(96, 54), Offset(444, 54), Offset(444, 118)],
      wireColor: AppColors.positiveRail,
      active: flowing,
      flowMode: flowMode,
      phase: phase,
    );
    SchematicPrimitives.drawAnimatedWire(
      canvas,
      const [Offset(444, 144), Offset(444, 196), Offset(96, 196), Offset(96, 152)],
      wireColor: AppColors.groundRail,
      active: flowing,
      flowMode: flowMode,
      phase: phase,
    );

    SchematicPrimitives.drawBattery(
      canvas,
      const Offset(96, 126),
      'Vs',
      '${supplyV.toStringAsFixed(1)} V',
      isDark,
    );

    // Switch S1
    final swPaint = Paint()
      ..color = switchClosed ? AppColors.activeHigh : AppColors.slate500
      ..strokeWidth = 2.8
      ..strokeCap = StrokeCap.round;
    canvas.drawCircle(const Offset(186, 54), 3.5, Paint()..color = isDark ? Colors.white : AppColors.slate900);
    canvas.drawCircle(const Offset(222, 54), 3.5, Paint()..color = isDark ? Colors.white : AppColors.slate900);
    canvas.drawLine(
      const Offset(186, 54),
      switchClosed ? const Offset(222, 54) : const Offset(218, 36),
      swPaint,
    );
    SchematicPrimitives.drawLabel(
      canvas,
      switchClosed ? 'S1: CLOSED' : 'S1: OPEN',
      const Offset(204, 74),
      color: isDark ? AppColors.slate200 : AppColors.slate700,
      fontSize: 10,
    );

    SchematicPrimitives.drawResistor(
      canvas,
      const Offset(336, 54),
      'R1',
      '${resistorOhm.toStringAsFixed(0)} Ω',
      isDark,
    );

    SchematicPrimitives.drawLed(
      canvas,
      const Offset(444, 130),
      on: ledOn,
      burst: ledBurst,
      phase: phase,
      color: AppColors.activeHigh,
      label: 'LED',
      valueText: '${currentMa.toStringAsFixed(1)} mA',
      isDark: isDark,
      brightness: brightness,
      labelOffset: const Offset(-66, -4),
    );

    SchematicPrimitives.drawGround(canvas, const Offset(270, 206), isDark);
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant LedCircuitPainter oldDelegate) => true;
}
