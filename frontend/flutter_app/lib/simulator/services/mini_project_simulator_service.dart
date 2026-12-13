import '../models/simulation_models.dart';

/* ============================================================================
 * 1. Water-Level Detector & Overflow Alarm
 * ========================================================================== */
class WaterLevelState {
  final double waterLevelPercent;
  final bool lowLedOn;
  final bool midLedOn;
  final bool fullLedOn;
  final bool buzzerOn;
  final SimulationStatus status;
  final List<MeasurementReading> measurements;

  const WaterLevelState({
    required this.waterLevelPercent,
    required this.lowLedOn,
    required this.midLedOn,
    required this.fullLedOn,
    required this.buzzerOn,
    required this.status,
    required this.measurements,
  });
}

class WaterLevelSimulatorService
    extends CircuitSimulatorService<double, WaterLevelState> {
  @override
  String get id => 'mini-water-level';

  @override
  double get defaultInput => 45.0;

  @override
  WaterLevelState evaluate(double level) {
    final low = level >= 25;
    final mid = level >= 60;
    final full = level >= 90;
    final activeStages = (low ? 1 : 0) + (mid ? 1 : 0) + (full ? 1 : 0);

    final status = full
        ? const SimulationStatus(
            level: StatusLevel.danger,
            label: 'Tank Full — Overflow Buzzer Active',
            detail: 'All 3 conductive probes submerged; Q3 activates red LED and alarm.',
          )
        : mid
            ? const SimulationStatus(
                level: StatusLevel.warning,
                label: 'Mid Level Reached',
                detail: 'Probes 1 & 2 submerged; Green and Amber LEDs illuminated.',
              )
            : low
                ? const SimulationStatus(
                    level: StatusLevel.nominal,
                    label: 'Low Level Detected',
                    detail: 'Water bridges bottom probe to Q1 base; Green LED ON.',
                  )
                : const SimulationStatus(
                    level: StatusLevel.idle,
                    label: 'Tank Empty',
                    detail: 'All sensing probes dry — zero base current in Q1–Q3.',
                  );

    return WaterLevelState(
      waterLevelPercent: level,
      lowLedOn: low,
      midLedOn: mid,
      fullLedOn: full,
      buzzerOn: full,
      status: status,
      measurements: [
        MeasurementReading(label: 'Water Level', value: level, unit: '%', precision: 0),
        MeasurementReading(label: 'Active Probes', value: activeStages.toDouble(), unit: '/ 3', precision: 0),
        MeasurementReading(label: 'Total Current', value: activeStages * 12.5 + (full ? 22 : 0), unit: 'mA', precision: 1),
      ],
    );
  }
}

/* ============================================================================
 * 2. Automatic Street Light (LDR Sensor)
 * ========================================================================== */
class StreetLightState {
  final double ambientLux;
  final double ldrKOhm;
  final double dividerV;
  final bool lampOn;
  final SimulationStatus status;
  final List<MeasurementReading> measurements;

  const StreetLightState({
    required this.ambientLux,
    required this.ldrKOhm,
    required this.dividerV,
    required this.lampOn,
    required this.status,
    required this.measurements,
  });
}

class StreetLightSimulatorService
    extends CircuitSimulatorService<double, StreetLightState> {
  @override
  String get id => 'mini-street-light';

  @override
  double get defaultInput => 65.0;

  @override
  StreetLightState evaluate(double lux) {
    final ldrK = (180.0 / (1.0 + (lux / 8.0) * (lux / 8.0))).clamp(1.0, 180.0);
    final vNode = 9.0 * (ldrK / (10.0 + ldrK));
    final lampOn = vNode >= 1.2;

    return StreetLightState(
      ambientLux: lux,
      ldrKOhm: ldrK,
      dividerV: vNode,
      lampOn: lampOn,
      status: SimulationStatus(
        level: lampOn ? StatusLevel.nominal : StatusLevel.idle,
        label: lampOn ? 'Night Mode — Street Lamp ON' : 'Daylight — Street Lamp OFF',
        detail:
            'LDR resistance is ${ldrK.toStringAsFixed(1)} kΩ; divider voltage is ${vNode.toStringAsFixed(2)} V.',
      ),
      measurements: [
        MeasurementReading(label: 'Ambient Light', value: lux, unit: 'lux', precision: 0),
        MeasurementReading(label: 'LDR Resistance', value: ldrK, unit: 'kΩ', precision: 1),
        MeasurementReading(label: 'Base Node V', value: vNode, unit: 'V'),
      ],
    );
  }
}

/* ============================================================================
 * 3. Temperature Threshold Monitor (NTC Thermistor)
 * ========================================================================== */
class TempMonitorState {
  final double tempC;
  final double ntcKOhm;
  final double senseV;
  final bool alarmOn;
  final SimulationStatus status;
  final List<MeasurementReading> measurements;

  const TempMonitorState({
    required this.tempC,
    required this.ntcKOhm,
    required this.senseV,
    required this.alarmOn,
    required this.status,
    required this.measurements,
  });
}

class TempMonitorSimulatorService
    extends CircuitSimulatorService<double, TempMonitorState> {
  @override
  String get id => 'mini-temp-monitor';

  @override
  double get defaultInput => 28.0;

  @override
  TempMonitorState evaluate(double tempC) {
    final ntcK = (10.0 * (1.0 / (1.0 + (tempC - 25.0) * 0.04))).clamp(1.2, 35.0);
    final vSense = 5.0 * (10.0 / (ntcK + 10.0));
    final alarmOn = tempC >= 45.0;

    return TempMonitorState(
      tempC: tempC,
      ntcKOhm: ntcK,
      senseV: vSense,
      alarmOn: alarmOn,
      status: SimulationStatus(
        level: alarmOn ? StatusLevel.danger : StatusLevel.nominal,
        label: alarmOn ? 'Over-Temperature Alert Active' : 'Normal Thermal Range',
        detail:
            'NTC dropped to ${ntcK.toStringAsFixed(1)} kΩ at ${tempC.toStringAsFixed(0)} °C (threshold 45 °C).',
      ),
      measurements: [
        MeasurementReading(label: 'Temperature', value: tempC, unit: '°C', precision: 0),
        MeasurementReading(label: 'NTC Resistance', value: ntcK, unit: 'kΩ', precision: 1),
        MeasurementReading(label: 'Sensor Output', value: vSense, unit: 'V'),
      ],
    );
  }
}
