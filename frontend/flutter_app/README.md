# CircuitLab — Flutter Web Application

Interactive Electronics Learning & Simulation Platform built with **Flutter**, **Dart 3**, **Material 3**, and `CustomPainter` schematics.

## Running Locally

```bash
cd flutter_app
flutter pub get
flutter run -d chrome
```

## Architecture

- `lib/core/` — Material 3 Light/Dark themes, semantic electrical colors (`+V`, `GND`, electron flow, conventional current, burst alert), circuit curriculum models, and named route table.
- `lib/data/` — Structured curriculum content for **Analog Electronics** (6 labs), **Digital Electronics** (4 labs), and **Mini Projects** (3 expandable labs), without internal syllabus level codes.
- `lib/simulator/models/` — Abstract `CircuitSimulatorService<TInput, TState>` contract and measurement/waveform data structures so a SPICE or numerical solver can replace placeholder services without touching UI widgets.
- `lib/simulator/services/` — Decoupled Analog, Digital, and Mini Project simulation services featuring **Tinkercad-style component burst protection**:
  - **LEDs**: Burst when forward current exceeds `35 mA` (fails open, stops lighting, shows starburst + smoke + recommended safe resistor).
  - **Zener Diode**: Bursts when reverse power dissipation exceeds `600 mW`.
  - **LM7805 / LM7809 / LM7812 Regulator IC**: Bursts when rectified input exceeds `26 V` or thermal dissipation exceeds `1.8 W`.
  - **74HC / TTL Logic Gate ICs**: Burst when supply `VCC > 6.5 V`.
  - **NPN Transistors (BJT)**: Burst when collector current exceeds `60 mA` or base current exceeds `8 mA`.
- `lib/simulator/widgets/` — Reusable `CustomPainter` schematics (`CircuitPainter`, `BurstEffectPainter`, `WaveformPainter`) and interactive `CircuitCanvas`.
- `lib/features/` — Homepage with live hero workbench, Category Overview pages, 4-stage Learning Page (`Understand`, `Construct`, `Simulate`, `Master`), and dedicated Analog, Digital, and Mini Project simulator panels.
