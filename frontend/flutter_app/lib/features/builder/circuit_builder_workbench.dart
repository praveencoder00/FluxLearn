import 'dart:async';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import '../../core/models/circuit_models.dart';
import 'sandbox_engine.dart';

T? _firstOrNull<T>(Iterable<T> items) => items.isEmpty ? null : items.first;

class CircuitBuilderWorkbench extends StatefulWidget {
  final CircuitCategory? category;
  final String? topicId;
  final String title;

  const CircuitBuilderWorkbench({
    super.key,
    this.category,
    this.topicId,
    this.title = 'Build Your Own Circuit',
  });

  @override
  State<CircuitBuilderWorkbench> createState() => _CircuitBuilderWorkbenchState();
}

class _CircuitBuilderWorkbenchState extends State<CircuitBuilderWorkbench> {
  final List<SandboxComponent> _components = [];
  final List<SandboxWire> _wires = [];
  final Map<String, double> _capVoltages = {};
  final Map<String, String> _latchedBursts = {};

  bool _simRunning = false;
  SandboxSimResult? _sim;
  String? _selectedCompId;
  String? _selectedWireId;
  (String compId, String pinId)? _wiringFrom;
  Offset? _pointerPos;
  Color _wireColor = kWireColors.first;
  String _search = '';
  CompCategory _filterCat = CompCategory.all;
  double _animPhase = 0;
  Timer? _tickTimer;
  String? _draggingId;
  Offset _dragOffset = Offset.zero;
  int _idSeq = 1;
  final GlobalKey _canvasKey = GlobalKey();

  List<SandboxTemplate> get _templates =>
      getSandboxTemplates(category: widget.category, topicId: widget.topicId);

  @override
  void dispose() {
    _tickTimer?.cancel();
    super.dispose();
  }

  double _snap(double v) => (v / 20.0).round() * 20.0;

  void _reSolve() {
    if (!_simRunning) {
      _sim = null;
      return;
    }
    final res = solveSandboxCircuit(
      _components,
      _wires,
      prevCaps: _capVoltages,
      latchedBursts: _latchedBursts,
    );
    _capVoltages
      ..clear()
      ..addAll(res.capVoltages);
    res.compStates.forEach((id, st) {
      if (st.burst && st.burstReason != null) {
        _latchedBursts.putIfAbsent(id, () => st.burstReason!);
      }
    });
    _sim = res;
  }

  void _toggleSimulation() {
    setState(() {
      _simRunning = !_simRunning;
      _wiringFrom = null;
      _latchedBursts.clear();
      _capVoltages.clear();
      _tickTimer?.cancel();
      if (_simRunning) {
        _reSolve();
        _tickTimer = Timer.periodic(const Duration(milliseconds: 90), (_) {
          if (!mounted || !_simRunning) return;
          setState(() {
            _animPhase = (_animPhase + 0.14) % 1.0;
            _reSolve();
          });
        });
      } else {
        _sim = null;
      }
    });
  }

  void _addComponent(SandboxCompType type, [Offset? pos]) {
    final meta = kCatalogByType[type]!;
    final count = _components.where((c) => c.type == type).length + 1;
    final comp = SandboxComponent(
      id: 'c_${_idSeq++}',
      type: type,
      label: '${meta.prefix}$count',
      x: _snap((pos?.dx ?? (200.0 + (_components.length % 6) * 36.0)).clamp(50.0, 680.0).toDouble()),
      y: _snap((pos?.dy ?? (150.0 + (_components.length % 4) * 32.0)).clamp(50.0, 410.0).toDouble()),
      props: meta.defaults,
    );
    setState(() {
      _components.add(comp);
      _selectedCompId = comp.id;
      _selectedWireId = null;
      _reSolve();
    });
  }

  void _startSimLoop() {
    _tickTimer?.cancel();
    _simRunning = true;
    _reSolve();
    _tickTimer = Timer.periodic(const Duration(milliseconds: 90), (_) {
      if (!mounted || !_simRunning) return;
      setState(() {
        _animPhase = (_animPhase + 0.14) % 1.0;
        _reSolve();
      });
    });
  }

  void _loadTemplate(SandboxTemplate tpl) {
    setState(() {
      _components
        ..clear()
        ..addAll(tpl.components.map((c) => c.copy()));
      _wires
        ..clear()
        ..addAll(tpl.wires.map((w) => w.copy()));
      _selectedCompId = null;
      _selectedWireId = null;
      _wiringFrom = null;
      _latchedBursts.clear();
      _capVoltages.clear();
      _startSimLoop();
    });
  }

  void _rotateSelected() {
    final c = _firstOrNull(_components.where((e) => e.id == _selectedCompId));
    if (c == null) return;
    setState(() {
      c.rotation = (c.rotation + 90) % 360;
      _reSolve();
    });
  }

  void _deleteSelected() {
    setState(() {
      if (_selectedCompId != null) {
        _components.removeWhere((c) => c.id == _selectedCompId);
        _wires.removeWhere((w) => w.fromCompId == _selectedCompId || w.toCompId == _selectedCompId);
        _selectedCompId = null;
      } else if (_selectedWireId != null) {
        _wires.removeWhere((w) => w.id == _selectedWireId);
        _selectedWireId = null;
      }
      _reSolve();
    });
  }

  (String compId, String pinId)? _hitTestPin(Offset p) {
    for (final c in _components.reversed) {
      for (final pin in kCatalogByType[c.type]!.pins) {
        if ((getPinWorldPos(c, pin.id) - p).distance <= 14) return (c.id, pin.id);
      }
    }
    return null;
  }

  SandboxComponent? _hitTestComp(Offset p) {
    for (final c in _components.reversed) {
      final m = kCatalogByType[c.type]!;
      final rect = Rect.fromCenter(center: Offset(c.x, c.y), width: m.width + 8, height: m.height + 8);
      if (rect.contains(p)) return c;
    }
    return null;
  }

  void _handleCanvasTap(Offset p) {
    final pin = _hitTestPin(p);
    if (pin != null) {
      setState(() {
        if (_wiringFrom == null) {
          _wiringFrom = pin;
        } else if (_wiringFrom == pin) {
          _wiringFrom = null;
        } else {
          final (fc, fp) = _wiringFrom!;
          final (tc, tp) = pin;
          _wires.add(SandboxWire(
            id: 'w_${_idSeq++}',
            fromCompId: fc,
            fromPinId: fp,
            toCompId: tc,
            toPinId: tp,
            color: _wireColor,
          ));
          _wiringFrom = null;
          _reSolve();
        }
      });
      return;
    }

    final comp = _hitTestComp(p);
    if (comp != null) {
      setState(() {
        _wiringFrom = null;
        _selectedCompId = comp.id;
        _selectedWireId = null;
        if (comp.type == SandboxCompType.slideSwitch || comp.type == SandboxCompType.pushbutton) {
          comp.props['closed'] = !((comp.props['closed'] as bool?) ?? false);
          _reSolve();
        } else if (comp.type == SandboxCompType.logicInput) {
          comp.props['logicHigh'] = !((comp.props['logicHigh'] as bool?) ?? true);
          _reSolve();
        }
      });
      return;
    }

    setState(() {
      _wiringFrom = null;
      _selectedCompId = null;
      _selectedWireId = null;
    });
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final selectedComp = _firstOrNull(_components.where((c) => c.id == _selectedCompId));
    final anyBurst = _sim?.compStates.values.any((s) => s.burst) ?? false;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Top Tinkercad-Style Action Toolbar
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
                      hint: const Text('Load starter…', style: TextStyle(fontSize: 12)),
                      isDense: true,
                      underline: const SizedBox.shrink(),
                      items: _templates
                          .map((t) => DropdownMenuItem(value: t.id, child: Text(t.name, style: const TextStyle(fontSize: 12))))
                          .toList(),
                      onChanged: (id) {
                        if (id != null) _loadTemplate(_templates.firstWhere((t) => t.id == id));
                      },
                    ),
                  ],
                ),
                Wrap(
                  crossAxisAlignment: WrapCrossAlignment.center,
                  spacing: 6,
                  children: [
                    IconButton(onPressed: selectedComp == null ? null : _rotateSelected, icon: const Icon(Icons.rotate_right_rounded, size: 18), tooltip: 'Rotate 90°'),
                    IconButton(onPressed: selectedComp == null && _selectedWireId == null ? null : _deleteSelected, icon: const Icon(Icons.delete_outline_rounded, size: 18, color: AppColors.burstRed), tooltip: 'Delete'),
                    TextButton(
                      onPressed: _components.isEmpty ? null : () => setState(() {
                        _components.clear();
                        _wires.clear();
                        _latchedBursts.clear();
                        _sim = null;
                      }),
                      child: const Text('Clear', style: TextStyle(fontSize: 12)),
                    ),
                    ...kWireColors.map((col) => GestureDetector(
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
                    FilledButton.icon(
                      style: FilledButton.styleFrom(
                        backgroundColor: _simRunning ? AppColors.warningAmber : AppColors.activeHigh,
                        foregroundColor: Colors.white,
                      ),
                      onPressed: _toggleSimulation,
                      icon: Icon(_simRunning ? Icons.stop_rounded : Icons.play_arrow_rounded, size: 18),
                      label: Text(_simRunning ? 'Stop Simulation' : 'Start Simulation', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700)),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),

        // Main Split Workbench (Canvas + Basic Components Sidebar)
        LayoutBuilder(
          builder: (context, constraints) {
            final wide = constraints.maxWidth >= 860;
            final canvasArea = _buildCanvasSection(isDark, anyBurst);
            final sidebar = _buildSidebar(isDark, selectedComp);

            if (wide) {
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(flex: 8, child: canvasArea),
                  const SizedBox(width: 12),
                  SizedBox(width: 300, child: sidebar),
                ],
              );
            }
            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [canvasArea, const SizedBox(height: 12), sidebar],
            );
          },
        ),
      ],
    );
  }

  Widget _buildCanvasSection(bool isDark, bool anyBurst) {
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
                color: isDark ? Colors.white.withValues(alpha: 0.03) : AppColors.slate100,
                child: Text(
                  _wiringFrom != null
                      ? 'Wiring mode: tap a destination terminal dot to connect (tap blank canvas to cancel)'
                      : _simRunning
                          ? 'Simulation live — tap switches, pushbuttons, or logic inputs to toggle'
                          : 'Drag components from sidebar or tap to place · Tap terminal dots to draw wires',
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: _wiringFrom != null ? FontWeight.w700 : FontWeight.w500,
                    color: _wiringFrom != null ? AppColors.activeHigh : AppColors.slate500,
                  ),
                ),
              ),
              if (anyBurst)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  color: AppColors.burstRed.withValues(alpha: 0.14),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Expanded(
                        child: Text('Component burst from overcurrent/overvoltage!', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.burstRed)),
                      ),
                      FilledButton(
                        style: FilledButton.styleFrom(backgroundColor: AppColors.burstRed, padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4)),
                        onPressed: () => setState(() {
                          _latchedBursts.clear();
                          _reSolve();
                        }),
                        child: const Text('Replace Parts', style: TextStyle(fontSize: 11.5)),
                      ),
                    ],
                  ),
                ),
              SizedBox(
                key: _canvasKey,
                height: 460,
                child: DragTarget<SandboxCompType>(
                  onAcceptWithDetails: (details) {
                    final box = _canvasKey.currentContext?.findRenderObject() as RenderBox?;
                    if (box != null) {
                      final local = box.globalToLocal(details.offset);
                      _addComponent(
                        details.data,
                        Offset(local.dx.clamp(60.0, 660.0).toDouble(), local.dy.clamp(60.0, 400.0).toDouble()),
                      );
                    } else {
                      _addComponent(details.data);
                    }
                  },
                  builder: (context, _, __) => Stack(
                    children: [
                      MouseRegion(
                        onHover: (e) {
                          if (_wiringFrom != null) setState(() => _pointerPos = e.localPosition);
                        },
                        child: GestureDetector(
                          onTapUp: (d) => _handleCanvasTap(d.localPosition),
                          onPanStart: (d) {
                            final hit = _hitTestComp(d.localPosition);
                            if (hit != null) {
                              setState(() {
                                _draggingId = hit.id;
                                _selectedCompId = hit.id;
                                _dragOffset = d.localPosition - Offset(hit.x, hit.y);
                              });
                            }
                          },
                          onPanUpdate: (d) {
                            if (_draggingId == null) return;
                            final c = _firstOrNull(_components.where((e) => e.id == _draggingId));
                            if (c == null) return;
                            setState(() {
                              c.x = _snap((d.localPosition.dx - _dragOffset.dx).clamp(40.0, 740.0).toDouble());
                              c.y = _snap((d.localPosition.dy - _dragOffset.dy).clamp(40.0, 420.0).toDouble());
                            });
                          },
                          onPanEnd: (_) => _draggingId = null,
                          child: Container(
                            color: isDark ? const Color(0xFF050B18) : const Color(0xFFF1F5F9),
                            child: CustomPaint(
                              size: Size.infinite,
                              painter: _SandboxCanvasPainter(
                                components: _components,
                                wires: _wires,
                                sim: _simRunning ? _sim : null,
                                selectedCompId: _selectedCompId,
                                wiringFrom: _wiringFrom,
                                pointerPos: _pointerPos,
                                activeWireColor: _wireColor,
                                animPhase: _animPhase,
                                isDark: isDark,
                              ),
                            ),
                          ),
                        ),
                      ),
                      if (_components.isEmpty)
                        Center(
                          child: Container(
                            constraints: const BoxConstraints(maxWidth: 340),
                            padding: const EdgeInsets.all(20),
                            decoration: BoxDecoration(
                              color: isDark ? AppColors.slate900.withValues(alpha: 0.9) : Colors.white.withValues(alpha: 0.92),
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(color: AppColors.primarySky.withValues(alpha: 0.3)),
                            ),
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(Icons.electrical_services_rounded, size: 30, color: AppColors.primarySky),
                                const SizedBox(height: 8),
                                const Text('Assemble Your Circuit', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
                                const SizedBox(height: 6),
                                const Text(
                                  'Tap or drag components from the sidebar, connect pins with wires, and press Start Simulation.',
                                  textAlign: TextAlign.center,
                                  style: TextStyle(fontSize: 12, color: AppColors.slate500),
                                ),
                                if (_templates.isNotEmpty) ...[
                                  const SizedBox(height: 12),
                                  FilledButton.icon(
                                    onPressed: () => _loadTemplate(_templates.first),
                                    icon: const Icon(Icons.bolt_rounded, size: 16),
                                    label: Text('Load: ${_templates.first.name}', style: const TextStyle(fontSize: 12)),
                                  ),
                                ],
                              ],
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),

        // Live Simulated Outputs Readout Panel
        Card(
          margin: EdgeInsets.zero,
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text('Simulated Outputs', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5)),
                    Text(
                      _simRunning && _sim != null
                          ? 'Supply: ${_sim!.totalSupplyCurrentMa.toStringAsFixed(1)} mA · ${_sim!.totalPowerMw.toStringAsFixed(0)} mW'
                          : '${_components.length} parts · ${_wires.length} wires',
                      style: const TextStyle(fontSize: 11.5, fontFamily: 'monospace', color: AppColors.primarySky, fontWeight: FontWeight.w700),
                    ),
                  ],
                ),
                if (_sim != null && _sim!.diagnostics.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  ..._sim!.diagnostics.map((d) => Text('⚠ $d', style: const TextStyle(fontSize: 12, color: AppColors.burstRed, fontWeight: FontWeight.w600))),
                ],
                const SizedBox(height: 10),
                Wrap(
                  spacing: 10,
                  runSpacing: 10,
                  children: _components.map((c) {
                    final st = _simRunning ? _sim?.compStates[c.id] : null;
                    final status = !_simRunning
                        ? 'IDLE'
                        : st == null
                            ? '—'
                            : st.burst
                                ? 'BURST'
                                : st.readingText ?? (st.active ? 'ON' : 'OFF');
                    return Container(
                      width: 148,
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(
                          color: st?.burst == true
                              ? AppColors.burstRed
                              : st?.active == true
                                  ? AppColors.activeHigh.withValues(alpha: 0.5)
                                  : (isDark ? AppColors.slate700 : AppColors.slate200),
                        ),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(c.label, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700)),
                              Text(
                                status,
                                style: TextStyle(
                                  fontSize: 10.5,
                                  fontFamily: 'monospace',
                                  fontWeight: FontWeight.w800,
                                  color: st?.burst == true
                                      ? AppColors.burstRed
                                      : st?.active == true
                                          ? AppColors.activeHigh
                                          : AppColors.slate500,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text(
                            st != null ? '${st.voltageAcross.toStringAsFixed(2)}V · ${st.currentMa.abs().toStringAsFixed(1)}mA' : '— V · — mA',
                            style: const TextStyle(fontSize: 10.5, fontFamily: 'monospace', color: AppColors.slate500),
                          ),
                        ],
                      ),
                    );
                  }).toList(),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildSidebar(bool isDark, SandboxComponent? selected) {
    final filtered = kSandboxCatalog.where((item) {
      final catOk = _filterCat == CompCategory.all || item.category == _filterCat;
      final q = _search.trim().toLowerCase();
      return catOk && (q.isEmpty || item.name.toLowerCase().contains(q) || item.shortName.toLowerCase().contains(q));
    }).toList();

    return Card(
      margin: EdgeInsets.zero,
      child: SizedBox(
        height: 610,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (selected != null) _buildInspector(selected),
            Padding(
              padding: const EdgeInsets.fromLTRB(12, 12, 12, 8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Basic Components', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
                  const SizedBox(height: 8),
                  TextField(
                    onChanged: (v) => setState(() => _search = v),
                    decoration: InputDecoration(
                      hintText: 'Search components…',
                      prefixIcon: const Icon(Icons.search_rounded, size: 16),
                      isDense: true,
                      contentPadding: const EdgeInsets.symmetric(vertical: 8, horizontal: 10),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                    ),
                    style: const TextStyle(fontSize: 12),
                  ),
                  const SizedBox(height: 8),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: CompCategory.values.map((cat) {
                        final active = _filterCat == cat;
                        final label = cat.name[0].toUpperCase() + cat.name.substring(1);
                        return Padding(
                          padding: const EdgeInsets.only(right: 4),
                          child: ChoiceChip(
                            label: Text(label, style: const TextStyle(fontSize: 11)),
                            selected: active,
                            visualDensity: VisualDensity.compact,
                            onSelected: (_) => setState(() => _filterCat = cat),
                          ),
                        );
                      }).toList(),
                    ),
                  ),
                ],
              ),
            ),
            const Divider(height: 1),
            Expanded(
              child: GridView.builder(
                padding: const EdgeInsets.all(10),
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 2,
                  mainAxisSpacing: 8,
                  crossAxisSpacing: 8,
                  childAspectRatio: 1.35,
                ),
                itemCount: filtered.length,
                itemBuilder: (context, idx) {
                  final item = filtered[idx];
                  final tile = InkWell(
                    borderRadius: BorderRadius.circular(10),
                    onTap: () => _addComponent(item.type),
                    child: Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: isDark ? AppColors.slate700 : AppColors.slate200),
                        color: isDark ? Colors.white.withValues(alpha: 0.03) : AppColors.slate50,
                      ),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(_iconForType(item.type), size: 22, color: AppColors.primarySky),
                          const SizedBox(height: 6),
                          Text(
                            item.shortName,
                            textAlign: TextAlign.center,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700),
                          ),
                        ],
                      ),
                    ),
                  );
                  return Draggable<SandboxCompType>(
                    data: item.type,
                    feedback: Material(
                      color: Colors.transparent,
                      child: Chip(label: Text(item.shortName)),
                    ),
                    child: tile,
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildInspector(SandboxComponent c) {
    final meta = kCatalogByType[c.type]!;
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.primarySky.withValues(alpha: 0.08),
        border: Border(bottom: BorderSide(color: AppColors.primarySky.withValues(alpha: 0.25))),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('${meta.name} (${c.label})', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800)),
          if (c.type == SandboxCompType.battery9v || c.type == SandboxCompType.dcSupply) ...[
            const SizedBox(height: 4),
            Text('Voltage: ${((c.props['voltage'] as num?) ?? 9).toStringAsFixed(1)} V', style: const TextStyle(fontSize: 11.5)),
            Slider(
              min: 1,
              max: 24,
              divisions: 46,
              value: ((c.props['voltage'] as num?)?.toDouble() ?? 9.0).clamp(1.0, 24.0).toDouble(),
              onChanged: (v) => setState(() {
                c.props['voltage'] = v;
                _reSolve();
              }),
            ),
          ],
          if (c.type == SandboxCompType.resistor) ...[
            const SizedBox(height: 6),
            Wrap(
              spacing: 4,
              runSpacing: 4,
              children: [100.0, 220.0, 330.0, 1000.0, 4700.0, 10000.0].map((r) {
                final sel = c.props['resistance'] == r;
                return ChoiceChip(
                  label: Text(formatOhms(r), style: const TextStyle(fontSize: 10.5)),
                  selected: sel,
                  visualDensity: VisualDensity.compact,
                  onSelected: (_) => setState(() {
                    c.props['resistance'] = r;
                    _reSolve();
                  }),
                );
              }).toList(),
            ),
          ],
          if (c.type == SandboxCompType.potentiometer) ...[
            Text('Wiper: ${(((c.props['wiper'] as num?) ?? 0.5) * 100).round()}%', style: const TextStyle(fontSize: 11.5)),
            Slider(
              min: 0.01,
              max: 0.99,
              value: ((c.props['wiper'] as num?)?.toDouble() ?? 0.5).clamp(0.01, 0.99).toDouble(),
              onChanged: (v) => setState(() {
                c.props['wiper'] = v;
                _reSolve();
              }),
            ),
          ],
          if (c.type == SandboxCompType.ldr) ...[
            Text('Light: ${((c.props['lightLevel'] as num?) ?? 40).round()}%', style: const TextStyle(fontSize: 11.5)),
            Slider(
              min: 0,
              max: 100,
              value: ((c.props['lightLevel'] as num?)?.toDouble() ?? 40).clamp(0.0, 100.0).toDouble(),
              onChanged: (v) => setState(() {
                c.props['lightLevel'] = v;
                _reSolve();
              }),
            ),
          ],
          if (c.type == SandboxCompType.thermistor) ...[
            Text('Temp: ${((c.props['temperature'] as num?) ?? 25).round()} °C', style: const TextStyle(fontSize: 11.5)),
            Slider(
              min: 0,
              max: 100,
              value: ((c.props['temperature'] as num?)?.toDouble() ?? 25).clamp(0.0, 100.0).toDouble(),
              onChanged: (v) => setState(() {
                c.props['temperature'] = v;
                _reSolve();
              }),
            ),
          ],
          if (c.type == SandboxCompType.led) ...[
            const SizedBox(height: 6),
            Wrap(
              spacing: 6,
              children: ['red', 'emerald', 'amber', 'sky'].map((col) {
                return ChoiceChip(
                  label: Text(col, style: const TextStyle(fontSize: 10.5)),
                  selected: (c.props['ledColor'] ?? 'red') == col,
                  visualDensity: VisualDensity.compact,
                  onSelected: (_) => setState(() {
                    c.props['ledColor'] = col;
                    _reSolve();
                  }),
                );
              }).toList(),
            ),
          ],
          if (c.type == SandboxCompType.multimeter) ...[
            const SizedBox(height: 6),
            Wrap(
              spacing: 4,
              children: ['voltage', 'current', 'resistance'].map((m) {
                return ChoiceChip(
                  label: Text(m[0].toUpperCase(), style: const TextStyle(fontSize: 11)),
                  selected: (c.props['multimeterMode'] ?? 'voltage') == m,
                  visualDensity: VisualDensity.compact,
                  onSelected: (_) => setState(() {
                    c.props['multimeterMode'] = m;
                    _reSolve();
                  }),
                );
              }).toList(),
            ),
          ],
        ],
      ),
    );
  }

  IconData _iconForType(SandboxCompType t) => switch (t) {
        SandboxCompType.battery9v => Icons.battery_charging_full_rounded,
        SandboxCompType.dcSupply => Icons.power_rounded,
        SandboxCompType.ground => Icons.arrow_downward_rounded,
        SandboxCompType.logicInput => Icons.toggle_on_rounded,
        SandboxCompType.resistor => Icons.linear_scale_rounded,
        SandboxCompType.potentiometer => Icons.tune_rounded,
        SandboxCompType.capacitor => Icons.pause_rounded,
        SandboxCompType.diode || SandboxCompType.zener => Icons.fast_forward_rounded,
        SandboxCompType.pushbutton => Icons.radio_button_checked_rounded,
        SandboxCompType.slideSwitch => Icons.toggle_off_rounded,
        SandboxCompType.ldr => Icons.wb_sunny_outlined,
        SandboxCompType.thermistor => Icons.thermostat_rounded,
        SandboxCompType.led => Icons.lightbulb_rounded,
        SandboxCompType.bulb => Icons.lightbulb_outline_rounded,
        SandboxCompType.buzzer => Icons.volume_up_rounded,
        SandboxCompType.dcMotor => Icons.toys_rounded,
        SandboxCompType.logicProbe => Icons.sensors_rounded,
        SandboxCompType.npnTransistor => Icons.memory_rounded,
        SandboxCompType.multimeter => Icons.speed_rounded,
        SandboxCompType.junction => Icons.hub_rounded,
        _ => Icons.developer_board_rounded,
      };
}

class _SandboxCanvasPainter extends CustomPainter {
  final List<SandboxComponent> components;
  final List<SandboxWire> wires;
  final SandboxSimResult? sim;
  final String? selectedCompId;
  final (String, String)? wiringFrom;
  final Offset? pointerPos;
  final Color activeWireColor;
  final double animPhase;
  final bool isDark;

  const _SandboxCanvasPainter({
    required this.components,
    required this.wires,
    required this.sim,
    required this.selectedCompId,
    required this.wiringFrom,
    required this.pointerPos,
    required this.activeWireColor,
    required this.animPhase,
    required this.isDark,
  });

  @override
  void paint(Canvas canvas, Size size) {
    // Dot grid
    final dotPaint = Paint()..color = isDark ? const Color(0xFF1E293B) : const Color(0xFFCBD5E1);
    for (double x = 20; x < size.width; x += 20) {
      for (double y = 20; y < size.height; y += 20) {
        canvas.drawCircle(Offset(x, y), 1.0, dotPaint);
      }
    }

    // Wires
    for (final w in wires) {
      final c1 = _firstOrNull(components.where((c) => c.id == w.fromCompId));
      final c2 = _firstOrNull(components.where((c) => c.id == w.toCompId));
      if (c1 == null || c2 == null) continue;
      final p1 = getPinWorldPos(c1, w.fromPinId);
      final p2 = getPinWorldPos(c2, w.toPinId);
      final midX = (p1.dx + p2.dx) / 2;
      final path = Path()
        ..moveTo(p1.dx, p1.dy)
        ..lineTo(midX, p1.dy)
        ..lineTo(midX, p2.dy)
        ..lineTo(p2.dx, p2.dy);
      canvas.drawPath(
        path,
        Paint()
          ..color = w.color
          ..strokeWidth = 3
          ..style = PaintingStyle.stroke
          ..strokeCap = StrokeCap.round
          ..strokeJoin = StrokeJoin.round,
      );
      if (sim?.activeWires[w.id] == true) {
        for (final metric in path.computeMetrics()) {
          for (double d = animPhase * 24; d < metric.length; d += 24) {
            final t = metric.getTangentForOffset(d);
            if (t != null) {
              canvas.drawCircle(t.position, 2.6, Paint()..color = const Color(0xFF38BDF8));
            }
          }
        }
      }
    }

    // Preview wire
    if (wiringFrom != null && pointerPos != null) {
      final src = _firstOrNull(components.where((c) => c.id == wiringFrom!.$1));
      if (src != null) {
        final p1 = getPinWorldPos(src, wiringFrom!.$2);
        canvas.drawLine(
          p1,
          pointerPos!,
          Paint()
            ..color = activeWireColor.withValues(alpha: 0.75)
            ..strokeWidth = 2.6,
        );
      }
    }

    // Components
    for (final c in components) {
      final m = kCatalogByType[c.type]!;
      final st = sim?.compStates[c.id];
      final burst = st?.burst == true;
      final active = st?.active == true && !burst;

      if (c.id == selectedCompId) {
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromCenter(center: Offset(c.x, c.y), width: m.width + 14, height: m.height + 14),
            const Radius.circular(10),
          ),
          Paint()
            ..color = AppColors.primarySkyLight.withValues(alpha: 0.14)
            ..style = PaintingStyle.fill,
        );
      }

      canvas.save();
      canvas.translate(c.x, c.y);
      canvas.rotate(c.rotation * math.pi / 180.0);
      _drawComponentBody(canvas, c, st, active, burst);
      // Pins
      for (final p in m.pins) {
        final isStart = wiringFrom?.$1 == c.id && wiringFrom?.$2 == p.id;
        final col = isStart
            ? AppColors.activeHigh
            : p.polarity == 'pos'
                ? AppColors.positiveRail
                : p.polarity == 'neg'
                    ? AppColors.groundRail
                    : AppColors.primarySky;
        canvas.drawCircle(Offset(p.dx, p.dy), isStart ? 6.5 : 4.5, Paint()..color = col);
        canvas.drawCircle(
          Offset(p.dx, p.dy),
          isStart ? 6.5 : 4.5,
          Paint()
            ..color = Colors.white
            ..style = PaintingStyle.stroke
            ..strokeWidth = 1.4,
        );
      }
      canvas.restore();

      if (burst) {
        canvas.drawCircle(Offset(c.x, c.y), 18, Paint()..color = AppColors.burstRed.withValues(alpha: 0.85));
        canvas.drawCircle(Offset(c.x, c.y), 10, Paint()..color = AppColors.burstYellow);
        _drawText(canvas, 'BURST!', Offset(c.x, c.y - m.height / 2 - 14), AppColors.burstRed, 10, bold: true);
      }

      final caption = st?.readingText != null ? '${c.label} · ${st!.readingText}' : c.label;
      _drawText(canvas, caption, Offset(c.x, c.y + m.height / 2 + 12), isDark ? Colors.white70 : AppColors.slate800, 10.5, bold: true);
    }
  }

  void _drawComponentBody(Canvas canvas, SandboxComponent c, CompSimState? st, bool active, bool burst) {
    final fill = Paint()..color = const Color(0xFF0F172A);
    final border = Paint()
      ..color = active ? AppColors.activeHigh : const Color(0xFF475569)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.6;

    switch (c.type) {
      case SandboxCompType.resistor:
        canvas.drawLine(const Offset(-38, 0), const Offset(38, 0), Paint()..color = const Color(0xFF94A3B8)..strokeWidth = 3);
        final rect = RRect.fromRectAndRadius(const Rect.fromLTWH(-22, -9, 44, 18), const Radius.circular(5));
        canvas.drawRRect(rect, Paint()..color = const Color(0xFFE6C794));
        final bands = resistorBandColors((c.props['resistance'] as num?)?.toDouble() ?? 330);
        const xs = [-16.0, -8.0, 0.0, 12.0];
        for (var i = 0; i < 4; i++) {
          canvas.drawRect(Rect.fromLTWH(xs[i], -9, 4.2, 18), Paint()..color = bands[i]);
        }
        canvas.drawRRect(rect, Paint()..color = const Color(0xFF8C6D43)..style = PaintingStyle.stroke..strokeWidth = 1.2);
      case SandboxCompType.led:
        final col = switch (c.props['ledColor']) {
          'emerald' => const Color(0xFF22C55E),
          'amber' => const Color(0xFFF59E0B),
          'sky' => const Color(0xFF0EA5E9),
          _ => const Color(0xFFEF4444),
        };
        if (active) {
          canvas.drawCircle(const Offset(0, -4), 24, Paint()..color = col.withValues(alpha: 0.35));
        }
        canvas.drawLine(const Offset(-12, 10), const Offset(-12, 32), Paint()..color = const Color(0xFF94A3B8)..strokeWidth = 2.5);
        canvas.drawLine(const Offset(12, 10), const Offset(12, 32), Paint()..color = const Color(0xFF94A3B8)..strokeWidth = 2.5);
        canvas.drawRRect(
          RRect.fromRectAndRadius(const Rect.fromLTWH(-14, -22, 28, 32), const Radius.circular(14)),
          Paint()..color = burst ? const Color(0xFF334155) : col.withValues(alpha: active ? 0.95 : 0.55),
        );
      case SandboxCompType.battery9v:
        canvas.drawRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(-22, -30, 44, 64), const Radius.circular(6)), fill);
        canvas.drawRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(-22, -30, 44, 18), const Radius.circular(6)), Paint()..color = const Color(0xFFD97706));
        _drawText(canvas, '${((c.props['voltage'] as num?) ?? 9).round()}V', const Offset(0, 12), const Color(0xFFFCD34D), 11, bold: true);
      case SandboxCompType.multimeter:
        canvas.drawRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(-36, -40, 72, 80), const Radius.circular(8)), Paint()..color = const Color(0xFFEAB308));
        canvas.drawRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(-28, -32, 56, 24), const Radius.circular(4)), Paint()..color = const Color(0xFFCBD5E1));
        _drawText(canvas, st?.readingText ?? '0.00V', const Offset(0, -20), const Color(0xFF0F172A), 10, bold: true);
      case SandboxCompType.dcMotor:
        canvas.drawCircle(const Offset(0, -4), 24, Paint()..color = const Color(0xFF94A3B8));
        canvas.save();
        canvas.translate(0, -4);
        canvas.rotate(active ? animPhase * math.pi * 2 * (st?.direction ?? 1) : 0);
        canvas.drawRect(const Rect.fromLTWH(-14, -3, 28, 6), Paint()..color = active ? AppColors.primarySky : const Color(0xFF334155));
        canvas.drawRect(const Rect.fromLTWH(-3, -14, 6, 28), Paint()..color = active ? AppColors.primarySkyLight : const Color(0xFF334155));
        canvas.restore();
      default:
        final m = kCatalogByType[c.type]!;
        final r = RRect.fromRectAndRadius(Rect.fromCenter(center: Offset.zero, width: m.width - 8, height: m.height - 8), const Radius.circular(8));
        canvas.drawRRect(r, fill);
        canvas.drawRRect(r, border);
        final tag = c.type == SandboxCompType.logicInput
            ? (((c.props['logicHigh'] as bool?) ?? true) ? '1' : '0')
            : (c.type == SandboxCompType.slideSwitch || c.type == SandboxCompType.pushbutton)
                ? (((c.props['closed'] as bool?) ?? false) ? 'ON' : 'OFF')
                : m.prefix;
        _drawText(canvas, tag, Offset.zero, active ? const Color(0xFF34D399) : Colors.white, 10.5, bold: true);
    }
  }

  void _drawText(Canvas canvas, String text, Offset center, Color color, double size, {bool bold = false}) {
    final tp = TextPainter(
      text: TextSpan(text: text, style: TextStyle(color: color, fontSize: size, fontWeight: bold ? FontWeight.w700 : FontWeight.w500)),
      textDirection: TextDirection.ltr,
    )..layout();
    tp.paint(canvas, center - Offset(tp.width / 2, tp.height / 2));
  }

  @override
  bool shouldRepaint(covariant _SandboxCanvasPainter oldDelegate) => true;
}
