import 'package:flutter/material.dart';

/// Semantic electrical and UI color tokens used across all schematics and views.
class AppColors {
  AppColors._();

  // Brand & Workbench Surfaces
  static const Color primarySky = Color(0xFF0284C7);
  static const Color primarySkyLight = Color(0xFF38BDF8);
  static const Color slate950 = Color(0xFF020617);
  static const Color slate900 = Color(0xFF0F172A);
  static const Color slate800 = Color(0xFF1E293B);
  static const Color slate700 = Color(0xFF334155);
  static const Color slate500 = Color(0xFF64748B);
  static const Color slate200 = Color(0xFFE2E8F0);
  static const Color slate100 = Color(0xFFF1F5F9);
  static const Color slate50 = Color(0xFFF8FAFC);

  // Semantic Electrical Rails & Signals
  static const Color positiveRail = Color(0xFFDC2626); // +V Red
  static const Color groundRail = Color(0xFF475569); // GND Slate
  static const Color negativeRail = Color(0xFF2563EB); // -V Blue
  static const Color activeHigh = Color(0xFF059669); // Active / Logic 1 Emerald
  static const Color electronCyan = Color(0xFF0284C7); // Electron drift (- -> +)
  static const Color conventionalAmber = Color(0xFFD97706); // Conventional (+ -> -)

  // Component Burst & Warning Alerts
  static const Color burstRed = Color(0xFFEF4444);
  static const Color burstDarkRed = Color(0xFF991B1B);
  static const Color burstOrange = Color(0xFFF97316);
  static const Color burstYellow = Color(0xFFFEF08A);
  static const Color warningAmber = Color(0xFFF59E0B);
}
