import '../models/simulation_models.dart';

/* ============================================================================
 * 1. Pushbutton Logic Gates Simulator (with 74HC/TTL IC Burst > 6.5 V)
 * ========================================================================== */
enum LogicGateType { and, or, not, nand, nor, xor, xnor }

extension LogicGateMeta on LogicGateType {
  String get label => name.toUpperCase();
  bool get isUnary => this == LogicGateType.not;
  String get expression => switch (this) {
        LogicGateType.and => 'Y = A · B',
        LogicGateType.or => 'Y = A + B',
        LogicGateType.not => 'Y = A̅',
        LogicGateType.nand => 'Y = (A · B)̅',
        LogicGateType.nor => 'Y = (A + B)̅',
        LogicGateType.xor => 'Y = A ⊕ B',
        LogicGateType.xnor => 'Y = (A ⊕ B)̅',
      };

  bool evaluate(bool a, bool b) => switch (this) {
        LogicGateType.and => a && b,
        LogicGateType.or => a || b,
        LogicGateType.not => !a,
        LogicGateType.nand => !(a && b),
        LogicGateType.nor => !(a || b),
        LogicGateType.xor => a != b,
        LogicGateType.xnor => a == b,
      };
}

class LogicGateInput {
  final LogicGateType gate;
  final bool inputA;
  final bool inputB;
  final double vcc;

  const LogicGateInput({
    required this.gate,
    required this.inputA,
    required this.inputB,
    this.vcc = 5.0,
  });

  LogicGateInput copyWith({
    LogicGateType? gate,
    bool? inputA,
    bool? inputB,
    double? vcc,
  }) {
    return LogicGateInput(
      gate: gate ?? this.gate,
      inputA: inputA ?? this.inputA,
      inputB: inputB ?? this.inputB,
      vcc: vcc ?? this.vcc,
    );
  }
}

class TruthRow {
  final int a;
  final int? b;
  final int out;
  final bool active;

  const TruthRow({required this.a, this.b, required this.out, required this.active});
}

class LogicGateState {
  final bool output;
  final bool icBurst;
  final double vcc;
  final List<TruthRow> truthTable;
  final SimulationStatus status;
  final List<MeasurementReading> measurements;

  const LogicGateState({
    required this.output,
    required this.icBurst,
    required this.vcc,
    required this.truthTable,
    required this.status,
    required this.measurements,
  });
}

class LogicGateSimulatorService
    extends CircuitSimulatorService<LogicGateInput, LogicGateState> {
  @override
  String get id => 'digital-logic-gates';

  @override
  LogicGateInput get defaultInput => const LogicGateInput(
        gate: LogicGateType.and,
        inputA: false,
        inputB: false,
        vcc: 5.0,
      );

  @override
  LogicGateState evaluate(LogicGateInput input) {
    final icBurst = input.vcc > 6.5;
    final rawOut = input.gate.evaluate(input.inputA, input.inputB);
    final out = icBurst ? false : rawOut;

    final rows = input.gate.isUnary
        ? [0, 1]
            .map((a) => TruthRow(
                  a: a,
                  out: input.gate.evaluate(a == 1, false) ? 1 : 0,
                  active: (a == 1) == input.inputA,
                ))
            .toList()
        : [
            (0, 0),
            (0, 1),
            (1, 0),
            (1, 1),
          ]
            .map((p) => TruthRow(
                  a: p.$1,
                  b: p.$2,
                  out: input.gate.evaluate(p.$1 == 1, p.$2 == 1) ? 1 : 0,
                  active: (p.$1 == 1) == input.inputA && (p.$2 == 1) == input.inputB,
                ))
            .toList();

    return LogicGateState(
      output: out,
      icBurst: icBurst,
      vcc: input.vcc,
      truthTable: rows,
      status: icBurst
          ? SimulationStatus(
              level: StatusLevel.danger,
              label: 'IC BURST — 74HC ${input.gate.label} Gate Destroyed!',
              detail:
                  'VCC (${input.vcc.toStringAsFixed(1)} V) exceeded the 6.5 V absolute maximum rating for 5 V CMOS/TTL ICs. Lower VCC to 5.0 V and replace the IC.',
            )
          : SimulationStatus(
              level: out ? StatusLevel.nominal : StatusLevel.idle,
              label: out
                  ? 'Output HIGH (Logic 1 · ${input.vcc.toStringAsFixed(1)} V)'
                  : 'Output LOW (Logic 0 · 0.0 V)',
              detail: '${input.gate.expression} evaluates to ${out ? 1 : 0}.',
            ),
      measurements: [
        MeasurementReading(
          label: 'IC Supply VCC',
          value: input.vcc,
          unit: 'V',
          precision: 1,
          status: icBurst ? StatusLevel.danger : StatusLevel.nominal,
        ),
        MeasurementReading(
          label: 'Input A',
          value: input.inputA ? input.vcc : 0.0,
          unit: 'V',
          precision: 1,
        ),
        if (!input.gate.isUnary)
          MeasurementReading(
            label: 'Input B',
            value: input.inputB ? input.vcc : 0.0,
            unit: 'V',
            precision: 1,
          ),
        MeasurementReading(
          label: 'Output Y',
          value: out ? input.vcc : 0.0,
          unit: 'V',
          precision: 1,
          status: icBurst ? StatusLevel.danger : StatusLevel.nominal,
        ),
      ],
    );
  }
}

/* ============================================================================
 * 2. Transistor Logic Gates Simulator (with BJT & Output LED Burst)
 * ========================================================================== */
enum TransistorGateType { not, and, or, nand }

class TransistorGateInput {
  final TransistorGateType gate;
  final bool inputA;
  final bool inputB;
  final double vcc;
  final double rbKOhm;
  final double rcOhm;

  const TransistorGateInput({
    required this.gate,
    required this.inputA,
    required this.inputB,
    this.vcc = 5.0,
    this.rbKOhm = 10.0,
    this.rcOhm = 470.0,
  });

  TransistorGateInput copyWith({
    TransistorGateType? gate,
    bool? inputA,
    bool? inputB,
    double? vcc,
    double? rbKOhm,
    double? rcOhm,
  }) {
    return TransistorGateInput(
      gate: gate ?? this.gate,
      inputA: inputA ?? this.inputA,
      inputB: inputB ?? this.inputB,
      vcc: vcc ?? this.vcc,
      rbKOhm: rbKOhm ?? this.rbKOhm,
      rcOhm: rcOhm ?? this.rcOhm,
    );
  }
}

class TransistorGateState {
  final bool outputHigh;
  final bool q1Conducting;
  final bool q2Conducting;
  final bool transistorBurst;
  final bool ledBurst;
  final double collectorCurrentMa;
  final double outputVoltage;
  final SimulationStatus status;
  final List<MeasurementReading> measurements;

  const TransistorGateState({
    required this.outputHigh,
    required this.q1Conducting,
    required this.q2Conducting,
    required this.transistorBurst,
    required this.ledBurst,
    required this.collectorCurrentMa,
    required this.outputVoltage,
    required this.status,
    required this.measurements,
  });

  bool get anyBurst => transistorBurst || ledBurst;
}

class TransistorGateSimulatorService
    extends CircuitSimulatorService<TransistorGateInput, TransistorGateState> {
  @override
  String get id => 'digital-transistor-gates';

  @override
  TransistorGateInput get defaultInput => const TransistorGateInput(
        gate: TransistorGateType.not,
        inputA: false,
        inputB: false,
        vcc: 5.0,
        rbKOhm: 10.0,
        rcOhm: 470.0,
      );

  @override
  TransistorGateState evaluate(TransistorGateInput input) {
    const vbe = 0.7;
    const vceSat = 0.2;
    const beta = 100.0;
    final isUnary = input.gate == TransistorGateType.not;
    final anyInput = input.inputA || (!isUnary && input.inputB);
    final ibUa = anyInput
        ? ((input.vcc - vbe) / (input.rbKOhm * 1000) * 1e6).clamp(0.0, 50000.0)
        : 0.0;
    final icSatMa = ((input.vcc - vceSat) / input.rcOhm) * 1000;
    final saturated = ibUa > 0 ? (ibUa * 1e-3 * beta) >= icSatMa : true;

    final q1 = input.inputA && saturated;
    final q2 = !isUnary && input.inputB && saturated;

    bool outHigh = false;
    double icMa = 0;
    double vOut = 0;
    switch (input.gate) {
      case TransistorGateType.not:
        outHigh = !q1;
        icMa = q1 ? icSatMa : ((input.vcc - 2.0) / (input.rcOhm + 330)) * 1000;
        vOut = q1 ? vceSat : input.vcc;
        break;
      case TransistorGateType.and:
        outHigh = q1 && q2;
        icMa = outHigh ? ((input.vcc - 2 * vceSat) / input.rcOhm) * 1000 : 0;
        vOut = outHigh ? (input.vcc - 2 * vceSat).clamp(0, input.vcc) : 0;
        break;
      case TransistorGateType.or:
        outHigh = q1 || q2;
        icMa = outHigh ? ((input.vcc - vceSat) / input.rcOhm) * 1000 : 0;
        vOut = outHigh ? (input.vcc - vceSat).clamp(0, input.vcc) : 0;
        break;
      case TransistorGateType.nand:
        final low = q1 && q2;
        outHigh = !low;
        icMa = low ? icSatMa : ((input.vcc - 2.0) / (input.rcOhm + 330)) * 1000;
        vOut = low ? 2 * vceSat : input.vcc;
        break;
    }

    final bjtBurst = (q1 || q2) && (icMa > 60.0 || ibUa > 8000.0);
    final ledBurst = !bjtBurst && outHigh && icMa > 35.0;

    final SimulationStatus status;
    if (bjtBurst) {
      status = SimulationStatus(
        level: StatusLevel.danger,
        label: 'COMPONENT BURST — NPN Transistor Overloaded!',
        detail:
            'Excessive current (Ic=${icMa.toStringAsFixed(1)} mA, Ib=${(ibUa / 1000).toStringAsFixed(1)} mA) burned the BJT. Increase Rc/Rb or lower VCC.',
      );
    } else if (ledBurst) {
      status = SimulationStatus(
        level: StatusLevel.danger,
        label: 'COMPONENT BURST — Output LED Destroyed!',
        detail:
            'Output current (${icMa.toStringAsFixed(1)} mA) exceeded 35 mA LED limit. Increase Rc or lower VCC.',
      );
    } else if (anyInput && !saturated) {
      status = SimulationStatus(
        level: StatusLevel.warning,
        label: 'Weak Base Drive (Not Saturated)',
        detail: 'Lower Rb toward 10 kΩ so the transistor switches cleanly.',
      );
    } else {
      status = SimulationStatus(
        level: outHigh ? StatusLevel.nominal : StatusLevel.idle,
        label: outHigh ? 'Output HIGH · LED ON' : 'Output LOW · LED OFF',
        detail: 'Q1 is ${q1 ? 'SATURATED' : 'CUTOFF'}${!isUnary ? ', Q2 is ${q2 ? 'SATURATED' : 'CUTOFF'}' : ''}.',
      );
    }

    return TransistorGateState(
      outputHigh: bjtBurst || ledBurst ? false : outHigh,
      q1Conducting: bjtBurst ? false : q1,
      q2Conducting: bjtBurst ? false : q2,
      transistorBurst: bjtBurst,
      ledBurst: ledBurst,
      collectorCurrentMa: icMa,
      outputVoltage: bjtBurst ? 0.0 : vOut,
      status: status,
      measurements: [
        MeasurementReading(label: 'Base Current', value: ibUa, unit: 'µA', precision: 0),
        MeasurementReading(
          label: 'Collector Ic',
          value: icMa,
          unit: 'mA',
          precision: 1,
          status: bjtBurst || ledBurst ? StatusLevel.danger : StatusLevel.nominal,
        ),
        MeasurementReading(label: 'Output V_out', value: bjtBurst ? 0 : vOut, unit: 'V'),
      ],
    );
  }
}

/* ============================================================================
 * 3. K-Map Simplifier (2, 3, 4 Variables, SOP & POS)
 * ========================================================================== */
class KMapSolution {
  final String expression;
  final List<String> terms;

  const KMapSolution({required this.expression, required this.terms});
}

KMapSolution solveKMap(List<int> cells, int vars, {required bool isPos}) {
  final target = isPos ? 0 : 1;
  final total = 1 << vars;
  final varNames = ['A', 'B', 'C', 'D'].sublist(0, vars);
  final targets = <int>[];
  for (int i = 0; i < total; i++) {
    if (cells[i] == target) targets.add(i);
  }
  if (targets.isEmpty) {
    return KMapSolution(expression: isPos ? '1' : '0', terms: const []);
  }
  if (targets.length == total) {
    return KMapSolution(expression: isPos ? '0' : '1', terms: const []);
  }

  final validImplicants = <(int mask, int value, Set<int> covered)>[];
  final maxMask = (1 << vars) - 1;
  for (int mask = 0; mask <= maxMask; mask++) {
    for (int val = 0; val < total; val++) {
      if ((val & mask) != 0) continue;
      final covered = <int>{};
      bool ok = true;
      for (int m = 0; m < total; m++) {
        if ((m & (~mask & maxMask)) == val) {
          if (cells[m] != target) {
            ok = false;
            break;
          }
          covered.add(m);
        }
      }
      if (ok && covered.isNotEmpty) {
        validImplicants.add((mask, val, covered));
      }
    }
  }

  final primes = validImplicants.where((cand) {
    return !validImplicants.any(
      (other) => other.$3.length > cand.$3.length && other.$3.containsAll(cand.$3),
    );
  }).toList();

  final uncovered = Set<int>.from(targets);
  final chosen = <(int, int, Set<int>)>[];
  while (uncovered.isNotEmpty) {
    primes.sort((a, b) =>
        b.$3.intersection(uncovered).length.compareTo(a.$3.intersection(uncovered).length));
    final best = primes.first;
    if (best.$3.intersection(uncovered).isEmpty) break;
    chosen.add(best);
    uncovered.removeAll(best.$3);
  }

  final terms = chosen.map((imp) {
    final lits = <String>[];
    for (int bit = 0; bit < vars; bit++) {
      final pos = vars - 1 - bit;
      if (((imp.$1 >> pos) & 1) == 1) continue;
      final isOne = ((imp.$2 >> pos) & 1) == 1;
      if (!isPos) {
        lits.add(isOne ? varNames[bit] : "${varNames[bit]}'");
      } else {
        lits.add(isOne ? "${varNames[bit]}'" : varNames[bit]);
      }
    }
    return isPos ? '(${lits.join(' + ')})' : lits.join('');
  }).toList();

  return KMapSolution(
    expression: isPos ? terms.join(' · ') : terms.join(' + '),
    terms: terms,
  );
}
