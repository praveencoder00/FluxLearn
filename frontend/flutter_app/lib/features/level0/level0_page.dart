import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';

class Level0Page extends StatefulWidget {
  const Level0Page({super.key});

  @override
  State<Level0Page> createState() => _Level0PageState();
}

class _Level0PageState extends State<Level0Page> {
  String _selectedCat = 'All';
  // Breadboard interactive hole inspector: zone = 'top_pos' | 'top_neg' | 'upper' | 'lower' | 'bot_pos' | 'bot_neg'
  String? _activeZone = 'upper';
  int _activeCol = 8;
  int _activeRow = 2;

  static const _categories = ['All', 'Passive', 'Semiconductors', 'Power & Control', 'Digital ICs'];

  static const List<_BasicCompGuide> _components = [
    _BasicCompGuide(
      name: 'Resistor',
      symbol: 'R',
      category: 'Passive',
      unit: 'Ohms (Ω, kΩ, MΩ)',
      color: Color(0xFFD97706),
      icon: Icons.linear_scale_rounded,
      summary: 'Limits electrical current and divides voltage according to Ohm’s Law (V = I × R).',
      breadboardTip: 'Non-polarized (either direction works). Never plug both legs into the same vertical 5-hole column or it will be shorted out.',
      keyRule: 'Always pair a 220 Ω – 1 kΩ resistor in series with an LED to prevent burnout.',
    ),
    _BasicCompGuide(
      name: 'Capacitor',
      symbol: 'C',
      category: 'Passive',
      unit: 'Farads (pF, nF, µF)',
      color: Color(0xFF0EA5E9),
      icon: Icons.pause_rounded,
      summary: 'Stores energy in an electric field, smooths voltage ripple, blocks DC while passing AC, and sets RC timing delays.',
      breadboardTip: 'Electrolytic capacitors are polarized: the shorter leg with the white stripe is Negative (− / GND).',
      keyRule: 'Place a 0.1 µF ceramic decoupling capacitor between Vcc and GND near logic ICs.',
    ),
    _BasicCompGuide(
      name: 'Potentiometer',
      symbol: 'POT',
      category: 'Passive',
      unit: 'Ohms (e.g. 10 kΩ)',
      color: Color(0xFF8B5CF6),
      icon: Icons.tune_rounded,
      summary: 'A 3-terminal variable resistor whose middle wiper pin outputs an adjustable fraction of the supply voltage.',
      breadboardTip: 'Plug the 3 legs into 3 separate vertical columns: outer pins to +V and GND, middle pin is your variable output.',
      keyRule: 'Acts as a smooth voltage divider from 0 V up to Vcc as you turn the knob.',
    ),
    _BasicCompGuide(
      name: 'LED (Light Emitting Diode)',
      symbol: 'LED',
      category: 'Semiconductors',
      unit: 'Vf ≈ 1.8–3.2 V · Max 20 mA',
      color: Color(0xFF10B981),
      icon: Icons.lightbulb_rounded,
      summary: 'Emits light when forward-biased. Current flows only from Anode (+) to Cathode (−).',
      breadboardTip: 'Longer leg = Anode (+). Shorter leg / flat edge on plastic rim = Cathode (−). Place legs in two different columns.',
      keyRule: 'Direct connection to 5V/9V without a resistor exceeds 30 mA and bursts the LED.',
    ),
    _BasicCompGuide(
      name: 'Diode & Zener Diode',
      symbol: 'D / ZD',
      category: 'Semiconductors',
      unit: 'Vf ≈ 0.7 V · Vz (e.g. 5.1 V)',
      color: Color(0xFFEF4444),
      icon: Icons.fast_forward_rounded,
      summary: 'Standard diodes act as one-way current valves. Zener diodes conduct in reverse at a precise voltage to regulate rails.',
      breadboardTip: 'The silver/black band marks the Cathode (−). Zeners are wired in reverse bias (cathode toward +V) for regulation.',
      keyRule: 'Silicon diodes drop ~0.7 V when conducting forward current.',
    ),
    _BasicCompGuide(
      name: 'NPN Transistor (2N2222 / BC547)',
      symbol: 'Q',
      category: 'Semiconductors',
      unit: 'Base (B), Collector (C), Emitter (E)',
      color: Color(0xFF6366F1),
      icon: Icons.memory_rounded,
      summary: 'Uses a tiny base current (Vbe ≥ 0.7 V) to switch or amplify a much larger collector-to-emitter current.',
      breadboardTip: 'Spread the 3 leads across 3 adjacent columns. Always verify the flat-face pinout (E-B-C vs C-B-E) before powering.',
      keyRule: 'Include a base resistor (1 kΩ – 10 kΩ) to protect the Base-Emitter junction.',
    ),
    _BasicCompGuide(
      name: 'DC Power Supply & Ground',
      symbol: 'Vcc / GND',
      category: 'Power & Control',
      unit: '5 V (Digital) · 9–12 V (Analog)',
      color: Color(0xFFDC2626),
      icon: Icons.battery_charging_full_rounded,
      summary: 'Power provides electrical pressure (Voltage). Ground (0 V) is the shared reference return path every circuit loop needs.',
      breadboardTip: 'Connect +V to the red (+) horizontal rail and − to the blue (−) rail. Bridge top and bottom rails if using both sides.',
      keyRule: 'All voltages are measured relative to GND; floating circuits will not work reliably.',
    ),
    _BasicCompGuide(
      name: 'Switches & Pushbuttons',
      symbol: 'SW / BTN',
      category: 'Power & Control',
      unit: 'Open (∞ Ω) / Closed (~0 Ω)',
      color: Color(0xFFF59E0B),
      icon: Icons.toggle_on_rounded,
      summary: 'Mechanically make or break a conductive path to control power or send digital 0/1 logic inputs.',
      breadboardTip: '4-pin tactile pushbuttons straddle the center breadboard trench so paired pins connect cleanly when pressed.',
      keyRule: 'Use a 10 kΩ pull-down or pull-up resistor on digital inputs so unpressed switches never float.',
    ),
    _BasicCompGuide(
      name: '74xx Logic Gate ICs (DIP-14)',
      symbol: 'IC',
      category: 'Digital ICs',
      unit: '5 V TTL/CMOS · 14 Pins',
      color: Color(0xFF06B6D4),
      icon: Icons.developer_board_rounded,
      summary: 'Dual In-line Package chips containing 4 to 6 logic gates (e.g. 7408 AND, 7432 OR, 7404 NOT, 7400 NAND).',
      breadboardTip: 'MUST straddle the center trench with the U-notch facing LEFT. Bottom-left is Pin 1 → 7; top-right is Pin 8 → 14.',
      keyRule: 'Never forget power: Pin 14 connects to +5V (Vcc) and Pin 7 connects to GND (0V) on standard 74xx ICs.',
    ),
    _BasicCompGuide(
      name: 'Sensors (LDR & Thermistor)',
      symbol: 'LDR / NTC',
      category: 'Power & Control',
      unit: 'Variable Resistance',
      color: Color(0xFF14B8A6),
      icon: Icons.sensors_rounded,
      summary: 'Convert physical light (LDR) or temperature (NTC thermistor) into resistance changes that circuits can sense.',
      breadboardTip: 'Wire in series with a fixed 10 kΩ resistor to form a voltage divider whose midpoint voltage changes with light or heat.',
      keyRule: 'More light lowers LDR resistance; higher temperature lowers NTC thermistor resistance.',
    ),
  ];

  String get _zoneExplanation {
    return switch (_activeZone) {
      'top_pos' =>
        'Top Red (+) Power Rail: All holes along this entire horizontal row are internally joined by a copper strip. Connect your +5V or +9V supply here.',
      'top_neg' =>
        'Top Blue (−) Ground Rail: All holes along this entire horizontal row are connected together. Use this as your shared 0V Ground (GND) bus.',
      'bot_pos' =>
        'Bottom Red (+) Power Rail: Horizontal power bus for the lower half. Add a jumper wire from the top red rail if you want both powered.',
      'bot_neg' =>
        'Bottom Blue (−) Ground Rail: Horizontal 0V bus for the lower half. Bridge it to the top blue rail so all circuits share one common Ground.',
      'upper' =>
        'Upper Terminal Strip (Column ${_activeCol + 1}, Rows A–E): These 5 vertical holes share one hidden metal clip. Any wire or component pin in A${_activeCol + 1}–E${_activeCol + 1} is electrically connected, but ISOLATED from Rows F–J across the center gap!',
      'lower' =>
        'Lower Terminal Strip (Column ${_activeCol + 1}, Rows F–J): These 5 vertical holes are tied together internally. Placing a 74xx IC across the center gap gives each pin its own isolated 5-hole column.',
      _ => 'Tap any hole on the breadboard to illuminate its hidden internal copper strip.',
    };
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final filtered = _selectedCat == 'All'
        ? _components
        : _components.where((c) => c.category == _selectedCat).toList();

    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 1160),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 32),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Hero Banner
              Container(
                padding: const EdgeInsets.all(28),
                decoration: BoxDecoration(
                  color: isDark
                      ? const Color(0xFF0F172A).withValues(alpha: 0.65)
                      : Colors.white.withValues(alpha: 0.85),
                  borderRadius: BorderRadius.circular(22),
                  border: Border.all(
                    color: isDark
                        ? Colors.white.withValues(alpha: 0.1)
                        : AppColors.slate200,
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'ELECTRONICS LEVEL 0 · FOUNDATIONS',
                      style: TextStyle(
                        fontSize: 11.5,
                        letterSpacing: 1.8,
                        fontWeight: FontWeight.w800,
                        color: Color(0xFF22D3EE),
                      ),
                    ),
                    const SizedBox(height: 10),
                    const Text(
                      'Basic Components & Breadboard Mastery',
                      style: TextStyle(fontSize: 30, fontWeight: FontWeight.w800, letterSpacing: -0.6),
                    ),
                    const SizedBox(height: 8),
                    const Text(
                      'Start here before building Analog or Digital circuits. Understand how hidden copper strips work inside a solderless breadboard and what every fundamental electronic component does.',
                      style: TextStyle(fontSize: 14.5, height: 1.55, color: AppColors.slate500),
                    ),
                    const SizedBox(height: 18),
                    Wrap(
                      spacing: 12,
                      runSpacing: 10,
                      children: [
                        FilledButton.icon(
                          onPressed: () => Navigator.pushNamed(context, '/analog'),
                          icon: const Icon(Icons.waves_rounded, size: 17),
                          label: const Text('Proceed to Analog Electronics'),
                        ),
                        OutlinedButton.icon(
                          onPressed: () => Navigator.pushNamed(context, '/digital'),
                          icon: const Icon(Icons.memory_rounded, size: 17),
                          label: const Text('Proceed to Digital Electronics'),
                        ),
                      ],
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 36),

              // Section 1: Interactive Breadboard Anatomy Explorer
              const Text(
                '1. HOW A BREADBOARD WORKS (TAP ANY HOLE)',
                style: TextStyle(
                  fontSize: 11.5,
                  letterSpacing: 1.6,
                  fontWeight: FontWeight.w800,
                  color: AppColors.primarySky,
                ),
              ),
              const SizedBox(height: 6),
              const Text(
                'Interactive Solderless Breadboard X-Ray',
                style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 6),
              const Text(
                'Tap any power rail hole or terminal strip hole below to reveal the hidden metal clips underneath.',
                style: TextStyle(fontSize: 13.5, color: AppColors.slate500),
              ),
              const SizedBox(height: 16),

              Card(
                margin: EdgeInsets.zero,
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      LayoutBuilder(
                        builder: (context, constraints) {
                          final boardW = constraints.maxWidth.clamp(320.0, 960.0).toDouble();
                          const boardH = 270.0;
                          return Center(
                            child: GestureDetector(
                              onTapDown: (d) => _handleBoardTap(d.localPosition, Size(boardW, boardH)),
                              child: SizedBox(
                                width: boardW,
                                height: boardH,
                                child: CustomPaint(
                                  painter: _BreadboardGuidePainter(
                                    activeZone: _activeZone,
                                    activeCol: _activeCol,
                                    activeRow: _activeRow,
                                    isDark: isDark,
                                  ),
                                ),
                              ),
                            ),
                          );
                        },
                      ),
                      const SizedBox(height: 14),
                      Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: AppColors.activeHigh.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: AppColors.activeHigh.withValues(alpha: 0.35)),
                        ),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Icon(Icons.electric_bolt_rounded, color: AppColors.activeHigh, size: 20),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                _zoneExplanation,
                                style: const TextStyle(fontSize: 13, height: 1.5, fontWeight: FontWeight.w600),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 14),
                      const Wrap(
                        spacing: 14,
                        runSpacing: 10,
                        children: [
                          _RuleChip(Icons.horizontal_rule_rounded, Color(0xFFEF4444), 'Red/Blue Rails = Horizontal strips'),
                          _RuleChip(Icons.more_vert_rounded, Color(0xFF10B981), 'Rows A–E & F–J = Vertical 5-hole clips'),
                          _RuleChip(Icons.space_bar_rounded, Color(0xFF0EA5E9), 'Center Ravine = Isolates IC left & right pins'),
                        ],
                      ),
                    ],
                  ),
                ),
              ),

              const SizedBox(height: 40),

              // Section 2: Core Electrical Concepts
              const Text(
                '2. THREE GOLDEN RULES BEFORE WIRING',
                style: TextStyle(
                  fontSize: 11.5,
                  letterSpacing: 1.6,
                  fontWeight: FontWeight.w800,
                  color: AppColors.primarySky,
                ),
              ),
              const SizedBox(height: 12),
              const Wrap(
                spacing: 16,
                runSpacing: 16,
                children: [
                  _ConceptMiniCard(
                    title: 'Voltage, Current & Resistance',
                    formula: 'V = I × R',
                    body: 'Voltage (V) pushes charge, Current (I, in mA) is flow rate, and Resistance (R, in Ω) opposes flow. Doubling R halves the current.',
                    accent: Color(0xFF0EA5E9),
                  ),
                  _ConceptMiniCard(
                    title: 'Closed Loop & Common Ground',
                    formula: '+V → Load → GND',
                    body: 'Current only flows around an unbroken path back to the negative terminal (GND). Every chip and sensor must share the same 0V reference.',
                    accent: Color(0xFF10B981),
                  ),
                  _ConceptMiniCard(
                    title: 'Digital Logic Levels (TTL/CMOS)',
                    formula: 'LOW ≈ 0 V · HIGH ≈ 5 V',
                    body: 'Digital ICs interpret voltages near 0 V as binary 0 (LOW) and voltages near 5 V as binary 1 (HIGH). Never leave inputs floating.',
                    accent: Color(0xFF6366F1),
                  ),
                ],
              ),

              const SizedBox(height: 40),

              // Section 3: Every Basic Component Explained
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  const Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '3. ESSENTIAL COMPONENTS ENCYCLOPEDIA',
                          style: TextStyle(
                            fontSize: 11.5,
                            letterSpacing: 1.6,
                            fontWeight: FontWeight.w800,
                            color: AppColors.primarySky,
                          ),
                        ),
                        SizedBox(height: 6),
                        Text(
                          'Every Basic Part You Will Use',
                          style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: _categories.map((cat) {
                  return ChoiceChip(
                    label: Text(cat),
                    selected: _selectedCat == cat,
                    onSelected: (_) => setState(() => _selectedCat = cat),
                  );
                }).toList(),
              ),
              const SizedBox(height: 18),

              LayoutBuilder(
                builder: (context, constraints) {
                  final cols = constraints.maxWidth >= 820 ? 2 : 1;
                  final cardW = cols == 2 ? (constraints.maxWidth - 18) / 2 : constraints.maxWidth;
                  return Wrap(
                    spacing: 18,
                    runSpacing: 18,
                    children: filtered.map((comp) {
                      return SizedBox(
                        width: cardW,
                        child: Card(
                          margin: EdgeInsets.zero,
                          child: Padding(
                            padding: const EdgeInsets.all(20),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Container(
                                      width: 42,
                                      height: 42,
                                      decoration: BoxDecoration(
                                        color: comp.color.withValues(alpha: 0.14),
                                        borderRadius: BorderRadius.circular(11),
                                        border: Border.all(color: comp.color.withValues(alpha: 0.35)),
                                      ),
                                      child: Icon(comp.icon, color: comp.color, size: 22),
                                    ),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(comp.name, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                                          Text(
                                            '${comp.symbol} · ${comp.unit}',
                                            style: TextStyle(fontSize: 11.5, fontFamily: 'monospace', color: comp.color, fontWeight: FontWeight.w700),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 12),
                                Text(comp.summary, style: const TextStyle(fontSize: 13.5, height: 1.5)),
                                const SizedBox(height: 10),
                                Container(
                                  width: double.infinity,
                                  padding: const EdgeInsets.all(10),
                                  decoration: BoxDecoration(
                                    color: isDark ? Colors.white.withValues(alpha: 0.04) : AppColors.slate100,
                                    borderRadius: BorderRadius.circular(8),
                                  ),
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text('Breadboard Placement: ${comp.breadboardTip}', style: const TextStyle(fontSize: 12, height: 1.45)),
                                      const SizedBox(height: 4),
                                      Text('Key Rule: ${comp.keyRule}', style: TextStyle(fontSize: 12, height: 1.45, fontWeight: FontWeight.w700, color: comp.color)),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  );
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _handleBoardTap(Offset p, Size size) {
    final leftPad = 42.0;
    final rightPad = 24.0;
    final usableW = size.width - leftPad - rightPad;
    final colStep = usableW / 24.0;
    final col = ((p.dx - leftPad) / colStep).round().clamp(0, 23).toInt();

    setState(() {
      _activeCol = col;
      if (p.dy < 36) {
        _activeZone = 'top_pos';
      } else if (p.dy < 56) {
        _activeZone = 'top_neg';
      } else if (p.dy < 126) {
        _activeZone = 'upper';
        _activeRow = ((p.dy - 66) / 12).round().clamp(0, 4).toInt();
      } else if (p.dy < 146) {
        // center trench
      } else if (p.dy < 212) {
        _activeZone = 'lower';
        _activeRow = ((p.dy - 150) / 12).round().clamp(0, 4).toInt();
      } else if (p.dy < 236) {
        _activeZone = 'bot_pos';
      } else {
        _activeZone = 'bot_neg';
      }
    });
  }
}

class _BasicCompGuide {
  final String name;
  final String symbol;
  final String category;
  final String unit;
  final Color color;
  final IconData icon;
  final String summary;
  final String breadboardTip;
  final String keyRule;

  const _BasicCompGuide({
    required this.name,
    required this.symbol,
    required this.category,
    required this.unit,
    required this.color,
    required this.icon,
    required this.summary,
    required this.breadboardTip,
    required this.keyRule,
  });
}

class _RuleChip extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String text;
  const _RuleChip(this.icon, this.color, this.text);

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 16, color: color),
        const SizedBox(width: 6),
        Text(text, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
      ],
    );
  }
}

class _ConceptMiniCard extends StatelessWidget {
  final String title;
  final String formula;
  final String body;
  final Color accent;
  const _ConceptMiniCard({
    required this.title,
    required this.formula,
    required this.body,
    required this.accent,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 350,
      child: Card(
        margin: EdgeInsets.zero,
        child: Padding(
          padding: const EdgeInsets.all(18),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(formula, style: TextStyle(fontSize: 12.5, fontFamily: 'monospace', fontWeight: FontWeight.w800, color: accent)),
              const SizedBox(height: 6),
              Text(title, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w800)),
              const SizedBox(height: 6),
              Text(body, style: const TextStyle(fontSize: 13, height: 1.5, color: AppColors.slate500)),
            ],
          ),
        ),
      ),
    );
  }
}

class _BreadboardGuidePainter extends CustomPainter {
  final String? activeZone;
  final int activeCol;
  final int activeRow;
  final bool isDark;

  const _BreadboardGuidePainter({
    required this.activeZone,
    required this.activeCol,
    required this.activeRow,
    required this.isDark,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final boardRect = RRect.fromRectAndRadius(Rect.fromLTWH(0, 0, w, h), const Radius.circular(14));
    canvas.drawRRect(boardRect, Paint()..color = const Color(0xFFF3F0E6));
    canvas.drawRRect(
      boardRect,
      Paint()
        ..color = const Color(0xFFCBD5E1)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2,
    );

    const leftPad = 42.0;
    const rightPad = 24.0;
    final usableW = w - leftPad - rightPad;
    final colStep = usableW / 24.0;

    // Power rail stripes
    canvas.drawLine(Offset(26, 16), Offset(w - 18, 16), Paint()..color = const Color(0xFFEF4444)..strokeWidth = 2.2);
    canvas.drawLine(Offset(26, 52), Offset(w - 18, 52), Paint()..color = const Color(0xFF2563EB)..strokeWidth = 2.2);
    canvas.drawLine(Offset(26, 218), Offset(w - 18, 218), Paint()..color = const Color(0xFFEF4444)..strokeWidth = 2.2);
    canvas.drawLine(Offset(26, 254), Offset(w - 18, 254), Paint()..color = const Color(0xFF2563EB)..strokeWidth = 2.2);

    // Center DIP ravine
    canvas.drawRect(
      Rect.fromLTWH(16, 128, w - 32, 16),
      Paint()..color = const Color(0xFFE2DDD0),
    );

    // Highlight active copper strip
    final hiPaint = Paint()..color = const Color(0xFF10B981).withValues(alpha: 0.32);
    if (activeZone == 'top_pos') {
      canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(leftPad - 8, 20, usableW + 10, 14), const Radius.circular(6)), hiPaint);
    } else if (activeZone == 'top_neg') {
      canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(leftPad - 8, 36, usableW + 10, 14), const Radius.circular(6)), hiPaint);
    } else if (activeZone == 'bot_pos') {
      canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(leftPad - 8, 222, usableW + 10, 14), const Radius.circular(6)), hiPaint);
    } else if (activeZone == 'bot_neg') {
      canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(leftPad - 8, 238, usableW + 10, 14), const Radius.circular(6)), hiPaint);
    } else if (activeZone == 'upper') {
      final cx = leftPad + activeCol * colStep;
      canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(cx - 7, 62, 14, 60), const Radius.circular(6)), hiPaint);
    } else if (activeZone == 'lower') {
      final cx = leftPad + activeCol * colStep;
      canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(cx - 7, 148, 14, 60), const Radius.circular(6)), hiPaint);
    }

    // Draw rail holes
    void drawHole(double x, double y, bool lit) {
      canvas.drawRect(
        Rect.fromCenter(center: Offset(x, y), width: 6, height: 6),
        Paint()..color = lit ? const Color(0xFF059669) : const Color(0xFF334155),
      );
    }

    for (var c = 0; c < 24; c++) {
      final x = leftPad + c * colStep;
      if (c % 5 != 4) {
        drawHole(x, 27, activeZone == 'top_pos');
        drawHole(x, 43, activeZone == 'top_neg');
        drawHole(x, 229, activeZone == 'bot_pos');
        drawHole(x, 245, activeZone == 'bot_neg');
      }
      for (var r = 0; r < 5; r++) {
        drawHole(x, 68 + r * 12.0, activeZone == 'upper' && activeCol == c);
        drawHole(x, 154 + r * 12.0, activeZone == 'lower' && activeCol == c);
      }
      if ((c + 1) % 5 == 0 || c == 0) {
        _drawLabel(canvas, '${c + 1}', Offset(x, 136), const Color(0xFF64748B), 9);
      }
    }

    const rowLettersTop = ['A', 'B', 'C', 'D', 'E'];
    const rowLettersBot = ['F', 'G', 'H', 'I', 'J'];
    for (var r = 0; r < 5; r++) {
      _drawLabel(canvas, rowLettersTop[r], Offset(20, 68 + r * 12.0), const Color(0xFF475569), 9.5);
      _drawLabel(canvas, rowLettersBot[r], Offset(20, 154 + r * 12.0), const Color(0xFF475569), 9.5);
    }
    _drawLabel(canvas, '+', const Offset(20, 27), const Color(0xFFDC2626), 11);
    _drawLabel(canvas, '−', const Offset(20, 43), const Color(0xFF2563EB), 11);
    _drawLabel(canvas, '+', const Offset(20, 229), const Color(0xFFDC2626), 11);
    _drawLabel(canvas, '−', const Offset(20, 245), const Color(0xFF2563EB), 11);

    // Draw an illustrative DIP-14 IC straddling the trench on columns 15..21
    final icLeft = leftPad + 14 * colStep - 4;
    final icW = colStep * 6 + 8;
    canvas.drawRRect(
      RRect.fromRectAndRadius(Rect.fromLTWH(icLeft, 114, icW, 44), const Radius.circular(4)),
      Paint()..color = const Color(0xFF1E293B),
    );
    _drawLabel(canvas, '74HC08 IC', Offset(icLeft + icW / 2, 136), Colors.white70, 9.5);
  }

  void _drawLabel(Canvas canvas, String text, Offset center, Color color, double size) {
    final tp = TextPainter(
      text: TextSpan(text: text, style: TextStyle(color: color, fontSize: size, fontWeight: FontWeight.w700)),
      textDirection: TextDirection.ltr,
    )..layout();
    tp.paint(canvas, center - Offset(tp.width / 2, tp.height / 2));
  }

  @override
  bool shouldRepaint(covariant _BreadboardGuidePainter oldDelegate) =>
      oldDelegate.activeZone != activeZone ||
      oldDelegate.activeCol != activeCol ||
      oldDelegate.activeRow != activeRow ||
      oldDelegate.isDark != isDark;
}
