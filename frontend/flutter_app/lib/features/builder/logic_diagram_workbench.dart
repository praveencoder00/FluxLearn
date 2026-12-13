import 'dart:async';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';

enum LogicNodeType {
  toggleSwitch,
  pushButton,
  clock,
  bulb,
  digit,
  notGate,
  andGate,
  nandGate,
  orGate,
  norGate,
  xorGate,
  xnorGate,
}

class LogicNode {
  final String id;
  final LogicNodeType type;
  String label;
  double x;
  double y;
  bool state; // input switch/clock state

  LogicNode({
    required this.id,
    required this.type,
    required this.label,
    required this.x,
    required this.y,
    this.state = false,
  });

  int get inputCount => switch (type) {
        LogicNodeType.toggleSwitch || LogicNodeType.pushButton || LogicNodeType.clock => 0,
        LogicNodeType.bulb || LogicNodeType.notGate => 1,
        LogicNodeType.digit => 4,
        _ => 2,
      };

  int get outputCount => switch (type) {
        LogicNodeType.bulb || LogicNodeType.digit => 0,
        _ => 1,
      };

  Offset inputPinPos(int idx) {
    if (inputCount == 1) return Offset(x - 42, y);
    if (inputCount == 4) return Offset(x - 36, y - 27 + idx * 18.0);
    return Offset(x - 44, idx == 0 ? y - 14 : y + 14);
  }

  Offset outputPinPos() => Offset(x + 44, y);
}

class LogicWire {
  final String id;
  final String fromNodeId;
  final String toNodeId;
  final int toInputIndex;

  const LogicWire({
    required this.id,
    required this.fromNodeId,
    required this.toNodeId,
    required this.toInputIndex,
  });
}

T? _logicFirstOrNull<T>(Iterable<T> items) => items.isEmpty ? null : items.first;

class LogicDiagramWorkbench extends StatefulWidget {
  final String title;
  const LogicDiagramWorkbench({super.key, this.title = 'Logic Gate Diagram Simulator'});

  @override
  State<LogicDiagramWorkbench> createState() => _LogicDiagramWorkbenchState();
}

class _LogicDiagramWorkbenchState extends State<LogicDiagramWorkbench> {
  final List<LogicNode> _nodes = [];
  final List<LogicWire> _wires = [];
  Map<String, bool> _outputs = {};
  String? _selectedId;
  String? _wiringFromNodeId;
  Offset? _pointerPos;
  String? _draggingId;
  Offset _dragOffset = Offset.zero;
  bool _clockRunning = true;
  Timer? _clockTimer;
  int _seq = 1;
  bool _showTruthTable = false;
  final GlobalKey _canvasKey = GlobalKey();

  @override
  void initState() {
    super.initState();
    _loadStarter('half-adder');
    _clockTimer = Timer.periodic(const Duration(milliseconds: 700), (_) {
      if (!mounted || !_clockRunning) return;
      final hasClock = _nodes.any((n) => n.type == LogicNodeType.clock);
      if (!hasClock) return;
      setState(() {
        for (final n in _nodes) {
          if (n.type == LogicNodeType.clock) n.state = !n.state;
        }
        _evaluate();
      });
    });
  }

  @override
  void dispose() {
    _clockTimer?.cancel();
    super.dispose();
  }

  void _evaluate() {
    final values = <String, bool>{for (final n in _nodes) n.id: n.state};
    for (var pass = 0; pass < 12; pass++) {
      for (final n in _nodes) {
        if (n.type == LogicNodeType.toggleSwitch ||
            n.type == LogicNodeType.pushButton ||
            n.type == LogicNodeType.clock) {
          values[n.id] = n.state;
          continue;
        }
        bool inVal(int idx) {
          final w = _logicFirstOrNull(_wires.where((e) => e.toNodeId == n.id && e.toInputIndex == idx));
          return w != null ? (values[w.fromNodeId] ?? false) : false;
        }

        final a = inVal(0);
        final b = inVal(1);
        values[n.id] = switch (n.type) {
          LogicNodeType.bulb => a,
          LogicNodeType.digit => a || b || inVal(2) || inVal(3),
          LogicNodeType.notGate => !a,
          LogicNodeType.andGate => a && b,
          LogicNodeType.nandGate => !(a && b),
          LogicNodeType.orGate => a || b,
          LogicNodeType.norGate => !(a || b),
          LogicNodeType.xorGate => a != b,
          LogicNodeType.xnorGate => a == b,
          _ => false,
        };
      }
    }
    _outputs = values;
  }

  int _digitValue(LogicNode n) {
    var total = 0;
    for (var i = 0; i < 4; i++) {
      final w = _logicFirstOrNull(_wires.where((e) => e.toNodeId == n.id && e.toInputIndex == i));
      if (w != null && (_outputs[w.fromNodeId] ?? false)) {
        total += (1 << (3 - i));
      }
    }
    return total;
  }

  void _addNode(LogicNodeType type, [Offset? pos]) {
    final prefix = switch (type) {
      LogicNodeType.toggleSwitch => 'IN',
      LogicNodeType.pushButton => 'BTN',
      LogicNodeType.clock => 'CLK',
      LogicNodeType.bulb => 'OUT',
      LogicNodeType.digit => 'HEX',
      LogicNodeType.notGate => 'NOT',
      LogicNodeType.andGate => 'AND',
      LogicNodeType.nandGate => 'NAND',
      LogicNodeType.orGate => 'OR',
      LogicNodeType.norGate => 'NOR',
      LogicNodeType.xorGate => 'XOR',
      LogicNodeType.xnorGate => 'XNOR',
    };
    final count = _nodes.where((n) => n.type == type).length + 1;
    final node = LogicNode(
      id: 'n_${_seq++}',
      type: type,
      label: '$prefix$count',
      x: ((pos?.dx ?? (180.0 + (_nodes.length % 5) * 90.0)).clamp(70.0, 690.0)).toDouble(),
      y: ((pos?.dy ?? (120.0 + (_nodes.length % 4) * 75.0)).clamp(60.0, 400.0)).toDouble(),
    );
    setState(() {
      _nodes.add(node);
      _selectedId = node.id;
      _evaluate();
    });
  }

  void _loadStarter(String id) {
    setState(() {
      _nodes.clear();
      _wires.clear();
      _selectedId = null;
      _wiringFromNodeId = null;
      if (id == 'half-adder') {
        _nodes.addAll([
          LogicNode(id: 'a', type: LogicNodeType.toggleSwitch, label: 'A', x: 110, y: 140, state: true),
          LogicNode(id: 'b', type: LogicNodeType.toggleSwitch, label: 'B', x: 110, y: 270, state: true),
          LogicNode(id: 'g1', type: LogicNodeType.xorGate, label: 'XOR1', x: 320, y: 150),
          LogicNode(id: 'g2', type: LogicNodeType.andGate, label: 'AND1', x: 320, y: 270),
          LogicNode(id: 'o1', type: LogicNodeType.bulb, label: 'SUM', x: 520, y: 150),
          LogicNode(id: 'o2', type: LogicNodeType.bulb, label: 'CARRY', x: 520, y: 270),
        ]);
        _wires.addAll(const [
          LogicWire(id: 'w1', fromNodeId: 'a', toNodeId: 'g1', toInputIndex: 0),
          LogicWire(id: 'w2', fromNodeId: 'b', toNodeId: 'g1', toInputIndex: 1),
          LogicWire(id: 'w3', fromNodeId: 'a', toNodeId: 'g2', toInputIndex: 0),
          LogicWire(id: 'w4', fromNodeId: 'b', toNodeId: 'g2', toInputIndex: 1),
          LogicWire(id: 'w5', fromNodeId: 'g1', toNodeId: 'o1', toInputIndex: 0),
          LogicWire(id: 'w6', fromNodeId: 'g2', toNodeId: 'o2', toInputIndex: 0),
        ]);
      } else if (id == 'nand-xor') {
        _nodes.addAll([
          LogicNode(id: 'a', type: LogicNodeType.toggleSwitch, label: 'A', x: 95, y: 130, state: true),
          LogicNode(id: 'b', type: LogicNodeType.toggleSwitch, label: 'B', x: 95, y: 290, state: false),
          LogicNode(id: 'n1', type: LogicNodeType.nandGate, label: 'N1', x: 245, y: 210),
          LogicNode(id: 'n2', type: LogicNodeType.nandGate, label: 'N2', x: 400, y: 130),
          LogicNode(id: 'n3', type: LogicNodeType.nandGate, label: 'N3', x: 400, y: 290),
          LogicNode(id: 'n4', type: LogicNodeType.nandGate, label: 'N4', x: 550, y: 210),
          LogicNode(id: 'o1', type: LogicNodeType.bulb, label: 'Y', x: 680, y: 210),
        ]);
        _wires.addAll(const [
          LogicWire(id: 'w1', fromNodeId: 'a', toNodeId: 'n1', toInputIndex: 0),
          LogicWire(id: 'w2', fromNodeId: 'b', toNodeId: 'n1', toInputIndex: 1),
          LogicWire(id: 'w3', fromNodeId: 'a', toNodeId: 'n2', toInputIndex: 0),
          LogicWire(id: 'w4', fromNodeId: 'n1', toNodeId: 'n2', toInputIndex: 1),
          LogicWire(id: 'w5', fromNodeId: 'n1', toNodeId: 'n3', toInputIndex: 0),
          LogicWire(id: 'w6', fromNodeId: 'b', toNodeId: 'n3', toInputIndex: 1),
          LogicWire(id: 'w7', fromNodeId: 'n2', toNodeId: 'n4', toInputIndex: 0),
          LogicWire(id: 'w8', fromNodeId: 'n3', toNodeId: 'n4', toInputIndex: 1),
          LogicWire(id: 'w9', fromNodeId: 'n4', toNodeId: 'o1', toInputIndex: 0),
        ]);
      } else {
        _nodes.addAll([
          LogicNode(id: 'a', type: LogicNodeType.toggleSwitch, label: 'A', x: 110, y: 150, state: true),
          LogicNode(id: 'b', type: LogicNodeType.toggleSwitch, label: 'B', x: 110, y: 250, state: false),
          LogicNode(id: 'g1', type: LogicNodeType.andGate, label: 'AND1', x: 320, y: 200),
          LogicNode(id: 'o1', type: LogicNodeType.bulb, label: 'Y', x: 520, y: 200),
        ]);
        _wires.addAll(const [
          LogicWire(id: 'w1', fromNodeId: 'a', toNodeId: 'g1', toInputIndex: 0),
          LogicWire(id: 'w2', fromNodeId: 'b', toNodeId: 'g1', toInputIndex: 1),
          LogicWire(id: 'w3', fromNodeId: 'g1', toNodeId: 'o1', toInputIndex: 0),
        ]);
      }
      _evaluate();
    });
  }

  void _handleTap(Offset p) {
    // 1. Check output pins (start wire)
    for (final n in _nodes.reversed) {
      if (n.outputCount > 0 && (n.outputPinPos() - p).distance <= 14) {
        setState(() => _wiringFromNodeId = _wiringFromNodeId == n.id ? null : n.id);
        return;
      }
    }
    // 2. Check input pins (complete wire)
    for (final n in _nodes.reversed) {
      for (var i = 0; i < n.inputCount; i++) {
        if ((n.inputPinPos(i) - p).distance <= 14) {
          if (_wiringFromNodeId != null && _wiringFromNodeId != n.id) {
            setState(() {
              _wires.removeWhere((w) => w.toNodeId == n.id && w.toInputIndex == i);
              _wires.add(LogicWire(
                id: 'w_${_seq++}',
                fromNodeId: _wiringFromNodeId!,
                toNodeId: n.id,
                toInputIndex: i,
              ));
              _wiringFromNodeId = null;
              _evaluate();
            });
          }
          return;
        }
      }
    }
    // 3. Check node body (select / toggle input)
    for (final n in _nodes.reversed) {
      final rect = Rect.fromCenter(center: Offset(n.x, n.y), width: 78, height: 54);
      if (rect.contains(p)) {
        setState(() {
          _wiringFromNodeId = null;
          _selectedId = n.id;
          if (n.type == LogicNodeType.toggleSwitch || n.type == LogicNodeType.pushButton) {
            n.state = !n.state;
            _evaluate();
          }
        });
        return;
      }
    }
    setState(() {
      _wiringFromNodeId = null;
      _selectedId = null;
    });
  }

  List<List<int>> _computeTruthTable(List<LogicNode> inputs, List<LogicNode> outs) {
    final saved = {for (final i in inputs) i.id: i.state};
    final rows = <List<int>>[];
    final count = math.min(inputs.length, 4);
    final total = 1 << count;
    for (var mask = 0; mask < total; mask++) {
      for (var bit = 0; bit < count; bit++) {
        inputs[bit].state = ((mask >> (count - 1 - bit)) & 1) == 1;
      }
      _evaluate();
      rows.add([
        for (var bit = 0; bit < count; bit++) inputs[bit].state ? 1 : 0,
        for (final o in outs) (_outputs[o.id] ?? false) ? 1 : 0,
      ]);
    }
    for (final i in inputs) {
      i.state = saved[i.id] ?? false;
    }
    _evaluate();
    return rows;
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final inputs = _nodes
        .where((n) => n.type == LogicNodeType.toggleSwitch || n.type == LogicNodeType.pushButton)
        .toList();
    final outs = _nodes.where((n) => n.type == LogicNodeType.bulb).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Top Toolbar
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
                      hint: const Text('Load circuit…', style: TextStyle(fontSize: 12)),
                      isDense: true,
                      underline: const SizedBox.shrink(),
                      items: const [
                        DropdownMenuItem(value: 'half-adder', child: Text('Half Adder (XOR + AND)', style: TextStyle(fontSize: 12))),
                        DropdownMenuItem(value: 'nand-xor', child: Text('XOR from 4 NAND Gates', style: TextStyle(fontSize: 12))),
                        DropdownMenuItem(value: 'basic-and', child: Text('Basic AND Gate', style: TextStyle(fontSize: 12))),
                      ],
                      onChanged: (v) {
                        if (v != null) _loadStarter(v);
                      },
                    ),
                  ],
                ),
                Wrap(
                  spacing: 8,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    OutlinedButton.icon(
                      onPressed: () => setState(() => _showTruthTable = !_showTruthTable),
                      icon: const Icon(Icons.table_chart_outlined, size: 16),
                      label: Text(_showTruthTable ? 'Hide Truth Table' : 'Truth Table', style: const TextStyle(fontSize: 12)),
                    ),
                    IconButton(
                      tooltip: 'Delete selected gate',
                      onPressed: _selectedId == null
                          ? null
                          : () => setState(() {
                                _nodes.removeWhere((n) => n.id == _selectedId);
                                _wires.removeWhere((w) => w.fromNodeId == _selectedId || w.toNodeId == _selectedId);
                                _selectedId = null;
                                _evaluate();
                              }),
                      icon: const Icon(Icons.delete_outline_rounded, size: 18, color: AppColors.burstRed),
                    ),
                    TextButton(
                      onPressed: () => setState(() {
                        _nodes.clear();
                        _wires.clear();
                        _selectedId = null;
                        _evaluate();
                      }),
                      child: const Text('Clear', style: TextStyle(fontSize: 12)),
                    ),
                    FilledButton.icon(
                      onPressed: () => setState(() => _clockRunning = !_clockRunning),
                      icon: Icon(_clockRunning ? Icons.pause_rounded : Icons.play_arrow_rounded, size: 16),
                      label: Text(_clockRunning ? 'Clock ON' : 'Clock PAUSED', style: const TextStyle(fontSize: 12)),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),

        // Main Split: Left Logic Gate Sidebar + Schematic Canvas
        LayoutBuilder(
          builder: (context, constraints) {
            final wide = constraints.maxWidth >= 820;
            final palette = _buildPalette(isDark);
            final canvas = _buildCanvas(isDark);
            if (wide) {
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  SizedBox(width: 240, child: palette),
                  const SizedBox(width: 12),
                  Expanded(child: canvas),
                ],
              );
            }
            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [canvas, const SizedBox(height: 12), palette],
            );
          },
        ),

        if (_showTruthTable && inputs.isNotEmpty && outs.isNotEmpty) ...[
          const SizedBox(height: 12),
          Card(
            margin: EdgeInsets.zero,
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Auto-Generated Live Truth Table', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5)),
                  const SizedBox(height: 10),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: DataTable(
                      headingRowHeight: 34,
                      dataRowMinHeight: 30,
                      dataRowMaxHeight: 34,
                      columns: [
                        ...inputs.take(4).map((i) => DataColumn(label: Text(i.label, style: const TextStyle(fontWeight: FontWeight.w800)))),
                        ...outs.map((o) => DataColumn(label: Text(o.label, style: const TextStyle(fontWeight: FontWeight.w800, color: AppColors.activeHigh)))),
                      ],
                      rows: _computeTruthTable(inputs, outs).map((r) {
                        return DataRow(
                          cells: r.map((bit) {
                            return DataCell(Text(
                              '$bit',
                              style: TextStyle(
                                fontFamily: 'monospace',
                                fontWeight: FontWeight.w700,
                                color: bit == 1 ? AppColors.activeHigh : AppColors.slate500,
                              ),
                            ));
                          }).toList(),
                        );
                      }).toList(),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildPalette(bool isDark) {
    Widget section(String title, List<(String, LogicNodeType, IconData)> items) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 10, 12, 6),
            child: Text(title, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800, letterSpacing: 1.0, color: AppColors.primarySky)),
          ),
          ...items.map((item) {
            final row = InkWell(
              onTap: () => _addNode(item.$2),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                child: Row(
                  children: [
                    Icon(item.$3, size: 17, color: isDark ? Colors.white70 : AppColors.slate800),
                    const SizedBox(width: 10),
                    Expanded(child: Text(item.$1, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600))),
                    const Icon(Icons.add_circle_outline_rounded, size: 15, color: AppColors.slate500),
                  ],
                ),
              ),
            );
            return Draggable<LogicNodeType>(
              data: item.$2,
              feedback: Material(color: Colors.transparent, child: Chip(label: Text(item.$1))),
              child: row,
            );
          }),
          const Divider(height: 8),
        ],
      );
    }

    return Card(
      margin: EdgeInsets.zero,
      child: SizedBox(
        height: 500,
        child: ListView(
          children: [
            section('INPUT CONTROLS', const [
              ('Toggle Switch (0/1)', LogicNodeType.toggleSwitch, Icons.toggle_on_rounded),
              ('Push Button', LogicNodeType.pushButton, Icons.radio_button_checked_rounded),
              ('Clock Pulse', LogicNodeType.clock, Icons.av_timer_rounded),
            ]),
            section('OUTPUT CONTROLS', const [
              ('Light Bulb / LED', LogicNodeType.bulb, Icons.lightbulb_rounded),
              ('4-Bit Hex Display', LogicNodeType.digit, Icons.looks_one_rounded),
            ]),
            section('LOGIC GATES', const [
              ('NOT Gate', LogicNodeType.notGate, Icons.change_history_rounded),
              ('AND Gate', LogicNodeType.andGate, Icons.memory_rounded),
              ('NAND Gate', LogicNodeType.nandGate, Icons.memory_rounded),
              ('OR Gate', LogicNodeType.orGate, Icons.memory_rounded),
              ('NOR Gate', LogicNodeType.norGate, Icons.memory_rounded),
              ('XOR Gate', LogicNodeType.xorGate, Icons.memory_rounded),
              ('XNOR Gate', LogicNodeType.xnorGate, Icons.memory_rounded),
            ]),
          ],
        ),
      ),
    );
  }

  Widget _buildCanvas(bool isDark) {
    return Card(
      margin: EdgeInsets.zero,
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            color: isDark ? Colors.white.withValues(alpha: 0.04) : AppColors.slate100,
            child: Text(
              _wiringFromNodeId != null
                  ? 'Wiring: tap any gate input dot (left side) to connect'
                  : 'Tap input switches to toggle 0/1 · Tap right output dot → left input dot to connect gates · Drag gates to arrange',
              style: TextStyle(
                fontSize: 11.5,
                fontWeight: _wiringFromNodeId != null ? FontWeight.w700 : FontWeight.w500,
                color: _wiringFromNodeId != null ? AppColors.activeHigh : AppColors.slate500,
              ),
            ),
          ),
          SizedBox(
            key: _canvasKey,
            height: 464,
            child: DragTarget<LogicNodeType>(
              onAcceptWithDetails: (d) {
                final box = _canvasKey.currentContext?.findRenderObject() as RenderBox?;
                if (box != null) {
                  _addNode(d.data, box.globalToLocal(d.offset));
                } else {
                  _addNode(d.data);
                }
              },
              builder: (context, _, __) => MouseRegion(
                onHover: (e) {
                  if (_wiringFromNodeId != null) setState(() => _pointerPos = e.localPosition);
                },
                child: GestureDetector(
                  onTapUp: (d) => _handleTap(d.localPosition),
                  onPanStart: (d) {
                    for (final n in _nodes.reversed) {
                      if (Rect.fromCenter(center: Offset(n.x, n.y), width: 78, height: 54).contains(d.localPosition)) {
                        setState(() {
                          _draggingId = n.id;
                          _selectedId = n.id;
                          _dragOffset = d.localPosition - Offset(n.x, n.y);
                        });
                        break;
                      }
                    }
                  },
                  onPanUpdate: (d) {
                    if (_draggingId == null) return;
                    final n = _logicFirstOrNull(_nodes.where((e) => e.id == _draggingId));
                    if (n == null) return;
                    setState(() {
                      n.x = ((d.localPosition.dx - _dragOffset.dx).clamp(60.0, 740.0)).toDouble();
                      n.y = ((d.localPosition.dy - _dragOffset.dy).clamp(50.0, 420.0)).toDouble();
                    });
                  },
                  onPanEnd: (_) => _draggingId = null,
                  child: Container(
                    color: isDark ? const Color(0xFF060C1A) : const Color(0xFFF8FAFC),
                    child: CustomPaint(
                      size: Size.infinite,
                      painter: _LogicDiagramPainter(
                        nodes: _nodes,
                        wires: _wires,
                        outputs: _outputs,
                        digitValue: _digitValue,
                        selectedId: _selectedId,
                        wiringFromNodeId: _wiringFromNodeId,
                        pointerPos: _pointerPos,
                        isDark: isDark,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _LogicDiagramPainter extends CustomPainter {
  final List<LogicNode> nodes;
  final List<LogicWire> wires;
  final Map<String, bool> outputs;
  final int Function(LogicNode) digitValue;
  final String? selectedId;
  final String? wiringFromNodeId;
  final Offset? pointerPos;
  final bool isDark;

  const _LogicDiagramPainter({
    required this.nodes,
    required this.wires,
    required this.outputs,
    required this.digitValue,
    required this.selectedId,
    required this.wiringFromNodeId,
    required this.pointerPos,
    required this.isDark,
  });

  @override
  void paint(Canvas canvas, Size size) {
    // Subtle schematic grid
    final gridPaint = Paint()..color = isDark ? const Color(0xFF172033) : const Color(0xFFE2E8F0);
    for (double x = 24; x < size.width; x += 24) {
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), gridPaint);
    }
    for (double y = 24; y < size.height; y += 24) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y), gridPaint);
    }

    // Wires (smooth Bezier curves colored by live signal state)
    for (final w in wires) {
      final from = _logicFirstOrNull(nodes.where((n) => n.id == w.fromNodeId));
      final to = _logicFirstOrNull(nodes.where((n) => n.id == w.toNodeId));
      if (from == null || to == null) continue;
      final p1 = from.outputPinPos();
      final p2 = to.inputPinPos(w.toInputIndex);
      final high = outputs[from.id] ?? false;
      final dx = (p2.dx - p1.dx).abs().clamp(30.0, 140.0).toDouble();
      final path = Path()
        ..moveTo(p1.dx, p1.dy)
        ..cubicTo(p1.dx + dx * 0.55, p1.dy, p2.dx - dx * 0.55, p2.dy, p2.dx, p2.dy);
      canvas.drawPath(
        path,
        Paint()
          ..color = high ? const Color(0xFF22C55E) : (isDark ? const Color(0xFF475569) : const Color(0xFF94A3B8))
          ..strokeWidth = high ? 3.2 : 2.4
          ..style = PaintingStyle.stroke,
      );
    }

    // Preview wire
    if (wiringFromNodeId != null && pointerPos != null) {
      final src = _logicFirstOrNull(nodes.where((n) => n.id == wiringFromNodeId));
      if (src != null) {
        canvas.drawLine(
          src.outputPinPos(),
          pointerPos!,
          Paint()
            ..color = AppColors.primarySkyLight
            ..strokeWidth = 2.5,
        );
      }
    }

    // Draw nodes
    for (final n in nodes) {
      final high = outputs[n.id] ?? false;
      final selected = n.id == selectedId;
      if (selected) {
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromCenter(center: Offset(n.x, n.y), width: 92, height: 66), const Radius.circular(10)),
          Paint()..color = AppColors.primarySkyLight.withValues(alpha: 0.14),
        );
      }

      _drawGateSymbol(canvas, n, high);

      // Input pins
      for (var i = 0; i < n.inputCount; i++) {
        final pos = n.inputPinPos(i);
        canvas.drawCircle(pos, 5, Paint()..color = AppColors.primarySky);
        canvas.drawCircle(pos, 5, Paint()..color = Colors.white..style = PaintingStyle.stroke..strokeWidth = 1.4);
      }
      // Output pin
      if (n.outputCount > 0) {
        final pos = n.outputPinPos();
        final activeStart = wiringFromNodeId == n.id;
        canvas.drawCircle(pos, activeStart ? 7 : 5.5, Paint()..color = high ? const Color(0xFF22C55E) : const Color(0xFF64748B));
        canvas.drawCircle(pos, activeStart ? 7 : 5.5, Paint()..color = Colors.white..style = PaintingStyle.stroke..strokeWidth = 1.4);
      }

      _drawText(canvas, n.label, Offset(n.x, n.y + 34), isDark ? Colors.white70 : AppColors.slate800, 10.5);
    }
  }

  void _drawGateSymbol(Canvas canvas, LogicNode n, bool high) {
    final fill = Paint()..color = isDark ? const Color(0xFF0F172A) : Colors.white;
    final stroke = Paint()
      ..color = high ? const Color(0xFF22C55E) : (isDark ? const Color(0xFF94A3B8) : const Color(0xFF334155))
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.2;

    canvas.save();
    canvas.translate(n.x, n.y);

    if (n.type == LogicNodeType.toggleSwitch || n.type == LogicNodeType.pushButton || n.type == LogicNodeType.clock) {
      final rect = RRect.fromRectAndRadius(const Rect.fromLTWH(-32, -22, 64, 44), const Radius.circular(10));
      canvas.drawRRect(rect, Paint()..color = high ? const Color(0xFF059669) : const Color(0xFF1E293B));
      canvas.drawRRect(rect, stroke);
      final tag = n.type == LogicNodeType.clock ? (high ? 'CLK 1' : 'CLK 0') : (high ? '1' : '0');
      _drawText(canvas, tag, Offset.zero, Colors.white, 13);
    } else if (n.type == LogicNodeType.bulb) {
      if (high) {
        canvas.drawCircle(Offset.zero, 28, Paint()..color = const Color(0xFFFACC15).withValues(alpha: 0.35));
      }
      canvas.drawCircle(Offset.zero, 20, Paint()..color = high ? const Color(0xFFFACC15) : const Color(0xFF334155));
      canvas.drawCircle(Offset.zero, 20, stroke);
      _drawText(canvas, high ? 'ON' : 'OFF', Offset.zero, high ? const Color(0xFF020617) : Colors.white70, 10);
    } else if (n.type == LogicNodeType.digit) {
      final rect = RRect.fromRectAndRadius(const Rect.fromLTWH(-32, -36, 64, 72), const Radius.circular(8));
      canvas.drawRRect(rect, Paint()..color = const Color(0xFF020617));
      canvas.drawRRect(rect, stroke);
      final hex = digitValue(n).toRadixString(16).toUpperCase();
      _drawText(canvas, hex, Offset.zero, const Color(0xFFEF4444), 24);
    } else if (n.type == LogicNodeType.notGate) {
      final tri = Path()
        ..moveTo(-28, -22)
        ..lineTo(22, 0)
        ..lineTo(-28, 22)
        ..close();
      canvas.drawPath(tri, fill);
      canvas.drawPath(tri, stroke);
      canvas.drawCircle(const Offset(28, 0), 5.5, fill);
      canvas.drawCircle(const Offset(28, 0), 5.5, stroke);
    } else if (n.type == LogicNodeType.andGate || n.type == LogicNodeType.nandGate) {
      final p = Path()
        ..moveTo(-30, -24)
        ..lineTo(2, -24)
        ..arcToPoint(const Offset(2, 24), radius: const Radius.circular(24))
        ..lineTo(-30, 24)
        ..close();
      canvas.drawPath(p, fill);
      canvas.drawPath(p, stroke);
      if (n.type == LogicNodeType.nandGate) {
        canvas.drawCircle(const Offset(31, 0), 5.5, fill);
        canvas.drawCircle(const Offset(31, 0), 5.5, stroke);
      }
      _drawText(canvas, n.type == LogicNodeType.andGate ? 'AND' : 'NAND', const Offset(-4, 0), isDark ? Colors.white : AppColors.slate900, 10);
    } else {
      // OR / NOR / XOR / XNOR curved IEEE shape
      final isXor = n.type == LogicNodeType.xorGate || n.type == LogicNodeType.xnorGate;
      final isInv = n.type == LogicNodeType.norGate || n.type == LogicNodeType.xnorGate;
      final p = Path()
        ..moveTo(-26, -24)
        ..quadraticBezierTo(6, -24, 28, 0)
        ..quadraticBezierTo(6, 24, -26, 24)
        ..quadraticBezierTo(-14, 0, -26, -24)
        ..close();
      canvas.drawPath(p, fill);
      canvas.drawPath(p, stroke);
      if (isXor) {
        final arc = Path()
          ..moveTo(-34, -24)
          ..quadraticBezierTo(-22, 0, -34, 24);
        canvas.drawPath(arc, stroke);
      }
      if (isInv) {
        canvas.drawCircle(const Offset(33, 0), 5.5, fill);
        canvas.drawCircle(const Offset(33, 0), 5.5, stroke);
      }
      final lbl = switch (n.type) {
        LogicNodeType.orGate => 'OR',
        LogicNodeType.norGate => 'NOR',
        LogicNodeType.xorGate => 'XOR',
        _ => 'XNOR',
      };
      _drawText(canvas, lbl, const Offset(-2, 0), isDark ? Colors.white : AppColors.slate900, 9.5);
    }

    canvas.restore();
  }

  void _drawText(Canvas canvas, String text, Offset center, Color color, double size) {
    final tp = TextPainter(
      text: TextSpan(text: text, style: TextStyle(color: color, fontSize: size, fontWeight: FontWeight.w800)),
      textDirection: TextDirection.ltr,
    )..layout();
    tp.paint(canvas, center - Offset(tp.width / 2, tp.height / 2));
  }

  @override
  bool shouldRepaint(covariant _LogicDiagramPainter oldDelegate) => true;
}
