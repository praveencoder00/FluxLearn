enum CurrentFlowMode { both, electrons, conventional }

enum StatusLevel { nominal, warning, danger, idle }

class SimulationStatus {
  final StatusLevel level;
  final String label;
  final String detail;

  const SimulationStatus({
    required this.level,
    required this.label,
    required this.detail,
  });
}

class MeasurementReading {
  final String label;
  final double value;
  final String unit;
  final int precision;
  final StatusLevel status;

  const MeasurementReading({
    required this.label,
    required this.value,
    required this.unit,
    this.precision = 2,
    this.status = StatusLevel.nominal,
  });

  String get formatted => '${value.toStringAsFixed(precision)} $unit';
}

class WaveformPoint {
  final double t;
  final double input;
  final double output;
  final double? secondary;

  const WaveformPoint({
    required this.t,
    required this.input,
    required this.output,
    this.secondary,
  });
}

/// Clean decoupled interface so real numerical / SPICE engines can be plugged in later.
abstract class CircuitSimulatorService<TInput, TState> {
  String get id;
  TInput get defaultInput;
  TState evaluate(TInput input);
}
