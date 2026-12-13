import 'package:flutter/material.dart';
import '../constants/app_colors.dart';

class AppTheme {
  AppTheme._();

  static const Color darkCanvas = Color(0xFF050914);
  static const Color lightCanvas = Color(0xFFF3F7FC);
  static const Color cyanAccent = Color(0xFF22D3EE);
  static const Color cyanDeep = Color(0xFF0891B2);

  static ThemeData light() {
    final scheme = ColorScheme.fromSeed(
      seedColor: cyanDeep,
      brightness: Brightness.light,
      surface: Colors.white.withValues(alpha: 0.78),
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: lightCanvas,
      cardTheme: CardThemeData(
        color: Colors.white.withValues(alpha: 0.74),
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: BorderSide(color: Colors.white.withValues(alpha: 0.88)),
        ),
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: Colors.transparent,
        foregroundColor: AppColors.slate950,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
      dividerTheme: DividerThemeData(
        color: const Color(0xFF94A3B8).withValues(alpha: 0.28),
        thickness: 1,
      ),
      sliderTheme: SliderThemeData(
        activeTrackColor: cyanDeep,
        thumbColor: cyanDeep,
        inactiveTrackColor: const Color(0xFF94A3B8).withValues(alpha: 0.3),
      ),
    );
  }

  static ThemeData dark() {
    final scheme = ColorScheme.fromSeed(
      seedColor: cyanAccent,
      brightness: Brightness.dark,
      surface: const Color(0xFF0F172A).withValues(alpha: 0.56),
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: darkCanvas,
      cardTheme: CardThemeData(
        color: const Color(0xFF0F172A).withValues(alpha: 0.56),
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: BorderSide(color: Colors.white.withValues(alpha: 0.1)),
        ),
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: Colors.transparent,
        foregroundColor: Colors.white,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
      dividerTheme: DividerThemeData(
        color: Colors.white.withValues(alpha: 0.1),
        thickness: 1,
      ),
      sliderTheme: SliderThemeData(
        activeTrackColor: cyanAccent,
        thumbColor: cyanAccent,
        inactiveTrackColor: Colors.white.withValues(alpha: 0.14),
      ),
    );
  }
}
