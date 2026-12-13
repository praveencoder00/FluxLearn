import 'package:flutter/material.dart';
import '../../../core/constants/app_colors.dart';
import '../../../simulator/services/mini_project_simulator_service.dart';
import '../../../simulator/widgets/circuit_canvas.dart';

class MiniProjectSimulatorPanel extends StatefulWidget {
  final String circuitId;
  const MiniProjectSimulatorPanel({super.key, required this.circuitId});

  @override
  State<MiniProjectSimulatorPanel> createState() => _MiniProjectSimulatorPanelState();
}

class _MiniProjectSimulatorPanelState extends State<MiniProjectSimulatorPanel> {
  final _waterSim = WaterLevelSimulatorService();
  double _waterLevel = 45.0;

  final _lightSim = StreetLightSimulatorService();
  double _ambientLux = 65.0;

  final _tempSim = TempMonitorSimulatorService();
  double _tempC = 28.0;

  @override
  Widget build(BuildContext context) {
    return switch (widget.circuitId) {
      'water-level-detector' => _buildWaterLevel(),
      'automatic-street-light' => _buildStreetLight(),
      'temperature-monitor' => _buildTempMonitor(),
      _ => _buildWaterLevel(),
    };
  }

  Widget _buildWaterLevel() {
    final s = _waterSim.evaluate(_waterLevel);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        StatusBanner(status: s.status),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                  children: [
                    _IndicatorLamp('LOW (25%)', s.lowLedOn, AppColors.activeHigh),
                    _IndicatorLamp('MID (60%)', s.midLedOn, AppColors.warningAmber),
                    _IndicatorLamp('FULL (90%)', s.fullLedOn, AppColors.burstRed),
                    _IndicatorLamp('BUZZER', s.buzzerOn, AppColors.burstRed),
                  ],
                ),
                const SizedBox(height: 16),
                SliderField(
                  label: 'Tank Water Level',
                  value: _waterLevel,
                  min: 0,
                  max: 100,
                  divisions: 100,
                  unit: '%',
                  onChanged: (v) => setState(() => _waterLevel = v),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        MeasurementGrid(readings: s.measurements),
      ],
    );
  }

  Widget _buildStreetLight() {
    final s = _lightSim.evaluate(_ambientLux);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        StatusBanner(status: s.status),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              children: [
                _IndicatorLamp(
                  s.lampOn ? 'STREET LAMP ON (NIGHT)' : 'STREET LAMP OFF (DAY)',
                  s.lampOn,
                  AppColors.warningAmber,
                ),
                const SizedBox(height: 16),
                SliderField(
                  label: 'Ambient Daylight Intensity',
                  value: _ambientLux,
                  min: 0,
                  max: 100,
                  divisions: 100,
                  unit: 'lux',
                  onChanged: (v) => setState(() => _ambientLux = v),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        MeasurementGrid(readings: s.measurements),
      ],
    );
  }

  Widget _buildTempMonitor() {
    final s = _tempSim.evaluate(_tempC);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        StatusBanner(status: s.status),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              children: [
                _IndicatorLamp(
                  s.alarmOn ? 'OVER-TEMP ALERT (≥ 45 °C)' : 'NORMAL RANGE (< 45 °C)',
                  s.alarmOn,
                  AppColors.burstRed,
                ),
                const SizedBox(height: 16),
                SliderField(
                  label: 'Ambient / Surface Temperature',
                  value: _tempC,
                  min: 10,
                  max: 80,
                  divisions: 70,
                  unit: '°C',
                  onChanged: (v) => setState(() => _tempC = v),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        MeasurementGrid(readings: s.measurements),
      ],
    );
  }
}

class _IndicatorLamp extends StatelessWidget {
  final String label;
  final bool active;
  final Color color;
  const _IndicatorLamp(this.label, this.active, this.color);

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 28,
          height: 28,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: active ? color : AppColors.slate200,
            boxShadow: active
                ? [BoxShadow(color: color.withValues(alpha: 0.45), blurRadius: 12, spreadRadius: 2)]
                : null,
          ),
        ),
        const SizedBox(height: 6),
        Text(label, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700)),
      ],
    );
  }
}
