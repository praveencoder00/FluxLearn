import 'dart:ui';
import 'package:flutter/material.dart';
import '../../../core/models/circuit_models.dart';
import '../../../data/circuit_catalog.dart';

class HomePage extends StatelessWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 1140),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 36),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // 1. Frosted Glass Hero Panel
                  _ScrollFadeUp(
                    delayMs: 0,
                    child: _GlassPanel(
                      isDark: isDark,
                      borderRadius: 24,
                      padding: const EdgeInsets.symmetric(horizontal: 36, vertical: 44),
                      child: LayoutBuilder(
                        builder: (context, c) {
                          final wide = c.maxWidth >= 780;
                          final heroCopy = Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'VIRTUAL ELECTRONICS WORKBENCH',
                                style: TextStyle(
                                  fontSize: 11.5,
                                  letterSpacing: 2.0,
                                  fontWeight: FontWeight.w700,
                                  color: isDark ? const Color(0xFF67E8F9) : const Color(0xFF0E7490),
                                ),
                              ),
                              const SizedBox(height: 16),
                              Text(
                                'Master Analog & Digital Circuits Interactively.',
                                style: TextStyle(
                                  fontSize: wide ? 44 : 34,
                                  fontWeight: FontWeight.w800,
                                  height: 1.08,
                                  letterSpacing: -1.3,
                                  color: isDark ? Colors.white : const Color(0xFF020617),
                                ),
                              ),
                              const SizedBox(height: 18),
                              ConstrainedBox(
                                constraints: const BoxConstraints(maxWidth: 540),
                                child: Text(
                                  'Explore realistic color-coded components, calculate exact resistor values, watch dual current flow in real time, and experiment safely before touching a breadboard.',
                                  style: TextStyle(
                                    fontSize: 15,
                                    height: 1.6,
                                    color: isDark ? const Color(0xFFCBD5E1) : const Color(0xFF475569),
                                  ),
                                ),
                              ),
                              const SizedBox(height: 28),
                              Wrap(
                                spacing: 12,
                                runSpacing: 12,
                                children: [
                                  FilledButton.icon(
                                    style: FilledButton.styleFrom(
                                      backgroundColor: isDark
                                          ? const Color(0xFF22D3EE)
                                          : const Color(0xFF020617),
                                      foregroundColor: isDark
                                          ? const Color(0xFF020617)
                                          : Colors.white,
                                      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
                                      shape: RoundedRectangleBorder(
                                        borderRadius: BorderRadius.circular(12),
                                      ),
                                    ),
                                    onPressed: () => Navigator.pushNamed(context, '/level-0'),
                                    icon: const Icon(Icons.north_east_rounded, size: 17),
                                    label: const Text(
                                      'Start Level 0',
                                      style: TextStyle(fontWeight: FontWeight.w700),
                                    ),
                                  ),
                                  OutlinedButton(
                                    style: OutlinedButton.styleFrom(
                                      foregroundColor: isDark ? Colors.white : const Color(0xFF0F172A),
                                      side: BorderSide(
                                        color: isDark
                                            ? Colors.white.withValues(alpha: 0.16)
                                            : const Color(0xFFCBD5E1),
                                      ),
                                      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
                                      shape: RoundedRectangleBorder(
                                        borderRadius: BorderRadius.circular(12),
                                      ),
                                    ),
                                    onPressed: () => Navigator.pushNamed(context, '/analog'),
                                    child: const Text(
                                      'Explore Analog',
                                      style: TextStyle(fontWeight: FontWeight.w700),
                                    ),
                                  ),
                                  OutlinedButton(
                                    style: OutlinedButton.styleFrom(
                                      foregroundColor: isDark ? Colors.white : const Color(0xFF0F172A),
                                      side: BorderSide(
                                        color: isDark
                                            ? Colors.white.withValues(alpha: 0.16)
                                            : const Color(0xFFCBD5E1),
                                      ),
                                      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
                                      shape: RoundedRectangleBorder(
                                        borderRadius: BorderRadius.circular(12),
                                      ),
                                    ),
                                    onPressed: () => Navigator.pushNamed(context, '/digital'),
                                    child: const Text(
                                      'Explore Digital',
                                      style: TextStyle(fontWeight: FontWeight.w700),
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          );

                          final scopeCard = Container(
                            padding: const EdgeInsets.all(22),
                            decoration: BoxDecoration(
                              color: isDark
                                  ? Colors.white.withValues(alpha: 0.04)
                                  : Colors.white.withValues(alpha: 0.72),
                              borderRadius: BorderRadius.circular(18),
                              border: Border.all(
                                color: isDark
                                    ? Colors.white.withValues(alpha: 0.09)
                                    : const Color(0xFFE2E8F0),
                              ),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'FLUXLEARN WORKBENCH',
                                  style: TextStyle(
                                    fontSize: 11,
                                    letterSpacing: 1.5,
                                    fontWeight: FontWeight.w700,
                                    color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
                                  ),
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  'Structured progression from Level 0 basics to Analog & Digital circuit design.',
                                  style: TextStyle(
                                    fontSize: 12.5,
                                    height: 1.5,
                                    color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF475569),
                                  ),
                                ),
                                const SizedBox(height: 18),
                                Divider(
                                  height: 1,
                                  color: isDark
                                      ? Colors.white.withValues(alpha: 0.08)
                                      : const Color(0xFFE2E8F0),
                                ),
                                const SizedBox(height: 16),
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    _MetricTile(
                                      '3',
                                      'Core Tracks',
                                      isDark ? const Color(0xFF67E8F9) : const Color(0xFF0E7490),
                                      isDark,
                                    ),
                                    _MetricTile(
                                      '5',
                                      'Stages',
                                      isDark ? const Color(0xFF6EE7B7) : const Color(0xFF047857),
                                      isDark,
                                    ),
                                    _MetricTile(
                                      '100%',
                                      'Interactive',
                                      isDark ? const Color(0xFFA5B4FC) : const Color(0xFF4338CA),
                                      isDark,
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          );

                          if (wide) {
                            return Row(
                              crossAxisAlignment: CrossAxisAlignment.center,
                              children: [
                                Expanded(flex: 8, child: heroCopy),
                                const SizedBox(width: 32),
                                Expanded(flex: 4, child: scopeCard),
                              ],
                            );
                          }
                          return Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              heroCopy,
                              const SizedBox(height: 28),
                              scopeCard,
                            ],
                          );
                        },
                      ),
                    ),
                  ),

                  const SizedBox(height: 52),

                  // 2. Three Main Curriculum Tracks: Level 0, Analog, Digital
                  _ScrollFadeUp(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'CURRICULUM TRACKS',
                          style: TextStyle(
                            fontSize: 11,
                            letterSpacing: 1.8,
                            fontWeight: FontWeight.w700,
                            color: isDark ? const Color(0xFF67E8F9) : const Color(0xFF0E7490),
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'Three focused laboratories.',
                          style: TextStyle(
                            fontSize: 30,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.7,
                            color: isDark ? Colors.white : const Color(0xFF020617),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 24),

                  LayoutBuilder(
                    builder: (context, c) {
                      final cards = [
                        _ScrollFadeUp(
                          delayMs: 40,
                          child: _GlassTrackCard(
                            isDark: isDark,
                            icon: Icons.school_rounded,
                            accent: const Color(0xFF06B6D4),
                            title: '1. Electronics Level 0',
                            summary:
                                'Learn every basic electronic component, Ohm’s law rules, and interactive solderless breadboard anatomy before building circuits.',
                            topics: 'Breadboard X-Ray · Resistors · LEDs · Capacitors · Transistors · 74xx ICs',
                            labCount: 10,
                            ctaLabel: 'Start Electronics Level 0',
                            route: '/level-0',
                          ),
                        ),
                        _ScrollFadeUp(
                          delayMs: 110,
                          child: _GlassTrackCard(
                            isDark: isDark,
                            icon: Icons.waves_rounded,
                            accent: const Color(0xFF10B981),
                            title: '2. Analog Electronics',
                            summary:
                                'Simulate realistic color-coded resistors, LEDs, Wheatstone bridges, wave shapers, Zener regulators, and linear power supplies.',
                            topics: 'LED & Resistors · Wheatstone Bridge · Clippers · DC Power Supply',
                            labCount: CircuitCatalog.byCategory(CircuitCategory.analog).length,
                            ctaLabel: 'Explore Analog Electronics',
                            route: '/analog',
                          ),
                        ),
                        _ScrollFadeUp(
                          delayMs: 180,
                          child: _GlassTrackCard(
                            isDark: isDark,
                            icon: Icons.memory_rounded,
                            accent: const Color(0xFF6366F1),
                            title: '3. Digital Electronics',
                            summary:
                                'Master logic gates, transistor switches, Karnaugh maps, plus both Logic Gate Diagram & real Breadboard IC simulations.',
                            topics: 'Logic Gates · K-Maps · Logic Gate Diagram · 74xx Breadboard Sim',
                            labCount: CircuitCatalog.byCategory(CircuitCategory.digital).length,
                            ctaLabel: 'Explore Digital Electronics',
                            route: '/digital',
                          ),
                        ),
                      ];

                      if (c.maxWidth >= 860) {
                        return Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(child: cards[0]),
                            const SizedBox(width: 20),
                            Expanded(child: cards[1]),
                            const SizedBox(width: 20),
                            Expanded(child: cards[2]),
                          ],
                        );
                      }
                      return Column(
                        children: [
                          cards[0],
                          const SizedBox(height: 16),
                          cards[1],
                          const SizedBox(height: 16),
                          cards[2],
                        ],
                      );
                    },
                  ),

                  const SizedBox(height: 60),

                  // 3. Four-Stage Learning Rhythm
                  _ScrollFadeUp(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'LEARNING RHYTHM',
                          style: TextStyle(
                            fontSize: 11,
                            letterSpacing: 1.8,
                            fontWeight: FontWeight.w700,
                            color: isDark ? const Color(0xFF67E8F9) : const Color(0xFF0E7490),
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'From intuition to mastery.',
                          style: TextStyle(
                            fontSize: 30,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.7,
                            color: isDark ? Colors.white : const Color(0xFF020617),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 24),
                  Wrap(
                    spacing: 18,
                    runSpacing: 18,
                    children: [
                      _ScrollFadeUp(
                        delayMs: 40,
                        child: _GlassStageCard(
                          isDark: isDark,
                          numLabel: '01',
                          accent: const Color(0xFF22D3EE),
                          title: 'Understand',
                          summary: 'Clear physical intuition before equations—revealed one concept at a time.',
                        ),
                      ),
                      _ScrollFadeUp(
                        delayMs: 100,
                        child: _GlassStageCard(
                          isDark: isDark,
                          numLabel: '02',
                          accent: const Color(0xFF10B981),
                          title: 'Construct',
                          summary: 'Realistic component values, 4-band color codes, wiring steps, and calculations.',
                        ),
                      ),
                      _ScrollFadeUp(
                        delayMs: 160,
                        child: _GlassStageCard(
                          isDark: isDark,
                          numLabel: '03',
                          accent: const Color(0xFF818CF8),
                          title: 'Simulate',
                          summary: 'Interactive sliders, dual current flow, live scopes, and component burst limits.',
                        ),
                      ),
                      _ScrollFadeUp(
                        delayMs: 220,
                        child: _GlassStageCard(
                          isDark: isDark,
                          numLabel: '04',
                          accent: const Color(0xFFFBBF24),
                          title: 'Master',
                          summary: 'Guided what-if experiments and instant diagnostic feedback to verify mastery.',
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 60),

                  // 4. Signature Frosted Glass Highlights Band
                  _ScrollFadeUp(
                    child: _GlassPanel(
                      isDark: isDark,
                      borderRadius: 24,
                      padding: const EdgeInsets.symmetric(horizontal: 34, vertical: 38),
                      child: Wrap(
                        spacing: 34,
                        runSpacing: 26,
                        children: [
                          _HighlightTile(
                            isDark: isDark,
                            icon: Icons.bolt_rounded,
                            accent: const Color(0xFF22D3EE),
                            title: 'Dual Current Flow',
                            summary:
                                'Compare physical electron drift (− → +) with conventional current (+ → −) and AC oscillation.',
                          ),
                          _HighlightTile(
                            isDark: isDark,
                            icon: Icons.local_fire_department_rounded,
                            accent: const Color(0xFFF59E0B),
                            title: 'Real Component Limits',
                            summary:
                                'Push voltage or current past safe ratings to trigger Tinkercad-style LED, Zener, and IC bursts.',
                          ),
                          _HighlightTile(
                            isDark: isDark,
                            icon: Icons.show_chart_rounded,
                            accent: const Color(0xFF10B981),
                            title: 'Integrated Oscilloscope',
                            summary:
                                'Probe multi-stage waveforms and live node voltages side by side on every circuit.',
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
  }
}

class _GlassPanel extends StatelessWidget {
  final bool isDark;
  final double borderRadius;
  final EdgeInsets padding;
  final Widget child;

  const _GlassPanel({
    required this.isDark,
    required this.borderRadius,
    required this.padding,
    required this.child,
  });

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(borderRadius),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 18, sigmaY: 18),
        child: Container(
          padding: padding,
          decoration: BoxDecoration(
            color: isDark
                ? const Color(0xFF0F172A).withValues(alpha: 0.55)
                : Colors.white.withValues(alpha: 0.68),
            borderRadius: BorderRadius.circular(borderRadius),
            border: Border.all(
              color: isDark
                  ? Colors.white.withValues(alpha: 0.09)
                  : Colors.white.withValues(alpha: 0.9),
            ),
          ),
          child: child,
        ),
      ),
    );
  }
}

class _MetricTile extends StatelessWidget {
  final String value;
  final String label;
  final Color color;
  final bool isDark;

  const _MetricTile(this.value, this.label, this.color, this.isDark);

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          value,
          style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: color),
        ),
        const SizedBox(height: 2),
        Text(
          label,
          style: TextStyle(
            fontSize: 11,
            color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
          ),
        ),
      ],
    );
  }
}

class _GlassTrackCard extends StatefulWidget {
  final bool isDark;
  final IconData icon;
  final Color accent;
  final String title;
  final String summary;
  final String topics;
  final int labCount;
  final String ctaLabel;
  final String route;

  const _GlassTrackCard({
    required this.isDark,
    required this.icon,
    required this.accent,
    required this.title,
    required this.summary,
    required this.topics,
    required this.labCount,
    required this.ctaLabel,
    required this.route,
  });

  @override
  State<_GlassTrackCard> createState() => _GlassTrackCardState();
}

class _GlassTrackCardState extends State<_GlassTrackCard> {
  bool _hovered = false;

  @override
  Widget build(BuildContext context) {
    final isDark = widget.isDark;
    return MouseRegion(
      onEnter: (_) => setState(() => _hovered = true),
      onExit: (_) => setState(() => _hovered = false),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeOutCubic,
        transform: Matrix4.translationValues(0, _hovered ? -4 : 0, 0),
        decoration: BoxDecoration(
          color: isDark
              ? const Color(0xFF0F172A).withValues(alpha: 0.52)
              : Colors.white.withValues(alpha: 0.72),
          borderRadius: BorderRadius.circular(18),
          border: Border.all(
            color: _hovered
                ? widget.accent.withValues(alpha: 0.45)
                : (isDark
                    ? Colors.white.withValues(alpha: 0.09)
                    : Colors.white.withValues(alpha: 0.9)),
          ),
          boxShadow: _hovered
              ? [
                  BoxShadow(
                    color: widget.accent.withValues(alpha: isDark ? 0.2 : 0.14),
                    blurRadius: 28,
                    offset: const Offset(0, 14),
                  ),
                ]
              : null,
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(18),
          onTap: () => Navigator.pushNamed(context, widget.route),
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: widget.accent.withValues(alpha: 0.15),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: widget.accent.withValues(alpha: 0.35)),
                      ),
                      child: Icon(widget.icon, color: widget.accent, size: 22),
                    ),
                    Text(
                      '${widget.labCount} interactive labs',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                        color: widget.accent.withValues(alpha: isDark ? 0.9 : 1.0),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 18),
                Text(
                  widget.title,
                  style: TextStyle(
                    fontSize: 19,
                    fontWeight: FontWeight.w800,
                    color: isDark ? Colors.white : const Color(0xFF020617),
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  widget.summary,
                  style: TextStyle(
                    fontSize: 13.5,
                    height: 1.55,
                    color: isDark ? const Color(0xFFCBD5E1) : const Color(0xFF475569),
                  ),
                ),
                const SizedBox(height: 14),
                Text(
                  widget.topics,
                  style: TextStyle(
                    fontSize: 12,
                    height: 1.45,
                    color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
                  ),
                ),
                const SizedBox(height: 18),
                Divider(
                  height: 1,
                  color: isDark
                      ? Colors.white.withValues(alpha: 0.08)
                      : const Color(0xFFE2E8F0),
                ),
                const SizedBox(height: 14),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      widget.ctaLabel,
                      style: TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w700,
                        color: widget.accent,
                      ),
                    ),
                    Icon(Icons.arrow_forward_rounded, size: 16, color: widget.accent),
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

class _GlassStageCard extends StatelessWidget {
  final bool isDark;
  final String numLabel;
  final Color accent;
  final String title;
  final String summary;

  const _GlassStageCard({
    required this.isDark,
    required this.numLabel,
    required this.accent,
    required this.title,
    required this.summary,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 255,
      child: _GlassPanel(
        isDark: isDark,
        borderRadius: 16,
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              numLabel,
              style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: accent),
            ),
            const SizedBox(height: 8),
            Text(
              title,
              style: TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w800,
                color: isDark ? Colors.white : const Color(0xFF020617),
              ),
            ),
            const SizedBox(height: 6),
            Text(
              summary,
              style: TextStyle(
                fontSize: 13.5,
                height: 1.5,
                color: isDark ? const Color(0xFFCBD5E1) : const Color(0xFF475569),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _HighlightTile extends StatelessWidget {
  final bool isDark;
  final IconData icon;
  final Color accent;
  final String title;
  final String summary;

  const _HighlightTile({
    required this.isDark,
    required this.icon,
    required this.accent,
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
              color: accent.withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: accent.withValues(alpha: 0.3)),
            ),
            child: Icon(icon, color: accent, size: 20),
          ),
          const SizedBox(height: 14),
          Text(
            title,
            style: TextStyle(
              fontSize: 15.5,
              fontWeight: FontWeight.w800,
              color: isDark ? Colors.white : const Color(0xFF020617),
            ),
          ),
          const SizedBox(height: 6),
          Text(
            summary,
            style: TextStyle(
              fontSize: 13.5,
              height: 1.5,
              color: isDark ? const Color(0xFFCBD5E1) : const Color(0xFF475569),
            ),
          ),
        ],
      ),
    );
  }
}

class _ScrollFadeUp extends StatefulWidget {
  final Widget child;
  final int delayMs;
  const _ScrollFadeUp({required this.child, this.delayMs = 0});

  @override
  State<_ScrollFadeUp> createState() => _ScrollFadeUpState();
}

class _ScrollFadeUpState extends State<_ScrollFadeUp> {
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
    if (topY < screenH * 0.94) {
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
