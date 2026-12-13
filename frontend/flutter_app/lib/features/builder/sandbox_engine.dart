import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../../core/models/circuit_models.dart';

enum SandboxCompType {
  battery9v,
  dcSupply,
  ground,
  logicInput,
  resistor,
  potentiometer,
  capacitor,
  diode,
  zener,
  pushbutton,
  slideSwitch,
  ldr,
  thermistor,
  led,
  bulb,
  buzzer,
  dcMotor,
  logicProbe,
  npnTransistor,
  gateAnd,
  gateOr,
  gateNot,
  gateNand,
  gateNor,
  gateXor,
  multimeter,
  junction,
}

enum CompCategory { all, power, passive, inputs, outputs, logic, tools }

class PinDef {
  final String id;
  final String label;
  final double dx;
  final double dy;
  final String polarity; // 'pos' | 'neg' | 'signal' | 'in' | 'out'

  const PinDef(this.id, this.label, this.dx, this.dy, [this.polarity = 'signal']);
}

class CompCatalogMeta {
  final SandboxCompType type;
  final String name;
  final String shortName;
  final CompCategory category;
  final String prefix;
  final double width;
  final double height;
  final List<PinDef> pins;
  final Map<String, dynamic> defaults;

  const CompCatalogMeta({
    required this.type,
    required this.name,
    required this.shortName,
    required this.category,
    required this.prefix,
    required this.width,
    required this.height,
    required this.pins,
    required this.defaults,
  });
}

class SandboxComponent {
  final String id;
  final SandboxCompType type;
  String label;
  double x;
  double y;
  int rotation; // 0, 90, 180, 270
  final Map<String, dynamic> props;

  SandboxComponent({
    required this.id,
    required this.type,
    required this.label,
    required this.x,
    required this.y,
    this.rotation = 0,
    required Map<String, dynamic> props,
  }) : props = Map<String, dynamic>.from(props);

  SandboxComponent copy() => SandboxComponent(
        id: id,
        type: type,
        label: label,
        x: x,
        y: y,
        rotation: rotation,
        props: props,
      );
}

class SandboxWire {
  final String id;
  final String fromCompId;
  final String fromPinId;
  final String toCompId;
  final String toPinId;
  Color color;

  SandboxWire({
    required this.id,
    required this.fromCompId,
    required this.fromPinId,
    required this.toCompId,
    required this.toPinId,
    required this.color,
  });

  SandboxWire copy() => SandboxWire(
        id: id,
        fromCompId: fromCompId,
        fromPinId: fromPinId,
        toCompId: toCompId,
        toPinId: toPinId,
        color: color,
      );
}

class CompSimState {
  final double voltageAcross;
  final double currentMa;
  final double powerMw;
  final bool active;
  final double intensity;
  final bool burst;
  final String? burstReason;
  final int direction;
  final bool? logicHigh;
  final int? rpm;
  final String? readingText;

  const CompSimState({
    this.voltageAcross = 0,
    this.currentMa = 0,
    this.powerMw = 0,
    this.active = false,
    this.intensity = 0,
    this.burst = false,
    this.burstReason,
    this.direction = 0,
    this.logicHigh,
    this.rpm,
    this.readingText,
  });
}

class SandboxSimResult {
  final Map<String, double> nodeVoltages;
  final Map<String, CompSimState> compStates;
  final Map<String, bool> activeWires;
  final double totalSupplyCurrentMa;
  final double totalPowerMw;
  final List<String> diagnostics;
  final Map<String, double> capVoltages;

  const SandboxSimResult({
    required this.nodeVoltages,
    required this.compStates,
    required this.activeWires,
    required this.totalSupplyCurrentMa,
    required this.totalPowerMw,
    required this.diagnostics,
    required this.capVoltages,
  });
}

class SandboxTemplate {
  final String id;
  final String name;
  final CircuitCategory category;
  final String? topicId;
  final List<SandboxComponent> components;
  final List<SandboxWire> wires;

  const SandboxTemplate({
    required this.id,
    required this.name,
    required this.category,
    this.topicId,
    required this.components,
    required this.wires,
  });
}

const List<Color> kWireColors = [
  Color(0xFF22C55E),
  Color(0xFFEF4444),
  Color(0xFF334155),
  Color(0xFF0EA5E9),
  Color(0xFFF59E0B),
  Color(0xFFA855F7),
];

const List<CompCatalogMeta> kSandboxCatalog = [
  CompCatalogMeta(
    type: SandboxCompType.battery9v,
    name: '9V Battery',
    shortName: '9V Battery',
    category: CompCategory.power,
    prefix: 'BAT',
    width: 56,
    height: 76,
    pins: [PinDef('pos', 'Positive (+)', -12, -38, 'pos'), PinDef('neg', 'Negative (−)', 12, -38, 'neg')],
    defaults: {'voltage': 9.0},
  ),
  CompCatalogMeta(
    type: SandboxCompType.dcSupply,
    name: 'Bench DC Supply',
    shortName: 'DC Supply',
    category: CompCategory.power,
    prefix: 'PSU',
    width: 92,
    height: 72,
    pins: [PinDef('neg', 'Return (−)', -22, 38, 'neg'), PinDef('pos', 'Output (+)', 22, 38, 'pos')],
    defaults: {'voltage': 5.0},
  ),
  CompCatalogMeta(
    type: SandboxCompType.ground,
    name: 'Ground (0V)',
    shortName: 'Ground',
    category: CompCategory.power,
    prefix: 'GND',
    width: 40,
    height: 40,
    pins: [PinDef('gnd', 'Ground (0V)', 0, -18, 'neg')],
    defaults: {},
  ),
  CompCatalogMeta(
    type: SandboxCompType.logicInput,
    name: 'Logic Input (0/1)',
    shortName: 'Logic In',
    category: CompCategory.power,
    prefix: 'IN',
    width: 64,
    height: 40,
    pins: [PinDef('out', 'Output (Q)', 36, 0, 'out')],
    defaults: {'logicHigh': true, 'voltage': 5.0},
  ),
  CompCatalogMeta(
    type: SandboxCompType.resistor,
    name: 'Resistor',
    shortName: 'Resistor',
    category: CompCategory.passive,
    prefix: 'R',
    width: 76,
    height: 32,
    pins: [PinDef('p1', 'Terminal 1', -38, 0), PinDef('p2', 'Terminal 2', 38, 0)],
    defaults: {'resistance': 330.0},
  ),
  CompCatalogMeta(
    type: SandboxCompType.potentiometer,
    name: 'Potentiometer',
    shortName: 'Potentiometer',
    category: CompCategory.passive,
    prefix: 'POT',
    width: 64,
    height: 64,
    pins: [
      PinDef('t1', 'Terminal 1', -20, 36),
      PinDef('wiper', 'Wiper', 0, 36, 'out'),
      PinDef('t2', 'Terminal 2', 20, 36),
    ],
    defaults: {'resistance': 10000.0, 'wiper': 0.5},
  ),
  CompCatalogMeta(
    type: SandboxCompType.capacitor,
    name: 'Capacitor',
    shortName: 'Capacitor',
    category: CompCategory.passive,
    prefix: 'C',
    width: 56,
    height: 58,
    pins: [PinDef('pos', 'Positive (+)', -18, 30, 'pos'), PinDef('neg', 'Negative (−)', 18, 30, 'neg')],
    defaults: {'capacitance': 100.0},
  ),
  CompCatalogMeta(
    type: SandboxCompType.diode,
    name: 'Diode (1N4007)',
    shortName: 'Diode',
    category: CompCategory.passive,
    prefix: 'D',
    width: 76,
    height: 32,
    pins: [PinDef('anode', 'Anode (+)', -38, 0, 'pos'), PinDef('cathode', 'Cathode (−)', 38, 0, 'neg')],
    defaults: {},
  ),
  CompCatalogMeta(
    type: SandboxCompType.zener,
    name: 'Zener Diode',
    shortName: 'Zener',
    category: CompCategory.passive,
    prefix: 'ZD',
    width: 76,
    height: 32,
    pins: [PinDef('anode', 'Anode (+)', -38, 0, 'pos'), PinDef('cathode', 'Cathode (−)', 38, 0, 'neg')],
    defaults: {'zenerVoltage': 5.1},
  ),
  CompCatalogMeta(
    type: SandboxCompType.pushbutton,
    name: 'Pushbutton',
    shortName: 'Pushbutton',
    category: CompCategory.inputs,
    prefix: 'BTN',
    width: 56,
    height: 48,
    pins: [PinDef('p1', 'Pin 1', -28, 0), PinDef('p2', 'Pin 2', 28, 0)],
    defaults: {'closed': false},
  ),
  CompCatalogMeta(
    type: SandboxCompType.slideSwitch,
    name: 'Slide Switch',
    shortName: 'Switch',
    category: CompCategory.inputs,
    prefix: 'SW',
    width: 64,
    height: 40,
    pins: [PinDef('p1', 'Common', -32, 0), PinDef('p2', 'Switched', 32, 0)],
    defaults: {'closed': true},
  ),
  CompCatalogMeta(
    type: SandboxCompType.ldr,
    name: 'Photoresistor (LDR)',
    shortName: 'LDR Sensor',
    category: CompCategory.inputs,
    prefix: 'LDR',
    width: 60,
    height: 52,
    pins: [PinDef('p1', 'Pin 1', -28, 18), PinDef('p2', 'Pin 2', 28, 18)],
    defaults: {'lightLevel': 40.0},
  ),
  CompCatalogMeta(
    type: SandboxCompType.thermistor,
    name: 'Thermistor (NTC)',
    shortName: 'Temp Sensor',
    category: CompCategory.inputs,
    prefix: 'NTC',
    width: 60,
    height: 52,
    pins: [PinDef('p1', 'Pin 1', -28, 18), PinDef('p2', 'Pin 2', 28, 18)],
    defaults: {'temperature': 25.0},
  ),
  CompCatalogMeta(
    type: SandboxCompType.led,
    name: '5mm LED',
    shortName: 'LED',
    category: CompCategory.outputs,
    prefix: 'LED',
    width: 52,
    height: 64,
    pins: [PinDef('anode', 'Anode (+)', -12, 32, 'pos'), PinDef('cathode', 'Cathode (−)', 12, 32, 'neg')],
    defaults: {'ledColor': 'red'},
  ),
  CompCatalogMeta(
    type: SandboxCompType.bulb,
    name: 'Light Bulb',
    shortName: 'Light Bulb',
    category: CompCategory.outputs,
    prefix: 'LAMP',
    width: 52,
    height: 64,
    pins: [PinDef('p1', 'Pin 1', -14, 32), PinDef('p2', 'Pin 2', 14, 32)],
    defaults: {'ratedVoltage': 6.0},
  ),
  CompCatalogMeta(
    type: SandboxCompType.buzzer,
    name: 'Piezo Buzzer',
    shortName: 'Buzzer',
    category: CompCategory.outputs,
    prefix: 'BZ',
    width: 56,
    height: 58,
    pins: [PinDef('pos', 'Positive (+)', -14, 30, 'pos'), PinDef('neg', 'Negative (−)', 14, 30, 'neg')],
    defaults: {},
  ),
  CompCatalogMeta(
    type: SandboxCompType.dcMotor,
    name: 'DC Motor',
    shortName: 'DC Motor',
    category: CompCategory.outputs,
    prefix: 'M',
    width: 68,
    height: 64,
    pins: [PinDef('pos', 'Positive (+)', -18, 32, 'pos'), PinDef('neg', 'Negative (−)', 18, 32, 'neg')],
    defaults: {'ratedVoltage': 9.0},
  ),
  CompCatalogMeta(
    type: SandboxCompType.logicProbe,
    name: 'Logic Probe',
    shortName: 'Logic Probe',
    category: CompCategory.outputs,
    prefix: 'PRB',
    width: 60,
    height: 40,
    pins: [PinDef('in', 'Probe Tip', -32, 0, 'in')],
    defaults: {},
  ),
  CompCatalogMeta(
    type: SandboxCompType.npnTransistor,
    name: 'NPN Transistor',
    shortName: 'NPN (2N2222)',
    category: CompCategory.logic,
    prefix: 'Q',
    width: 60,
    height: 66,
    pins: [
      PinDef('c', 'Collector (C)', 18, -28),
      PinDef('b', 'Base (B)', -28, 0, 'in'),
      PinDef('e', 'Emitter (E)', 18, 28),
    ],
    defaults: {},
  ),
  CompCatalogMeta(
    type: SandboxCompType.gateAnd,
    name: 'AND Gate',
    shortName: 'AND Gate',
    category: CompCategory.logic,
    prefix: 'AND',
    width: 80,
    height: 48,
    pins: [PinDef('a', 'In A', -40, -12, 'in'), PinDef('b', 'In B', -40, 12, 'in'), PinDef('y', 'Out Y', 40, 0, 'out')],
    defaults: {},
  ),
  CompCatalogMeta(
    type: SandboxCompType.gateOr,
    name: 'OR Gate',
    shortName: 'OR Gate',
    category: CompCategory.logic,
    prefix: 'OR',
    width: 80,
    height: 48,
    pins: [PinDef('a', 'In A', -40, -12, 'in'), PinDef('b', 'In B', -40, 12, 'in'), PinDef('y', 'Out Y', 40, 0, 'out')],
    defaults: {},
  ),
  CompCatalogMeta(
    type: SandboxCompType.gateNot,
    name: 'NOT Gate',
    shortName: 'NOT Gate',
    category: CompCategory.logic,
    prefix: 'NOT',
    width: 76,
    height: 44,
    pins: [PinDef('a', 'In A', -38, 0, 'in'), PinDef('y', 'Out Y', 38, 0, 'out')],
    defaults: {},
  ),
  CompCatalogMeta(
    type: SandboxCompType.gateNand,
    name: 'NAND Gate',
    shortName: 'NAND Gate',
    category: CompCategory.logic,
    prefix: 'NAND',
    width: 82,
    height: 48,
    pins: [PinDef('a', 'In A', -40, -12, 'in'), PinDef('b', 'In B', -40, 12, 'in'), PinDef('y', 'Out Y', 40, 0, 'out')],
    defaults: {},
  ),
  CompCatalogMeta(
    type: SandboxCompType.gateNor,
    name: 'NOR Gate',
    shortName: 'NOR Gate',
    category: CompCategory.logic,
    prefix: 'NOR',
    width: 82,
    height: 48,
    pins: [PinDef('a', 'In A', -40, -12, 'in'), PinDef('b', 'In B', -40, 12, 'in'), PinDef('y', 'Out Y', 40, 0, 'out')],
    defaults: {},
  ),
  CompCatalogMeta(
    type: SandboxCompType.gateXor,
    name: 'XOR Gate',
    shortName: 'XOR Gate',
    category: CompCategory.logic,
    prefix: 'XOR',
    width: 82,
    height: 48,
    pins: [PinDef('a', 'In A', -40, -12, 'in'), PinDef('b', 'In B', -40, 12, 'in'), PinDef('y', 'Out Y', 40, 0, 'out')],
    defaults: {},
  ),
  CompCatalogMeta(
    type: SandboxCompType.multimeter,
    name: 'Multimeter',
    shortName: 'Multimeter',
    category: CompCategory.tools,
    prefix: 'DMM',
    width: 78,
    height: 86,
    pins: [PinDef('neg', 'COM (−)', -18, 44, 'neg'), PinDef('pos', 'VΩmA (+)', 18, 44, 'pos')],
    defaults: {'multimeterMode': 'voltage'},
  ),
  CompCatalogMeta(
    type: SandboxCompType.junction,
    name: 'Tie Node',
    shortName: 'Tie Node',
    category: CompCategory.tools,
    prefix: 'NODE',
    width: 56,
    height: 24,
    pins: [
      PinDef('p1', 'Pin 1', -24, 0),
      PinDef('p2', 'Pin 2', -8, 0),
      PinDef('p3', 'Pin 3', 8, 0),
      PinDef('p4', 'Pin 4', 24, 0),
    ],
    defaults: {},
  ),
];

final Map<SandboxCompType, CompCatalogMeta> kCatalogByType = {
  for (final item in kSandboxCatalog) item.type: item,
};

Offset getPinWorldPos(SandboxComponent c, String pinId) {
  final meta = kCatalogByType[c.type]!;
  final pin = meta.pins.firstWhere((p) => p.id == pinId, orElse: () => meta.pins.first);
  final rad = c.rotation * math.pi / 180.0;
  final cos = math.cos(rad).roundToDouble();
  final sin = math.sin(rad).roundToDouble();
  return Offset(c.x + pin.dx * cos - pin.dy * sin, c.y + pin.dx * sin + pin.dy * cos);
}

String formatOhms(double ohms) {
  if (ohms >= 1e6) return '${(ohms / 1e6).toStringAsFixed(1)} MΩ';
  if (ohms >= 1e3) return '${(ohms / 1e3).toStringAsFixed(1)} kΩ';
  return '${ohms.round()} Ω';
}

double computeLdrOhms(double light) => (100000 * math.pow(0.002, light.clamp(0, 100) / 100)).roundToDouble();

double computeNtcOhms(double tempC) {
  final tk = tempC.clamp(0, 100) + 273.15;
  return (10000 * math.exp(3950 * (1 / tk - 1 / 298.15))).roundToDouble();
}

List<Color> resistorBandColors(double ohms) {
  const digits = [
    Color(0xFF1C1917), Color(0xFF7C3F1D), Color(0xFFDC2626), Color(0xFFF97316),
    Color(0xFFFACC15), Color(0xFF16A34A), Color(0xFF2563EB), Color(0xFF7C3AED),
    Color(0xFF64748B), Color(0xFFF8FAFC),
  ];
  final safe = ohms.clamp(1.0, 99000000.0).toDouble();
  var exp = (math.log(safe) / math.ln10).floor() - 1;
  var sig = (safe / math.pow(10, exp)).round();
  if (sig >= 100) {
    sig = (sig / 10).round();
    exp += 1;
  } else if (sig < 10) {
    sig *= 10;
    exp -= 1;
  }
  final d1 = (sig ~/ 10).clamp(1, 9).toInt();
  final d2 = (sig % 10).clamp(0, 9).toInt();
  final mult = exp < 0 ? const Color(0xFFD4AF37) : digits[exp.clamp(0, 7).toInt()];
  return [digits[d1], digits[d2], mult, const Color(0xFFD4AF37)];
}

class _UnionFind {
  final Map<String, String> _p = {};
  void add(String k) => _p.putIfAbsent(k, () => k);
  String find(String k) {
    add(k);
    var r = k;
    while (_p[r] != r) {
      r = _p[r]!;
    }
    var c = k;
    while (c != r) {
      final n = _p[c]!;
      _p[c] = r;
      c = n;
    }
    return r;
  }

  void union(String a, String b) {
    final ra = find(a);
    final rb = find(b);
    if (ra != rb) _p[ra] = rb;
  }
}

List<double> _solveLinear(List<List<double>> a, List<double> b) {
  final n = b.length;
  if (n == 0) return [];
  final m = List.generate(n, (i) => [...a[i], b[i]]);
  for (var col = 0; col < n; col++) {
    var pivotRow = col;
    var maxVal = m[col][col].abs();
    for (var r = col + 1; r < n; r++) {
      final v = m[r][col].abs();
      if (v > maxVal) {
        maxVal = v;
        pivotRow = r;
      }
    }
    if (maxVal < 1e-14) continue;
    if (pivotRow != col) {
      final tmp = m[col];
      m[col] = m[pivotRow];
      m[pivotRow] = tmp;
    }
    final pivot = m[col][col];
    for (var r = col + 1; r < n; r++) {
      final factor = m[r][col] / pivot;
      if (factor.abs() < 1e-16) continue;
      for (var c = col; c <= n; c++) {
        m[r][c] -= factor * m[col][c];
      }
    }
  }
  final x = List<double>.filled(n, 0);
  for (var i = n - 1; i >= 0; i--) {
    final diag = m[i][i];
    if (diag.abs() < 1e-14) continue;
    var sum = m[i][n];
    for (var j = i + 1; j < n; j++) {
      sum -= m[i][j] * x[j];
    }
    final res = sum / diag;
    x[i] = res.isFinite ? res : 0;
  }
  return x;
}

bool _isGate(SandboxCompType t) =>
    t == SandboxCompType.gateAnd ||
    t == SandboxCompType.gateOr ||
    t == SandboxCompType.gateNot ||
    t == SandboxCompType.gateNand ||
    t == SandboxCompType.gateNor ||
    t == SandboxCompType.gateXor;

double _ledVf(String color) => switch (color) {
      'emerald' => 2.2,
      'amber' => 2.1,
      'sky' => 3.0,
      'white' => 3.1,
      _ => 2.0,
    };

SandboxSimResult solveSandboxCircuit(
  List<SandboxComponent> components,
  List<SandboxWire> wires, {
  Map<String, double> prevCaps = const {},
  Map<String, String> latchedBursts = const {},
  double dt = 0.08,
}) {
  final uf = _UnionFind();
  String pk(String cid, String pid) => '$cid:$pid';

  for (final c in components) {
    final pins = kCatalogByType[c.type]!.pins;
    for (final p in pins) {
      uf.add(pk(c.id, p.id));
    }
    if (c.type == SandboxCompType.junction && pins.length > 1) {
      for (var i = 1; i < pins.length; i++) {
        uf.union(pk(c.id, pins[0].id), pk(c.id, pins[i].id));
      }
    }
  }
  for (final w in wires) {
    uf.union(pk(w.fromCompId, w.fromPinId), pk(w.toCompId, w.toPinId));
  }

  final nets = <String>{};
  for (final c in components) {
    for (final p in kCatalogByType[c.type]!.pins) {
      nets.add(uf.find(pk(c.id, p.id)));
    }
  }

  final gndNets = <String>{};
  for (final c in components) {
    if (c.type == SandboxCompType.ground) {
      gndNets.add(uf.find(pk(c.id, 'gnd')));
    }
  }

  final adj = {for (final n in nets) n: <String>{}};
  for (final c in components) {
    final cNets = kCatalogByType[c.type]!.pins.map((p) => uf.find(pk(c.id, p.id))).toList();
    for (var i = 0; i < cNets.length; i++) {
      for (var j = i + 1; j < cNets.length; j++) {
        adj[cNets[i]]!.add(cNets[j]);
        adj[cNets[j]]!.add(cNets[i]);
      }
    }
  }

  final visited = <String>{};
  for (final start in nets) {
    if (visited.contains(start)) continue;
    final sub = <String>{};
    final q = <String>[start];
    visited.add(start);
    while (q.isNotEmpty) {
      final cur = q.removeAt(0);
      sub.add(cur);
      for (final nxt in adj[cur]!) {
        if (visited.add(nxt)) q.add(nxt);
      }
    }
    if (!sub.any(gndNets.contains)) {
      SandboxComponent? src;
      for (final c in components) {
        if ((c.type == SandboxCompType.battery9v || c.type == SandboxCompType.dcSupply) &&
            sub.contains(uf.find(pk(c.id, 'neg')))) {
          src = c;
          break;
        }
      }
      if (src != null) {
        gndNets.add(uf.find(pk(src.id, 'neg')));
      } else {
        final hasLogic = components.any((c) =>
            (c.type == SandboxCompType.logicInput || _isGate(c.type)) &&
            kCatalogByType[c.type]!.pins.any((p) => sub.contains(uf.find(pk(c.id, p.id)))));
        if (!hasLogic && sub.isNotEmpty) gndNets.add(sub.first);
      }
    }
  }

  final netIdx = <String, int>{};
  var count = 0;
  for (final n in nets) {
    if (!gndNets.contains(n)) netIdx[n] = count++;
  }

  var v = List<double>.filled(count, 0);
  double netV(String n) => netIdx.containsKey(n) ? v[netIdx[n]!] : 0;
  String pinNet(String cid, String pid) => uf.find(pk(cid, pid));

  for (var iter = 0; iter < 26; iter++) {
    final g = List.generate(count, (_) => List<double>.filled(count, 0));
    final cur = List<double>.filled(count, 0);
    for (var i = 0; i < count; i++) {
      g[i][i] += 1e-9;
    }

    void stampG(String a, String b, double val) {
      final ia = netIdx[a];
      final ib = netIdx[b];
      if (ia != null) g[ia][ia] += val;
      if (ib != null) g[ib][ib] += val;
      if (ia != null && ib != null) {
        g[ia][ib] -= val;
        g[ib][ia] -= val;
      }
    }

    void stampI(String pos, String neg, double val) {
      final ip = netIdx[pos];
      final ineg = netIdx[neg];
      if (ip != null) cur[ip] += val;
      if (ineg != null) cur[ineg] -= val;
    }

    void stampTh(String pos, String neg, double vTarget, double rSeries) {
      final gv = 1.0 / math.max(1e-4, rSeries);
      stampG(pos, neg, gv);
      stampI(pos, neg, vTarget * gv);
    }

    void stampGndSrc(String outNet, double vTarget, double rOut) {
      final io = netIdx[outNet];
      if (io == null) return;
      final gv = 1.0 / math.max(1e-4, rOut);
      g[io][io] += gv;
      cur[io] += vTarget * gv;
    }

    for (final c in components) {
      final burst = latchedBursts.containsKey(c.id);
      switch (c.type) {
        case SandboxCompType.battery9v:
        case SandboxCompType.dcSupply:
          final vSet = (c.props['voltage'] as num?)?.toDouble() ?? 9.0;
          stampTh(pinNet(c.id, 'pos'), pinNet(c.id, 'neg'), vSet, 0.25);
        case SandboxCompType.logicInput:
          final high = (c.props['logicHigh'] as bool?) ?? true;
          stampGndSrc(pinNet(c.id, 'out'), high ? 5.0 : 0.0, 20.0);
        case SandboxCompType.resistor:
          final r = math.max(1.0, (c.props['resistance'] as num?)?.toDouble() ?? 330.0);
          stampG(pinNet(c.id, 'p1'), pinNet(c.id, 'p2'), 1.0 / r);
        case SandboxCompType.potentiometer:
          final rt = math.max(10.0, (c.props['resistance'] as num?)?.toDouble() ?? 10000.0);
          final w = ((c.props['wiper'] as num?)?.toDouble() ?? 0.5).clamp(0.005, 0.995).toDouble();
          stampG(pinNet(c.id, 't1'), pinNet(c.id, 'wiper'), 1.0 / (rt * w));
          stampG(pinNet(c.id, 'wiper'), pinNet(c.id, 't2'), 1.0 / (rt * (1 - w)));
        case SandboxCompType.capacitor:
          final cf = math.max(1e-7, ((c.props['capacitance'] as num?)?.toDouble() ?? 100.0) * 1e-6);
          final vp = prevCaps[c.id] ?? 0.0;
          stampTh(pinNet(c.id, 'pos'), pinNet(c.id, 'neg'), vp, (dt / cf).clamp(5.0, 2e6).toDouble());
        case SandboxCompType.pushbutton:
        case SandboxCompType.slideSwitch:
          final closed = (c.props['closed'] as bool?) ?? false;
          stampG(pinNet(c.id, 'p1'), pinNet(c.id, 'p2'), closed ? 20.0 : 1e-8);
        case SandboxCompType.ldr:
          final r = computeLdrOhms((c.props['lightLevel'] as num?)?.toDouble() ?? 40.0);
          stampG(pinNet(c.id, 'p1'), pinNet(c.id, 'p2'), 1.0 / r);
        case SandboxCompType.thermistor:
          final r = computeNtcOhms((c.props['temperature'] as num?)?.toDouble() ?? 25.0);
          stampG(pinNet(c.id, 'p1'), pinNet(c.id, 'p2'), 1.0 / r);
        case SandboxCompType.led:
          final na = pinNet(c.id, 'anode');
          final nc = pinNet(c.id, 'cathode');
          final vf = _ledVf((c.props['ledColor'] as String?) ?? 'red');
          if (!burst && netV(na) - netV(nc) >= vf - 0.05) {
            stampTh(na, nc, vf, 15.0);
          } else {
            stampG(na, nc, 1e-8);
          }
        case SandboxCompType.diode:
          final na = pinNet(c.id, 'anode');
          final nc = pinNet(c.id, 'cathode');
          if (netV(na) - netV(nc) >= 0.65) {
            stampTh(na, nc, 0.7, 2.0);
          } else {
            stampG(na, nc, 1e-8);
          }
        case SandboxCompType.zener:
          final na = pinNet(c.id, 'anode');
          final nc = pinNet(c.id, 'cathode');
          final vz = (c.props['zenerVoltage'] as num?)?.toDouble() ?? 5.1;
          final vd = netV(na) - netV(nc);
          if (burst) {
            stampG(na, nc, 1e-8);
          } else if (vd >= 0.65) {
            stampTh(na, nc, 0.7, 2.0);
          } else if (vd <= -(vz - 0.05)) {
            stampTh(nc, na, vz, 5.0);
          } else {
            stampG(na, nc, 1e-8);
          }
        case SandboxCompType.bulb:
          final vr = (c.props['ratedVoltage'] as num?)?.toDouble() ?? 6.0;
          stampG(pinNet(c.id, 'p1'), pinNet(c.id, 'p2'), burst ? 1e-8 : 1.0 / math.max(12.0, vr * vr / 0.75));
        case SandboxCompType.buzzer:
          stampG(pinNet(c.id, 'pos'), pinNet(c.id, 'neg'), 1.0 / 380.0);
        case SandboxCompType.dcMotor:
          stampG(pinNet(c.id, 'pos'), pinNet(c.id, 'neg'), 1.0 / 24.0);
        case SandboxCompType.npnTransistor:
          final nc = pinNet(c.id, 'c');
          final nb = pinNet(c.id, 'b');
          final ne = pinNet(c.id, 'e');
          final vbe = netV(nb) - netV(ne);
          final vce = netV(nc) - netV(ne);
          if (vbe >= 0.62) {
            stampTh(nb, ne, 0.68, 120.0);
            final ib = math.max(0.0, (vbe - 0.68) / 120.0);
            final ic = math.min(0.6, 100.0 * ib);
            if (vce > 0.15 && ic > 1e-6) {
              stampTh(nc, ne, 0.2, math.max(2.0, (vce - 0.2) / ic).clamp(2.0, 1e8).toDouble());
            } else if (ib > 1e-5) {
              stampTh(nc, ne, 0.2, 4.0);
            } else {
              stampG(nc, ne, 1e-8);
            }
          } else {
            stampG(nb, ne, 1e-8);
            stampG(nc, ne, 1e-8);
          }
        case SandboxCompType.gateAnd:
        case SandboxCompType.gateOr:
        case SandboxCompType.gateNot:
        case SandboxCompType.gateNand:
        case SandboxCompType.gateNor:
        case SandboxCompType.gateXor:
          final aH = netV(pinNet(c.id, 'a')) >= 2.2;
          bool yH = false;
          if (c.type == SandboxCompType.gateNot) {
            yH = !aH;
          } else {
            final bH = netV(pinNet(c.id, 'b')) >= 2.2;
            yH = switch (c.type) {
              SandboxCompType.gateAnd => aH && bH,
              SandboxCompType.gateOr => aH || bH,
              SandboxCompType.gateNand => !(aH && bH),
              SandboxCompType.gateNor => !(aH || bH),
              SandboxCompType.gateXor => aH != bH,
              _ => false,
            };
          }
          stampGndSrc(pinNet(c.id, 'y'), yH ? 5.0 : 0.0, 40.0);
        case SandboxCompType.multimeter:
          final mode = (c.props['multimeterMode'] as String?) ?? 'voltage';
          if (mode == 'current') {
            stampG(pinNet(c.id, 'pos'), pinNet(c.id, 'neg'), 10.0);
          } else if (mode == 'resistance') {
            stampTh(pinNet(c.id, 'pos'), pinNet(c.id, 'neg'), 1.0, 1000.0);
          } else {
            stampG(pinNet(c.id, 'pos'), pinNet(c.id, 'neg'), 1e-7);
          }
        case SandboxCompType.logicProbe:
        case SandboxCompType.ground:
        case SandboxCompType.junction:
          break;
      }
    }

    final nextV = _solveLinear(g, cur);
    var maxDiff = 0.0;
    for (var i = 0; i < count; i++) {
      final d = iter < 3 ? nextV[i] : v[i] * 0.35 + nextV[i] * 0.65;
      maxDiff = math.max(maxDiff, (d - v[i]).abs());
      v[i] = d;
    }
    if (maxDiff < 1e-4 && iter > 3) break;
  }

  final nodeV = <String, double>{};
  for (final c in components) {
    for (final p in kCatalogByType[c.type]!.pins) {
      nodeV[pk(c.id, p.id)] = netV(uf.find(pk(c.id, p.id)));
    }
  }

  final compStates = <String, CompSimState>{};
  final nextCaps = Map<String, double>.from(prevCaps);
  final diags = <String>[];
  var totalI = 0.0;
  var totalP = 0.0;

  for (final c in components) {
    double pv(String p) => nodeV[pk(c.id, p)] ?? 0.0;
    var va = 0.0;
    var imA = 0.0;
    var pmW = 0.0;
    var active = false;
    var intensity = 0.0;
    var burst = latchedBursts.containsKey(c.id);
    var reason = latchedBursts[c.id];
    var dir = 0;
    bool? logicHigh;
    int? rpm;
    String? reading;

    switch (c.type) {
      case SandboxCompType.battery9v:
      case SandboxCompType.dcSupply:
        final vSet = (c.props['voltage'] as num?)?.toDouble() ?? 9.0;
        va = pv('pos') - pv('neg');
        imA = math.max(0.0, (vSet - va) / 0.25 * 1000.0);
        pmW = (va * imA).abs();
        active = imA > 0.05;
        totalI += imA;
        totalP += pmW;
        reading = '${va.toStringAsFixed(1)}V · ${imA.toStringAsFixed(1)}mA';
        if (imA > 2000) diags.add('${c.label} short circuit (${(imA / 1000).toStringAsFixed(1)} A)!');
      case SandboxCompType.logicInput:
        va = pv('out');
        logicHigh = (c.props['logicHigh'] as bool?) ?? true;
        active = logicHigh;
        reading = logicHigh ? 'HIGH (1)' : 'LOW (0)';
      case SandboxCompType.resistor:
        final r = math.max(1.0, (c.props['resistance'] as num?)?.toDouble() ?? 330.0);
        va = pv('p1') - pv('p2');
        imA = va / r * 1000.0;
        pmW = (va * imA).abs();
        active = imA.abs() > 0.05;
      case SandboxCompType.potentiometer:
        va = pv('wiper');
        reading = '${va.toStringAsFixed(2)} V';
        active = va.abs() > 0.05;
      case SandboxCompType.capacitor:
        va = pv('pos') - pv('neg');
        nextCaps[c.id] = va;
        active = va.abs() > 0.1;
        reading = '${va.toStringAsFixed(2)} V';
      case SandboxCompType.pushbutton:
      case SandboxCompType.slideSwitch:
        va = pv('p1') - pv('p2');
        final closed = (c.props['closed'] as bool?) ?? false;
        imA = closed ? va * 20000.0 : 0.0;
        active = closed && imA.abs() > 0.05;
      case SandboxCompType.ldr:
        final r = computeLdrOhms((c.props['lightLevel'] as num?)?.toDouble() ?? 40.0);
        va = pv('p1') - pv('p2');
        imA = va / r * 1000.0;
        reading = formatOhms(r);
      case SandboxCompType.thermistor:
        final t = (c.props['temperature'] as num?)?.toDouble() ?? 25.0;
        final r = computeNtcOhms(t);
        va = pv('p1') - pv('p2');
        imA = va / r * 1000.0;
        reading = '${t.round()}°C · ${formatOhms(r)}';
      case SandboxCompType.led:
        final vf = _ledVf((c.props['ledColor'] as String?) ?? 'red');
        va = pv('anode') - pv('cathode');
        if (!burst && va >= vf - 0.05) {
          imA = math.max(0.0, (va - vf) / 15.0 * 1000.0);
          pmW = va * imA;
          if (imA > 32.0) {
            burst = true;
            reason = '${c.label} BURST! Current ${imA.round()} mA > 30 mA max.';
            diags.add(reason);
          } else if (imA >= 0.4) {
            active = true;
            intensity = (imA / 20.0).clamp(0.2, 1.0).toDouble();
          }
        }
      case SandboxCompType.diode:
        va = pv('anode') - pv('cathode');
        if (va >= 0.65) {
          imA = (va - 0.7) / 2.0 * 1000.0;
          active = imA > 0.1;
        }
      case SandboxCompType.zener:
        final vz = (c.props['zenerVoltage'] as num?)?.toDouble() ?? 5.1;
        va = pv('anode') - pv('cathode');
        if (!burst && va <= -(vz - 0.05)) {
          imA = (va + vz) / 5.0 * 1000.0;
          pmW = (va * imA).abs();
          active = imA.abs() > 0.1;
          if (pmW > 550) {
            burst = true;
            reason = '${c.label} BURST! Zener power ${pmW.round()} mW > 500 mW.';
            diags.add(reason);
          }
        }
      case SandboxCompType.bulb:
        final vr = (c.props['ratedVoltage'] as num?)?.toDouble() ?? 6.0;
        va = pv('p1') - pv('p2');
        if (!burst) {
          imA = va / math.max(12.0, vr * vr / 0.75) * 1000.0;
          if (va.abs() > vr * 1.9) {
            burst = true;
            reason = '${c.label} filament blown (${va.abs().toStringAsFixed(1)} V)!';
            diags.add(reason);
          } else if (va.abs() >= 0.8) {
            active = true;
            intensity = (va.abs() / vr).clamp(0.15, 1.0).toDouble();
          }
        }
      case SandboxCompType.buzzer:
        va = pv('pos') - pv('neg');
        imA = va / 380.0 * 1000.0;
        active = va.abs() >= 1.8;
      case SandboxCompType.dcMotor:
        va = pv('pos') - pv('neg');
        imA = va / 24.0 * 1000.0;
        if (va.abs() >= 0.5) {
          active = true;
          dir = va > 0 ? 1 : -1;
          rpm = (va.abs() * 950).round();
          reading = '$rpm RPM ${dir > 0 ? 'CW' : 'CCW'}';
        } else {
          rpm = 0;
          reading = '0 RPM';
        }
      case SandboxCompType.npnTransistor:
        final vbe = pv('b') - pv('e');
        final vce = pv('c') - pv('e');
        va = vce;
        active = vbe >= 0.62 && vce > 0.05;
        reading = active ? 'SATURATED' : 'CUTOFF';
      case SandboxCompType.gateAnd:
      case SandboxCompType.gateOr:
      case SandboxCompType.gateNot:
      case SandboxCompType.gateNand:
      case SandboxCompType.gateNor:
      case SandboxCompType.gateXor:
        va = pv('y');
        logicHigh = va >= 2.2;
        active = logicHigh;
        reading = logicHigh ? 'HIGH (1)' : 'LOW (0)';
      case SandboxCompType.multimeter:
        final mode = (c.props['multimeterMode'] as String?) ?? 'voltage';
        va = pv('pos') - pv('neg');
        active = true;
        if (mode == 'current') {
          imA = va * 10000.0;
          reading = '${imA.toStringAsFixed(1)} mA';
        } else if (mode == 'resistance') {
          reading = va >= 0.999
              ? 'OL'
              : va <= 0.001
                  ? '0 Ω'
                  : formatOhms(1000.0 * va / (1.0 - va));
        } else {
          reading = '${va.toStringAsFixed(2)} V';
        }
      case SandboxCompType.logicProbe:
        va = pv('in');
        logicHigh = va >= 2.2;
        active = logicHigh;
        reading = '${logicHigh ? '1' : '0'} · ${va.toStringAsFixed(1)}V';
      case SandboxCompType.ground:
      case SandboxCompType.junction:
        break;
    }

    compStates[c.id] = CompSimState(
      voltageAcross: va,
      currentMa: imA,
      powerMw: pmW,
      active: active,
      intensity: intensity,
      burst: burst,
      burstReason: reason,
      direction: dir,
      logicHigh: logicHigh,
      rpm: rpm,
      readingText: reading,
    );
  }

  final activeWires = <String, bool>{};
  for (final w in wires) {
    final s1 = compStates[w.fromCompId];
    final s2 = compStates[w.toCompId];
    activeWires[w.id] =
        (s1?.currentMa.abs() ?? 0) > 0.1 ||
        (s2?.currentMa.abs() ?? 0) > 0.1 ||
        (s1?.logicHigh ?? false) ||
        (s2?.logicHigh ?? false);
  }

  return SandboxSimResult(
    nodeVoltages: nodeV,
    compStates: compStates,
    activeWires: activeWires,
    totalSupplyCurrentMa: totalI,
    totalPowerMw: totalP,
    diagnostics: diags,
    capVoltages: nextCaps,
  );
}

List<SandboxTemplate> getSandboxTemplates({CircuitCategory? category, String? topicId}) {
  final all = <SandboxTemplate>[
    SandboxTemplate(
      id: 'led-basic',
      name: '9V Battery + Resistor + LED',
      category: CircuitCategory.analog,
      topicId: 'led-resistor-calculator',
      components: [
        SandboxComponent(id: 'b1', type: SandboxCompType.battery9v, label: 'BAT1', x: 120, y: 220, props: {'voltage': 9.0}),
        SandboxComponent(id: 'sw1', type: SandboxCompType.slideSwitch, label: 'SW1', x: 240, y: 120, props: {'closed': true}),
        SandboxComponent(id: 'r1', type: SandboxCompType.resistor, label: 'R1', x: 380, y: 120, props: {'resistance': 330.0}),
        SandboxComponent(id: 'l1', type: SandboxCompType.led, label: 'LED1', x: 500, y: 220, props: {'ledColor': 'emerald'}),
        SandboxComponent(id: 'd1', type: SandboxCompType.multimeter, label: 'DMM1', x: 640, y: 200, props: {'multimeterMode': 'voltage'}),
      ],
      wires: [
        SandboxWire(id: 'w1', fromCompId: 'b1', fromPinId: 'pos', toCompId: 'sw1', toPinId: 'p1', color: const Color(0xFFEF4444)),
        SandboxWire(id: 'w2', fromCompId: 'sw1', fromPinId: 'p2', toCompId: 'r1', toPinId: 'p1', color: const Color(0xFFEF4444)),
        SandboxWire(id: 'w3', fromCompId: 'r1', fromPinId: 'p2', toCompId: 'l1', toPinId: 'anode', color: const Color(0xFF22C55E)),
        SandboxWire(id: 'w4', fromCompId: 'l1', fromPinId: 'cathode', toCompId: 'b1', toPinId: 'neg', color: const Color(0xFF334155)),
        SandboxWire(id: 'w5', fromCompId: 'l1', fromPinId: 'anode', toCompId: 'd1', toPinId: 'pos', color: const Color(0xFFF59E0B)),
        SandboxWire(id: 'w6', fromCompId: 'l1', fromPinId: 'cathode', toCompId: 'd1', toPinId: 'neg', color: const Color(0xFF334155)),
      ],
    ),
    SandboxTemplate(
      id: 'zener-reg',
      name: '5.1V Zener Regulator',
      category: CircuitCategory.analog,
      topicId: 'zener-regulator',
      components: [
        SandboxComponent(id: 'p1', type: SandboxCompType.dcSupply, label: 'PSU1', x: 120, y: 220, props: {'voltage': 12.0}),
        SandboxComponent(id: 'r1', type: SandboxCompType.resistor, label: 'Rs', x: 280, y: 120, props: {'resistance': 220.0}),
        SandboxComponent(id: 'z1', type: SandboxCompType.zener, label: 'ZD1', x: 420, y: 220, rotation: 270, props: {'zenerVoltage': 5.1}),
        SandboxComponent(id: 'd1', type: SandboxCompType.multimeter, label: 'Vout', x: 580, y: 200, props: {'multimeterMode': 'voltage'}),
      ],
      wires: [
        SandboxWire(id: 'w1', fromCompId: 'p1', fromPinId: 'pos', toCompId: 'r1', toPinId: 'p1', color: const Color(0xFFEF4444)),
        SandboxWire(id: 'w2', fromCompId: 'r1', fromPinId: 'p2', toCompId: 'z1', toPinId: 'cathode', color: const Color(0xFF22C55E)),
        SandboxWire(id: 'w3', fromCompId: 'z1', fromPinId: 'anode', toCompId: 'p1', toPinId: 'neg', color: const Color(0xFF334155)),
        SandboxWire(id: 'w4', fromCompId: 'z1', fromPinId: 'cathode', toCompId: 'd1', toPinId: 'pos', color: const Color(0xFF0EA5E9)),
        SandboxWire(id: 'w5', fromCompId: 'z1', fromPinId: 'anode', toCompId: 'd1', toPinId: 'neg', color: const Color(0xFF334155)),
      ],
    ),
    SandboxTemplate(
      id: 'digital-and',
      name: 'AND Gate + LED Output',
      category: CircuitCategory.digital,
      topicId: 'logic-gates',
      components: [
        SandboxComponent(id: 'a1', type: SandboxCompType.logicInput, label: 'A', x: 120, y: 140, props: {'logicHigh': true}),
        SandboxComponent(id: 'b1', type: SandboxCompType.logicInput, label: 'B', x: 120, y: 240, props: {'logicHigh': true}),
        SandboxComponent(id: 'g1', type: SandboxCompType.gateAnd, label: 'AND1', x: 300, y: 190, props: {}),
        SandboxComponent(id: 'r1', type: SandboxCompType.resistor, label: 'R1', x: 460, y: 190, props: {'resistance': 220.0}),
        SandboxComponent(id: 'l1', type: SandboxCompType.led, label: 'OUT', x: 580, y: 180, props: {'ledColor': 'emerald'}),
        SandboxComponent(id: 'gnd', type: SandboxCompType.ground, label: 'GND', x: 592, y: 280, props: {}),
      ],
      wires: [
        SandboxWire(id: 'w1', fromCompId: 'a1', fromPinId: 'out', toCompId: 'g1', toPinId: 'a', color: const Color(0xFF0EA5E9)),
        SandboxWire(id: 'w2', fromCompId: 'b1', fromPinId: 'out', toCompId: 'g1', toPinId: 'b', color: const Color(0xFFA855F7)),
        SandboxWire(id: 'w3', fromCompId: 'g1', fromPinId: 'y', toCompId: 'r1', toPinId: 'p1', color: const Color(0xFF22C55E)),
        SandboxWire(id: 'w4', fromCompId: 'r1', fromPinId: 'p2', toCompId: 'l1', toPinId: 'anode', color: const Color(0xFF22C55E)),
        SandboxWire(id: 'w5', fromCompId: 'l1', fromPinId: 'cathode', toCompId: 'gnd', toPinId: 'gnd', color: const Color(0xFF334155)),
      ],
    ),
    SandboxTemplate(
      id: 'mini-ldr',
      name: 'Automatic LDR Night Lamp',
      category: CircuitCategory.miniProjects,
      topicId: 'street-light',
      components: [
        SandboxComponent(id: 'b1', type: SandboxCompType.battery9v, label: '9V', x: 110, y: 220, props: {'voltage': 9.0}),
        SandboxComponent(id: 'r1', type: SandboxCompType.resistor, label: 'R1', x: 250, y: 120, props: {'resistance': 10000.0}),
        SandboxComponent(id: 'ldr', type: SandboxCompType.ldr, label: 'LDR1', x: 250, y: 280, props: {'lightLevel': 15.0}),
        SandboxComponent(id: 'q1', type: SandboxCompType.npnTransistor, label: 'Q1', x: 420, y: 230, props: {}),
        SandboxComponent(id: 'r2', type: SandboxCompType.resistor, label: 'R2', x: 420, y: 100, props: {'resistance': 330.0}),
        SandboxComponent(id: 'l1', type: SandboxCompType.led, label: 'LAMP', x: 560, y: 150, props: {'ledColor': 'amber'}),
      ],
      wires: [
        SandboxWire(id: 'w1', fromCompId: 'b1', fromPinId: 'pos', toCompId: 'r1', toPinId: 'p1', color: const Color(0xFFEF4444)),
        SandboxWire(id: 'w2', fromCompId: 'b1', fromPinId: 'pos', toCompId: 'r2', toPinId: 'p1', color: const Color(0xFFEF4444)),
        SandboxWire(id: 'w3', fromCompId: 'r1', fromPinId: 'p2', toCompId: 'ldr', toPinId: 'p1', color: const Color(0xFFF59E0B)),
        SandboxWire(id: 'w4', fromCompId: 'r1', fromPinId: 'p2', toCompId: 'q1', toPinId: 'b', color: const Color(0xFFF59E0B)),
        SandboxWire(id: 'w5', fromCompId: 'ldr', fromPinId: 'p2', toCompId: 'b1', toPinId: 'neg', color: const Color(0xFF334155)),
        SandboxWire(id: 'w6', fromCompId: 'r2', fromPinId: 'p2', toCompId: 'l1', toPinId: 'anode', color: const Color(0xFF22C55E)),
        SandboxWire(id: 'w7', fromCompId: 'l1', fromPinId: 'cathode', toCompId: 'q1', toPinId: 'c', color: const Color(0xFF22C55E)),
        SandboxWire(id: 'w8', fromCompId: 'q1', fromPinId: 'e', toCompId: 'b1', toPinId: 'neg', color: const Color(0xFF334155)),
      ],
    ),
  ];
  final exact = topicId == null ? <SandboxTemplate>[] : all.where((t) => t.topicId == topicId).toList();
  final cat = category == null ? <SandboxTemplate>[] : all.where((t) => t.category == category && t.topicId != topicId).toList();
  final rest = all.where((t) => !exact.contains(t) && !cat.contains(t)).toList();
  return [...exact, ...cat, ...rest];
}
