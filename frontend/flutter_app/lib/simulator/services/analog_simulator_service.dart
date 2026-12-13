import 'dart:math' as math;
import '../models/simulation_models.dart';

/* ============================================================================
 * 1. LED & Resistor Configurations Simulator (with Tinkercad LED Burst > 35mA)
 * ========================================================================== */
enum LedConfigMode {
  ledsSeries,
  ledsParallel,
  resistorsSeries,
  resistorsParallel,
  batteriesSeries,
  batteriesParallel,
}

class LedConfigInput {
  final LedConfigMode mode;
  final double supplyVoltage;
  final double r1;
  final double r2;
  final double ledVf;
  final bool switchClosed;

  const LedConfigInput({
    required this.mode,
    required this.supplyVoltage,
    required this.r1,
    required this.r2,
    required this.ledVf,
    required this.switchClosed,
  });

  LedConfigInput copyWith({
    LedConfigMode? mode,
    double? supplyVoltage,
    double? r1,
    double? r2,
    double? ledVf,
    bool? switchClosed,
  }) {
    return LedConfigInput(
      mode: mode ?? this.mode,
      supplyVoltage: supplyVoltage ?? this.supplyVoltage,
      r1: r1 ?? this.r1,
      r2: r2 ?? this.r2,
      ledVf: ledVf ?? this.ledVf,
      switchClosed: switchClosed ?? this.switchClosed,
    );
  }
}

class LedConfigState {
  final double effectiveSupplyV;
  final double equivalentResistanceOhm;
  final double totalCurrentMa;
  final double branch1CurrentMa;
  final double branch2CurrentMa;
  final double led1DropV;
  final double led2DropV;
  final bool led1On;
  final bool led2On;
  final bool led1Burst;
  final bool led2Burst;
  final double led1Brightness;
  final double led2Brightness;
  final int recommendedResistorOhm;
  final SimulationStatus status;
  final List<MeasurementReading> measurements;

  const LedConfigState({
    required this.effectiveSupplyV,
    required this.equivalentResistanceOhm,
    required this.totalCurrentMa,
    required this.branch1CurrentMa,
    required this.branch2CurrentMa,
    required this.led1DropV,
    required this.led2DropV,
    required this.led1On,
    required this.led2On,
    required this.led1Burst,
    required this.led2Burst,
    required this.led1Brightness,
    required this.led2Brightness,
    required this.recommendedResistorOhm,
    required this.status,
    required this.measurements,
  });

  bool get anyBurst => led1Burst || led2Burst;
}

class LedConfigSimulatorService
    extends CircuitSimulatorService<LedConfigInput, LedConfigState> {
  @override
  String get id => 'analog-led-resistor-config';

  @override
  LedConfigInput get defaultInput => const LedConfigInput(
        mode: LedConfigMode.ledsSeries,
        supplyVoltage: 9.0,
        r1: 330,
        r2: 330,
        ledVf: 2.0,
        switchClosed: true,
      );

  @override
  LedConfigState evaluate(LedConfigInput input) {
    final safeR1 = math.max(10.0, input.r1);
    final safeR2 = math.max(10.0, input.r2);

    double effV = input.supplyVoltage;
    double eqR = safeR1;
    double totalMa = 0;
    double b1Ma = 0;
    double b2Ma = 0;
    double vLed1 = 0;
    double vLed2 = 0;
    bool on1 = false;
    bool on2 = false;

    if (input.mode == LedConfigMode.batteriesSeries) {
      effV = input.supplyVoltage * 2;
    }

    if (input.mode == LedConfigMode.resistorsSeries) {
      eqR = safeR1 + safeR2;
    } else if (input.mode == LedConfigMode.resistorsParallel) {
      eqR = (safeR1 * safeR2) / (safeR1 + safeR2);
    }

    if (input.switchClosed) {
      if (input.mode == LedConfigMode.ledsSeries) {
        final totalVf = input.ledVf * 2;
        if (effV > totalVf) {
          totalMa = ((effV - totalVf) / safeR1) * 1000;
          b1Ma = totalMa;
          b2Ma = totalMa;
          vLed1 = input.ledVf;
          vLed2 = input.ledVf;
          on1 = totalMa >= 0.5;
          on2 = totalMa >= 0.5;
        } else {
          vLed1 = effV / 2;
          vLed2 = effV / 2;
        }
      } else if (input.mode == LedConfigMode.ledsParallel) {
        if (effV > input.ledVf) {
          b1Ma = ((effV - input.ledVf) / safeR1) * 1000;
          b2Ma = ((effV - input.ledVf) / safeR2) * 1000;
          totalMa = b1Ma + b2Ma;
          vLed1 = input.ledVf;
          vLed2 = input.ledVf;
          on1 = b1Ma >= 0.5;
          on2 = b2Ma >= 0.5;
          eqR = (safeR1 * safeR2) / (safeR1 + safeR2);
        } else {
          vLed1 = effV;
          vLed2 = effV;
        }
      } else {
        if (effV > input.ledVf) {
          totalMa = ((effV - input.ledVf) / eqR) * 1000;
          b1Ma = totalMa;
          b2Ma = totalMa;
          vLed1 = input.ledVf;
          on1 = totalMa >= 0.5;
        } else {
          vLed1 = effV;
        }
      }
    }

    final burst1 = input.switchClosed && b1Ma > 35.0;
    final burst2 = input.switchClosed &&
        (input.mode == LedConfigMode.ledsSeries ||
            input.mode == LedConfigMode.ledsParallel) &&
        b2Ma > 35.0;
    final anyBurst = burst1 || burst2;
    final maxLedMa = input.mode == LedConfigMode.ledsParallel
        ? math.max(b1Ma, b2Ma)
        : totalMa;

    final effOn1 = on1 && !burst1;
    final effOn2 = on2 && !burst2;
    final neededVf =
        input.mode == LedConfigMode.ledsSeries ? input.ledVf * 2 : input.ledVf;
    final recR =
        math.max(47, ((math.max(0.0, effV - neededVf) / 0.015)).round());

    late SimulationStatus status;
    if (!input.switchClosed) {
      status = const SimulationStatus(
        level: StatusLevel.idle,
        label: 'Circuit Open',
        detail: 'Switch is open — zero current flows through the loop.',
      );
    } else if (anyBurst) {
      status = SimulationStatus(
        level: StatusLevel.danger,
        label: 'COMPONENT BURST — LED Destroyed!',
        detail:
            'Current surged to ${maxLedMa.toStringAsFixed(1)} mA (absolute max 35 mA). Increase resistance to at least $recR Ω or reduce Vs, then replace the LED.',
      );
    } else if (maxLedMa > 25) {
      status = SimulationStatus(
        level: StatusLevel.warning,
        label: 'Overcurrent Warning — Near LED Burst Limit',
        detail:
            'LED current is ${maxLedMa.toStringAsFixed(1)} mA (safe max 20 mA, bursts above 35 mA). Recommended resistor: $recR Ω.',
      );
    } else if (!effOn1 && !effOn2) {
      status = SimulationStatus(
        level: StatusLevel.warning,
        label: 'Below Forward Voltage Threshold',
        detail:
            'Effective supply (${effV.toStringAsFixed(1)} V) is below required ${neededVf.toStringAsFixed(1)} V.',
      );
    } else {
      status = SimulationStatus(
        level: StatusLevel.nominal,
        label: 'Operating Safely',
        detail:
            'Total loop current is ${totalMa.toStringAsFixed(1)} mA with effective supply ${effV.toStringAsFixed(1)} V.',
      );
    }

    return LedConfigState(
      effectiveSupplyV: effV,
      equivalentResistanceOhm: eqR,
      totalCurrentMa: totalMa,
      branch1CurrentMa: b1Ma,
      branch2CurrentMa: b2Ma,
      led1DropV: vLed1,
      led2DropV: vLed2,
      led1On: effOn1,
      led2On: effOn2,
      led1Burst: burst1,
      led2Burst: burst2,
      led1Brightness: effOn1 ? (b1Ma / 20.0).clamp(0.15, 1.0) : 0.0,
      led2Brightness: effOn2 ? (b2Ma / 20.0).clamp(0.15, 1.0) : 0.0,
      recommendedResistorOhm: recR,
      status: status,
      measurements: [
        MeasurementReading(
          label: 'Effective Supply',
          value: effV,
          unit: 'V',
          precision: 1,
        ),
        MeasurementReading(
          label: anyBurst ? 'Surge Current' : 'Loop Current',
          value: totalMa,
          unit: 'mA',
          precision: 1,
          status: anyBurst
              ? StatusLevel.danger
              : maxLedMa > 25
                  ? StatusLevel.warning
                  : StatusLevel.nominal,
        ),
        MeasurementReading(
          label: 'Equivalent R',
          value: eqR,
          unit: 'Ω',
          precision: 0,
        ),
        MeasurementReading(
          label: 'Safe Resistor',
          value: recR.toDouble(),
          unit: 'Ω',
          precision: 0,
        ),
      ],
    );
  }
}

/* ============================================================================
 * 2. Wheatstone Bridge Simulator
 * ========================================================================== */
class WheatstoneInput {
  final double supplyVoltage;
  final double r1;
  final double r2;
  final double r3;
  final double r4;
  final bool switchClosed;

  const WheatstoneInput({
    required this.supplyVoltage,
    required this.r1,
    required this.r2,
    required this.r3,
    required this.r4,
    required this.switchClosed,
  });

  WheatstoneInput copyWith({
    double? supplyVoltage,
    double? r1,
    double? r2,
    double? r3,
    double? r4,
    bool? switchClosed,
  }) {
    return WheatstoneInput(
      supplyVoltage: supplyVoltage ?? this.supplyVoltage,
      r1: r1 ?? this.r1,
      r2: r2 ?? this.r2,
      r3: r3 ?? this.r3,
      r4: r4 ?? this.r4,
      switchClosed: switchClosed ?? this.switchClosed,
    );
  }
}

class WheatstoneState {
  final double nodeAVoltage;
  final double nodeBVoltage;
  final double bridgeDiffV;
  final bool ledAtoBOn;
  final bool ledBtoAOn;
  final double ledThresholdV;
  final bool isBalanced;
  final bool isBelowLedThreshold;
  final double voltageShortfallV;
  final String? pendingLedDirection;
  final double expectedR4ForBalance;
  final SimulationStatus status;
  final List<MeasurementReading> measurements;

  const WheatstoneState({
    required this.nodeAVoltage,
    required this.nodeBVoltage,
    required this.bridgeDiffV,
    required this.ledAtoBOn,
    required this.ledBtoAOn,
    required this.ledThresholdV,
    required this.isBalanced,
    required this.isBelowLedThreshold,
    required this.voltageShortfallV,
    required this.pendingLedDirection,
    required this.expectedR4ForBalance,
    required this.status,
    required this.measurements,
  });
}

class WheatstoneSimulatorService
    extends CircuitSimulatorService<WheatstoneInput, WheatstoneState> {
  @override
  String get id => 'analog-wheatstone-bridge';

  @override
  WheatstoneInput get defaultInput => const WheatstoneInput(
        supplyVoltage: 9.0,
        r1: 1000,
        r2: 1000,
        r3: 1000,
        r4: 1000,
        switchClosed: true,
      );

  @override
  WheatstoneState evaluate(WheatstoneInput input) {
    const ledThresholdV = 1.6;
    final va =
        input.switchClosed ? input.supplyVoltage * (input.r2 / (input.r1 + input.r2)) : 0.0;
    final vb =
        input.switchClosed ? input.supplyVoltage * (input.r4 / (input.r3 + input.r4)) : 0.0;
    final diff = va - vb;
    final absDiff = diff.abs();
    final balanced = input.switchClosed && absDiff < 0.08;
    final ledAB = input.switchClosed && diff > ledThresholdV;
    final ledBA = input.switchClosed && diff < -ledThresholdV;
    final belowThreshold = input.switchClosed && !balanced && !ledAB && !ledBA;
    final shortfall = belowThreshold ? math.max(0.0, ledThresholdV - absDiff) : 0.0;
    final pendingDir = (!input.switchClosed || balanced)
        ? null
        : (diff > 0 ? 'A_TO_B' : 'B_TO_A');
    final expectedR4 = (input.r2 * input.r3) / input.r1;

    final SimulationStatus status;
    if (!input.switchClosed) {
      status = const SimulationStatus(
        level: StatusLevel.idle,
        label: 'Bridge Unpowered',
        detail: 'Close the switch to energize both voltage dividers.',
      );
    } else if (balanced) {
      status = SimulationStatus(
        level: StatusLevel.nominal,
        label: 'Bridge Balanced (Null Condition)',
        detail:
            'V_A = V_B = ${va.toStringAsFixed(2)} V — zero potential difference across the detector branch.',
      );
    } else if (ledAB) {
      status = SimulationStatus(
        level: StatusLevel.warning,
        label: 'Unbalanced: Node A Higher (LED A → B ON)',
        detail:
            'V_A − V_B = +${diff.toStringAsFixed(2)} V. Current flows left-to-right through the forward-biased LED.',
      );
    } else if (ledBA) {
      status = SimulationStatus(
        level: StatusLevel.warning,
        label: 'Unbalanced: Node B Higher (LED B → A ON)',
        detail:
            'V_B − V_A = +${absDiff.toStringAsFixed(2)} V. Current reverses right-to-left through the opposite LED.',
      );
    } else {
      final targetLed = pendingDir == 'A_TO_B' ? 'LED A→B' : 'LED B→A';
      status = SimulationStatus(
        level: StatusLevel.warning,
        label: 'Unbalanced, but Both LEDs Remain OFF (Below LED Vf)',
        detail:
            'Even though the bridge is unbalanced (|V_AB| = ${absDiff.toStringAsFixed(2)} V), the voltage difference is below the ${ledThresholdV.toStringAsFixed(2)} V LED forward threshold (Vf). Increase imbalance by +${shortfall.toStringAsFixed(2)} V to light $targetLed.',
      );
    }

    return WheatstoneState(
      nodeAVoltage: va,
      nodeBVoltage: vb,
      bridgeDiffV: diff,
      ledAtoBOn: ledAB,
      ledBtoAOn: ledBA,
      ledThresholdV: ledThresholdV,
      isBalanced: balanced,
      isBelowLedThreshold: belowThreshold,
      voltageShortfallV: shortfall,
      pendingLedDirection: pendingDir,
      expectedR4ForBalance: expectedR4,
      status: status,
      measurements: [
        MeasurementReading(label: 'Node A (V_A)', value: va, unit: 'V'),
        MeasurementReading(label: 'Node B (V_B)', value: vb, unit: 'V'),
        MeasurementReading(
          label: 'V_A − V_B',
          value: diff,
          unit: 'V',
          status: balanced ? StatusLevel.nominal : StatusLevel.warning,
        ),
        MeasurementReading(
          label: 'Null R4 Target',
          value: expectedR4,
          unit: 'Ω',
          precision: 0,
        ),
      ],
    );
  }
}

/* ============================================================================
 * 3. Clipper & Clamper Simulator
 * ========================================================================== */
enum ClipperMode {
  seriesClipper,
  shuntClipper,
  biasedClipper,
  seriesClamper,
  shuntClamper,
  biasedClamper,
}

class ClipperInput {
  final ClipperMode mode;
  final double peakInputV;
  final double biasVoltage;

  const ClipperInput({
    required this.mode,
    required this.peakInputV,
    required this.biasVoltage,
  });

  ClipperInput copyWith({
    ClipperMode? mode,
    double? peakInputV,
    double? biasVoltage,
  }) {
    return ClipperInput(
      mode: mode ?? this.mode,
      peakInputV: peakInputV ?? this.peakInputV,
      biasVoltage: biasVoltage ?? this.biasVoltage,
    );
  }
}

class ClipperState {
  final List<WaveformPoint> waveforms;
  final double vOutMax;
  final double vOutMin;
  final double dcShiftV;
  final SimulationStatus status;
  final List<MeasurementReading> measurements;

  const ClipperState({
    required this.waveforms,
    required this.vOutMax,
    required this.vOutMin,
    required this.dcShiftV,
    required this.status,
    required this.measurements,
  });
}

class ClipperSimulatorService
    extends CircuitSimulatorService<ClipperInput, ClipperState> {
  @override
  String get id => 'analog-clipper-clamper';

  @override
  ClipperInput get defaultInput => const ClipperInput(
        mode: ClipperMode.seriesClipper,
        peakInputV: 8.0,
        biasVoltage: 2.5,
      );

  @override
  ClipperState evaluate(ClipperInput input) {
    const vd = 0.7;
    const samples = 96;
    final pts = <WaveformPoint>[];
    double vMax = double.negativeInfinity;
    double vMin = double.infinity;
    double sum = 0;

    for (int i = 0; i <= samples; i++) {
      final t = i / samples;
      final vin = input.peakInputV * math.sin(2 * math.pi * 2 * t);
      double vout;
      switch (input.mode) {
        case ClipperMode.seriesClipper:
          vout = vin > vd ? vin - vd : 0;
          break;
        case ClipperMode.shuntClipper:
          vout = vin > vd ? vd : vin;
          break;
        case ClipperMode.biasedClipper:
          final lvl = input.biasVoltage + vd;
          vout = vin > lvl ? lvl : vin;
          break;
        case ClipperMode.seriesClamper:
          vout = vin + (input.peakInputV - vd);
          break;
        case ClipperMode.shuntClamper:
          vout = vin - (input.peakInputV - vd);
          break;
        case ClipperMode.biasedClamper:
          vout = vin + (input.peakInputV - vd + input.biasVoltage);
          break;
      }
      if (vout > vMax) vMax = vout;
      if (vout < vMin) vMin = vout;
      sum += vout;
      pts.add(WaveformPoint(t: t, input: vin, output: vout));
    }

    final dcShift = sum / (samples + 1);
    final isClamper = input.mode == ClipperMode.seriesClamper ||
        input.mode == ClipperMode.shuntClamper ||
        input.mode == ClipperMode.biasedClamper;

    return ClipperState(
      waveforms: pts,
      vOutMax: vMax,
      vOutMin: vMin,
      dcShiftV: dcShift,
      status: SimulationStatus(
        level: StatusLevel.nominal,
        label: isClamper ? 'DC Level Shift Active' : 'Waveform Clipping Active',
        detail: isClamper
            ? 'Peak-to-peak swing (${(vMax - vMin).toStringAsFixed(1)} Vpp) is preserved with DC shift ${dcShift.toStringAsFixed(2)} V.'
            : 'Output peaks are bounded between ${vMin.toStringAsFixed(2)} V and ${vMax.toStringAsFixed(2)} V.',
      ),
      measurements: [
        MeasurementReading(label: 'AC Input (±Vp)', value: input.peakInputV, unit: 'V', precision: 1),
        MeasurementReading(label: 'Output Max', value: vMax, unit: 'V'),
        MeasurementReading(label: 'Output Min', value: vMin, unit: 'V'),
        MeasurementReading(label: 'Avg DC Level', value: dcShift, unit: 'V'),
      ],
    );
  }
}

/* ============================================================================
 * 4. Voltage Multiplier (Doubler & Tripler)
 * ========================================================================== */
class MultiplierInput {
  final bool isTripler;
  final double acPeakV;
  final double capacitanceUf;
  final double loadKOhm;

  const MultiplierInput({
    required this.isTripler,
    required this.acPeakV,
    required this.capacitanceUf,
    required this.loadKOhm,
  });

  MultiplierInput copyWith({
    bool? isTripler,
    double? acPeakV,
    double? capacitanceUf,
    double? loadKOhm,
  }) {
    return MultiplierInput(
      isTripler: isTripler ?? this.isTripler,
      acPeakV: acPeakV ?? this.acPeakV,
      capacitanceUf: capacitanceUf ?? this.capacitanceUf,
      loadKOhm: loadKOhm ?? this.loadKOhm,
    );
  }
}

class MultiplierState {
  final double outputDcV;
  final double rippleVpp;
  final List<WaveformPoint> waveforms;
  final SimulationStatus status;
  final List<MeasurementReading> measurements;

  const MultiplierState({
    required this.outputDcV,
    required this.rippleVpp,
    required this.waveforms,
    required this.status,
    required this.measurements,
  });
}

class MultiplierSimulatorService
    extends CircuitSimulatorService<MultiplierInput, MultiplierState> {
  @override
  String get id => 'analog-voltage-multiplier';

  @override
  MultiplierInput get defaultInput => const MultiplierInput(
        isTripler: false,
        acPeakV: 10,
        capacitanceUf: 100,
        loadKOhm: 5,
      );

  @override
  MultiplierState evaluate(MultiplierInput input) {
    final stages = input.isTripler ? 3 : 2;
    final idealOut = math.max(0.0, stages * input.acPeakV - stages * 0.7);
    final loadA = idealOut / (input.loadKOhm * 1000);
    final ripple = (loadA / (50.0 * (input.capacitanceUf * 1e-6)))
        .clamp(0.0, idealOut * 0.35);
    final dcOut = math.max(0.0, idealOut - ripple * 0.5);

    final pts = <WaveformPoint>[];
    for (int i = 0; i <= 96; i++) {
      final t = i / 96;
      final vin = input.acPeakV * math.sin(2 * math.pi * 2 * t);
      final saw = 1 - ((t * 2) % 1.0);
      final vout = math.max(0.0, idealOut - ripple * (1 - saw));
      pts.add(WaveformPoint(t: t, input: vin, output: vout));
    }

    return MultiplierState(
      outputDcV: dcOut,
      rippleVpp: ripple,
      waveforms: pts,
      status: SimulationStatus(
        level: ripple > 2.5 ? StatusLevel.warning : StatusLevel.nominal,
        label: '${stages}× Voltage ${input.isTripler ? 'Tripler' : 'Doubler'} Active',
        detail:
            'Output DC is ${dcOut.toStringAsFixed(1)} V from ${input.acPeakV.toStringAsFixed(0)} Vp AC with ${ripple.toStringAsFixed(2)} Vpp ripple.',
      ),
      measurements: [
        MeasurementReading(label: 'AC Peak', value: input.acPeakV, unit: 'V', precision: 1),
        MeasurementReading(label: 'Multiplied DC', value: dcOut, unit: 'V'),
        MeasurementReading(
          label: 'Ripple Vpp',
          value: ripple,
          unit: 'V',
          status: ripple > 2.5 ? StatusLevel.warning : StatusLevel.nominal,
        ),
        MeasurementReading(label: 'Load Current', value: loadA * 1000, unit: 'mA'),
      ],
    );
  }
}

/* ============================================================================
 * 5. Zener Diode Regulator Simulator (with Tinkercad Burst > 600 mW)
 * ========================================================================== */
class ZenerInput {
  final double inputVoltage;
  final double zenerVoltage;
  final double seriesResistor;
  final double loadResistor;

  const ZenerInput({
    required this.inputVoltage,
    required this.zenerVoltage,
    required this.seriesResistor,
    required this.loadResistor,
  });

  ZenerInput copyWith({
    double? inputVoltage,
    double? zenerVoltage,
    double? seriesResistor,
    double? loadResistor,
  }) {
    return ZenerInput(
      inputVoltage: inputVoltage ?? this.inputVoltage,
      zenerVoltage: zenerVoltage ?? this.zenerVoltage,
      seriesResistor: seriesResistor ?? this.seriesResistor,
      loadResistor: loadResistor ?? this.loadResistor,
    );
  }
}

class ZenerState {
  final double outputVoltage;
  final double zenerCurrentMa;
  final double zenerPowerMw;
  final bool isRegulating;
  final bool zenerBurst;
  final SimulationStatus status;
  final List<MeasurementReading> measurements;

  const ZenerState({
    required this.outputVoltage,
    required this.zenerCurrentMa,
    required this.zenerPowerMw,
    required this.isRegulating,
    required this.zenerBurst,
    required this.status,
    required this.measurements,
  });
}

class ZenerSimulatorService
    extends CircuitSimulatorService<ZenerInput, ZenerState> {
  @override
  String get id => 'analog-zener-regulator';

  @override
  ZenerInput get defaultInput => const ZenerInput(
        inputVoltage: 12,
        zenerVoltage: 5.1,
        seriesResistor: 220,
        loadResistor: 470,
      );

  @override
  ZenerState evaluate(ZenerInput input) {
    final vUnloaded = input.inputVoltage *
        (input.loadResistor / (input.seriesResistor + input.loadResistor));
    final regulating = vUnloaded >= input.zenerVoltage;
    final rawOut = regulating ? input.zenerVoltage : vUnloaded;
    final iTotalMa = ((input.inputVoltage - rawOut) / input.seriesResistor) * 1000;
    final iLoadMa = (rawOut / input.loadResistor) * 1000;
    final izMa = regulating ? math.max(0.0, iTotalMa - iLoadMa) : 0.0;
    final pzMw = rawOut * izMa;
    final burst = pzMw > 600.0;
    final vOut = burst ? 0.0 : rawOut;

    final SimulationStatus status;
    if (burst) {
      status = SimulationStatus(
        level: StatusLevel.danger,
        label: 'COMPONENT BURST — Zener Diode Burned Out!',
        detail:
            'Zener power reached ${pzMw.toStringAsFixed(0)} mW (max 500–600 mW). Increase Rs or reduce Vin, then replace the Zener.',
      );
    } else if (!regulating) {
      status = SimulationStatus(
        level: StatusLevel.warning,
        label: 'Out of Regulation',
        detail:
            'Node voltage (${vOut.toStringAsFixed(2)} V) is below Vz = ${input.zenerVoltage} V.',
      );
    } else if (pzMw > 420) {
      status = SimulationStatus(
        level: StatusLevel.warning,
        label: 'High Zener Dissipation (${pzMw.toStringAsFixed(0)} mW)',
        detail: 'Approaching 500 mW thermal limit. Increase Rs to protect the diode.',
      );
    } else {
      status = SimulationStatus(
        level: StatusLevel.nominal,
        label: 'Regulating at ${vOut.toStringAsFixed(2)} V',
        detail:
            'Zener absorbs ${izMa.toStringAsFixed(1)} mA (${pzMw.toStringAsFixed(0)} mW) while holding load voltage steady.',
      );
    }

    return ZenerState(
      outputVoltage: vOut,
      zenerCurrentMa: izMa,
      zenerPowerMw: pzMw,
      isRegulating: regulating && !burst,
      zenerBurst: burst,
      status: status,
      measurements: [
        MeasurementReading(
          label: 'Output V_out',
          value: vOut,
          unit: 'V',
          status: burst ? StatusLevel.danger : StatusLevel.nominal,
        ),
        MeasurementReading(label: 'Zener Iz', value: izMa, unit: 'mA', precision: 1),
        MeasurementReading(
          label: 'Zener Power',
          value: pzMw,
          unit: 'mW',
          precision: 0,
          status: burst
              ? StatusLevel.danger
              : pzMw > 420
                  ? StatusLevel.warning
                  : StatusLevel.nominal,
        ),
        MeasurementReading(label: 'Load Current', value: burst ? 0 : iLoadMa, unit: 'mA', precision: 1),
      ],
    );
  }
}

/* ============================================================================
 * 6. AC-to-DC Power Supply Simulator (230V AC -> 5V/9V/12V with LM78xx IC Burst)
 * ========================================================================== */
enum RegulatorIcType { lm7805, lm7809, lm7812 }

enum PowerSupplyProbe { transformer, rectifier, filter, regulator }

class PowerSupplyInput {
  final double mainsRmsV;
  final double transformerSecV;
  final double filterCapacitorUf;
  final RegulatorIcType regulatorIc;
  final double loadResistorOhm;
  final PowerSupplyProbe probeStage;

  const PowerSupplyInput({
    required this.mainsRmsV,
    required this.transformerSecV,
    required this.filterCapacitorUf,
    required this.regulatorIc,
    required this.loadResistorOhm,
    required this.probeStage,
  });

  PowerSupplyInput copyWith({
    double? mainsRmsV,
    double? transformerSecV,
    double? filterCapacitorUf,
    RegulatorIcType? regulatorIc,
    double? loadResistorOhm,
    PowerSupplyProbe? probeStage,
  }) {
    return PowerSupplyInput(
      mainsRmsV: mainsRmsV ?? this.mainsRmsV,
      transformerSecV: transformerSecV ?? this.transformerSecV,
      filterCapacitorUf: filterCapacitorUf ?? this.filterCapacitorUf,
      regulatorIc: regulatorIc ?? this.regulatorIc,
      loadResistorOhm: loadResistorOhm ?? this.loadResistorOhm,
      probeStage: probeStage ?? this.probeStage,
    );
  }

  String get icName => switch (regulatorIc) {
        RegulatorIcType.lm7805 => 'LM7805',
        RegulatorIcType.lm7809 => 'LM7809',
        RegulatorIcType.lm7812 => 'LM7812',
      };

  double get targetV => switch (regulatorIc) {
        RegulatorIcType.lm7805 => 5.0,
        RegulatorIcType.lm7809 => 9.0,
        RegulatorIcType.lm7812 => 12.0,
      };
}

class PowerSupplyState {
  final double secondaryRmsV;
  final double rectifiedPeakV;
  final double filteredAvgV;
  final double regulatedOutV;
  final double rippleVpp;
  final double regulatorPowerW;
  final bool isRegulating;
  final bool icBurst;
  final bool ledOn;
  final List<WaveformPoint> waveforms;
  final SimulationStatus status;
  final List<MeasurementReading> measurements;

  const PowerSupplyState({
    required this.secondaryRmsV,
    required this.rectifiedPeakV,
    required this.filteredAvgV,
    required this.regulatedOutV,
    required this.rippleVpp,
    required this.regulatorPowerW,
    required this.isRegulating,
    required this.icBurst,
    required this.ledOn,
    required this.waveforms,
    required this.status,
    required this.measurements,
  });
}

class PowerSupplySimulatorService
    extends CircuitSimulatorService<PowerSupplyInput, PowerSupplyState> {
  @override
  String get id => 'analog-dc-power-supply';

  @override
  PowerSupplyInput get defaultInput => const PowerSupplyInput(
        mainsRmsV: 230,
        transformerSecV: 12,
        filterCapacitorUf: 1000,
        regulatorIc: RegulatorIcType.lm7805,
        loadResistorOhm: 250,
        probeStage: PowerSupplyProbe.regulator,
      );

  @override
  PowerSupplyState evaluate(PowerSupplyInput input) {
    final targetV = input.targetV;
    final secRms = input.transformerSecV * (input.mainsRmsV / 230.0);
    final secPeak = secRms * math.sqrt2;
    final rectPeak = math.max(0.0, secPeak - 1.4);
    final estLoadA = targetV / input.loadResistorOhm;
    final ripple = (estLoadA / (100.0 * (input.filterCapacitorUf * 1e-6)))
        .clamp(0.0, rectPeak * 0.6);
    final minFiltered = math.max(0.0, rectPeak - ripple);
    final avgFiltered = math.max(0.0, rectPeak - ripple * 0.5);
    final rawRegulating = minFiltered >= targetV + 2.0;
    final rawRegOut = rawRegulating ? targetV : math.max(0.0, minFiltered - 1.8);
    final loadA = rawRegOut / input.loadResistorOhm;
    final regPowerW = math.max(0.0, (avgFiltered - rawRegOut) * loadA);
    final icBurst = rectPeak > 26.0 || regPowerW > 1.8;

    final regOut = icBurst ? 0.0 : rawRegOut;
    final ledOn = !icBurst && regOut >= 2.2;

    final pts = <WaveformPoint>[];
    for (int i = 0; i <= 96; i++) {
      final t = i / 96;
      final acSec = secPeak * math.sin(2 * math.pi * 2 * t);
      final fullWave = math.max(0.0, acSec.abs() - 1.4);
      final saw = 1 - ((t * 4) % 1.0);
      final filtered = math.max(fullWave, rectPeak - ripple * (1 - saw));
      final regulated = icBurst
          ? 0.0
          : rawRegulating
              ? targetV
              : math.max(0.0, filtered - 1.8);

      final probed = switch (input.probeStage) {
        PowerSupplyProbe.transformer => acSec,
        PowerSupplyProbe.rectifier => fullWave,
        PowerSupplyProbe.filter => filtered,
        PowerSupplyProbe.regulator => regulated,
      };
      pts.add(WaveformPoint(t: t, input: acSec, output: probed, secondary: regulated));
    }

    final SimulationStatus status;
    if (icBurst) {
      status = SimulationStatus(
        level: StatusLevel.danger,
        label: 'IC BURST — ${input.icName} Regulator Destroyed!',
        detail: rectPeak > 26.0
            ? 'Rectified bus (${rectPeak.toStringAsFixed(1)} V) exceeded safe input headroom (26 V). Lower transformer secondary voltage and replace IC.'
            : 'Thermal dissipation (${regPowerW.toStringAsFixed(2)} W) exceeded 1.8 W package limit. Increase load R or lower secondary voltage.',
      );
    } else if (!rawRegulating) {
      status = SimulationStatus(
        level: StatusLevel.warning,
        label: 'Regulator Dropout — Insufficient Headroom',
        detail:
            'Filtered minimum (${minFiltered.toStringAsFixed(1)} V) dropped below ${(targetV + 2).toStringAsFixed(1)} V.',
      );
    } else {
      status = SimulationStatus(
        level: StatusLevel.nominal,
        label: 'Clean ${targetV.toStringAsFixed(1)} V DC Regulated Output',
        detail:
            '230V AC → ${secRms.toStringAsFixed(1)}V AC → ${avgFiltered.toStringAsFixed(1)}V DC → ${regOut.toStringAsFixed(2)}V regulated.',
      );
    }

    return PowerSupplyState(
      secondaryRmsV: secRms,
      rectifiedPeakV: rectPeak,
      filteredAvgV: avgFiltered,
      regulatedOutV: regOut,
      rippleVpp: ripple,
      regulatorPowerW: regPowerW,
      isRegulating: rawRegulating && !icBurst,
      icBurst: icBurst,
      ledOn: ledOn,
      waveforms: pts,
      status: status,
      measurements: [
        MeasurementReading(
          label: 'Filtered Bus',
          value: avgFiltered,
          unit: 'V',
          status: rectPeak > 26.0 ? StatusLevel.danger : StatusLevel.nominal,
        ),
        MeasurementReading(
          label: '${input.icName} Out',
          value: regOut,
          unit: 'V',
          status: icBurst ? StatusLevel.danger : StatusLevel.nominal,
        ),
        MeasurementReading(
          label: 'IC Heat Loss',
          value: regPowerW,
          unit: 'W',
          status: icBurst ? StatusLevel.danger : StatusLevel.nominal,
        ),
        MeasurementReading(label: 'Filter Ripple', value: ripple, unit: 'V'),
      ],
    );
  }
}
