import 'dart:ui';
import 'package:flutter/material.dart';
import '../../core/theme/app_theme.dart';

class AppShell extends StatelessWidget {
  final String currentRoute;
  final VoidCallback onToggleTheme;
  final Widget body;

  const AppShell({
    super.key,
    required this.currentRoute,
    required this.onToggleTheme,
    required this.body,
  });

  void _go(BuildContext context, String route) {
    if (ModalRoute.of(context)?.settings.name != route) {
      Navigator.pushNamed(context, route);
    }
  }

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final isDesktop = width >= 840;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final navItems = [
      ('Home', '/'),
      ('Level 0', '/level-0'),
      ('Analog Electronics', '/analog'),
      ('Digital Electronics', '/digital'),
    ];

    return Scaffold(
      extendBodyBehindAppBar: true,
      backgroundColor: isDark ? AppTheme.darkCanvas : AppTheme.lightCanvas,
      appBar: PreferredSize(
        preferredSize: const Size.fromHeight(68),
        child: ClipRect(
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: 18, sigmaY: 18),
            child: Container(
              decoration: BoxDecoration(
                color: isDark
                    ? const Color(0xFF0A1124).withValues(alpha: 0.72)
                    : Colors.white.withValues(alpha: 0.76),
                border: Border(
                  bottom: BorderSide(
                    color: isDark
                        ? Colors.white.withValues(alpha: 0.09)
                        : const Color(0xFFCBD5E1).withValues(alpha: 0.65),
                  ),
                ),
              ),
              child: SafeArea(
                bottom: false,
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 18),
                  child: Row(
                    children: [
                      if (!isDesktop)
                        Builder(
                          builder: (ctx) => IconButton(
                            icon: const Icon(Icons.menu_rounded),
                            onPressed: () => Scaffold.of(ctx).openDrawer(),
                          ),
                        ),
                      InkWell(
                        onTap: () => _go(context, '/'),
                        borderRadius: BorderRadius.circular(10),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Container(
                              width: 34,
                              height: 34,
                              decoration: BoxDecoration(
                                color: const Color(0xFF06B6D4).withValues(alpha: 0.16),
                                borderRadius: BorderRadius.circular(10),
                                border: Border.all(
                                  color: const Color(0xFF22D3EE).withValues(alpha: 0.4),
                                ),
                              ),
                              child: Icon(
                                Icons.memory_rounded,
                                color: isDark ? const Color(0xFF67E8F9) : const Color(0xFF0891B2),
                                size: 19,
                              ),
                            ),
                            const SizedBox(width: 10),
                            Text(
                              'FluxLearn',
                              style: TextStyle(
                                fontSize: 17,
                                fontWeight: FontWeight.w800,
                                letterSpacing: -0.3,
                                color: isDark ? Colors.white : const Color(0xFF020617),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const Spacer(),
                      if (isDesktop)
                        ...navItems.map((item) {
                          final active = currentRoute == item.$2 ||
                              (item.$2 != '/' && currentRoute.startsWith(item.$2));
                          return Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 3),
                            child: TextButton(
                              onPressed: () => _go(context, item.$2),
                              style: TextButton.styleFrom(
                                backgroundColor: active
                                    ? const Color(0xFF22D3EE).withValues(alpha: isDark ? 0.16 : 0.14)
                                    : Colors.transparent,
                                foregroundColor: active
                                    ? (isDark ? const Color(0xFF67E8F9) : const Color(0xFF0E7490))
                                    : (isDark ? const Color(0xFFCBD5E1) : const Color(0xFF334155)),
                                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(10),
                                  side: BorderSide(
                                    color: active
                                        ? const Color(0xFF22D3EE).withValues(alpha: 0.35)
                                        : Colors.transparent,
                                  ),
                                ),
                              ),
                              child: Text(
                                item.$1,
                                style: TextStyle(
                                  fontWeight: active ? FontWeight.w700 : FontWeight.w500,
                                  fontSize: 13,
                                ),
                              ),
                            ),
                          );
                        }),
                      const SizedBox(width: 10),
                      OutlinedButton.icon(
                        onPressed: onToggleTheme,
                        style: OutlinedButton.styleFrom(
                          foregroundColor: isDark ? Colors.white : const Color(0xFF0F172A),
                          backgroundColor: isDark
                              ? Colors.white.withValues(alpha: 0.05)
                              : Colors.white.withValues(alpha: 0.7),
                          side: BorderSide(
                            color: isDark
                                ? Colors.white.withValues(alpha: 0.14)
                                : const Color(0xFFCBD5E1),
                          ),
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(10),
                          ),
                        ),
                        icon: Icon(
                          isDark ? Icons.light_mode_outlined : Icons.dark_mode_outlined,
                          size: 16,
                          color: isDark ? const Color(0xFFFBBF24) : const Color(0xFF4F46E5),
                        ),
                        label: Text(
                          isDark ? 'Light Glass' : 'Dark Glass',
                          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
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
      drawer: isDesktop
          ? null
          : Drawer(
              backgroundColor: isDark ? const Color(0xFF0A1124) : const Color(0xFFF8FAFC),
              child: SafeArea(
                child: ListView(
                  padding: const EdgeInsets.all(12),
                  children: [
                    const Padding(
                      padding: EdgeInsets.all(12),
                      child: Text(
                        'FluxLearn',
                        style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
                      ),
                    ),
                    const Divider(),
                    ...navItems.map(
                      (item) => ListTile(
                        title: Text(item.$1),
                        selected: currentRoute == item.$2,
                        selectedColor: isDark ? const Color(0xFF67E8F9) : const Color(0xFF0E7490),
                        onTap: () {
                          Navigator.pop(context);
                          _go(context, item.$2);
                        },
                      ),
                    ),
                  ],
                ),
              ),
            ),
      body: Stack(
        children: [
          // Shared Site-Wide Atmospheric Neon Gradient Backdrop
          Positioned.fill(
            child: IgnorePointer(
              child: CustomPaint(
                painter: _GlobalNeonGlowPainter(isDark: isDark),
              ),
            ),
          ),
          // Scrollable Page Content + Harmonized Frosted Footer
          SingleChildScrollView(
            padding: const EdgeInsets.only(top: 68),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                body,
                Container(
                  margin: const EdgeInsets.only(top: 24),
                  decoration: BoxDecoration(
                    color: isDark
                        ? const Color(0xFF0A1124).withValues(alpha: 0.55)
                        : Colors.white.withValues(alpha: 0.65),
                    border: Border(
                      top: BorderSide(
                        color: isDark
                            ? Colors.white.withValues(alpha: 0.08)
                            : const Color(0xFFCBD5E1).withValues(alpha: 0.65),
                      ),
                    ),
                  ),
                  padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 24),
                  child: Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 1200),
                      child: Wrap(
                        alignment: WrapAlignment.spaceBetween,
                        spacing: 20,
                        runSpacing: 12,
                        children: [
                          Text(
                            'FluxLearn — Interactive Electronics Learning & Simulation Platform',
                            style: TextStyle(
                              fontSize: 12,
                              color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
                            ),
                          ),
                          Wrap(
                            spacing: 16,
                            children: navItems
                                .map(
                                  (i) => InkWell(
                                    onTap: () => _go(context, i.$2),
                                    child: Text(
                                      i.$1,
                                      style: TextStyle(
                                        fontSize: 12,
                                        fontWeight: FontWeight.w600,
                                        color: isDark
                                            ? const Color(0xFFCBD5E1)
                                            : const Color(0xFF334155),
                                      ),
                                    ),
                                  ),
                                )
                                .toList(),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _GlobalNeonGlowPainter extends CustomPainter {
  final bool isDark;
  const _GlobalNeonGlowPainter({required this.isDark});

  @override
  void paint(Canvas canvas, Size size) {
    final glows = [
      (
        Offset(size.width * 0.12, 140),
        360.0,
        const Color(0xFF06B6D4).withValues(alpha: isDark ? 0.18 : 0.14),
      ),
      (
        Offset(size.width * 0.88, 170),
        380.0,
        const Color(0xFF6366F1).withValues(alpha: isDark ? 0.18 : 0.12),
      ),
      (
        Offset(size.width * 0.48, size.height * 0.56),
        360.0,
        const Color(0xFF10B981).withValues(alpha: isDark ? 0.12 : 0.09),
      ),
      (
        Offset(size.width * 0.82, size.height * 0.85),
        300.0,
        const Color(0xFF0EA5E9).withValues(alpha: isDark ? 0.12 : 0.08),
      ),
    ];

    for (final (center, radius, color) in glows) {
      final paint = Paint()
        ..shader = RadialGradient(
          colors: [color, color.withValues(alpha: 0)],
        ).createShader(Rect.fromCircle(center: center, radius: radius));
      canvas.drawCircle(center, radius, paint);
    }
  }

  @override
  bool shouldRepaint(covariant _GlobalNeonGlowPainter oldDelegate) =>
      oldDelegate.isDark != isDark;
}
