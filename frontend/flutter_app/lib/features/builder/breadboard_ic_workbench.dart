import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';

enum GateIcKind { ic7408And, ic7432Or, ic7404Not, ic7400Nand, ic7402Nor, ic7486Xor }

class PlacedIc {
  final String id;
  final GateIcKind kind;
  int startCol; // 0..23 (occupies startCol .. startCol+6 across center trench)

  PlacedIc({required this.id, required this.kind, required this.startCol});

  String get code => switch (kind) {
        GateIcKind.ic7408And => '74HC08',
        GateIcKind.ic7432Or => '74HC32',
        GateIcKind.ic7404Not => '74HC04',
        GateIcKind.ic7400Nand => '74HC00',
        GateIcKind.ic7402Nor => '74HC02',
        GateIcKind.ic7486Xor => '74HC86',
      };

  String get title => switch (kind) {
        GateIcKind.ic7408And => 'Quad 2-Input AND',
        GateIcKind.ic7432Or => 'Quad 2-Input OR',
        GateIcKind.ic7404Not => 'Hex Inverter (NOT)',
        GateIcKind.ic7400Nand => 'Quad 2-Input NAND',
        GateIcKind.ic7402Nor => 'Quad 2-Input NOR',
        GateIcKind.ic7486Xor => 'Quad 2-Input XOR',
      };
}

class BoardSwitch {
  final String id;
  final String label;
  final int col;
  final bool upper;
  bool high;

  BoardSwitch({
    required this.id,
    required this.label,
    required this.col,
    this.upper = false,
    this.high = false,
  });
}

class BoardLed {
  final String id;
  final String label;
  final int col;
  final bool upper;
  final Color color;

  const BoardLed({
    required this.id,
    required this.label,
    required this.col,
    this.upper = false,
    this.color = const Color(0xFF22C55E),
  });
}

class JumperWire {
  final String id;
  final String fromHole; // e.g. 'top_pos:2', 'upper:5:2', 'lower:5:0'
  final String toHole;
  final Color color;

  const JumperWire({
    required this.id,
    required this.fromHole,
    required this.toHole,
    required this.color,
  });
}

class _BoardUf {
  final Map<String, String> _p = {};
  String find(String k) {
    _p.putIfAbsent(k, () => k);
    var r = k;
    while (_p[r] != r) {
      r = _p[r]!;
    }
    var c = k;
    while (c != r) {
      final nxt = _p[c]!;
      _p[c] = r;
      c = nxt;
    }
    return r;
  }

  void union(String a, String b) {
    final ra = find(a);
    final rb = find(b);
    if (ra != rb) _p[ra] = rb;
  }
}

class BreadboardIcWorkbench extends StatefulWidget {
  final String title;
  const BreadboardIcWorkbench({super.key, this.title = 'Digital Breadboard & Gate IC Simulation'});

  @override
  State<BreadboardIcWorkbench> createState() => _BreadboardIcWorkbenchState();
}

class _BreadboardIcWorkbenchState extends State<BreadboardIcWorkbench> {
  static const int _cols = 30;
  final List<PlacedIc> _ics = [];
  final List<BoardSwitch> _switches = [];
  final List<BoardLed> _leds = [];
  final List<JumperWire> _wires = [];

  bool _powerOn = true;
  String? _wiringFromHole;
  Color _wireColor = const Color(0xFF22C55E);
  String? _selectedIcId;
  int _seq = 1;

  Map<String, int> _netLogic = {}; // netId -> -1 (floating), 0 (LOW), 1 (HIGH)
  Map<String, bool> _icPowered = {};
  List<String> _diagnostics = [];

  static const _wirePalette = [
    Color(0xFFEF4444),
    Color(0xFF2563EB),
    Color(0xFF22C55E),
    Color(0xFFF59E0B),
    Color(0xFFA855F7),
    Color(0xFF0EA5E9),
  ];

  @override
  void initState() {
    super.initState();
    _loadStarter('7408-and');
  }

  String _holeNetKey(String holeId) {
    final parts = holeId.split(':');
    final zone = parts[0];
    if (zone == 'top_pos' || zone == 'top_neg' || zone == 'bot_pos' || zone == 'bot_neg') {
      return zone;
    }
    return '$zone:${parts[1]}'; // e.g. 'upper:10' or 'lower:10'
  }

  void _simulate() {
    final uf = _BoardUf();
    for (var c = 0; c < _cols; c++) {
      uf.find('upper:$c');
      uf.find('lower:$c');
    }
    uf.find('top_pos');
    uf.find('top_neg');
    uf.find('bot_pos');
    uf.find('bot_neg');

    for (final w in _wires) {
      uf.union(_holeNetKey(w.fromHole), _holeNetKey(w.toHole));
    }

    final netVal = <String, int>{};
    if (_powerOn) {
      netVal[uf.find('top_pos')] = 1;
      netVal[uf.find('top_neg')] = 0;
    }

    for (final sw in _switches) {
      final k = uf.find('${sw.upper ? 'upper' : 'lower'}:${sw.col}');
      if (_powerOn) netVal[k] = sw.high ? 1 : 0;
    }

    final powered = <String, bool>{};
    final diags = <String>[];

    // Iteratively evaluate all DIP-14 74xx ICs across center trench:
    // Bottom pins 1..7 -> lower:(startCol + 0..6)
    // Top pins 14..8 -> upper:(startCol + 0..6)  (so Pin 14 = upper:startCol, Pin 7 = lower:startCol+6)
    for (var pass = 0; pass < 8; pass++) {
      for (final ic in _ics) {
        final vccNet = uf.find('upper:${ic.startCol}');
        final gndNet = uf.find('lower:${ic.startCol + 6}');
        final hasPower = _powerOn && netVal[vccNet] == 1 && netVal[gndNet] == 0;
        powered[ic.id] = hasPower;
        if (!hasPower) continue;

        int pinNetVal(int pinNum) {
          final key = pinNum <= 7
              ? 'lower:${ic.startCol + (pinNum - 1)}'
              : 'upper:${ic.startCol + (14 - pinNum)}';
          return netVal[uf.find(key)] ?? 0;
        }

        void drivePin(int pinNum, bool high) {
          final key = pinNum <= 7
              ? 'lower:${ic.startCol + (pinNum - 1)}'
              : 'upper:${ic.startCol + (14 - pinNum)}';
          netVal[uf.find(key)] = high ? 1 : 0;
        }

        if (ic.kind == GateIcKind.ic7404Not) {
          const pairs = [(1, 2), (3, 4), (5, 6), (9, 8), (11, 10), (13, 12)];
          for (final (inp, outp) in pairs) {
            drivePin(outp, pinNetVal(inp) == 0);
          }
        } else if (ic.kind == GateIcKind.ic7402Nor) {
          const gates = [(2, 3, 1), (5, 6, 4), (8, 9, 10), (11, 12, 13)];
          for (final (a, b, y) in gates) {
            drivePin(y, !(pinNetVal(a) == 1 || pinNetVal(b) == 1));
          }
        } else {
          // Standard 7408 / 7432 / 7400 / 7486 pinout: (1,2->3), (4,5->6), (9,10->8), (12,13->11)
          const gates = [(1, 2, 3), (4, 5, 6), (9, 10, 8), (12, 13, 11)];
          for (final (a, b, y) in gates) {
            final va = pinNetVal(a) == 1;
            final vb = pinNetVal(b) == 1;
            final out = switch (ic.kind) {
              GateIcKind.ic7408And => va && vb,
              GateIcKind.ic7432Or => va || vb,
              GateIcKind.ic7400Nand => !(va && vb),
              GateIcKind.ic7486Xor => va != vb,
              _ => false,
            };
            drivePin(y, out);
          }
        }
      }
    }

    if (!_powerOn) {
      diags.add('5V Bench Power is OFF — turn ON power to energize breadboard rails.');
    } else {
      for (final ic in _ics) {
        if (powered[ic.id] != true) {
          diags.add('${ic.code} (cols ${ic.startCol + 1}–${ic.startCol + 7}) needs Pin 14 (top-left) wired to +5V and Pin 7 (bottom-right) wired to GND.');
        }
      }
    }

    final resolved = <String, int>{};
    for (var c = 0; c < _cols; c++) {
      resolved['upper:$c'] = netVal[uf.find('upper:$c')] ?? -1;
      resolved['lower:$c'] = netVal[uf.find('lower:$c')] ?? -1;
    }
    resolved['top_pos'] = netVal[uf.find('top_pos')] ?? -1;
    resolved['top_neg'] = netVal[uf.find('top_neg')] ?? -1;
    resolved['bot_pos'] = netVal[uf.find('bot_pos')] ?? -1;
    resolved['bot_neg'] = netVal[uf.find('bot_neg')] ?? -1;

    _netLogic = resolved;
    _icPowered = powered;
    _diagnostics = diags;
  }

  void _loadStarter(String id) {
    setState(() {
      _ics.clear();
      _switches.clear();
      _leds.clear();
      _wires.clear();
      _wiringFromHole = null;
      _powerOn = true;

      if (id == '7408-and') {
        _ics.add(PlacedIc(id: 'ic1', kind: GateIcKind.ic7408And, startCol: 10));
        _switches.addAll([
          BoardSwitch(id: 'swA', label: 'A', col: 3, upper: false, high: true),
          BoardSwitch(id: 'swB', label: 'B', col: 6, upper: false, high: true),
        ]);
        _leds.add(const BoardLed(id: 'led1', label: 'OUT', col: 22, upper: false));
        _wires.addAll(const [
          // Power Pin 14 (upper:10) -> top_pos & Pin 7 (lower:16) -> top_neg
          JumperWire(id: 'w1', fromHole: 'top_pos:10', toHole: 'upper:10:0', color: Color(0xFFEF4444)),
          JumperWire(id: 'w2', fromHole: 'top_neg:16', toHole: 'lower:16:4', color: Color(0xFF2563EB)),
          // Switch A -> Pin 1 (lower:10), Switch B -> Pin 2 (lower:11)
          JumperWire(id: 'w3', fromHole: 'lower:3:2', toHole: 'lower:10:3', color: Color(0xFFF59E0B)),
          JumperWire(id: 'w4', fromHole: 'lower:6:2', toHole: 'lower:11:3', color: Color(0xFFA855F7)),
          // Pin 3 (lower:12) -> LED col 22
          JumperWire(id: 'w5', fromHole: 'lower:12:4', toHole: 'lower:22:3', color: Color(0xFF22C55E)),
        ]);
      } else if (id == '7404-not') {
        _ics.add(PlacedIc(id: 'ic1', kind: GateIcKind.ic7404Not, startCol: 11));
        _switches.add(BoardSwitch(id: 'swA', label: 'IN', col: 4, upper: false, high: false));
        _leds.add(const BoardLed(id: 'led1', label: 'NOT', col: 23, upper: false, color: Color(0xFF0EA5E9)));
        _wires.addAll(const [
          JumperWire(id: 'w1', fromHole: 'top_pos:11', toHole: 'upper:11:0', color: Color(0xFFEF4444)),
          JumperWire(id: 'w2', fromHole: 'top_neg:17', toHole: 'lower:17:4', color: Color(0xFF2563EB)),
          JumperWire(id: 'w3', fromHole: 'lower:4:2', toHole: 'lower:11:3', color: Color(0xFFF59E0B)),
          JumperWire(id: 'w4', fromHole: 'lower:12:4', toHole: 'lower:23:3', color: Color(0xFF22C55E)),
        ]);
      } else {
        _ics.add(PlacedIc(id: 'ic1', kind: GateIcKind.ic7486Xor, startCol: 10));
        _switches.addAll([
          BoardSwitch(id: 'swA', label: 'A', col: 3, upper: false, high: true),
          BoardSwitch(id: 'swB', label: 'B', col: 6, upper: false, high: false),
        ]);
        _leds.add(const BoardLed(id: 'led1', label: 'XOR', col: 22, upper: false, color: Color(0xFFF59E0B)));
        _wires.addAll(const [
          JumperWire(id: 'w1', fromHole: 'top_pos:10', toHole: 'upper:10:0', color: Color(0xFFEF4444)),
          JumperWire(id: 'w2', fromHole: 'top_neg:16', toHole: 'lower:16:4', color: Color(0xFF2563EB)),
          JumperWire(id: 'w3', fromHole: 'lower:3:2', toHole: 'lower:10:3', color: Color(0xFFF59E0B)),
          JumperWire(id: 'w4', fromHole: 'lower:6:2', toHole: 'lower:11:3', color: Color(0xFFA855F7)),
          JumperWire(id: 'w5', fromHole: 'lower:12:4', toHole: 'lower:22:3', color: Color(0xFF22C55E)),
        ]);
      }
      _selectedIcId = _ics.isNotEmpty ? _ics.first.id : null;
      _simulate();
    });
  }

  void _addIc(GateIcKind kind) {
    // Find a free 7-column slot across the breadboard trench
    var col = 2;
    for (var candidate = 2; candidate <= _cols - 8; candidate += 2) {
      final overlaps = _ics.any((ic) => !(candidate + 7 <= ic.startCol || candidate >= ic.startCol + 7));
      if (!overlaps) {
        col = candidate;
        break;
      }
    }
    final ic = PlacedIc(id: 'ic_${_seq++}', kind: kind, startCol: col);
    setState(() {
      _ics.add(ic);
      _selectedIcId = ic.id;
      _simulate();
    });
  }

  void _addSwitch() {
    final col = (2 + _switches.length * 3).clamp(0, _cols - 1).toInt();
    setState(() {
      _switches.add(BoardSwitch(id: 'sw_${_seq++}', label: 'S${_switches.length + 1}', col: col));
      _simulate();
    });
  }

  void _addLed() {
    final col = (22 + _leds.length * 2).clamp(0, _cols - 1).toInt();
    setState(() {
      _leds.add(BoardLed(id: 'led_${_seq++}', label: 'L${_leds.length + 1}', col: col));
      _simulate();
    });
  }

  void _handleHoleTap(Offset p, Size size) {
    final hole = _BreadboardSimPainter.hitTestHole(p, size, _cols);
    if (hole == null) {
      setState(() => _wiringFromHole = null);
      return;
    }
    setState(() {
      if (_wiringFromHole == null) {
        _wiringFromHole = hole;
      } else if (_wiringFromHole == hole) {
        _wiringFromHole = null;
      } else {
        _wires.add(JumperWire(
          id: 'w_${_seq++}',
          fromHole: _wiringFromHole!,
          toHole: hole,
          color: _wireColor,
        ));
        _wiringFromHole = null;
        _simulate();
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Toolbar
        Card(
          margin: EdgeInsets.zero,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            child: Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 10,
              runSpacing: 8,
              children: [
                Wrap(
                  crossAxisAlignment: WrapCrossAlignment.center,
                  spacing: 10,
                  children: [
                    Text(widget.title, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14)),
                    DropdownButton<String>(
                      hint: const Text('Load IC Breadboard…', style: TextStyle(fontSize: 12)),
                      isDense: true,
                      underline: const SizedBox.shrink(),
                      items: const [
                        DropdownMenuItem(value: '7408-and', child: Text('74HC08 AND Gate on Breadboard', style: TextStyle(fontSize: 12))),
                        DropdownMenuItem(value: '7404-not', child: Text('74HC04 NOT Inverter on Breadboard', style: TextStyle(fontSize: 12))),
                        DropdownMenuItem(value: '7486-xor', child: Text('74HC86 XOR Gate on Breadboard', style: TextStyle(fontSize: 12))),
                      ],
                      onChanged: (v) {
                        if (v != null) _loadStarter(v);
                      },
                    ),
                  ],
                ),
                Wrap(
                  crossAxisAlignment: WrapCrossAlignment.center,
                  spacing: 6,
                  children: [
                    ..._wirePalette.map((col) => GestureDetector(
                          onTap: () => setState(() => _wireColor = col),
                          child: Container(
                            width: 16,
                            height: 16,
                            decoration: BoxDecoration(
                              color: col,
                              shape: BoxShape.circle,
                              border: Border.all(
                                color: _wireColor == col ? AppColors.primarySkyLight : Colors.transparent,
                                width: 2,
                              ),
                            ),
                          ),
                        )),
                    const SizedBox(width: 6),
                    TextButton(
                      onPressed: _wires.isEmpty
                          ? null
                          : () => setState(() {
                                _wires.removeLast();
                                _simulate();
                              }),
                      child: const Text('Undo Wire', style: TextStyle(fontSize: 12)),
                    ),
                    TextButton(
                      onPressed: () => setState(() {
                        _ics.clear();
                        _switches.clear();
                        _leds.clear();
                        _wires.clear();
                        _wiringFromHole = null;
                        _simulate();
                      }),
                      child: const Text('Clear Board', style: TextStyle(fontSize: 12)),
                    ),
                    FilledButton.icon(
                      style: FilledButton.styleFrom(
                        backgroundColor: _powerOn ? AppColors.activeHigh : AppColors.slate700,
                        foregroundColor: Colors.white,
                      ),
                      onPressed: () => setState(() {
                        _powerOn = !_powerOn;
                        _simulate();
                      }),
                      icon: Icon(_powerOn ? Icons.power_settings_new_rounded : Icons.power_off_rounded, size: 17),
                      label: Text(_powerOn ? '5V Rail ON' : '5V Rail OFF', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),

        // Split Layout: Breadboard + Gate IC Tray Sidebar
        LayoutBuilder(
          builder: (context, constraints) {
            final wide = constraints.maxWidth >= 880;
            final boardSection = _buildBoardArea(isDark);
            final icSidebar = _buildIcSidebar(isDark);
            if (wide) {
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(flex: 8, child: boardSection),
                  const SizedBox(width: 12),
                  SizedBox(width: 280, child: icSidebar),
                ],
              );
            }
            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [boardSection, const SizedBox(height: 12), icSidebar],
            );
          },
        ),
      ],
    );
  }

  Widget _buildBoardArea(bool isDark) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Card(
          margin: EdgeInsets.zero,
          clipBehavior: Clip.antiAlias,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                color: isDark ? Colors.white.withValues(alpha: 0.04) : AppColors.slate100,
                child: Text(
                  _wiringFromHole != null
                      ? 'Jumper wire started at $_wiringFromHole — tap destination breadboard hole to plug in'
                      : 'Tap any two breadboard holes to plug a jumper wire · Wire IC Pin 14 (top-left) to +5V red rail and Pin 7 (bottom-right) to GND blue rail',
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: _wiringFromHole != null ? FontWeight.w700 : FontWeight.w500,
                    color: _wiringFromHole != null ? AppColors.activeHigh : AppColors.slate500,
                  ),
                ),
              ),
              if (_diagnostics.isNotEmpty)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  color: AppColors.warningAmber.withValues(alpha: 0.14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: _diagnostics
                        .map((d) => Text('⚠ $d', style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: AppColors.warningAmber)))
                        .toList(),
                  ),
                ),
              Padding(
                padding: const EdgeInsets.all(14),
                child: LayoutBuilder(
                  builder: (context, c) {
                    final w = c.maxWidth.clamp(420.0, 960.0).toDouble();
                    const h = 340.0;
                    return SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: GestureDetector(
                        onTapUp: (d) => _handleHoleTap(d.localPosition, Size(w, h)),
                        child: SizedBox(
                          width: w,
                          height: h,
                          child: CustomPaint(
                            painter: _BreadboardSimPainter(
                              cols: _cols,
                              ics: _ics,
                              switches: _switches,
                              leds: _leds,
                              wires: _wires,
                              netLogic: _netLogic,
                              icPowered: _icPowered,
                              wiringFromHole: _wiringFromHole,
                              selectedIcId: _selectedIcId,
                            ),
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),

        // Interactive Bench Switches & Output LED Readouts
        Card(
          margin: EdgeInsets.zero,
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Breadboard Controls & Simulated Outputs', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5)),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 10,
                  runSpacing: 10,
                  children: [
                    ..._switches.map((sw) => FilterChip(
                          selected: sw.high,
                          selectedColor: AppColors.activeHigh.withValues(alpha: 0.2),
                          label: Text('${sw.label} (Col ${sw.col + 1}): ${sw.high ? 'HIGH (1)' : 'LOW (0)'}',
                              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                          onSelected: (_) => setState(() {
                            sw.high = !sw.high;
                            _simulate();
                          }),
                        )),
                    ..._leds.map((led) {
                      final key = '${led.upper ? 'upper' : 'lower'}:${led.col}';
                      final lit = _powerOn && _netLogic[key] == 1;
                      return Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(10),
                          color: lit ? led.color.withValues(alpha: 0.18) : Colors.transparent,
                          border: Border.all(color: lit ? led.color : AppColors.slate500.withValues(alpha: 0.4)),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(Icons.lightbulb_rounded, size: 16, color: lit ? led.color : AppColors.slate500),
                            const SizedBox(width: 6),
                            Text(
                              '${led.label} (Col ${led.col + 1}): ${lit ? 'ON (5V)' : 'OFF (0V)'}',
                              style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: lit ? led.color : AppColors.slate500),
                            ),
                          ],
                        ),
                      );
                    }),
                  ],
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildIcSidebar(bool isDark) {
    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text('74xx Gate ICs (DIP-14)', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5)),
            const SizedBox(height: 4),
            const Text('Tap to snap an IC across the breadboard center trench.', style: TextStyle(fontSize: 11.5, color: AppColors.slate500)),
            const SizedBox(height: 10),
            ...GateIcKind.values.map((kind) {
              final dummy = PlacedIc(id: '', kind: kind, startCol: 0);
              return Padding(
                padding: const EdgeInsets.only(bottom: 6),
                child: OutlinedButton(
                  style: OutlinedButton.styleFrom(
                    alignment: Alignment.centerLeft,
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  ),
                  onPressed: () => _addIc(kind),
                  child: Row(
                    children: [
                      const Icon(Icons.memory_rounded, size: 17, color: AppColors.primarySky),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(dummy.code, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800)),
                            Text(dummy.title, style: const TextStyle(fontSize: 11, color: AppColors.slate500)),
                          ],
                        ),
                      ),
                      const Icon(Icons.add_rounded, size: 16),
                    ],
                  ),
                ),
              );
            }),
            const Divider(height: 20),
            const Text('Breadboard I/O Parts', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                FilledButton.tonalIcon(
                  onPressed: _addSwitch,
                  icon: const Icon(Icons.toggle_on_rounded, size: 16),
                  label: const Text('Add Input Switch', style: TextStyle(fontSize: 11.5)),
                ),
                FilledButton.tonalIcon(
                  onPressed: _addLed,
                  icon: const Icon(Icons.lightbulb_rounded, size: 16),
                  label: const Text('Add Output LED', style: TextStyle(fontSize: 11.5)),
                ),
              ],
            ),
            const Divider(height: 20),
            const Text('DIP-14 Pinout Reference', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12)),
            const SizedBox(height: 4),
            const Text(
              '• Pin 14 (top-left): +5V (Vcc)\n• Pin 7 (bottom-right): GND (0V)\n• 7408/32/00/86: (1,2→3), (4,5→6), (9,10→8), (12,13→11)\n• 7404 NOT: (1→2), (3→4), (5→6), (9→8), (11→10), (13→12)',
              style: TextStyle(fontSize: 11, height: 1.45, color: AppColors.slate500),
            ),
          ],
        ),
      ),
    );
  }
}

class _BreadboardSimPainter extends CustomPainter {
  final int cols;
  final List<PlacedIc> ics;
  final List<BoardSwitch> switches;
  final List<BoardLed> leds;
  final List<JumperWire> wires;
  final Map<String, int> netLogic;
  final Map<String, bool> icPowered;
  final String? wiringFromHole;
  final String? selectedIcId;

  const _BreadboardSimPainter({
    required this.cols,
    required this.ics,
    required this.switches,
    required this.leds,
    required this.wires,
    required this.netLogic,
    required this.icPowered,
    required this.wiringFromHole,
    required this.selectedIcId,
  });

  static const double _leftPad = 36.0;
  static const double _rightPad = 20.0;

  static Offset holeCenter(String holeId, Size size, int cols) {
    final step = (size.width - _leftPad - _rightPad) / cols;
    final p = holeId.split(':');
    final zone = p[0];
    final col = int.tryParse(p[1]) ?? 0;
    final x = _leftPad + col * step;
    if (zone == 'top_pos') return Offset(x, 28);
    if (zone == 'top_neg') return Offset(x, 46);
    if (zone == 'bot_pos') return Offset(x, 294);
    if (zone == 'bot_neg') return Offset(x, 312);
    final row = p.length > 2 ? (int.tryParse(p[2]) ?? 0) : 0;
    if (zone == 'upper') return Offset(x, 80 + row * 15.0);
    return Offset(x, 194 + row * 15.0);
  }

  static String? hitTestHole(Offset pos, Size size, int cols) {
    final step = (size.width - _leftPad - _rightPad) / cols;
    final col = ((pos.dx - _leftPad) / step).round();
    if (col < 0 || col >= cols) return null;
    if ((pos.dy - 28).abs() <= 9) return 'top_pos:$col';
    if ((pos.dy - 46).abs() <= 9) return 'top_neg:$col';
    if ((pos.dy - 294).abs() <= 9) return 'bot_pos:$col';
    if ((pos.dy - 312).abs() <= 9) return 'bot_neg:$col';
    if (pos.dy >= 72 && pos.dy <= 148) {
      final row = ((pos.dy - 80) / 15.0).round().clamp(0, 4).toInt();
      return 'upper:$col:$row';
    }
    if (pos.dy >= 186 && pos.dy <= 262) {
      final row = ((pos.dy - 194) / 15.0).round().clamp(0, 4).toInt();
      return 'lower:$col:$row';
    }
    return null;
  }

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final step = (w - _leftPad - _rightPad) / cols;

    // Realistic warm-white plastic breadboard body
    final body = RRect.fromRectAndRadius(Rect.fromLTWH(0, 0, w, h), const Radius.circular(14));
    canvas.drawRRect(body, Paint()..color = const Color(0xFFF4F1E8));
    canvas.drawRRect(body, Paint()..color = const Color(0xFFCBD5E1)..style = PaintingStyle.stroke..strokeWidth = 2);

    // Rail stripe lines
    canvas.drawLine(Offset(20, 16), Offset(w - 14, 16), Paint()..color = const Color(0xFFEF4444)..strokeWidth = 2.4);
    canvas.drawLine(Offset(20, 58), Offset(w - 14, 58), Paint()..color = const Color(0xFF2563EB)..strokeWidth = 2.4);
    canvas.drawLine(Offset(20, 282), Offset(w - 14, 282), Paint()..color = const Color(0xFFEF4444)..strokeWidth = 2.4);
    canvas.drawLine(Offset(20, 324), Offset(w - 14, 324), Paint()..color = const Color(0xFF2563EB)..strokeWidth = 2.4);

    // Center DIP trench
    canvas.drawRect(Rect.fromLTWH(14, 158, w - 28, 22), Paint()..color = const Color(0xFFE3DED0));

    // Holes
    void drawHole(String id, Color? tint) {
      final pt = holeCenter(id, size, cols);
      final selected = wiringFromHole == id;
      canvas.drawRect(
        Rect.fromCenter(center: pt, width: selected ? 9 : 6, height: selected ? 9 : 6),
        Paint()..color = selected ? AppColors.activeHigh : (tint ?? const Color(0xFF334155)),
      );
    }

    for (var c = 0; c < cols; c++) {
      final upHigh = netLogic['upper:$c'] == 1;
      final loHigh = netLogic['lower:$c'] == 1;
      drawHole('top_pos:$c', netLogic['top_pos'] == 1 ? const Color(0xFFDC2626) : null);
      drawHole('top_neg:$c', const Color(0xFF2563EB));
      drawHole('bot_pos:$c', null);
      drawHole('bot_neg:$c', null);
      for (var r = 0; r < 5; r++) {
        drawHole('upper:$c:$r', upHigh ? const Color(0xFF16A34A) : null);
        drawHole('lower:$c:$r', loHigh ? const Color(0xFF16A34A) : null);
      }
      if ((c + 1) % 5 == 0 || c == 0) {
        _drawText(canvas, '${c + 1}', Offset(_leftPad + c * step, 169), const Color(0xFF64748B), 9);
      }
    }

    // Row labels
    const rowsA = ['A', 'B', 'C', 'D', 'E'];
    const rowsF = ['F', 'G', 'H', 'I', 'J'];
    for (var r = 0; r < 5; r++) {
      _drawText(canvas, rowsA[r], Offset(16, 80 + r * 15.0), const Color(0xFF475569), 9.5);
      _drawText(canvas, rowsF[r], Offset(16, 194 + r * 15.0), const Color(0xFF475569), 9.5);
    }
    _drawText(canvas, '+', const Offset(16, 28), const Color(0xFFDC2626), 11);
    _drawText(canvas, '−', const Offset(16, 46), const Color(0xFF2563EB), 11);

    // Draw DIP-14 Gate ICs across center trench
    for (final ic in ics) {
      final x1 = _leftPad + ic.startCol * step - 6;
      final icW = step * 6 + 12;
      final powered = icPowered[ic.id] == true;
      // Silver metallic pins into Row E (y=140) and Row F (y=194)
      for (var i = 0; i < 7; i++) {
        final px = _leftPad + (ic.startCol + i) * step;
        canvas.drawRect(Rect.fromCenter(center: Offset(px, 145), width: 4, height: 10), Paint()..color = const Color(0xFF94A3B8));
        canvas.drawRect(Rect.fromCenter(center: Offset(px, 193), width: 4, height: 10), Paint()..color = const Color(0xFF94A3B8));
      }
      final rect = RRect.fromRectAndRadius(Rect.fromLTWH(x1, 148, icW, 42), const Radius.circular(4));
      canvas.drawRRect(rect, Paint()..color = const Color(0xFF111827));
      canvas.drawRRect(
        rect,
        Paint()
          ..color = powered ? AppColors.activeHigh : AppColors.warningAmber
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.8,
      );
      // DIP notch on left
      canvas.drawCircle(Offset(x1 + 2, 169), 5, Paint()..color = const Color(0xFF334155));
      _drawText(canvas, ic.code, Offset(x1 + icW / 2, 164), Colors.white, 10.5);
      _drawText(canvas, powered ? 'PWR OK' : 'NO VCC/GND', Offset(x1 + icW / 2, 178), powered ? const Color(0xFF34D399) : AppColors.warningAmber, 8);
      // Pin 1 & 14 markers
      _drawText(canvas, '14', Offset(_leftPad + ic.startCol * step, 134), const Color(0xFFDC2626), 8);
      _drawText(canvas, '1', Offset(_leftPad + ic.startCol * step, 205), const Color(0xFF0F172A), 8);
      _drawText(canvas, '7', Offset(_leftPad + (ic.startCol + 6) * step, 205), const Color(0xFF2563EB), 8);
    }

    // Draw plugged Switches
    for (final sw in switches) {
      final pt = holeCenter('${sw.upper ? 'upper' : 'lower'}:${sw.col}:1', size, cols);
      final r = RRect.fromRectAndRadius(Rect.fromCenter(center: pt, width: 22, height: 22), const Radius.circular(5));
      canvas.drawRRect(r, Paint()..color = sw.high ? AppColors.activeHigh : const Color(0xFF334155));
      _drawText(canvas, sw.label, pt, Colors.white, 9.5);
    }

    // Draw plugged LEDs
    for (final led in leds) {
      final key = '${led.upper ? 'upper' : 'lower'}:${led.col}';
      final lit = netLogic[key] == 1;
      final pt = holeCenter('$key:1', size, cols);
      if (lit) {
        canvas.drawCircle(pt, 18, Paint()..color = led.color.withValues(alpha: 0.4));
      }
      canvas.drawCircle(pt, 10, Paint()..color = lit ? led.color : const Color(0xFF64748B));
      canvas.drawCircle(pt, 10, Paint()..color = Colors.white..style = PaintingStyle.stroke..strokeWidth = 1.5);
      _drawText(canvas, led.label, pt + const Offset(0, -16), const Color(0xFF0F172A), 9);
    }

    // Draw realistic arched jumper wires
    for (final wire in wires) {
      final p1 = holeCenter(wire.fromHole, size, cols);
      final p2 = holeCenter(wire.toHole, size, cols);
      final mid = Offset((p1.dx + p2.dx) / 2, (p1.dy + p2.dy) / 2 - 22);
      final path = Path()
        ..moveTo(p1.dx, p1.dy)
        ..quadraticBezierTo(mid.dx, mid.dy, p2.dx, p2.dy);
      canvas.drawPath(
        path,
        Paint()
          ..color = wire.color
          ..strokeWidth = 3.2
          ..style = PaintingStyle.stroke
          ..strokeCap = StrokeCap.round,
      );
      canvas.drawCircle(p1, 3.8, Paint()..color = wire.color);
      canvas.drawCircle(p2, 3.8, Paint()..color = wire.color);
    }
  }

  void _drawText(Canvas canvas, String text, Offset center, Color color, double size) {
    final tp = TextPainter(
      text: TextSpan(text: text, style: TextStyle(color: color, fontSize: size, fontWeight: FontWeight.w800)),
      textDirection: TextDirection.ltr,
    )..layout();
    tp.paint(canvas, center - Offset(tp.width / 2, tp.height / 2));
  }

  @override
  bool shouldRepaint(covariant _BreadboardSimPainter oldDelegate) => true;
}
