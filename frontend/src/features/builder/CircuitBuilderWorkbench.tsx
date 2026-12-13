import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Copy,
  Download,
  Flame,
  Layers,
  Play,
  RotateCcw,
  RotateCw,
  Search,
  SlidersHorizontal,
  Square,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CategoryId, CurrentFlowMode, WaveformPoint } from '../../core/models/circuit';
import { WaveformPanel } from '../../components/circuit/Instruments';
import {
  CATALOG_MAP,
  COMPONENT_CATALOG,
  COMPONENT_CATEGORIES,
  WIRE_COLORS,
  formatResistance,
  getPinWorldPosition,
} from '../../simulator/sandbox/componentCatalog';
import {
  computeLdrResistance,
  computeNtcResistance,
  solveSandboxCircuit,
} from '../../simulator/sandbox/circuitSolver';
import { getExactTopicTemplate, getTemplatesForContext } from '../../simulator/sandbox/templates';
import {
  ComponentCategory,
  LedColorOption,
  MultimeterMode,
  SandboxCircuit,
  SandboxComponent,
  SandboxComponentType,
  SandboxSimResult,
  SandboxWire,
  WireColor,
} from '../../simulator/sandbox/types';
import { getResistorColorCode } from '../../utils/resistorColorCode';
import { ComponentCatalogThumb, SandboxComponentSvg } from './SandboxComponentSvg';
import { usePublishSimulationContext } from '../ai-tutor/AiTutorContext';
import { SaveElectroGroundButton } from '../../components/builder/SaveElectroGroundButton';
import { ElectroGroundProject } from '../../services/userProgressService';

interface CircuitBuilderWorkbenchProps {
  /** Storage key to persist the user's custom circuit per level or topic */
  storageKey: string;
  /** Optional level context to prioritize matching starter templates */
  category?: CategoryId | 'electro-ground';
  /** Optional topic ID to prioritize matching topic starter template */
  topicId?: string;
  /** Optional topic title for saved project metadata */
  sourceTopicTitle?: string;
  /** Heading label displayed inside the workbench */
  contextTitle?: string;
  /** Saved Electro-Ground project to restore */
  initialProject?: ElectroGroundProject;
  /** Callback fired after saving a project */
  onProjectSaved?: (project: ElectroGroundProject) => void;
}

const GRID_SIZE = 20;
const CANVAS_W = 860;
const CANVAS_H = 500;

function snap(val: number): number {
  return Math.round(val / GRID_SIZE) * GRID_SIZE;
}

function makeId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Generates clean Tinkercad-style orthogonal/smooth routed SVG path between two pins.
 */
function buildWirePath(
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  waypoints?: Array<{ x: number; y: number }>
): string {
  const pts = [p1, ...(waypoints ?? []), p2];
  if (pts.length === 2) {
    // Clean rounded elbow routing
    const midX = Math.round((p1.x + p2.x) / 2);
    if (Math.abs(p1.y - p2.y) < 4 || Math.abs(p1.x - p2.x) < 4) {
      return `M ${p1.x},${p1.y} L ${p2.x},${p2.y}`;
    }
    return `M ${p1.x},${p1.y} L ${midX},${p1.y} L ${midX},${p2.y} L ${p2.x},${p2.y}`;
  }
  return pts.map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x},${pt.y}`).join(' ');
}

const E12_QUICK_OHMS = [100, 220, 330, 470, 1000, 2200, 4700, 10000, 47000, 100000];

function cloneCircuit(c: SandboxCircuit): SandboxCircuit {
  return {
    components: c.components.map((comp) => ({ ...comp, props: { ...comp.props } })),
    wires: c.wires.map((w) => ({ ...w, waypoints: w.waypoints ? w.waypoints.map((pt) => ({ ...pt })) : undefined })),
  };
}

function loadSavedCircuit(storageKey: string): SandboxCircuit | null {
  try {
    const raw = localStorage.getItem(`circuitlab_sandbox_v2:${storageKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SandboxCircuit;
    if (Array.isArray(parsed.components) && Array.isArray(parsed.wires) && parsed.components.length > 0) {
      return parsed;
    }
  } catch {
    // ignore corrupted local storage
  }
  return null;
}

function parseProjectCircuit(project?: ElectroGroundProject): SandboxCircuit | null {
  if (!project?.payload) return null;
  try {
    const parsed = JSON.parse(project.payload) as SandboxCircuit;
    if (Array.isArray(parsed.components) && Array.isArray(parsed.wires)) {
      return cloneCircuit(parsed);
    }
  } catch {
    // ignore malformed project payload
  }
  return null;
}

export const CircuitBuilderWorkbench: React.FC<CircuitBuilderWorkbenchProps> = ({
  storageKey,
  category,
  topicId,
  sourceTopicTitle,
  contextTitle = 'Electro-Ground',
  initialProject,
  onProjectSaved,
}) => {
  const templates = useMemo(() => getTemplatesForContext(category, topicId), [category, topicId]);
  const exactTopicTemplate = useMemo(() => getExactTopicTemplate(topicId), [topicId]);
  const primaryTemplate = exactTopicTemplate ?? templates[0];

  const [circuit, setCircuit] = useState<SandboxCircuit>(() => {
    const fromProject = parseProjectCircuit(initialProject);
    if (fromProject) return fromProject;
    const saved = loadSavedCircuit(storageKey);
    if (saved) return saved;
    if (exactTopicTemplate) return cloneCircuit(exactTopicTemplate.circuit);
    return { components: [], wires: [] };
  });

  const [history, setHistory] = useState<SandboxCircuit[]>([]);
  const [simRunning, setSimRunning] = useState<boolean>(() =>
    Boolean(parseProjectCircuit(initialProject) || exactTopicTemplate || loadSavedCircuit(storageKey))
  );
  const [flowMode, setFlowMode] = useState<CurrentFlowMode>('electrons');
  const [soundEnabled, setSoundEnabled] = useState(false);

  const [selectedCompId, setSelectedCompId] = useState<string | null>(null);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [activeWireColor, setActiveWireColor] = useState<WireColor>('#22c55e');
  const [zoom, setZoom] = useState(1);

  // Right-click live value editor popover state (works even while simulation is running)
  const [contextEditor, setContextEditor] = useState<{
    componentId: string;
    x: number;
    y: number;
  } | null>(null);

  // Sidebar tab ('values' keeps component value controls right beside the canvas & graph without scrolling!)
  const [sidebarTab, setSidebarTab] = useState<'values' | 'parts'>(() =>
    exactTopicTemplate ? 'values' : 'parts'
  );

  // Wiring interaction state (pointer preview updated directly on SVG DOM to avoid lag!)
  const [wiringFrom, setWiringFrom] = useState<{ componentId: string; pinId: string } | null>(null);
  const [wireWaypoints, setWireWaypoints] = useState<Array<{ x: number; y: number }>>([]);
  const [hoveredPin, setHoveredPin] = useState<{ componentId: string; pinId: string } | null>(null);

  // Component drag state
  const [dragging, setDragging] = useState<{
    componentId: string;
    offsetX: number;
    offsetY: number;
    moved: boolean;
  } | null>(null);

  // Sidebar search & filter
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | ComponentCategory>('all');
  const isAnalogMode = category === 'analog';

  // Simulation transient state (capacitors, bursts, motor rotation)
  const capVoltagesRef = useRef<Record<string, number>>({});
  const latchedBurstsRef = useRef<Record<string, string>>({});
  const [simTick, setSimTick] = useState(0);
  const [motorAngle, setMotorAngle] = useState(0);
  const [simResult, setSimResult] = useState<SandboxSimResult | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const canvasWrapperRef = useRef<HTMLDivElement | null>(null);
  const previewWireRef = useRef<SVGPathElement | null>(null);
  const componentsRef = useRef<SandboxComponent[]>(circuit.components);
  componentsRef.current = circuit.components;
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  // Reload saved, opened Electro-Ground project, or exact topic circuit when context changes
  useEffect(() => {
    setSelectedCompId(null);
    setSelectedWireId(null);
    setContextEditor(null);
    setWiringFrom(null);
    setWireWaypoints([]);
    capVoltagesRef.current = {};
    latchedBurstsRef.current = {};
    const fromProject = parseProjectCircuit(initialProject);
    if (fromProject) {
      setCircuit(fromProject);
      setSimRunning(fromProject.components.length > 0);
      setSidebarTab(fromProject.components.length > 0 ? 'values' : 'parts');
      setHistory([]);
      return;
    }
    const saved = loadSavedCircuit(storageKey);
    const topicTpl = getExactTopicTemplate(topicId);
    if (saved) {
      setCircuit(saved);
      setSimRunning(true);
    } else if (topicTpl) {
      setCircuit(cloneCircuit(topicTpl.circuit));
      setSimRunning(true);
      setSidebarTab('values');
    } else {
      setCircuit({ components: [], wires: [] });
      setSimRunning(false);
      setSidebarTab('parts');
    }
    setHistory([]);
  }, [storageKey, topicId, initialProject]);

  // Persist user's circuit automatically
  useEffect(() => {
    try {
      localStorage.setItem(`circuitlab_sandbox_v2:${storageKey}`, JSON.stringify(circuit));
    } catch {
      // ignore quota errors
    }
  }, [circuit, storageKey]);

  const commitCircuit = useCallback((updater: (prev: SandboxCircuit) => SandboxCircuit) => {
    setCircuit((prev) => {
      setHistory((h) => [...h.slice(-24), prev]);
      return updater(prev);
    });
  }, []);

  // Run MNA simulation loop while simRunning is true
  useEffect(() => {
    if (!simRunning) {
      setSimResult(null);
      capVoltagesRef.current = {};
      latchedBurstsRef.current = {};
      return;
    }

    const result = solveSandboxCircuit(
      circuit,
      capVoltagesRef.current,
      0.08,
      latchedBurstsRef.current
    );
    capVoltagesRef.current = result.capacitorVoltages;
    for (const [id, st] of Object.entries(result.components)) {
      if (st.burst && st.burstReason && !latchedBurstsRef.current[id]) {
        latchedBurstsRef.current[id] = st.burstReason;
      }
    }
    setSimResult(result);
  }, [circuit, simRunning, simTick]);

  const tutorWorkbenchContext = useMemo(() => {
    const componentValues: Record<string, unknown> = {
      component_count: circuit.components.length,
      wire_count: circuit.wires.length,
    };
    const simState: Record<string, unknown> = {
      simulation_running: simRunning ? 'ON' : 'OFF',
    };
    const simResults: Record<string, unknown> = {};

    for (const comp of circuit.components) {
      const key = `${comp.label}_${comp.type}`.toLowerCase().replace(/[^a-z0-9]+/g, '_');
      const details: string[] = [];
      if (comp.props.voltage !== undefined) details.push(`${comp.props.voltage} V`);
      if (comp.props.resistance !== undefined) details.push(`${comp.props.resistance} Ω`);
      if (comp.props.capacitance !== undefined) details.push(`${comp.props.capacitance} µF`);
      if (comp.props.inductance !== undefined) details.push(`${comp.props.inductance} mH`);
      if (comp.props.frequency !== undefined) details.push(`${comp.props.frequency} Hz`);
      if (comp.props.zenerVoltage !== undefined) details.push(`Vz=${comp.props.zenerVoltage} V`);
      if (comp.props.closed !== undefined) {
        simState[`${comp.label}_switch`] = comp.props.closed ? 'CLOSED (ON)' : 'OPEN (OFF)';
      }
      if (comp.props.logicHigh !== undefined) {
        simState[`${comp.label}_input`] = comp.props.logicHigh ? 'HIGH (1)' : 'LOW (0)';
      }
      if (comp.props.lightLevel !== undefined) details.push(`Light=${comp.props.lightLevel}%`);
      if (comp.props.temperature !== undefined) details.push(`Temp=${comp.props.temperature}°C`);
      if (details.length > 0) {
        componentValues[key] = details.join(', ');
      }
    }

    if (simRunning && simResult) {
      simResults.total_supply_current_ma = simResult.totalSupplyCurrentMa;
      simResults.total_power_mw = simResult.totalPowerMw;
      const bursts: string[] = [];
      for (const comp of circuit.components) {
        const st = simResult.components[comp.id];
        if (!st) continue;
        const rKey = comp.label.toLowerCase().replace(/[^a-z0-9]+/g, '_');
        if (st.burst) {
          bursts.push(`${comp.label}: ${st.burstReason || 'Damaged/Overloaded'}`);
        }
        if (st.readingText) {
          simResults[`${rKey}_reading`] = st.readingText;
        } else if (Math.abs(st.voltageAcross) > 0.001 || Math.abs(st.currentMa) > 0.001) {
          simResults[`${rKey}_vi`] = `${st.voltageAcross.toFixed(2)} V, ${st.currentMa.toFixed(2)} mA`;
        }
      }
      if (bursts.length > 0) {
        simState.burst_alerts = bursts.join(' | ');
      }
      if (simResult.diagnostics.length > 0) {
        simState.diagnostics = simResult.diagnostics.map((d) => d.message).join(' | ');
      }
    }

    return {
      circuit_name: contextTitle,
      component_values: componentValues,
      simulation_state: simState,
      simulation_results: simResults,
    };
  }, [circuit.components, circuit.wires.length, simRunning, simResult, contextTitle]);

  usePublishSimulationContext(tutorWorkbenchContext);

  // Periodic tick for smooth capacitor charging & spinning DC motors
  useEffect(() => {
    if (!simRunning) return;
    const hasDynamic = circuit.components.some(
      (c) => c.type === 'capacitor' || c.type === 'dc-motor'
    );
    if (!hasDynamic) return;

    const timer = window.setInterval(() => {
      setSimTick((t) => t + 1);
      setMotorAngle((ang) => {
        const activeMotor = Object.values(simResult?.components ?? {}).find(
          (st) => st.rpm && st.rpm > 0
        );
        if (!activeMotor) return ang;
        const step = Math.max(8, Math.min(36, (activeMotor.rpm ?? 0) / 240)) * (activeMotor.direction || 1);
        return (ang + step + 360) % 360;
      });
    }, 85);

    return () => window.clearInterval(timer);
  }, [simRunning, circuit.components, simResult]);

  // Subtle Web Audio piezo buzzer tone when sound is enabled and a buzzer is active
  useEffect(() => {
    const anyBuzzerActive =
      simRunning &&
      soundEnabled &&
      circuit.components.some((c) => c.type === 'buzzer' && simResult?.components[c.id]?.active);

    if (anyBuzzerActive) {
      try {
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioContext();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        if (!oscRef.current) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.value = 1850;
          gain.gain.value = 0.035;
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          oscRef.current = osc;
          gainRef.current = gain;
        }
      } catch {
        // ignore audio autoplay restrictions
      }
    } else if (oscRef.current) {
      try {
        oscRef.current.stop();
        oscRef.current.disconnect();
        gainRef.current?.disconnect();
      } catch {
        // ignore
      }
      oscRef.current = null;
      gainRef.current = null;
    }

    return () => {
      if (oscRef.current) {
        try {
          oscRef.current.stop();
          oscRef.current.disconnect();
        } catch {
          // ignore
        }
        oscRef.current = null;
      }
    };
  }, [simRunning, soundEnabled, circuit.components, simResult]);

  // Convert client pointer position to SVG world coordinate
  const clientToSvg = useCallback((clientX: number, clientY: number): { x: number; y: number } => {
    const svg = svgRef.current;
    if (!svg) return { x: 400, y: 240 };
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 400, y: 240 };
    const svgPt = pt.matrixTransform(ctm.inverse());
    return {
      x: Math.max(40, Math.min(CANVAS_W - 40, svgPt.x)),
      y: Math.max(40, Math.min(CANVAS_H - 40, svgPt.y)),
    };
  }, []);

  const addComponent = useCallback(
    (type: SandboxComponentType, x?: number, y?: number) => {
      const meta = CATALOG_MAP[type];
      if (!meta) return;
      commitCircuit((prev) => {
        const countOfType = prev.components.filter((c) => c.type === type).length + 1;
        const offset = (prev.components.length % 7) * 28;
        const targetX = snap(x ?? 260 + offset);
        const targetY = snap(y ?? 180 + (prev.components.length % 5) * 24);
        const newComp: SandboxComponent = {
          id: makeId(type),
          type,
          label: `${meta.labelPrefix}${countOfType}`,
          x: Math.max(60, Math.min(CANVAS_W - 60, targetX)),
          y: Math.max(60, Math.min(CANVAS_H - 60, targetY)),
          rotation: 0,
          props: { ...meta.defaultProps },
        };
        setSelectedCompId(newComp.id);
        setSelectedWireId(null);
        return { ...prev, components: [...prev.components, newComp] };
      });
    },
    [commitCircuit]
  );

  const updateComponent = useCallback(
    (compId: string, updater: (c: SandboxComponent) => SandboxComponent) => {
      setCircuit((prev) => ({
        ...prev,
        components: prev.components.map((c) => (c.id === compId ? updater(c) : c)),
      }));
    },
    []
  );

  const rotateSelected = useCallback(() => {
    if (!selectedCompId) return;
    commitCircuit((prev) => ({
      ...prev,
      components: prev.components.map((c) =>
        c.id === selectedCompId
          ? { ...c, rotation: ((c.rotation + 90) % 360) as 0 | 90 | 180 | 270 }
          : c
      ),
    }));
  }, [selectedCompId, commitCircuit]);

  const duplicateSelected = useCallback(() => {
    if (!selectedCompId) return;
    commitCircuit((prev) => {
      const orig = prev.components.find((c) => c.id === selectedCompId);
      if (!orig) return prev;
      const meta = CATALOG_MAP[orig.type];
      const count = prev.components.filter((c) => c.type === orig.type).length + 1;
      const copy: SandboxComponent = {
        ...orig,
        id: makeId(orig.type),
        label: `${meta.labelPrefix}${count}`,
        x: Math.min(CANVAS_W - 60, orig.x + 40),
        y: Math.min(CANVAS_H - 60, orig.y + 40),
        props: { ...orig.props },
      };
      setSelectedCompId(copy.id);
      return { ...prev, components: [...prev.components, copy] };
    });
  }, [selectedCompId, commitCircuit]);

  const deleteSelected = useCallback(() => {
    if (selectedCompId) {
      commitCircuit((prev) => ({
        components: prev.components.filter((c) => c.id !== selectedCompId),
        wires: prev.wires.filter(
          (w) => w.fromComponentId !== selectedCompId && w.toComponentId !== selectedCompId
        ),
      }));
      setSelectedCompId(null);
    } else if (selectedWireId) {
      commitCircuit((prev) => ({
        ...prev,
        wires: prev.wires.filter((w) => w.id !== selectedWireId),
      }));
      setSelectedWireId(null);
    }
  }, [selectedCompId, selectedWireId, commitCircuit]);

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setCircuit(previous);
      return h.slice(0, -1);
    });
  }, []);

  const handleLoadTemplate = useCallback(
    (templateId: string) => {
      const tpl = templates.find((t) => t.id === templateId);
      if (!tpl) return;
      latchedBurstsRef.current = {};
      capVoltagesRef.current = {};
      commitCircuit(() => ({
        components: tpl.circuit.components.map((c) => ({ ...c, props: { ...c.props } })),
        wires: tpl.circuit.wires.map((w) => ({ ...w })),
      }));
      setSelectedCompId(null);
      setSelectedWireId(null);
      setWiringFrom(null);
      setWireWaypoints([]);
      setSimRunning(true);
    },
    [templates, commitCircuit]
  );

  const handleClearCanvas = useCallback(() => {
    setSimRunning(false);
    latchedBurstsRef.current = {};
    capVoltagesRef.current = {};
    commitCircuit(() => ({ components: [], wires: [] }));
    setSelectedCompId(null);
    setSelectedWireId(null);
    setWiringFrom(null);
    setWireWaypoints([]);
  }, [commitCircuit]);

  const handleReplaceBurst = useCallback(() => {
    latchedBurstsRef.current = {};
    setSimTick((t) => t + 1);
  }, []);

  // Keyboard shortcuts (Esc, R, Delete/Backspace, Ctrl+Z, Ctrl+D)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'Escape') {
        setWiringFrom(null);
        setWireWaypoints([]);
        setSelectedCompId(null);
        setSelectedWireId(null);
        setContextEditor(null);
      } else if (e.key === 'r' || e.key === 'R') {
        if (selectedCompId) {
          e.preventDefault();
          rotateSelected();
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedCompId || selectedWireId) {
          e.preventDefault();
          deleteSelected();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') {
        if (selectedCompId) {
          e.preventDefault();
          duplicateSelected();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCompId, selectedWireId, rotateSelected, deleteSelected, handleUndo, duplicateSelected]);

  // Dragging components on SVG canvas
  const handlePointerDownComponent = useCallback(
    (e: React.PointerEvent, comp: SandboxComponent) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      setSelectedCompId(comp.id);
      setSelectedWireId(null);
      setContextEditor(null);
      setSidebarTab('values');
      const pt = clientToSvg(e.clientX, e.clientY);
      setDragging({
        componentId: comp.id,
        offsetX: pt.x - comp.x,
        offsetY: pt.y - comp.y,
        moved: false,
      });
    },
    [clientToSvg]
  );

  // Right-click component quick editor (works even during live simulation!)
  const handleContextMenuComponent = useCallback(
    (e: React.MouseEvent, comp: SandboxComponent) => {
      e.preventDefault();
      e.stopPropagation();
      setSelectedCompId(comp.id);
      setSelectedWireId(null);
      const wrap = canvasWrapperRef.current;
      if (!wrap) {
        setContextEditor({ componentId: comp.id, x: 16, y: 16 });
        return;
      }
      const rect = wrap.getBoundingClientRect();
      const rawX = e.clientX - rect.left + 12;
      const rawY = e.clientY - rect.top - 12;
      const clampedX = Math.max(12, Math.min(rect.width - 280, rawX));
      const clampedY = Math.max(12, Math.min(rect.height - 250, rawY));
      setContextEditor({ componentId: comp.id, x: clampedX, y: clampedY });
    },
    []
  );

  const handleSvgPointerMove = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      // Skip all work on passive hover — zero React re-renders!
      if (!dragging && !wiringFrom) return;

      const pt = clientToSvg(e.clientX, e.clientY);

      if (wiringFrom && previewWireRef.current) {
        const comp = componentsRef.current.find((c) => c.id === wiringFrom.componentId);
        if (comp) {
          const start = getPinWorldPosition(comp, wiringFrom.pinId);
          const snappedCursor = { x: snap(pt.x), y: snap(pt.y) };
          previewWireRef.current.setAttribute('d', buildWirePath(start, snappedCursor, wireWaypoints));
        }
      }

      if (dragging) {
        const nextX = snap(Math.max(50, Math.min(CANVAS_W - 50, pt.x - dragging.offsetX)));
        const nextY = snap(Math.max(50, Math.min(CANVAS_H - 50, pt.y - dragging.offsetY)));
        setCircuit((prev) => {
          const curr = prev.components.find((c) => c.id === dragging.componentId);
          if (!curr || (curr.x === nextX && curr.y === nextY)) return prev;
          return {
            ...prev,
            components: prev.components.map((c) =>
              c.id === dragging.componentId ? { ...c, x: nextX, y: nextY } : c
            ),
          };
        });
        if (!dragging.moved) {
          setDragging((d) => (d ? { ...d, moved: true } : null));
        }
      }
    },
    [clientToSvg, dragging, wiringFrom, wireWaypoints]
  );

  const handleSvgPointerUp = useCallback(() => {
    if (dragging) {
      setDragging(null);
    }
  }, [dragging]);

  // Interactive clicks during simulation (switches, pushbuttons, logic inputs)
  const handleInteractiveClick = useCallback(
    (comp: SandboxComponent) => {
      if (dragging?.moved) return;
      if (comp.type === 'switch' || comp.type === 'pushbutton') {
        updateComponent(comp.id, (c) => ({
          ...c,
          props: { ...c.props, closed: !c.props.closed },
        }));
      } else if (comp.type === 'logic-input') {
        updateComponent(comp.id, (c) => ({
          ...c,
          props: { ...c.props, logicHigh: !c.props.logicHigh },
        }));
      }
    },
    [dragging, updateComponent]
  );

  // Pin click handler for Tinkercad-style wiring
  const handlePinClick = useCallback(
    (_e: React.MouseEvent, componentId: string, pinId: string) => {
      if (!wiringFrom) {
        setWiringFrom({ componentId, pinId });
        setWireWaypoints([]);
        setSelectedWireId(null);
        return;
      }

      if (wiringFrom.componentId === componentId && wiringFrom.pinId === pinId) {
        setWiringFrom(null);
        setWireWaypoints([]);
        return;
      }

      // Avoid duplicate wire between exact same pin pair
      const duplicate = circuit.wires.some(
        (w) =>
          (w.fromComponentId === wiringFrom.componentId &&
            w.fromPinId === wiringFrom.pinId &&
            w.toComponentId === componentId &&
            w.toPinId === pinId) ||
          (w.toComponentId === wiringFrom.componentId &&
            w.toPinId === wiringFrom.pinId &&
            w.fromComponentId === componentId &&
            w.fromPinId === pinId)
      );

      if (!duplicate) {
        const newWire: SandboxWire = {
          id: makeId('wire'),
          fromComponentId: wiringFrom.componentId,
          fromPinId: wiringFrom.pinId,
          toComponentId: componentId,
          toPinId: pinId,
          color: activeWireColor,
          waypoints: wireWaypoints.length > 0 ? [...wireWaypoints] : undefined,
        };
        commitCircuit((prev) => ({ ...prev, wires: [...prev.wires, newWire] }));
        setSelectedWireId(newWire.id);
        setSelectedCompId(null);
      }

      setWiringFrom(null);
      setWireWaypoints([]);
    },
    [wiringFrom, wireWaypoints, activeWireColor, circuit.wires, commitCircuit]
  );

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      setContextEditor(null);
      if (wiringFrom) {
        // Click on open canvas adds an orthogonal wire waypoint (just like Tinkercad!)
        const pt = clientToSvg(e.clientX, e.clientY);
        setWireWaypoints((wps) => [...wps, { x: snap(pt.x), y: snap(pt.y) }]);
        return;
      }
      setSelectedCompId(null);
      setSelectedWireId(null);
    },
    [wiringFrom, clientToSvg]
  );

  // HTML5 Drag & Drop from Component Sidebar onto Canvas
  const handleCanvasDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const compType = e.dataTransfer.getData('application/circuitlab-component') as SandboxComponentType;
    if (!compType || !CATALOG_MAP[compType]) return;
    const pt = clientToSvg(e.clientX, e.clientY);
    addComponent(compType, pt.x, pt.y);
  };

  const visibleCategories = useMemo(
    () =>
      isAnalogMode
        ? COMPONENT_CATEGORIES.filter((cat) => cat.id !== 'logic')
        : COMPONENT_CATEGORIES,
    [isAnalogMode]
  );

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return COMPONENT_CATALOG.filter((item) => {
      // Remove logic gates & logic I/O from Analog Electronics Build Your Own
      if (isAnalogMode && item.category === 'logic') return false;
      const catOk = activeCategory === 'all' || item.category === activeCategory;
      const textOk =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.shortName.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [searchQuery, activeCategory, isAnalogMode]);

  const selectedComp = useMemo(
    () => circuit.components.find((c) => c.id === selectedCompId) ?? null,
    [circuit.components, selectedCompId]
  );
  const selectedWire = useMemo(
    () => circuit.wires.find((w) => w.id === selectedWireId) ?? null,
    [circuit.wires, selectedWireId]
  );

  const contextEditorComp = useMemo(
    () => (contextEditor ? circuit.components.find((c) => c.id === contextEditor.componentId) ?? null : null),
    [contextEditor, circuit.components]
  );

  // All editable / tunable components in the circuit for the sticky side Value Editor panel
  const editableCircuitComponents = useMemo(
    () =>
      circuit.components.filter(
        (c) =>
          c.type === 'resistor' ||
          c.type === 'potentiometer' ||
          c.type === 'dc-supply' ||
          c.type === 'battery-9v' ||
          c.type === 'coin-cell' ||
          c.type === 'ac-source' ||
          c.type === 'capacitor' ||
          c.type === 'inductor' ||
          c.type === 'zener' ||
          c.type === 'ldr' ||
          c.type === 'thermistor'
      ),
    [circuit.components]
  );

  // Placed oscilloscopes for live waveform display
  const oscilloscopeComponents = useMemo(
    () => circuit.components.filter((c) => c.type === 'oscilloscope'),
    [circuit.components]
  );

  // Always-live real-time Input & Output Waveform Graph (uses oscilloscope CH1/CH2 if present,
  // or auto-detects primary Input source vs. Output/Load node in Analog Build Your Own!)
  const realtimeIoWaveform = useMemo(() => {
    const primaryScope = oscilloscopeComponents[0];
    const acSource = circuit.components.find((c) => c.type === 'ac-source');
    const dcSource = circuit.components.find(
      (c) => c.type === 'dc-supply' || c.type === 'battery-9v' || c.type === 'coin-cell'
    );
    const inputSource = acSource ?? dcSource;

    const outputTarget =
      circuit.components.find((c) => c.type === 'multimeter') ??
      circuit.components.find((c) => c.type === 'zener') ??
      circuit.components.find((c) => c.type === 'led') ??
      circuit.components.find((c) => c.type === 'bulb') ??
      circuit.components.find((c) => c.type === 'capacitor') ??
      circuit.components.find((c) => c.type === 'npn-transistor') ??
      [...circuit.components].reverse().find((c) => c.type === 'resistor');

    const acFreq = Math.max(1, acSource?.props.frequency ?? 100);
    const windowSec = acSource
      ? 2 / acFreq
      : ((primaryScope?.props.timebaseMs ?? 5) * 10) / 1000;
    const sampleCount = 140;
    const warmupSteps = acSource ? 42 : 12;
    const dt = windowSec / sampleCount;
    const points: WaveformPoint[] = [];

    if (circuit.components.length === 0) {
      for (let i = 0; i <= 40; i++) {
        points.push({ t: i / 40, input: 0, output: 0 });
      }
      return {
        title: 'Real-Time Input & Output Waveform',
        subtitle: 'Add & wire components to see live Vin vs Vout',
        inputLabel: 'Input (Vin)',
        outputLabel: 'Output (Vout)',
        points,
        timeSpanMs: windowSec * 1000,
      };
    }

    let capState: Record<string, number> = {};
    for (let w = 0; w < warmupSteps; w++) {
      const tWarm = -windowSec + (w / Math.max(1, warmupSteps)) * windowSec;
      const res = solveSandboxCircuit(circuit, capState, dt, latchedBurstsRef.current, tWarm);
      capState = res.capacitorVoltages;
    }

    for (let i = 0; i <= sampleCount; i++) {
      const frac = i / sampleCount;
      const t = frac * windowSec;
      const res = solveSandboxCircuit(circuit, capState, dt, latchedBurstsRef.current, t);
      capState = res.capacitorVoltages;

      let vIn = 0;
      let vOut = 0;
      if (primaryScope) {
        const st = res.components[primaryScope.id];
        vIn = st?.ch1Voltage ?? 0;
        vOut = st?.ch2Voltage ?? 0;
      } else {
        if (inputSource) {
          const stIn = res.components[inputSource.id];
          vIn = stIn?.voltageAcross ?? 0;
        }
        if (outputTarget) {
          const stOut = res.components[outputTarget.id];
          vOut = stOut?.voltageAcross ?? 0;
        }
      }
      points.push({ t: frac, input: vIn, output: vOut });
    }

    return {
      title: primaryScope
        ? `Real-Time Input & Output (${primaryScope.label})`
        : 'Real-Time Input & Output Waveform',
      subtitle: simRunning ? 'LIVE · Auto-Updating' : 'LIVE PREVIEW · Press Start for Animations',
      inputLabel: primaryScope ? 'CH1 Input (Cyan)' : `Input ${inputSource?.label ?? 'Vin'}`,
      outputLabel: primaryScope ? 'CH2 Output (Amber)' : `Output ${outputTarget?.label ?? 'Vout'}`,
      points,
      timeSpanMs: windowSec * 1000,
    };
  }, [oscilloscopeComponents, circuit, simRunning]);

  // Components with notable simulated outputs for the bottom readout strip
  const outputComponents = useMemo(
    () =>
      circuit.components.filter(
        (c) =>
          c.type === 'led' ||
          c.type === 'bulb' ||
          c.type === 'buzzer' ||
          c.type === 'dc-motor' ||
          c.type === 'multimeter' ||
          c.type === 'oscilloscope' ||
          c.type === 'logic-probe' ||
          c.type === 'npn-transistor' ||
          c.type.startsWith('gate-')
      ),
    [circuit.components]
  );

  const anyBurst = useMemo(
    () => Object.values(simResult?.components ?? {}).some((s) => s.burst),
    [simResult]
  );

  // Compute hovered pin live info
  const hoveredPinInfo = useMemo(() => {
    if (!hoveredPin) return null;
    const comp = circuit.components.find((c) => c.id === hoveredPin.componentId);
    if (!comp) return null;
    const pin = CATALOG_MAP[comp.type]?.pins.find((p) => p.id === hoveredPin.pinId);
    if (!pin) return null;
    const voltage = simRunning ? simResult?.nodeVoltages[`${comp.id}:${pin.id}`] : undefined;
    return {
      label: `${comp.label} · ${pin.label}`,
      voltage,
    };
  }, [hoveredPin, circuit.components, simRunning, simResult]);

  const viewBoxW = CANVAS_W / zoom;
  const viewBoxH = CANVAS_H / zoom;
  const viewBoxX = (CANVAS_W - viewBoxW) / 2;
  const viewBoxY = (CANVAS_H - viewBoxH) / 2;

  return (
    <div className="space-y-4">
      {/* =====================================================================
       * TOP TINKERCAD-STYLE WORKBENCH TOOLBAR
       * =================================================================== */}
      <div className="rounded-2xl glass-panel px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Context & Quick Starter Templates */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 pr-2 border-r border-slate-300/60 dark:border-white/10">
            <Layers className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
            <span className="text-sm font-bold text-slate-950 dark:text-white whitespace-nowrap">
              {contextTitle}
            </span>
          </div>

          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
            <span className="hidden sm:inline font-medium">Starter:</span>
            <select
              aria-label="Load starter circuit template"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  handleLoadTemplate(e.target.value);
                  e.target.value = '';
                }
              }}
              className="px-2.5 py-1.5 rounded-xl text-xs font-medium bg-white/80 dark:bg-slate-900/80 border border-slate-300/75 dark:border-white/12 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500 cursor-pointer max-w-[200px]"
            >
              <option value="">Switch circuit…</option>
              {templates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name}
                </option>
              ))}
            </select>
          </label>

          {exactTopicTemplate && (
            <button
              type="button"
              onClick={() => handleLoadTemplate(exactTopicTemplate.id)}
              title={`Reset to ${exactTopicTemplate.name}`}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold glass-subpanel text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/15 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Reset Topic</span>
            </button>
          )}
        </div>

        {/* Center: Edit Tools & Wire Colors */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={rotateSelected}
            disabled={!selectedCompId}
            title="Rotate selected component 90° (R)"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold glass-subpanel text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Rotate</span>
          </button>
          <button
            type="button"
            onClick={duplicateSelected}
            disabled={!selectedCompId}
            title="Duplicate selected component (Ctrl+D)"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold glass-subpanel text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={deleteSelected}
            disabled={!selectedCompId && !selectedWireId}
            title="Delete selected item (Del)"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold glass-subpanel text-red-600 dark:text-red-400 hover:bg-red-500/10 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            title="Undo (Ctrl+Z)"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold glass-subpanel text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>

          {/* Wire Color Swatches */}
          <div
            role="group"
            aria-label="Wire color selector"
            className="flex items-center gap-1 px-2 py-1 rounded-xl glass-subpanel ml-1"
          >
            {WIRE_COLORS.map((wc) => (
              <button
                key={wc.hex}
                type="button"
                title={`Wire color: ${wc.name}`}
                aria-label={`Set wire color to ${wc.name}`}
                onClick={() => {
                  setActiveWireColor(wc.hex);
                  if (selectedWireId) {
                    commitCircuit((prev) => ({
                      ...prev,
                      wires: prev.wires.map((w) =>
                        w.id === selectedWireId ? { ...w, color: wc.hex } : w
                      ),
                    }));
                  }
                }}
                className={`w-4 h-4 rounded-full transition-transform cursor-pointer ${
                  activeWireColor === wc.hex
                    ? 'ring-2 ring-cyan-500 ring-offset-1 ring-offset-white dark:ring-offset-slate-900 scale-110'
                    : 'hover:scale-110 opacity-85'
                }`}
                style={{ backgroundColor: wc.hex }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            title={soundEnabled ? 'Mute piezo buzzer sound' : 'Enable piezo buzzer sound'}
            className={`p-1.5 rounded-xl glass-subpanel transition-colors cursor-pointer ${
              soundEnabled
                ? 'text-amber-600 dark:text-amber-300 border-amber-500/40'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleClearCanvas}
            disabled={circuit.components.length === 0}
            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold glass-subpanel text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            Clear
          </button>
        </div>

        {/* Right: Save Project & Primary Start / Stop Simulation Button */}
        <div className="flex items-center gap-2 shrink-0">
          <SaveElectroGroundButton
            mode={category === 'analog' ? 'analog' : 'unified'}
            defaultName={initialProject?.name ?? sourceTopicTitle ?? contextTitle}
            sourceTopicId={topicId}
            sourceTopicTitle={sourceTopicTitle}
            existingProjectId={initialProject?.id}
            getPayload={() => ({
              payload: JSON.stringify(circuit),
              componentCount: circuit.components.length,
            })}
            onSaved={onProjectSaved}
          />
          <button
            type="button"
            onClick={() => {
              setWiringFrom(null);
              setWireWaypoints([]);
              if (!simRunning) {
                latchedBurstsRef.current = {};
                capVoltagesRef.current = {};
              }
              setSimRunning((r) => !r);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              simRunning
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-[0_8px_24px_-6px_rgba(245,158,11,0.55)]'
                : 'bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 shadow-[0_8px_24px_-6px_rgba(16,185,129,0.55)]'
            }`}
          >
            {simRunning ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop Simulation</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Start Simulation</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* =====================================================================
       * MAIN SPLIT WORKBENCH: LEFT CANVAS + RIGHT BASIC COMPONENTS SIDEBAR
       * =================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* LEFT / MAIN INTERACTIVE WORKBENCH CANVAS (8 cols on lg, 9 on xl) */}
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col gap-4">
          <div className="rounded-2xl glass-panel overflow-hidden flex flex-col">
            {/* Canvas Sub-header: Live Wiring Hint, Flow Mode, Zoom */}
            <div className="px-4 py-2 border-b border-slate-300/45 dark:border-white/10 bg-white/40 dark:bg-white/[0.025] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                {wiringFrom ? (
                  <span className="text-emerald-700 dark:text-emerald-300 font-semibold truncate">
                    Drawing wire — click a destination terminal pin (click canvas to bend, Esc to cancel)
                  </span>
                ) : hoveredPinInfo ? (
                  <span className="font-mono text-cyan-700 dark:text-cyan-300 font-medium truncate">
                    {hoveredPinInfo.label}
                    {hoveredPinInfo.voltage !== undefined && ` · ${hoveredPinInfo.voltage.toFixed(2)} V`}
                  </span>
                ) : (
                  <span className="text-slate-500 dark:text-slate-400 truncate">
                    {simRunning
                      ? 'Simulation live · Right-click any resistor or part to edit values live'
                      : 'Drag parts to move · Click pins to wire · Right-click any resistor to change Ω'}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div
                  role="group"
                  aria-label="Wire current animation"
                  className="hidden sm:inline-flex items-center gap-0.5 p-0.5 rounded-lg glass-subpanel"
                >
                  {(
                    [
                      { id: 'electrons', label: 'Electrons' },
                      { id: 'conventional', label: 'Conv.' },
                      { id: 'none', label: 'Off' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFlowMode(opt.id)}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                        flowMode === opt.id
                          ? 'bg-cyan-500/20 text-cyan-800 dark:text-cyan-200'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="inline-flex items-center gap-1 glass-subpanel rounded-lg px-1 py-0.5">
                  <button
                    type="button"
                    aria-label="Zoom out"
                    onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
                    className="p-1 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white cursor-pointer"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono text-[11px] tabular-nums w-9 text-center text-slate-700 dark:text-slate-300">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    aria-label="Zoom in"
                    onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
                    className="p-1 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Burst Recovery Banner */}
            {anyBurst && (
              <div className="px-4 py-2.5 bg-red-500/15 border-b border-red-500/35 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 text-red-700 dark:text-red-300 font-semibold">
                  <Flame className="w-4 h-4 shrink-0" />
                  <span>
                    Component damaged by overcurrent or overvoltage! Adjust resistance/voltage, then replace parts.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleReplaceBurst}
                  className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold cursor-pointer whitespace-nowrap"
                >
                  Replace Burst Parts
                </button>
              </div>
            )}

            {/* SVG Interactive Breadboard / Blueprint Stage */}
            <div
              ref={canvasWrapperRef}
              onDragOver={handleCanvasDragOver}
              onDrop={handleCanvasDrop}
              onContextMenu={(e) => {
                if (wiringFrom) {
                  e.preventDefault();
                  setWiringFrom(null);
                  setWireWaypoints([]);
                }
              }}
              className={`relative w-full bg-slate-100/80 dark:bg-[#050b18]/90 overflow-hidden ${
                isAnalogMode ? 'min-h-[360px] sm:min-h-[400px]' : 'min-h-[430px] sm:min-h-[480px]'
              }`}
            >
              <svg
                ref={svgRef}
                viewBox={`${viewBoxX} ${viewBoxY} ${viewBoxW} ${viewBoxH}`}
                className={`w-full block touch-none select-none ${
                  isAnalogMode ? 'h-[370px] sm:h-[410px]' : 'h-[450px] sm:h-[495px]'
                }`}
                onPointerMove={handleSvgPointerMove}
                onPointerUp={handleSvgPointerUp}
                onPointerLeave={handleSvgPointerUp}
                onClick={handleCanvasClick}
                role="application"
                aria-label="Interactive circuit builder workbench canvas"
              >
                <defs>
                  <pattern
                    id="sandbox-grid"
                    width={GRID_SIZE}
                    height={GRID_SIZE}
                    patternUnits="userSpaceOnUse"
                  >
                    <circle
                      cx="1.5"
                      cy="1.5"
                      r="1.05"
                      className="fill-slate-400/55 dark:fill-slate-700/75"
                    />
                  </pattern>
                </defs>

                <rect
                  x={-400}
                  y={-400}
                  width={CANVAS_W + 800}
                  height={CANVAS_H + 800}
                  fill="url(#sandbox-grid)"
                />

                {/* Layer 1 (Bottom): Breadboards so jumper wires and components always sit OVER the board */}
                {circuit.components
                  .filter((comp) => comp.type === 'breadboard')
                  .map((comp) => (
                    <SandboxComponentSvg
                      key={comp.id}
                      component={comp}
                      simState={simResult?.components[comp.id]}
                      simRunning={simRunning}
                      selected={selectedCompId === comp.id}
                      wiringFromPin={wiringFrom}
                      hoveredPin={hoveredPin}
                      motorAngle={motorAngle}
                      onPointerDownComponent={handlePointerDownComponent}
                      onContextMenuComponent={handleContextMenuComponent}
                      onClickInteractive={handleInteractiveClick}
                      onPinClick={handlePinClick}
                      onPinHover={setHoveredPin}
                    />
                  ))}

                {/* Layer 2 (Over Breadboard): Jumper Wires */}
                {circuit.wires.map((wire) => {
                  const fromComp = circuit.components.find((c) => c.id === wire.fromComponentId);
                  const toComp = circuit.components.find((c) => c.id === wire.toComponentId);
                  if (!fromComp || !toComp) return null;

                  const p1 = getPinWorldPosition(fromComp, wire.fromPinId);
                  const p2 = getPinWorldPosition(toComp, wire.toPinId);
                  const d = buildWirePath(p1, p2, wire.waypoints);
                  const isSel = selectedWireId === wire.id;
                  const wSim = simRunning ? simResult?.wires[wire.id] : undefined;
                  const isActiveWire = Boolean(wSim?.active);
                  const animDur = `${Math.max(0.75, Math.min(2.0, 1.4 / Math.max(0.4, (wSim?.currentMa ?? 10) / 15)))}s`;

                  return (
                    <g
                      key={wire.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedWireId(wire.id);
                        setSelectedCompId(null);
                      }}
                      className={wiringFrom ? 'pointer-events-none' : 'cursor-pointer'}
                    >
                      {/* Hit target (kept compact so nearby breadboard holes remain unobstructed) */}
                      <path
                        d={d}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={9}
                        style={{ pointerEvents: wiringFrom ? 'none' : 'stroke' }}
                      />

                      {/* Selection glow */}
                      {isSel && (
                        <path
                          d={d}
                          fill="none"
                          stroke="#22d3ee"
                          strokeWidth={8}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          opacity={0.48}
                          className="pointer-events-none"
                        />
                      )}

                      {/* Subtle elevation shadow so jumper wires visually sit above breadboard */}
                      <path
                        d={d}
                        fill="none"
                        stroke="rgba(15, 23, 42, 0.28)"
                        strokeWidth={isSel ? 5.6 : 4.6}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        transform="translate(0, 1.4)"
                        className="pointer-events-none"
                      />

                      {/* Insulated Tinkercad Jumper Wire */}
                      <path
                        d={d}
                        fill="none"
                        stroke={wire.color}
                        strokeWidth={isSel ? 4.2 : 3.2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="pointer-events-none"
                      />

                      {/* Jumper plug end-caps where wire enters breadboard/pin */}
                      <circle
                        cx={p1.x}
                        cy={p1.y}
                        r={2.5}
                        fill={wire.color}
                        stroke="#0f172a"
                        strokeWidth={0.8}
                        className="pointer-events-none"
                      />
                      <circle
                        cx={p2.x}
                        cy={p2.y}
                        r={2.5}
                        fill={wire.color}
                        stroke="#0f172a"
                        strokeWidth={0.8}
                        className="pointer-events-none"
                      />

                      {/* Animated current flow particles when simulation is active */}
                      {simRunning && isActiveWire && flowMode !== 'none' && (
                        <path
                          d={d}
                          fill="none"
                          stroke={flowMode === 'electrons' ? '#38bdf8' : '#fbbf24'}
                          strokeWidth={flowMode === 'electrons' ? 4.2 : 2.6}
                          strokeDasharray={flowMode === 'electrons' ? '0.5 23.5' : '6 18'}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className={`pointer-events-none ${
                            flowMode === 'electrons'
                              ? wSim?.reverseDirection
                                ? 'wire-flow-forward'
                                : 'wire-flow-reverse'
                              : wSim?.reverseDirection
                                ? 'wire-flow-reverse'
                                : 'wire-flow-forward'
                          }`}
                          style={{ '--flow-duration': animDur } as React.CSSProperties}
                        />
                      )}
                    </g>
                  );
                })}

                {/* Layer 3: Electronic Components (over breadboard & wire terminations) */}
                {circuit.components
                  .filter((comp) => comp.type !== 'breadboard')
                  .map((comp) => (
                    <SandboxComponentSvg
                      key={comp.id}
                      component={comp}
                      simState={simResult?.components[comp.id]}
                      simRunning={simRunning}
                      selected={selectedCompId === comp.id}
                      wiringFromPin={wiringFrom}
                      hoveredPin={hoveredPin}
                      motorAngle={motorAngle}
                      onPointerDownComponent={handlePointerDownComponent}
                      onContextMenuComponent={handleContextMenuComponent}
                      onClickInteractive={handleInteractiveClick}
                      onPinClick={handlePinClick}
                      onPinHover={setHoveredPin}
                    />
                  ))}

                {/* Layer 4 (Top): Active Preview Wire while Drawing (DOM-updated via ref for zero lag) */}
                {wiringFrom && (
                  <path
                    ref={previewWireRef}
                    d=""
                    fill="none"
                    stroke={activeWireColor}
                    strokeWidth={3.2}
                    strokeDasharray="6 4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="pointer-events-none"
                  />
                )}
              </svg>

              {/* Right-Click Live Value Editor Popover (works during active simulation!) */}
              {contextEditor && contextEditorComp && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  onContextMenu={(e) => e.preventDefault()}
                  style={{ left: contextEditor.x, top: contextEditor.y }}
                  className="absolute z-30 w-[268px] rounded-2xl border border-cyan-500/45 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-2xl p-3.5 space-y-3 popover-enter"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                        Live Quick Edit {simRunning ? '· Running' : ''}
                      </div>
                      <div className="text-xs font-bold text-slate-950 dark:text-white truncate">
                        {contextEditorComp.label} — {CATALOG_MAP[contextEditorComp.type].shortName}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setContextEditor(null)}
                      aria-label="Close quick editor"
                      className="p-1 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {contextEditorComp.type === 'resistor' && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                          Resistance (Ω)
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={10000000}
                          value={contextEditorComp.props.resistance ?? 330}
                          onChange={(e) =>
                            updateComponent(contextEditorComp.id, (c) => ({
                              ...c,
                              props: { ...c.props, resistance: Math.max(1, Number(e.target.value) || 1) },
                            }))
                          }
                          className="w-24 px-2 py-1 rounded-lg text-xs font-mono text-right bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-white/15 text-slate-950 dark:text-white"
                        />
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        step={0.02}
                        value={Math.log10(Math.max(10, Math.min(100000, contextEditorComp.props.resistance ?? 330)))}
                        onChange={(e) => {
                          const ohms = Math.round(Math.pow(10, Number(e.target.value)));
                          updateComponent(contextEditorComp.id, (c) => ({
                            ...c,
                            props: { ...c.props, resistance: ohms },
                          }));
                        }}
                        className="lab-slider w-full"
                      />
                      <div className="flex flex-wrap gap-1">
                        {E12_QUICK_OHMS.map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() =>
                              updateComponent(contextEditorComp.id, (c) => ({
                                ...c,
                                props: { ...c.props, resistance: val },
                              }))
                            }
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono cursor-pointer transition-colors ${
                              contextEditorComp.props.resistance === val
                                ? 'bg-cyan-500 text-slate-950 font-bold'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-cyan-500/20'
                            }`}
                          >
                            {formatResistance(val)}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5 pt-0.5">
                        {getResistorColorCode(contextEditorComp.props.resistance ?? 330).bands.map((b, i) => (
                          <span
                            key={i}
                            className="h-2.5 flex-1 rounded-sm border border-black/20"
                            style={{ backgroundColor: b.hex }}
                            title={b.name}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {(contextEditorComp.type === 'dc-supply' ||
                    contextEditorComp.type === 'battery-9v' ||
                    contextEditorComp.type === 'coin-cell') && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600 dark:text-slate-300">Voltage</span>
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-300">
                          {(contextEditorComp.props.voltage ?? 5).toFixed(1)} V
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={24}
                        step={0.5}
                        value={contextEditorComp.props.voltage ?? 5}
                        onChange={(e) =>
                          updateComponent(contextEditorComp.id, (c) => ({
                            ...c,
                            props: { ...c.props, voltage: Number(e.target.value) },
                          }))
                        }
                        className="lab-slider w-full"
                      />
                    </div>
                  )}

                  {contextEditorComp.type === 'ac-source' && (
                    <div className="space-y-2">
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-600 dark:text-slate-300">Peak Amplitude</span>
                          <span className="font-mono font-bold text-cyan-600 dark:text-cyan-300">
                            {(contextEditorComp.props.voltage ?? 5).toFixed(1)} Vpk
                          </span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={20}
                          step={0.5}
                          value={contextEditorComp.props.voltage ?? 5}
                          onChange={(e) =>
                            updateComponent(contextEditorComp.id, (c) => ({
                              ...c,
                              props: { ...c.props, voltage: Number(e.target.value) },
                            }))
                          }
                          className="lab-slider w-full"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-600 dark:text-slate-300">Frequency</span>
                          <span className="font-mono font-bold text-cyan-600 dark:text-cyan-300">
                            {contextEditorComp.props.frequency ?? 100} Hz
                          </span>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={2000}
                          step={10}
                          value={contextEditorComp.props.frequency ?? 100}
                          onChange={(e) =>
                            updateComponent(contextEditorComp.id, (c) => ({
                              ...c,
                              props: { ...c.props, frequency: Number(e.target.value) },
                            }))
                          }
                          className="lab-slider w-full"
                        />
                      </div>
                    </div>
                  )}

                  {contextEditorComp.type === 'capacitor' && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600 dark:text-slate-300">Capacitance</span>
                        <span className="font-mono font-bold text-cyan-600 dark:text-cyan-300">
                          {contextEditorComp.props.capacitance ?? 100} µF
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={1000}
                        step={1}
                        value={contextEditorComp.props.capacitance ?? 100}
                        onChange={(e) =>
                          updateComponent(contextEditorComp.id, (c) => ({
                            ...c,
                            props: { ...c.props, capacitance: Number(e.target.value) },
                          }))
                        }
                        className="lab-slider w-full"
                      />
                    </div>
                  )}

                  {contextEditorComp.type === 'inductor' && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600 dark:text-slate-300">Inductance</span>
                        <span className="font-mono font-bold text-cyan-600 dark:text-cyan-300">
                          {contextEditorComp.props.inductance ?? 10} mH
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={500}
                        step={1}
                        value={contextEditorComp.props.inductance ?? 10}
                        onChange={(e) =>
                          updateComponent(contextEditorComp.id, (c) => ({
                            ...c,
                            props: { ...c.props, inductance: Number(e.target.value) },
                          }))
                        }
                        className="lab-slider w-full"
                      />
                    </div>
                  )}

                  {contextEditorComp.type === 'zener' && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-300">Breakdown Vz</span>
                      <select
                        value={contextEditorComp.props.zenerVoltage ?? 5.1}
                        onChange={(e) =>
                          updateComponent(contextEditorComp.id, (c) => ({
                            ...c,
                            props: { ...c.props, zenerVoltage: Number(e.target.value) },
                          }))
                        }
                        className="px-2 py-1 rounded-lg text-xs font-mono bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-white/15"
                      >
                        <option value={3.3}>3.3 V</option>
                        <option value={5.1}>5.1 V</option>
                        <option value={6.8}>6.8 V</option>
                        <option value={9.1}>9.1 V</option>
                        <option value={12}>12.0 V</option>
                      </select>
                    </div>
                  )}

                  {contextEditorComp.type === 'potentiometer' && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600 dark:text-slate-300">Wiper</span>
                        <span className="font-mono font-bold text-cyan-600 dark:text-cyan-300">
                          {Math.round((contextEditorComp.props.wiper ?? 0.5) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round((contextEditorComp.props.wiper ?? 0.5) * 100)}
                        onChange={(e) =>
                          updateComponent(contextEditorComp.id, (c) => ({
                            ...c,
                            props: { ...c.props, wiper: Number(e.target.value) / 100 },
                          }))
                        }
                        className="lab-slider w-full"
                      />
                    </div>
                  )}

                  {contextEditorComp.type === 'ldr' && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600 dark:text-slate-300">Light Level</span>
                        <span className="font-mono font-bold text-amber-600 dark:text-amber-300">
                          {contextEditorComp.props.lightLevel ?? 40}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={contextEditorComp.props.lightLevel ?? 40}
                        onChange={(e) =>
                          updateComponent(contextEditorComp.id, (c) => ({
                            ...c,
                            props: { ...c.props, lightLevel: Number(e.target.value) },
                          }))
                        }
                        className="lab-slider w-full"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCompId(contextEditorComp.id);
                        commitCircuit((prev) => ({
                          ...prev,
                          components: prev.components.map((c) =>
                            c.id === contextEditorComp.id
                              ? { ...c, rotation: ((c.rotation + 90) % 360) as 0 | 90 | 180 | 270 }
                              : c
                          ),
                        }));
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                    >
                      <RotateCw className="w-3 h-3" />
                      <span>Rotate 90°</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = contextEditorComp.id;
                        commitCircuit((prev) => ({
                          components: prev.components.filter((c) => c.id !== targetId),
                          wires: prev.wires.filter(
                            (w) => w.fromComponentId !== targetId && w.toComponentId !== targetId
                          ),
                        }));
                        setSelectedCompId(null);
                        setContextEditor(null);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-red-500/15 text-red-600 dark:text-red-300 hover:bg-red-500/25 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Empty Workbench Welcome Overlay */}
              {circuit.components.length === 0 && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
                  <div className="pointer-events-auto max-w-md rounded-2xl glass-panel p-6 text-center space-y-3.5">
                    <div className="w-11 h-11 mx-auto rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-cyan-300">
                      <Zap className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-slate-950 dark:text-white">
                      Electro-Ground Workbench
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      Drag or click components from the side panel to assemble your circuit, click any terminal pins to wire, or load this topic&apos;s starter circuit below.
                    </p>
                    {primaryTemplate && (
                      <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleLoadTemplate(primaryTemplate.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 text-xs font-bold hover:from-cyan-400 hover:to-emerald-400 transition-all cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Load Starter: {primaryTemplate.name}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* =================================================================
           * ALWAYS-VISIBLE REAL-TIME INPUT & OUTPUT WAVEFORM GRAPH (Analog Mode)
           * =============================================================== */}
          {(isAnalogMode || oscilloscopeComponents.length > 0) && (
            <WaveformPanel
              title={realtimeIoWaveform.title}
              subtitle={realtimeIoWaveform.subtitle}
              points={realtimeIoWaveform.points}
              inputLabel={realtimeIoWaveform.inputLabel}
              outputLabel={realtimeIoWaveform.outputLabel}
              timeSpanMs={realtimeIoWaveform.timeSpanMs}
            />
          )}

          {/* =================================================================
           * LIVE SIMULATED OUTPUTS & DIAGNOSTICS PANEL
           * =============================================================== */}
          <div className="rounded-2xl glass-panel p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                  Simulated Outputs &amp; Telemetry
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {simRunning
                    ? 'Real-time nodal voltages, branch currents, and component output states.'
                    : 'Press Start Simulation to solve your assembled circuit and view live outputs.'}
                </p>
              </div>

              <div className="flex items-center gap-5 text-xs">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Parts: </span>
                  <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                    {circuit.components.length}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Wires: </span>
                  <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                    {circuit.wires.length}
                  </span>
                </div>
                {simRunning && simResult && (
                  <>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Supply I: </span>
                      <span className="font-mono font-bold tabular-nums text-cyan-700 dark:text-cyan-300">
                        {simResult.totalSupplyCurrentMa >= 1000
                          ? `${(simResult.totalSupplyCurrentMa / 1000).toFixed(2)} A`
                          : `${simResult.totalSupplyCurrentMa.toFixed(1)} mA`}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Power: </span>
                      <span className="font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                        {simResult.totalPowerMw >= 1000
                          ? `${(simResult.totalPowerMw / 1000).toFixed(2)} W`
                          : `${simResult.totalPowerMw.toFixed(0)} mW`}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Diagnostics / Warnings */}
            {simRunning && simResult && simResult.diagnostics.length > 0 && (
              <div className="space-y-2">
                {simResult.diagnostics.map((diag, i) => (
                  <div
                    key={i}
                    className={`rounded-xl px-3.5 py-2.5 flex items-start gap-2.5 text-xs ${
                      diag.level === 'danger'
                        ? 'bg-red-500/12 border border-red-500/35 text-red-800 dark:text-red-200'
                        : 'bg-amber-500/12 border border-amber-500/35 text-amber-800 dark:text-amber-200'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{diag.message}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Live Output Device Readouts */}
            {outputComponents.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                {outputComponents.map((comp) => {
                  const st = simRunning ? simResult?.components[comp.id] : undefined;
                  const stateLabel = !simRunning
                    ? 'IDLE'
                    : st?.burst
                      ? 'BURST'
                      : comp.type === 'multimeter' || comp.type === 'oscilloscope'
                        ? (st?.readingText ?? '0.00')
                        : comp.type === 'dc-motor'
                          ? (st?.readingText ?? '0 RPM')
                          : comp.type === 'logic-probe' || comp.type.startsWith('gate-')
                            ? st?.logicHigh
                              ? 'HIGH (1)'
                              : 'LOW (0)'
                            : comp.type === 'npn-transistor'
                              ? st?.active
                                ? 'CONDUCTING'
                                : 'CUTOFF'
                              : st?.active
                                ? 'ACTIVE'
                                : 'OFF';

                  const stateColor = !simRunning
                    ? 'text-slate-500 dark:text-slate-400'
                    : st?.burst
                      ? 'text-red-600 dark:text-red-400'
                      : st?.active || st?.logicHigh
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-slate-600 dark:text-slate-400';

                  return (
                    <button
                      key={comp.id}
                      type="button"
                      onClick={() => {
                        setSelectedCompId(comp.id);
                        setSelectedWireId(null);
                      }}
                      className={`text-left rounded-xl p-3 glass-subpanel transition-colors cursor-pointer ${
                        selectedCompId === comp.id ? 'border-cyan-500/60' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-900 dark:text-white truncate">
                          {comp.label}
                        </span>
                        <span className={`font-mono font-bold text-[11px] tabular-nums ${stateColor}`}>
                          {stateLabel}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        <span>{simRunning && st ? `${st.voltageAcross.toFixed(2)} V` : '— V'}</span>
                        <span>{simRunning && st ? `${Math.abs(st.currentMa).toFixed(1)} mA` : '— mA'}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAnalogMode
                  ? 'Add output or test components (Oscilloscope, Multimeter, LED, DC Motor, Buzzer, Light Bulb) to observe live waveforms and metrics here.'
                  : 'Add output components (LED, Multimeter, Oscilloscope, DC Motor, Buzzer, Light Bulb, Logic Probe) to observe live simulated metrics here.'}
              </p>
            )}
          </div>
        </div>

        {/* ===================================================================
         * STICKY RIGHT SIDEBAR: LIVE VALUE EDITOR & BASIC COMPONENTS (NO SCROLL)
         * ================================================================= */}
        <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-20 self-start rounded-2xl glass-panel flex flex-col overflow-hidden lg:max-h-[calc(100vh-5.75rem)]">
          {/* Sidebar Mode Switcher: Edit Values vs Add Parts */}
          <div className="p-2.5 border-b border-slate-300/45 dark:border-white/10 bg-white/40 dark:bg-white/[0.02] shrink-0">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl glass-subpanel">
              <button
                type="button"
                onClick={() => setSidebarTab('values')}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  sidebarTab === 'values'
                    ? 'bg-cyan-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Edit Values</span>
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab('parts')}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  sidebarTab === 'parts'
                    ? 'bg-cyan-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Add Parts</span>
              </button>
            </div>
          </div>

          {sidebarTab === 'values' ? (
            <div className="overflow-y-auto flex-1 divide-y divide-slate-300/45 dark:divide-white/10">
              {/* Selected Component Inspector */}
              {selectedComp && (
                <div className="p-4 bg-cyan-500/[0.06] dark:bg-cyan-400/[0.05] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
                    Component Properties
                  </div>
                  <div className="text-sm font-bold text-slate-950 dark:text-white">
                    {CATALOG_MAP[selectedComp.type].name}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={rotateSelected}
                    title="Rotate 90°"
                    className="p-1.5 rounded-lg glass-subpanel text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={deleteSelected}
                    title="Delete component"
                    className="p-1.5 rounded-lg glass-subpanel text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Editable Label */}
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-600 dark:text-slate-400 w-16 shrink-0">
                  Name
                </label>
                <input
                  type="text"
                  value={selectedComp.label}
                  onChange={(e) =>
                    updateComponent(selectedComp.id, (c) => ({ ...c, label: e.target.value }))
                  }
                  className="flex-1 px-2.5 py-1 rounded-lg text-xs font-mono bg-white/80 dark:bg-slate-900/80 border border-slate-300/75 dark:border-white/15 text-slate-900 dark:text-white"
                />
              </div>

              {/* Type-Specific Properties */}
              {(selectedComp.type === 'battery-9v' ||
                selectedComp.type === 'dc-supply' ||
                selectedComp.type === 'coin-cell') && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-400">Voltage</span>
                    <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                      {(selectedComp.props.voltage ?? 9).toFixed(1)} V
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={24}
                    step={0.5}
                    value={selectedComp.props.voltage ?? 9}
                    onChange={(e) =>
                      updateComponent(selectedComp.id, (c) => ({
                        ...c,
                        props: { ...c.props, voltage: Number(e.target.value) },
                      }))
                    }
                    className="lab-slider w-full"
                  />
                </div>
              )}

              {selectedComp.type === 'resistor' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-600 dark:text-slate-400">Resistance (Ω)</span>
                    <input
                      type="number"
                      min={1}
                      max={10000000}
                      value={selectedComp.props.resistance ?? 330}
                      onChange={(e) =>
                        updateComponent(selectedComp.id, (c) => ({
                          ...c,
                          props: { ...c.props, resistance: Math.max(1, Number(e.target.value) || 1) },
                        }))
                      }
                      className="w-24 px-2 py-1 rounded-lg text-xs font-mono text-right bg-white/80 dark:bg-slate-900/80 border border-slate-300/75 dark:border-white/15 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {[100, 220, 330, 1000, 4700, 10000].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() =>
                          updateComponent(selectedComp.id, (c) => ({
                            ...c,
                            props: { ...c.props, resistance: val },
                          }))
                        }
                        className={`px-2 py-0.5 rounded-md text-[11px] font-mono cursor-pointer ${
                          selectedComp.props.resistance === val
                            ? 'bg-cyan-500/20 text-cyan-800 dark:text-cyan-200 border border-cyan-500/40'
                            : 'glass-subpanel text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {formatResistance(val)}
                      </button>
                    ))}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Bands: {getResistorColorCode(selectedComp.props.resistance ?? 330).label}
                  </div>
                </div>
              )}

              {selectedComp.type === 'potentiometer' && (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-400">Wiper Position</span>
                    <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                      {Math.round((selectedComp.props.wiper ?? 0.5) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round((selectedComp.props.wiper ?? 0.5) * 100)}
                    onChange={(e) =>
                      updateComponent(selectedComp.id, (c) => ({
                        ...c,
                        props: { ...c.props, wiper: Number(e.target.value) / 100 },
                      }))
                    }
                    className="lab-slider w-full"
                  />
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-400">Total Ω</span>
                    <select
                      value={selectedComp.props.resistance ?? 10000}
                      onChange={(e) =>
                        updateComponent(selectedComp.id, (c) => ({
                          ...c,
                          props: { ...c.props, resistance: Number(e.target.value) },
                        }))
                      }
                      className="px-2 py-1 rounded-lg text-xs font-mono bg-white/80 dark:bg-slate-900/80 border border-slate-300/75 dark:border-white/15"
                    >
                      <option value={1000}>1 kΩ</option>
                      <option value={5000}>5 kΩ</option>
                      <option value={10000}>10 kΩ</option>
                      <option value={100000}>100 kΩ</option>
                    </select>
                  </div>
                </div>
              )}

              {selectedComp.type === 'capacitor' && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-400">Capacitance</span>
                    <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                      {selectedComp.props.capacitance ?? 100} µF
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={1000}
                    step={1}
                    value={selectedComp.props.capacitance ?? 100}
                    onChange={(e) =>
                      updateComponent(selectedComp.id, (c) => ({
                        ...c,
                        props: { ...c.props, capacitance: Number(e.target.value) },
                      }))
                    }
                    className="lab-slider w-full"
                  />
                </div>
              )}

              {selectedComp.type === 'inductor' && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-400">Inductance</span>
                    <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                      {selectedComp.props.inductance ?? 10} mH
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={500}
                    step={1}
                    value={selectedComp.props.inductance ?? 10}
                    onChange={(e) =>
                      updateComponent(selectedComp.id, (c) => ({
                        ...c,
                        props: { ...c.props, inductance: Number(e.target.value) },
                      }))
                    }
                    className="lab-slider w-full"
                  />
                  <div className="flex flex-wrap gap-1">
                    {[1, 10, 47, 100, 220].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() =>
                          updateComponent(selectedComp.id, (c) => ({
                            ...c,
                            props: { ...c.props, inductance: val },
                          }))
                        }
                        className={`px-2 py-0.5 rounded-md text-[11px] font-mono cursor-pointer ${
                          (selectedComp.props.inductance ?? 10) === val
                            ? 'bg-cyan-500/20 text-cyan-800 dark:text-cyan-200 border border-cyan-500/40'
                            : 'glass-subpanel text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {val} mH
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {selectedComp.type === 'ac-source' && (
                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-400">Peak Amplitude</span>
                      <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                        {(selectedComp.props.voltage ?? 5).toFixed(1)} Vpk
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={20}
                      step={0.5}
                      value={selectedComp.props.voltage ?? 5}
                      onChange={(e) =>
                        updateComponent(selectedComp.id, (c) => ({
                          ...c,
                          props: { ...c.props, voltage: Number(e.target.value) },
                        }))
                      }
                      className="lab-slider w-full"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-400">Frequency</span>
                      <span className="font-mono font-bold tabular-nums text-cyan-700 dark:text-cyan-300">
                        {selectedComp.props.frequency ?? 100} Hz
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={2000}
                      step={10}
                      value={selectedComp.props.frequency ?? 100}
                      onChange={(e) =>
                        updateComponent(selectedComp.id, (c) => ({
                          ...c,
                          props: { ...c.props, frequency: Number(e.target.value) },
                        }))
                      }
                      className="lab-slider w-full"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-slate-600 dark:text-slate-400">Waveform Shape</span>
                    <div className="grid grid-cols-3 gap-1">
                      {(['sine', 'square', 'triangle'] as const).map((shape) => (
                        <button
                          key={shape}
                          type="button"
                          onClick={() =>
                            updateComponent(selectedComp.id, (c) => ({
                              ...c,
                              props: { ...c.props, waveformType: shape },
                            }))
                          }
                          className={`px-2 py-1 rounded-lg text-[11px] font-semibold capitalize cursor-pointer ${
                            (selectedComp.props.waveformType ?? 'sine') === shape
                              ? 'bg-cyan-500/20 text-cyan-800 dark:text-cyan-200 border border-cyan-500/40'
                              : 'glass-subpanel text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {shape}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {selectedComp.type === 'oscilloscope' && (
                <div className="space-y-2">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-400">Timebase</span>
                      <span className="font-mono font-bold tabular-nums text-cyan-700 dark:text-cyan-300">
                        {selectedComp.props.timebaseMs ?? 5} ms/div
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={50}
                      step={1}
                      value={selectedComp.props.timebaseMs ?? 5}
                      onChange={(e) =>
                        updateComponent(selectedComp.id, (c) => ({
                          ...c,
                          props: { ...c.props, timebaseMs: Number(e.target.value) },
                        }))
                      }
                      className="lab-slider w-full"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Connect <strong>GND</strong> to circuit ground, <strong>CH1</strong> to input, and <strong>CH2</strong> to output to compare waveforms live below the canvas.
                  </p>
                </div>
              )}

              {selectedComp.type === 'breadboard' && (
                <div className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  <p>
                    Full-size ABS breadboard: top &amp; bottom <strong className="text-red-600 dark:text-red-400">Red (+)</strong> and <strong className="text-blue-600 dark:text-blue-400">Blue (−)</strong> power rails connect horizontally across all 12 tie-points.
                  </p>
                  <p>
                    Columns <strong>1–15</strong> have 3 vertically linked holes above (rows A–C) and 3 below (rows F–H), isolated across the center DIP trench.
                  </p>
                </div>
              )}

              {selectedComp.type === 'zener' && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-400">Breakdown Vz</span>
                  <select
                    value={selectedComp.props.zenerVoltage ?? 5.1}
                    onChange={(e) =>
                      updateComponent(selectedComp.id, (c) => ({
                        ...c,
                        props: { ...c.props, zenerVoltage: Number(e.target.value) },
                      }))
                    }
                    className="px-2 py-1 rounded-lg text-xs font-mono bg-white/80 dark:bg-slate-900/80 border border-slate-300/75 dark:border-white/15"
                  >
                    <option value={3.3}>3.3 V</option>
                    <option value={5.1}>5.1 V</option>
                    <option value={6.8}>6.8 V</option>
                    <option value={9.1}>9.1 V</option>
                    <option value={12}>12.0 V</option>
                  </select>
                </div>
              )}

              {selectedComp.type === 'led' && (
                <div className="space-y-1.5">
                  <span className="text-xs text-slate-600 dark:text-slate-400">LED Color</span>
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: 'red', label: 'Red', bg: '#ef4444' },
                        { id: 'emerald', label: 'Green', bg: '#22c55e' },
                        { id: 'amber', label: 'Yellow', bg: '#f59e0b' },
                        { id: 'sky', label: 'Blue', bg: '#0ea5e9' },
                        { id: 'white', label: 'White', bg: '#e2e8f0' },
                      ] as Array<{ id: LedColorOption; label: string; bg: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        title={opt.label}
                        onClick={() =>
                          updateComponent(selectedComp.id, (c) => ({
                            ...c,
                            props: { ...c.props, ledColor: opt.id },
                          }))
                        }
                        className={`w-6 h-6 rounded-full cursor-pointer border border-slate-400/50 ${
                          selectedComp.props.ledColor === opt.id
                            ? 'ring-2 ring-cyan-500 ring-offset-1 ring-offset-white dark:ring-offset-slate-900'
                            : ''
                        }`}
                        style={{ backgroundColor: opt.bg }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {selectedComp.type === 'multimeter' && (
                <div className="space-y-1.5">
                  <span className="text-xs text-slate-600 dark:text-slate-400">Measurement Mode</span>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'voltage', label: 'Voltage (V)' },
                        { id: 'current', label: 'Current (A)' },
                        { id: 'resistance', label: 'Ohms (Ω)' },
                      ] as Array<{ id: MultimeterMode; label: string }>
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          updateComponent(selectedComp.id, (c) => ({
                            ...c,
                            props: { ...c.props, multimeterMode: m.id },
                          }))
                        }
                        className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          (selectedComp.props.multimeterMode ?? 'voltage') === m.id
                            ? 'bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-500/40'
                            : 'glass-subpanel text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {(selectedComp.type === 'switch' || selectedComp.type === 'pushbutton') && (
                <button
                  type="button"
                  onClick={() =>
                    updateComponent(selectedComp.id, (c) => ({
                      ...c,
                      props: { ...c.props, closed: !c.props.closed },
                    }))
                  }
                  className={`w-full py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    selectedComp.props.closed
                      ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-500/40'
                      : 'glass-subpanel text-slate-700 dark:text-slate-300'
                  }`}
                >
                  State: {selectedComp.props.closed ? 'CLOSED (ON)' : 'OPEN (OFF)'} — Click to Toggle
                </button>
              )}

              {selectedComp.type === 'logic-input' && (
                <button
                  type="button"
                  onClick={() =>
                    updateComponent(selectedComp.id, (c) => ({
                      ...c,
                      props: { ...c.props, logicHigh: !c.props.logicHigh },
                    }))
                  }
                  className={`w-full py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    selectedComp.props.logicHigh
                      ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-500/40'
                      : 'glass-subpanel text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Logic Level: {selectedComp.props.logicHigh ? 'HIGH (1 · 5V)' : 'LOW (0 · 0V)'}
                </button>
              )}

              {selectedComp.type === 'ldr' && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-400">Ambient Light</span>
                    <span className="font-mono font-bold tabular-nums text-amber-700 dark:text-amber-300">
                      {selectedComp.props.lightLevel ?? 40}% ({formatResistance(computeLdrResistance(selectedComp.props.lightLevel ?? 40))})
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={selectedComp.props.lightLevel ?? 40}
                    onChange={(e) =>
                      updateComponent(selectedComp.id, (c) => ({
                        ...c,
                        props: { ...c.props, lightLevel: Number(e.target.value) },
                      }))
                    }
                    className="lab-slider w-full"
                  />
                </div>
              )}

              {selectedComp.type === 'thermistor' && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-400">Temperature</span>
                    <span className="font-mono font-bold tabular-nums text-red-600 dark:text-red-400">
                      {selectedComp.props.temperature ?? 25}°C ({formatResistance(computeNtcResistance(selectedComp.props.temperature ?? 25))})
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={selectedComp.props.temperature ?? 25}
                    onChange={(e) =>
                      updateComponent(selectedComp.id, (c) => ({
                        ...c,
                        props: { ...c.props, temperature: Number(e.target.value) },
                      }))
                    }
                    className="lab-slider w-full"
                  />
                </div>
              )}
            </div>
          )}

              {selectedWire && !selectedComp && (
                <div className="p-4 bg-cyan-500/[0.06] flex items-center justify-between gap-2">
                  <div className="text-xs">
                    <div className="font-bold text-slate-950 dark:text-white">Selected Wire</div>
                    <div className="text-slate-500 dark:text-slate-400">Pick a color above or delete</div>
                  </div>
                  <button
                    type="button"
                    onClick={deleteSelected}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/15 text-red-700 dark:text-red-300 text-xs font-semibold hover:bg-red-500/25 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              )}

              {/* Quick Live Component Value Tuners (Right Next to Canvas & Live Graph) */}
              <div className="p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    Live Circuit Values
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    Right-click any resistor too
                  </span>
                </div>

                {editableCircuitComponents.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Add resistors, supplies, capacitors, or sensors from the <strong>Add Parts</strong> tab to tune values here in real time.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {editableCircuitComponents.map((comp) => (
                      <div
                        key={comp.id}
                        onClick={() => {
                          setSelectedCompId(comp.id);
                          setSelectedWireId(null);
                        }}
                        className={`rounded-xl p-2.5 glass-subpanel space-y-1.5 cursor-pointer transition-colors ${
                          selectedCompId === comp.id ? 'border-cyan-500/60 bg-cyan-500/[0.07]' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-900 dark:text-white truncate">
                            {comp.label}{' '}
                            <span className="font-normal text-[11px] text-slate-500 dark:text-slate-400">
                              ({CATALOG_MAP[comp.type].shortName})
                            </span>
                          </span>
                          <span className="font-mono font-bold text-[11px] tabular-nums text-cyan-700 dark:text-cyan-300 shrink-0">
                            {comp.type === 'resistor'
                              ? formatResistance(comp.props.resistance ?? 330)
                              : comp.type === 'ac-source'
                                ? `${(comp.props.voltage ?? 5).toFixed(1)}V · ${comp.props.frequency ?? 100}Hz`
                                : comp.type === 'dc-supply' || comp.type === 'battery-9v' || comp.type === 'coin-cell'
                                  ? `${(comp.props.voltage ?? 5).toFixed(1)} V`
                                  : comp.type === 'capacitor'
                                    ? `${comp.props.capacitance ?? 100} µF`
                                    : comp.type === 'inductor'
                                      ? `${comp.props.inductance ?? 10} mH`
                                      : comp.type === 'zener'
                                        ? `${comp.props.zenerVoltage ?? 5.1} V`
                                        : comp.type === 'potentiometer'
                                          ? `${Math.round((comp.props.wiper ?? 0.5) * 100)}%`
                                          : comp.type === 'ldr'
                                            ? `${comp.props.lightLevel ?? 40}%`
                                            : `${comp.props.temperature ?? 25}°C`}
                          </span>
                        </div>

                        {comp.type === 'resistor' && (
                          <input
                            type="range"
                            min={1}
                            max={5}
                            step={0.02}
                            value={Math.log10(Math.max(10, Math.min(100000, comp.props.resistance ?? 330)))}
                            onChange={(e) => {
                              const ohms = Math.round(Math.pow(10, Number(e.target.value)));
                              updateComponent(comp.id, (c) => ({
                                ...c,
                                props: { ...c.props, resistance: ohms },
                              }));
                            }}
                            className="lab-slider w-full"
                          />
                        )}
                        {(comp.type === 'dc-supply' || comp.type === 'battery-9v' || comp.type === 'coin-cell') && (
                          <input
                            type="range"
                            min={0}
                            max={24}
                            step={0.5}
                            value={comp.props.voltage ?? 5}
                            onChange={(e) =>
                              updateComponent(comp.id, (c) => ({
                                ...c,
                                props: { ...c.props, voltage: Number(e.target.value) },
                              }))
                            }
                            className="lab-slider w-full"
                          />
                        )}
                        {comp.type === 'ac-source' && (
                          <div className="space-y-1">
                            <input
                              type="range"
                              min={1}
                              max={20}
                              step={0.5}
                              value={comp.props.voltage ?? 5}
                              onChange={(e) =>
                                updateComponent(comp.id, (c) => ({
                                  ...c,
                                  props: { ...c.props, voltage: Number(e.target.value) },
                                }))
                              }
                              className="lab-slider w-full"
                            />
                            <input
                              type="range"
                              min={10}
                              max={2000}
                              step={10}
                              value={comp.props.frequency ?? 100}
                              onChange={(e) =>
                                updateComponent(comp.id, (c) => ({
                                  ...c,
                                  props: { ...c.props, frequency: Number(e.target.value) },
                                }))
                              }
                              className="lab-slider w-full"
                            />
                          </div>
                        )}
                        {comp.type === 'capacitor' && (
                          <input
                            type="range"
                            min={1}
                            max={1000}
                            step={1}
                            value={comp.props.capacitance ?? 100}
                            onChange={(e) =>
                              updateComponent(comp.id, (c) => ({
                                ...c,
                                props: { ...c.props, capacitance: Number(e.target.value) },
                              }))
                            }
                            className="lab-slider w-full"
                          />
                        )}
                        {comp.type === 'inductor' && (
                          <input
                            type="range"
                            min={1}
                            max={500}
                            step={1}
                            value={comp.props.inductance ?? 10}
                            onChange={(e) =>
                              updateComponent(comp.id, (c) => ({
                                ...c,
                                props: { ...c.props, inductance: Number(e.target.value) },
                              }))
                            }
                            className="lab-slider w-full"
                          />
                        )}
                        {comp.type === 'potentiometer' && (
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={Math.round((comp.props.wiper ?? 0.5) * 100)}
                            onChange={(e) =>
                              updateComponent(comp.id, (c) => ({
                                ...c,
                                props: { ...c.props, wiper: Number(e.target.value) / 100 },
                              }))
                            }
                            className="lab-slider w-full"
                          />
                        )}
                        {comp.type === 'ldr' && (
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={comp.props.lightLevel ?? 40}
                            onChange={(e) =>
                              updateComponent(comp.id, (c) => ({
                                ...c,
                                props: { ...c.props, lightLevel: Number(e.target.value) },
                              }))
                            }
                            className="lab-slider w-full"
                          />
                        )}
                        {comp.type === 'thermistor' && (
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={comp.props.temperature ?? 25}
                            onChange={(e) =>
                              updateComponent(comp.id, (c) => ({
                                ...c,
                                props: { ...c.props, temperature: Number(e.target.value) },
                              }))
                            }
                            className="lab-slider w-full"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Basic Components Sidebar Header & Search */}
              <div className="p-3.5 border-b border-slate-300/45 dark:border-white/10 space-y-2.5 shrink-0">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold tracking-wide text-slate-900 dark:text-white">
                    Basic Components
                  </h3>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {filteredCatalog.length} parts
                  </span>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search components…"
                    aria-label="Search basic components"
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl text-xs bg-white/80 dark:bg-slate-900/75 border border-slate-300/75 dark:border-white/12 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                {/* Category Filter Tabs */}
                <div className="flex flex-wrap gap-1">
                  {visibleCategories.map((cat) => {
                    const active = activeCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCategory(cat.id)}
                        className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-cyan-500/20 text-cyan-800 dark:text-cyan-200 border border-cyan-500/35'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white border border-transparent'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scrollable 2-Column Component Grid */}
              <div className="p-3 overflow-y-auto flex-1 grid grid-cols-2 gap-2.5 content-start">
                {filteredCatalog.map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('application/circuitlab-component', item.type);
                      e.dataTransfer.effectAllowed = 'copy';
                    }}
                    onClick={() => addComponent(item.type)}
                    title={`${item.name} — Click or drag onto canvas`}
                    className="group rounded-xl p-2.5 glass-subpanel hover:border-cyan-500/50 hover:bg-white/80 dark:hover:bg-white/[0.08] transition-all flex flex-col items-center gap-1.5 text-center cursor-grab active:cursor-grabbing"
                  >
                    <div className="w-full flex items-center justify-center">
                      <ComponentCatalogThumb type={item.type} />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 group-hover:text-cyan-700 dark:group-hover:text-cyan-300 leading-tight">
                      {item.shortName}
                    </span>
                  </button>
                ))}

                {filteredCatalog.length === 0 && (
                  <div className="col-span-2 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    No components match “{searchQuery}”.
                  </div>
                )}
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
};
