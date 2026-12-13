import { CATALOG_MAP } from './componentCatalog';
import {
  CircuitDiagnostic,
  ComponentSimState,
  LedColorOption,
  SandboxCircuit,
  SandboxComponent,
  SandboxSimResult,
  WireSimState,
} from './types';

const GMIN = 1e-9; // Tiny shunt conductance to guarantee non-singular nodal matrix
const R_OPEN = 1e8; // 100 MOhm
const R_CLOSED = 0.05; // 50 mOhm

const LED_VF: Record<LedColorOption, number> = {
  red: 2.0,
  amber: 2.1,
  emerald: 2.2,
  sky: 3.0,
  white: 3.1,
};

/**
 * Computes realistic LDR resistance from ambient light level (0% dark -> 100% bright).
 * 0% dark ≈ 100 kΩ, 50% room ≈ 3.2 kΩ, 100% sunlight ≈ 200 Ω.
 */
export function computeLdrResistance(lightLevel: number): number {
  const clamped = Math.max(0, Math.min(100, lightLevel));
  // Exponential curve from 100k down to 200 ohms
  return Math.round(100_000 * Math.pow(0.002, clamped / 100));
}

/**
 * Computes realistic 10k NTC thermistor resistance from temperature in °C (0..100 °C).
 * 25 °C ≈ 10 kΩ, 60 °C ≈ 2.5 kΩ, 90 °C ≈ 900 Ω.
 */
export function computeNtcResistance(tempC: number): number {
  const clamped = Math.max(0, Math.min(100, tempC));
  const beta = 3950;
  const tK = clamped + 273.15;
  const t0 = 298.15;
  return Math.round(10_000 * Math.exp(beta * (1 / tK - 1 / t0)));
}

/**
 * Disjoint Set (Union-Find) to collapse wired pins and tie-nodes into electrical nets.
 */
class UnionFind {
  private parent = new Map<string, string>();

  add(key: string) {
    if (!this.parent.has(key)) this.parent.set(key, key);
  }

  find(key: string): string {
    this.add(key);
    let root = key;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root)!;
    }
    let curr = key;
    while (curr !== root) {
      const next = this.parent.get(curr)!;
      this.parent.set(curr, root);
      curr = next;
    }
    return root;
  }

  union(a: string, b: string) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
}

/**
 * Gaussian elimination with partial pivoting for Ax = b.
 */
function solveLinearSystem(A: number[][], b: number[]): number[] {
  const n = b.length;
  if (n === 0) return [];

  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxVal) {
        maxVal = val;
        pivotRow = r;
      }
    }

    if (maxVal < 1e-14) {
      continue;
    }

    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }

    const pivot = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      if (Math.abs(factor) < 1e-16) continue;
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    const diag = M[i][i];
    if (Math.abs(diag) < 1e-14) {
      x[i] = 0;
      continue;
    }
    let sum = M[i][n];
    for (let j = i + 1; j < n; j++) {
      sum -= M[i][j] * x[j];
    }
    x[i] = Number.isFinite(sum / diag) ? sum / diag : 0;
  }
  return x;
}

function pinKey(compId: string, pinId: string): string {
  return `${compId}:${pinId}`;
}

function isLogicIc(type: SandboxComponent['type']): boolean {
  return (
    type === 'ic-7408' ||
    type === 'ic-7432' ||
    type === 'ic-7404' ||
    type === 'ic-7400' ||
    type === 'ic-7402' ||
    type === 'ic-7486'
  );
}

function isLogicGate(type: SandboxComponent['type']): boolean {
  return (
    type === 'gate-and' ||
    type === 'gate-or' ||
    type === 'gate-not' ||
    type === 'gate-nand' ||
    type === 'gate-nor' ||
    type === 'gate-xor' ||
    isLogicIc(type)
  );
}

interface IcGateSpec {
  inA: string;
  inB?: string;
  out: string;
}

const IC_GATE_SPECS: Record<
  'ic-7408' | 'ic-7432' | 'ic-7404' | 'ic-7400' | 'ic-7402' | 'ic-7486',
  IcGateSpec[]
> = {
  'ic-7408': [
    { inA: 'p1', inB: 'p2', out: 'p3' },
    { inA: 'p4', inB: 'p5', out: 'p6' },
    { inA: 'p9', inB: 'p10', out: 'p8' },
    { inA: 'p12', inB: 'p13', out: 'p11' },
  ],
  'ic-7432': [
    { inA: 'p1', inB: 'p2', out: 'p3' },
    { inA: 'p4', inB: 'p5', out: 'p6' },
    { inA: 'p9', inB: 'p10', out: 'p8' },
    { inA: 'p12', inB: 'p13', out: 'p11' },
  ],
  'ic-7400': [
    { inA: 'p1', inB: 'p2', out: 'p3' },
    { inA: 'p4', inB: 'p5', out: 'p6' },
    { inA: 'p9', inB: 'p10', out: 'p8' },
    { inA: 'p12', inB: 'p13', out: 'p11' },
  ],
  'ic-7402': [
    { inA: 'p2', inB: 'p3', out: 'p1' },
    { inA: 'p5', inB: 'p6', out: 'p4' },
    { inA: 'p8', inB: 'p9', out: 'p10' },
    { inA: 'p11', inB: 'p12', out: 'p13' },
  ],
  'ic-7486': [
    { inA: 'p1', inB: 'p2', out: 'p3' },
    { inA: 'p4', inB: 'p5', out: 'p6' },
    { inA: 'p9', inB: 'p10', out: 'p8' },
    { inA: 'p12', inB: 'p13', out: 'p11' },
  ],
  'ic-7404': [
    { inA: 'p1', out: 'p2' },
    { inA: 'p3', out: 'p4' },
    { inA: 'p5', out: 'p6' },
    { inA: 'p9', out: 'p8' },
    { inA: 'p11', out: 'p10' },
    { inA: 'p13', out: 'p12' },
  ],
};

/**
 * Evaluates a user-built sandbox circuit using iterative nonlinear Modified Nodal Analysis.
 * Handles batteries, supplies, resistors, pots, capacitors (transient step), diodes, Zeners,
 * LEDs (with realistic overcurrent burst), switches, LDRs, thermistors, lamps, buzzers,
 * DC motors, NPN transistors, digital logic gates, and multimeters.
 */
export function evalWaveformShape(shape: 'sine' | 'square' | 'triangle', phaseRad: number): number {
  const norm = ((phaseRad % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  if (shape === 'square') {
    return norm < Math.PI ? 1 : -1;
  }
  if (shape === 'triangle') {
    const u = norm / (2 * Math.PI);
    return u < 0.25 ? u * 4 : u < 0.75 ? 2 - u * 4 : u * 4 - 4;
  }
  return Math.sin(norm);
}

export function solveSandboxCircuit(
  circuit: SandboxCircuit,
  prevCapacitorVoltages: Record<string, number> = {},
  dtSeconds = 0.08,
  latchedBursts: Record<string, string> = {},
  simTimeSeconds = 0
): SandboxSimResult {
  const uf = new UnionFind();

  // Register every pin
  for (const comp of circuit.components) {
    const meta = CATALOG_MAP[comp.type];
    if (!meta) continue;
    for (const pin of meta.pins) {
      uf.add(pinKey(comp.id, pin.id));
    }
    // Tie nodes short all 4 of their pins together internally
    if (comp.type === 'junction' && meta.pins.length > 1) {
      const first = pinKey(comp.id, meta.pins[0].id);
      for (let i = 1; i < meta.pins.length; i++) {
        uf.union(first, pinKey(comp.id, meta.pins[i].id));
      }
    }
    // Solderless Breadboard internal metal bus strips:
    // Top + rail (rp0..rp11), Top − rail (rn0..rn11), Bottom + rail (bp0..bp11), Bottom − rail (bn0..bn11),
    // and 15 upper + 15 lower isolated 3-hole vertical terminal columns
    if (comp.type === 'breadboard') {
      for (let i = 1; i < 12; i++) {
        uf.union(pinKey(comp.id, 'rp0'), pinKey(comp.id, `rp${i}`));
        uf.union(pinKey(comp.id, 'rn0'), pinKey(comp.id, `rn${i}`));
        uf.union(pinKey(comp.id, 'bp0'), pinKey(comp.id, `bp${i}`));
        uf.union(pinKey(comp.id, 'bn0'), pinKey(comp.id, `bn${i}`));
      }
      for (let i = 0; i < 15; i++) {
        uf.union(pinKey(comp.id, `u${i}a`), pinKey(comp.id, `u${i}b`));
        uf.union(pinKey(comp.id, `u${i}a`), pinKey(comp.id, `u${i}c`));
        uf.union(pinKey(comp.id, `d${i}a`), pinKey(comp.id, `d${i}b`));
        uf.union(pinKey(comp.id, `d${i}a`), pinKey(comp.id, `d${i}c`));
      }
    }
  }

  // Merge pins connected by wires and track which pins have external wires attached
  const wiredPins = new Set<string>();
  for (const wire of circuit.wires) {
    const kFrom = pinKey(wire.fromComponentId, wire.fromPinId);
    const kTo = pinKey(wire.toComponentId, wire.toPinId);
    wiredPins.add(kFrom);
    wiredPins.add(kTo);
    uf.union(kFrom, kTo);
  }

  // Collect all unique electrical nets
  const netSet = new Set<string>();
  for (const comp of circuit.components) {
    const meta = CATALOG_MAP[comp.type];
    if (!meta) continue;
    for (const pin of meta.pins) {
      netSet.add(uf.find(pinKey(comp.id, pin.id)));
    }
  }

  // Determine ground nets (0V reference):
  // 1) Any explicit Ground component defines a ground net.
  // 2) For connected subgraphs without an explicit Ground, pick the negative pin of a voltage source
  //    (so a Battery + Resistor + LED works seamlessly without requiring a Ground symbol, like Tinkercad).
  const groundNets = new Set<string>();
  for (const comp of circuit.components) {
    if (comp.type === 'ground') {
      groundNets.add(uf.find(pinKey(comp.id, 'gnd')));
    }
  }

  // Build component-level adjacency between nets to find disconnected sub-circuits
  const netAdj = new Map<string, Set<string>>();
  for (const net of netSet) netAdj.set(net, new Set());
  for (const comp of circuit.components) {
    const meta = CATALOG_MAP[comp.type];
    if (!meta || meta.pins.length < 2 || comp.type === 'breadboard') continue;
    const compNets = meta.pins.map((p) => uf.find(pinKey(comp.id, p.id)));
    for (let i = 0; i < compNets.length; i++) {
      for (let j = i + 1; j < compNets.length; j++) {
        netAdj.get(compNets[i])?.add(compNets[j]);
        netAdj.get(compNets[j])?.add(compNets[i]);
      }
    }
  }

  const visited = new Set<string>();
  for (const startNet of netSet) {
    if (visited.has(startNet)) continue;
    const subgraph: string[] = [];
    const queue = [startNet];
    visited.add(startNet);
    while (queue.length > 0) {
      const cur = queue.shift()!;
      subgraph.push(cur);
      for (const nxt of netAdj.get(cur) ?? []) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }
    const subgraphSet = new Set(subgraph);
    const hasExplicitGround = subgraph.some((n) => groundNets.has(n));
    if (!hasExplicitGround) {
      // Prefer negative pin of battery / supply / coin cell in this subgraph
      const preferredSource = circuit.components.find(
        (c) =>
          (c.type === 'battery-9v' || c.type === 'dc-supply' || c.type === 'ac-source' || c.type === 'coin-cell') &&
          subgraphSet.has(uf.find(pinKey(c.id, 'neg')))
      );
      if (preferredSource) {
        groundNets.add(uf.find(pinKey(preferredSource.id, 'neg')));
      } else if (subgraph.length > 0) {
        // Also ground subgraphs containing single-ended logic inputs/gates against implicit 0V
        const hasLogic = circuit.components.some(
          (c) =>
            (c.type === 'logic-input' || isLogicGate(c.type)) &&
            (CATALOG_MAP[c.type]?.pins.some((p) => subgraphSet.has(uf.find(pinKey(c.id, p.id)))) ?? false)
        );
        if (!hasLogic) {
          groundNets.add(subgraph[0]);
        }
      }
    }
  }

  // Assign matrix indices to all non-ground nets
  const netToIndex = new Map<string, number>();
  let idxCounter = 0;
  for (const net of netSet) {
    if (!groundNets.has(net)) {
      netToIndex.set(net, idxCounter++);
    }
  }

  const numUnknowns = idxCounter;
  let voltages = new Array<number>(numUnknowns).fill(0);

  const getNetVoltage = (net: string, vArr: number[]): number => {
    const idx = netToIndex.get(net);
    return idx === undefined ? 0 : vArr[idx] ?? 0;
  };

  const getPinNet = (compId: string, pin: string): string => uf.find(pinKey(compId, pin));

  // Iterative nonlinear solver (handles diodes, LEDs, Zeners, NPN transistors, logic gates)
  const MAX_ITERS = 28;
  const activeBursts: Record<string, string> = { ...latchedBursts };

  for (let iter = 0; iter < MAX_ITERS; iter++) {
    const G: number[][] = Array.from({ length: numUnknowns }, () =>
      new Array<number>(numUnknowns).fill(0)
    );
    const I: number[] = new Array<number>(numUnknowns).fill(0);

    // GMIN to ground prevents singular matrices on floating nodes
    for (let i = 0; i < numUnknowns; i++) {
      G[i][i] += GMIN;
    }

    const stampConductance = (netA: string, netB: string, g: number) => {
      const ia = netToIndex.get(netA);
      const ib = netToIndex.get(netB);
      if (ia !== undefined) G[ia][ia] += g;
      if (ib !== undefined) G[ib][ib] += g;
      if (ia !== undefined && ib !== undefined) {
        G[ia][ib] -= g;
        G[ib][ia] -= g;
      }
    };

    /** Stamps a Norton equivalent: current source `iVal` flowing FROM netNeg TO netPos */
    const stampCurrentSource = (netPos: string, netNeg: string, iVal: number) => {
      const ip = netToIndex.get(netPos);
      const ineg = netToIndex.get(netNeg);
      if (ip !== undefined) I[ip] += iVal;
      if (ineg !== undefined) I[ineg] -= iVal;
    };

    /** Stamps a Thevenin voltage source V(netPos) - V(netNeg) = vTarget with series rSeries */
    const stampThevenin = (netPos: string, netNeg: string, vTarget: number, rSeries: number) => {
      const g = 1 / Math.max(1e-4, rSeries);
      stampConductance(netPos, netNeg, g);
      stampCurrentSource(netPos, netNeg, vTarget * g);
    };

    /** Stamps a single-ended voltage source referenced to global 0V ground */
    const stampGroundReferencedSource = (netOut: string, vTarget: number, rOut: number) => {
      const io = netToIndex.get(netOut);
      if (io === undefined) return;
      const g = 1 / Math.max(1e-4, rOut);
      G[io][io] += g;
      I[io] += vTarget * g;
    };

    for (const comp of circuit.components) {
      const isBurst = Boolean(activeBursts[comp.id]);

      switch (comp.type) {
        case 'battery-9v':
        case 'dc-supply':
        case 'coin-cell': {
          const vSet = comp.props.voltage ?? (comp.type === 'coin-cell' ? 3 : comp.type === 'dc-supply' ? 5 : 9);
          const nPos = getPinNet(comp.id, 'pos');
          const nNeg = getPinNet(comp.id, 'neg');
          const rInt = comp.type === 'coin-cell' ? 5 : 0.25;
          stampThevenin(nPos, nNeg, vSet, rInt);
          break;
        }

        case 'ac-source': {
          const vp = comp.props.voltage ?? 5;
          const freq = Math.max(1, comp.props.frequency ?? 100);
          const shape = comp.props.waveformType ?? 'sine';
          const phase = simTimeSeconds === 0 ? Math.PI / 2 : 2 * Math.PI * freq * simTimeSeconds;
          const vInst = vp * evalWaveformShape(shape, phase);
          stampThevenin(getPinNet(comp.id, 'pos'), getPinNet(comp.id, 'neg'), vInst, 0.5);
          break;
        }

        case 'logic-input': {
          const nOut = getPinNet(comp.id, 'out');
          const vHigh = comp.props.voltage ?? 5;
          const vOut = comp.props.logicHigh ? vHigh : 0;
          stampGroundReferencedSource(nOut, vOut, 20);
          break;
        }

        case 'resistor': {
          const r = Math.max(1, comp.props.resistance ?? 330);
          stampConductance(getPinNet(comp.id, 'p1'), getPinNet(comp.id, 'p2'), 1 / r);
          break;
        }

        case 'potentiometer': {
          const rTotal = Math.max(10, comp.props.resistance ?? 10000);
          const w = Math.max(0.005, Math.min(0.995, comp.props.wiper ?? 0.5));
          const r1 = rTotal * w;
          const r2 = rTotal * (1 - w);
          const nT1 = getPinNet(comp.id, 't1');
          const nW = getPinNet(comp.id, 'wiper');
          const nT2 = getPinNet(comp.id, 't2');
          stampConductance(nT1, nW, 1 / r1);
          stampConductance(nW, nT2, 1 / r2);
          break;
        }

        case 'capacitor': {
          const cFarads = Math.max(1e-7, (comp.props.capacitance ?? 100) * 1e-6);
          const vPrev = prevCapacitorVoltages[comp.id] ?? 0;
          // Companion backward-Euler model: R_eq = dt / C in series with V_prev
          const rEq = Math.max(5, Math.min(2e6, dtSeconds / cFarads));
          stampThevenin(getPinNet(comp.id, 'pos'), getPinNet(comp.id, 'neg'), vPrev, rEq);
          break;
        }

        case 'inductor': {
          const lHenries = Math.max(1e-4, (comp.props.inductance ?? 10) * 1e-3);
          const rCoil = Math.max(1.5, Math.min(500, lHenries * 120));
          stampConductance(getPinNet(comp.id, 'p1'), getPinNet(comp.id, 'p2'), 1 / rCoil);
          break;
        }

        case 'pushbutton':
        case 'switch': {
          const r = comp.props.closed ? R_CLOSED : R_OPEN;
          stampConductance(getPinNet(comp.id, 'p1'), getPinNet(comp.id, 'p2'), 1 / r);
          break;
        }

        case 'ldr': {
          const r = computeLdrResistance(comp.props.lightLevel ?? 40);
          stampConductance(getPinNet(comp.id, 'p1'), getPinNet(comp.id, 'p2'), 1 / r);
          break;
        }

        case 'thermistor': {
          const r = computeNtcResistance(comp.props.temperature ?? 25);
          stampConductance(getPinNet(comp.id, 'p1'), getPinNet(comp.id, 'p2'), 1 / r);
          break;
        }

        case 'led': {
          const nA = getPinNet(comp.id, 'anode');
          const nC = getPinNet(comp.id, 'cathode');
          if (isBurst) {
            stampConductance(nA, nC, 1 / R_OPEN);
          } else {
            const vf = LED_VF[comp.props.ledColor ?? 'red'];
            const vd = getNetVoltage(nA, voltages) - getNetVoltage(nC, voltages);
            if (vd >= vf - 0.05) {
              // Forward conducting: anode - cathode = vf + I * rOn
              stampThevenin(nA, nC, vf, 15);
            } else {
              stampConductance(nA, nC, 1 / R_OPEN);
            }
          }
          break;
        }

        case 'diode': {
          const nA = getPinNet(comp.id, 'anode');
          const nC = getPinNet(comp.id, 'cathode');
          const vd = getNetVoltage(nA, voltages) - getNetVoltage(nC, voltages);
          if (vd >= 0.65) {
            stampThevenin(nA, nC, 0.7, 2);
          } else {
            stampConductance(nA, nC, 1 / R_OPEN);
          }
          break;
        }

        case 'zener': {
          const nA = getPinNet(comp.id, 'anode');
          const nC = getPinNet(comp.id, 'cathode');
          if (isBurst) {
            stampConductance(nA, nC, 1 / R_OPEN);
          } else {
            const vz = comp.props.zenerVoltage ?? 5.1;
            const vd = getNetVoltage(nA, voltages) - getNetVoltage(nC, voltages);
            if (vd >= 0.65) {
              stampThevenin(nA, nC, 0.7, 2);
            } else if (vd <= -(vz - 0.05)) {
              // Reverse Zener breakdown: cathode - anode = vz + Iz * rz
              stampThevenin(nC, nA, vz, 5);
            } else {
              stampConductance(nA, nC, 1 / R_OPEN);
            }
          }
          break;
        }

        case 'bulb': {
          const n1 = getPinNet(comp.id, 'p1');
          const n2 = getPinNet(comp.id, 'p2');
          if (isBurst) {
            stampConductance(n1, n2, 1 / R_OPEN);
          } else {
            const vRated = comp.props.ratedVoltage ?? 6;
            const rFilament = Math.max(12, (vRated * vRated) / 0.75);
            stampConductance(n1, n2, 1 / rFilament);
          }
          break;
        }

        case 'buzzer': {
          stampConductance(getPinNet(comp.id, 'pos'), getPinNet(comp.id, 'neg'), 1 / 380);
          break;
        }

        case 'speaker': {
          const rSpk = Math.max(4, comp.props.resistance ?? 8);
          stampConductance(getPinNet(comp.id, 'pos'), getPinNet(comp.id, 'neg'), 1 / rSpk);
          break;
        }

        case 'dc-motor': {
          stampConductance(getPinNet(comp.id, 'pos'), getPinNet(comp.id, 'neg'), 1 / 24);
          break;
        }

        case 'npn-transistor': {
          const nC = getPinNet(comp.id, 'c');
          const nB = getPinNet(comp.id, 'b');
          const nE = getPinNet(comp.id, 'e');
          const vB = getNetVoltage(nB, voltages);
          const vE = getNetVoltage(nE, voltages);
          const vC = getNetVoltage(nC, voltages);
          const vBE = vB - vE;
          const vCE = vC - vE;

          if (vBE >= 0.62) {
            // Base-Emitter diode conducting
            const rBE = 120;
            stampThevenin(nB, nE, 0.68, rBE);
            const iB = Math.max(0, (vBE - 0.68) / rBE);
            const beta = 100;
            const iCDesired = Math.min(0.6, beta * iB);

            if (vCE > 0.15 && iCDesired > 1e-6) {
              // Model C-E path as adaptive conductance down to Vce_sat = 0.2V
              const rCE = Math.max(2, (vCE - 0.2) / iCDesired);
              stampThevenin(nC, nE, 0.2, Math.min(R_OPEN, rCE));
            } else if (iB > 1e-5) {
              stampThevenin(nC, nE, 0.2, 4);
            } else {
              stampConductance(nC, nE, 1 / R_OPEN);
            }
          } else {
            stampConductance(nB, nE, 1 / R_OPEN);
            stampConductance(nC, nE, 1 / R_OPEN);
          }
          break;
        }

        case 'gate-and':
        case 'gate-or':
        case 'gate-not':
        case 'gate-nand':
        case 'gate-nor':
        case 'gate-xor': {
          const vA = getNetVoltage(getPinNet(comp.id, 'a'), voltages);
          const aHigh = vA >= 2.2;
          let yHigh = false;
          if (comp.type === 'gate-not') {
            yHigh = !aHigh;
          } else {
            const vB = getNetVoltage(getPinNet(comp.id, 'b'), voltages);
            const bHigh = vB >= 2.2;
            if (comp.type === 'gate-and') yHigh = aHigh && bHigh;
            else if (comp.type === 'gate-or') yHigh = aHigh || bHigh;
            else if (comp.type === 'gate-nand') yHigh = !(aHigh && bHigh);
            else if (comp.type === 'gate-nor') yHigh = !(aHigh || bHigh);
            else if (comp.type === 'gate-xor') yHigh = aHigh !== bHigh;
          }
          stampGroundReferencedSource(getPinNet(comp.id, 'y'), yHigh ? 5.0 : 0.0, 40);
          break;
        }

        case 'ic-7408':
        case 'ic-7432':
        case 'ic-7404':
        case 'ic-7400':
        case 'ic-7402':
        case 'ic-7486': {
          if (isBurst) break;
          const hasVccWire = wiredPins.has(pinKey(comp.id, 'p14'));
          const hasGndWire = wiredPins.has(pinKey(comp.id, 'p7'));
          const vccNet = getPinNet(comp.id, 'p14');
          const gndNet = getPinNet(comp.id, 'p7');
          const useExternalPower = hasVccWire || hasGndWire;
          const vVcc = useExternalPower ? getNetVoltage(vccNet, voltages) : 5.0;
          const vGnd = useExternalPower ? getNetVoltage(gndNet, voltages) : 0.0;
          const vSupply = vVcc - vGnd;

          if (useExternalPower) {
            // Quiescent IC supply draw (~2mA at 5V)
            stampConductance(vccNet, gndNet, 1 / 2500);
          }

          if (vSupply >= 2.2 && vSupply <= 6.5) {
            const threshold = vGnd + Math.max(1.6, vSupply * 0.45);
            const specs = IC_GATE_SPECS[comp.type];
            for (const gate of specs) {
              const vA = getNetVoltage(getPinNet(comp.id, gate.inA), voltages);
              const aHigh = vA >= threshold;
              let yHigh = false;
              if (comp.type === 'ic-7404') {
                yHigh = !aHigh;
              } else {
                const vB = gate.inB ? getNetVoltage(getPinNet(comp.id, gate.inB), voltages) : 0;
                const bHigh = vB >= threshold;
                if (comp.type === 'ic-7408') yHigh = aHigh && bHigh;
                else if (comp.type === 'ic-7432') yHigh = aHigh || bHigh;
                else if (comp.type === 'ic-7400') yHigh = !(aHigh && bHigh);
                else if (comp.type === 'ic-7402') yHigh = !(aHigh || bHigh);
                else if (comp.type === 'ic-7486') yHigh = aHigh !== bHigh;
              }
              const outNet = getPinNet(comp.id, gate.out);
              const targetV = yHigh ? Math.max(2.4, vSupply - 0.15) : 0.05;
              if (useExternalPower) {
                stampThevenin(outNet, gndNet, targetV, 45);
              } else {
                stampGroundReferencedSource(outNet, targetV, 45);
              }
            }
          }
          break;
        }

        case 'multimeter': {
          const nPos = getPinNet(comp.id, 'pos');
          const nNeg = getPinNet(comp.id, 'neg');
          const mode = comp.props.multimeterMode ?? 'voltage';
          if (mode === 'current') {
            stampConductance(nPos, nNeg, 1 / 0.1); // 0.1 Ohm ammeter shunt
          } else if (mode === 'resistance') {
            // Test source 1V through 1kOhm to probe passive networks
            stampThevenin(nPos, nNeg, 1.0, 1000);
          } else {
            stampConductance(nPos, nNeg, 1 / 1e7); // 10 MOhm voltmeter
          }
          break;
        }

        case 'oscilloscope': {
          const nGnd = getPinNet(comp.id, 'gnd');
          const nCh1 = getPinNet(comp.id, 'ch1');
          const nCh2 = getPinNet(comp.id, 'ch2');
          stampConductance(nCh1, nGnd, 1 / 1e7);
          stampConductance(nCh2, nGnd, 1 / 1e7);
          break;
        }

        case 'logic-probe': {
          const io = netToIndex.get(getPinNet(comp.id, 'in'));
          if (io !== undefined) G[io][io] += 1 / 1e7;
          break;
        }

        case 'ground':
        case 'breadboard':
        case 'junction':
          break;
      }
    }

    const nextV = solveLinearSystem(G, I);
    // Damped update prevents diode/transistor oscillation
    let maxDiff = 0;
    for (let i = 0; i < numUnknowns; i++) {
      const damped = iter < 3 ? nextV[i] : voltages[i] * 0.35 + nextV[i] * 0.65;
      maxDiff = Math.max(maxDiff, Math.abs(damped - voltages[i]));
      voltages[i] = damped;
    }
    if (maxDiff < 1e-4 && iter > 3) break;
  }

  // Extract pin voltages
  const nodeVoltages: Record<string, number> = {};
  for (const comp of circuit.components) {
    const meta = CATALOG_MAP[comp.type];
    if (!meta) continue;
    for (const pin of meta.pins) {
      const key = pinKey(comp.id, pin.id);
      nodeVoltages[key] = getNetVoltage(uf.find(key), voltages);
    }
  }

  // Compute component currents, states, and burst checks
  const compStates: Record<string, ComponentSimState> = {};
  const nextCapVoltages: Record<string, number> = { ...prevCapacitorVoltages };
  const diagnostics: CircuitDiagnostic[] = [];
  let totalSupplyCurrentMa = 0;
  let totalPowerMw = 0;

  for (const comp of circuit.components) {
    let vAcross = 0;
    let currentMa = 0;
    let powerMw = 0;
    let active = false;
    let intensity = 0;
    let burst = Boolean(activeBursts[comp.id]);
    let burstReason = activeBursts[comp.id];
    let direction: 1 | -1 | 0 = 0;
    let logicHigh: boolean | undefined;
    let rpm: number | undefined;
    let readingText: string | undefined;
    let ch1Voltage: number | undefined;
    let ch2Voltage: number | undefined;

    const pv = (pin: string) => nodeVoltages[pinKey(comp.id, pin)] ?? 0;

    switch (comp.type) {
      case 'battery-9v':
      case 'dc-supply':
      case 'coin-cell': {
        const vSet = comp.props.voltage ?? (comp.type === 'coin-cell' ? 3 : comp.type === 'dc-supply' ? 5 : 9);
        const rInt = comp.type === 'coin-cell' ? 5 : 0.25;
        vAcross = pv('pos') - pv('neg');
        const iAmps = (vSet - vAcross) / rInt;
        currentMa = Math.max(0, iAmps * 1000);
        powerMw = Math.abs(vAcross * currentMa);
        active = currentMa > 0.05;
        totalSupplyCurrentMa += currentMa;
        totalPowerMw += powerMw;
        readingText = `${vAcross.toFixed(1)} V · ${currentMa >= 1000 ? `${(currentMa / 1000).toFixed(2)} A` : `${currentMa.toFixed(1)} mA`}`;
        if (currentMa > 2000) {
          diagnostics.push({
            level: 'danger',
            message: `${comp.label} is experiencing a near short circuit (${(currentMa / 1000).toFixed(1)} A). Add series resistance!`,
          });
        }
        break;
      }

      case 'ac-source': {
        const vp = comp.props.voltage ?? 5;
        const freq = Math.max(1, comp.props.frequency ?? 100);
        const shape = comp.props.waveformType ?? 'sine';
        const phase = simTimeSeconds === 0 ? Math.PI / 2 : 2 * Math.PI * freq * simTimeSeconds;
        const vInst = vp * evalWaveformShape(shape, phase);
        vAcross = pv('pos') - pv('neg');
        currentMa = ((vInst - vAcross) / 0.5) * 1000;
        powerMw = Math.abs(vAcross * currentMa);
        active = true;
        totalSupplyCurrentMa += Math.abs(currentMa);
        totalPowerMw += powerMw;
        readingText = `${vp.toFixed(1)}Vp · ${freq}Hz`;
        break;
      }

      case 'logic-input': {
        vAcross = pv('out');
        logicHigh = Boolean(comp.props.logicHigh);
        const vTarget = logicHigh ? (comp.props.voltage ?? 5) : 0;
        currentMa = Math.abs((vTarget - vAcross) / 20) * 1000;
        active = logicHigh;
        readingText = logicHigh ? '1 (5.0V)' : '0 (0.0V)';
        break;
      }

      case 'resistor': {
        const r = Math.max(1, comp.props.resistance ?? 330);
        vAcross = pv('p1') - pv('p2');
        currentMa = (vAcross / r) * 1000;
        powerMw = Math.abs(vAcross * currentMa);
        active = Math.abs(currentMa) > 0.05;
        if (powerMw > 600) {
          diagnostics.push({
            level: 'warning',
            message: `${comp.label} is dissipating ${powerMw.toFixed(0)} mW (exceeds standard 1/4W resistor rating).`,
          });
        }
        break;
      }

      case 'potentiometer': {
        const rTotal = Math.max(10, comp.props.resistance ?? 10000);
        const w = Math.max(0.005, Math.min(0.995, comp.props.wiper ?? 0.5));
        const vT1 = pv('t1');
        const vW = pv('wiper');
        const vT2 = pv('t2');
        vAcross = vW;
        const i1 = ((vT1 - vW) / (rTotal * w)) * 1000;
        const i2 = ((vW - vT2) / (rTotal * (1 - w))) * 1000;
        currentMa = Math.max(Math.abs(i1), Math.abs(i2));
        active = currentMa > 0.02;
        readingText = `${vW.toFixed(2)} V`;
        break;
      }

      case 'capacitor': {
        vAcross = pv('pos') - pv('neg');
        const vPrev = prevCapacitorVoltages[comp.id] ?? 0;
        const cFarads = Math.max(1e-7, (comp.props.capacitance ?? 100) * 1e-6);
        const rEq = Math.max(5, Math.min(2e6, dtSeconds / cFarads));
        currentMa = ((vAcross - vPrev) / rEq) * 1000;
        nextCapVoltages[comp.id] = vAcross;
        active = Math.abs(vAcross) > 0.1 || Math.abs(currentMa) > 0.05;
        intensity = Math.min(1, Math.abs(vAcross) / 12);
        readingText = `${vAcross.toFixed(2)} V`;
        break;
      }

      case 'inductor': {
        const lHenries = Math.max(1e-4, (comp.props.inductance ?? 10) * 1e-3);
        const rCoil = Math.max(1.5, Math.min(500, lHenries * 120));
        vAcross = pv('p1') - pv('p2');
        currentMa = (vAcross / rCoil) * 1000;
        active = Math.abs(currentMa) > 0.05;
        readingText = `${comp.props.inductance ?? 10} mH`;
        break;
      }

      case 'pushbutton':
      case 'switch': {
        vAcross = pv('p1') - pv('p2');
        const r = comp.props.closed ? R_CLOSED : R_OPEN;
        currentMa = (vAcross / r) * 1000;
        active = Boolean(comp.props.closed) && Math.abs(currentMa) > 0.05;
        break;
      }

      case 'ldr': {
        const r = computeLdrResistance(comp.props.lightLevel ?? 40);
        vAcross = pv('p1') - pv('p2');
        currentMa = (vAcross / r) * 1000;
        active = Math.abs(currentMa) > 0.02;
        readingText = r >= 1000 ? `${(r / 1000).toFixed(1)} kΩ` : `${r} Ω`;
        break;
      }

      case 'thermistor': {
        const r = computeNtcResistance(comp.props.temperature ?? 25);
        vAcross = pv('p1') - pv('p2');
        currentMa = (vAcross / r) * 1000;
        active = Math.abs(currentMa) > 0.02;
        readingText = `${comp.props.temperature ?? 25}°C · ${r >= 1000 ? `${(r / 1000).toFixed(1)} kΩ` : `${r} Ω`}`;
        break;
      }

      case 'led': {
        const vf = LED_VF[comp.props.ledColor ?? 'red'];
        vAcross = pv('anode') - pv('cathode');
        if (!burst && vAcross >= vf - 0.05) {
          currentMa = Math.max(0, ((vAcross - vf) / 15) * 1000);
          powerMw = vAcross * currentMa;
          if (currentMa > 32) {
            burst = true;
            burstReason = `LED current reached ${currentMa.toFixed(0)} mA (max safe rating 30 mA). Add a series current-limiting resistor!`;
            diagnostics.push({ level: 'danger', message: `${comp.label} BURST! ${burstReason}` });
          } else if (currentMa >= 0.4) {
            active = true;
            intensity = Math.min(1, Math.max(0.18, currentMa / 20));
          }
        } else if (!burst && vAcross < -15) {
          burst = true;
          burstReason = `Reverse voltage (${Math.abs(vAcross).toFixed(1)} V) exceeded LED breakdown limit.`;
          diagnostics.push({ level: 'danger', message: `${comp.label} BURST! ${burstReason}` });
        }
        break;
      }

      case 'diode': {
        vAcross = pv('anode') - pv('cathode');
        if (vAcross >= 0.65) {
          currentMa = Math.max(0, ((vAcross - 0.7) / 2) * 1000);
          active = currentMa > 0.1;
        }
        break;
      }

      case 'zener': {
        const vz = comp.props.zenerVoltage ?? 5.1;
        vAcross = pv('anode') - pv('cathode');
        if (!burst) {
          if (vAcross >= 0.65) {
            currentMa = ((vAcross - 0.7) / 2) * 1000;
            active = currentMa > 0.1;
          } else if (vAcross <= -(vz - 0.05)) {
            currentMa = ((vAcross + vz) / 5) * 1000; // negative (cathode->anode)
            powerMw = Math.abs(vAcross * currentMa);
            active = Math.abs(currentMa) > 0.1;
            if (powerMw > 550) {
              burst = true;
              burstReason = `Zener power (${powerMw.toFixed(0)} mW) exceeded 500 mW thermal rating.`;
              diagnostics.push({ level: 'danger', message: `${comp.label} BURST! ${burstReason}` });
            }
          }
        }
        break;
      }

      case 'bulb': {
        const vRated = comp.props.ratedVoltage ?? 6;
        const rFil = Math.max(12, (vRated * vRated) / 0.75);
        vAcross = pv('p1') - pv('p2');
        if (!burst) {
          currentMa = (vAcross / rFil) * 1000;
          powerMw = Math.abs(vAcross * currentMa);
          if (Math.abs(vAcross) > vRated * 1.9) {
            burst = true;
            burstReason = `Lamp voltage (${Math.abs(vAcross).toFixed(1)} V) blew the ${vRated}V filament!`;
            diagnostics.push({ level: 'danger', message: `${comp.label} BURST! ${burstReason}` });
          } else if (Math.abs(vAcross) >= 0.8) {
            active = true;
            intensity = Math.min(1, Math.abs(vAcross) / vRated);
          }
        }
        break;
      }

      case 'buzzer': {
        vAcross = pv('pos') - pv('neg');
        currentMa = (vAcross / 380) * 1000;
        active = Math.abs(vAcross) >= 1.8;
        intensity = active ? Math.min(1, Math.abs(vAcross) / 9) : 0;
        break;
      }

      case 'speaker': {
        const rSpk = Math.max(4, comp.props.resistance ?? 8);
        vAcross = pv('pos') - pv('neg');
        currentMa = (vAcross / rSpk) * 1000;
        powerMw = Math.abs(vAcross * currentMa);
        active = Math.abs(vAcross) >= 0.25;
        intensity = active ? Math.min(1, Math.abs(vAcross) / 5) : 0;
        readingText = active ? `${(powerMw / 1000).toFixed(2)} W · ${rSpk}Ω` : `Idle · ${rSpk}Ω`;
        break;
      }

      case 'dc-motor': {
        const vRated = comp.props.ratedVoltage ?? 9;
        vAcross = pv('pos') - pv('neg');
        currentMa = (vAcross / 24) * 1000;
        powerMw = Math.abs(vAcross * currentMa);
        if (Math.abs(vAcross) >= 0.5) {
          active = true;
          direction = vAcross > 0 ? 1 : -1;
          intensity = Math.min(1, Math.abs(vAcross) / vRated);
          rpm = Math.round(Math.abs(vAcross) * 950);
          readingText = `${rpm} RPM ${direction > 0 ? 'CW' : 'CCW'}`;
        } else {
          rpm = 0;
          readingText = '0 RPM';
        }
        break;
      }

      case 'npn-transistor': {
        const vB = pv('b');
        const vE = pv('e');
        const vC = pv('c');
        const vBE = vB - vE;
        const vCE = vC - vE;
        vAcross = vCE;
        const iB = vBE >= 0.62 ? Math.max(0, (vBE - 0.68) / 120) * 1000 : 0;
        active = iB > 0.05 && vCE > 0.05;
        currentMa = active ? Math.min(500, iB * 100) : 0;
        readingText = active ? 'ON (SAT)' : 'OFF';
        break;
      }

      case 'gate-and':
      case 'gate-or':
      case 'gate-not':
      case 'gate-nand':
      case 'gate-nor':
      case 'gate-xor': {
        const vY = pv('y');
        logicHigh = vY >= 2.2;
        vAcross = vY;
        active = logicHigh;
        readingText = logicHigh ? 'HIGH (1)' : 'LOW (0)';
        break;
      }

      case 'ic-7408':
      case 'ic-7432':
      case 'ic-7404':
      case 'ic-7400':
      case 'ic-7402':
      case 'ic-7486': {
        const hasVccWire = wiredPins.has(pinKey(comp.id, 'p14'));
        const hasGndWire = wiredPins.has(pinKey(comp.id, 'p7'));
        const useExternalPower = hasVccWire || hasGndWire;
        const vSupply = useExternalPower ? pv('p14') - pv('p7') : 5.0;
        vAcross = vSupply;
        if (!burst && useExternalPower && vSupply > 6.5) {
          burst = true;
          burstReason = `${comp.label} overvoltage (${vSupply.toFixed(1)} V > 6.5 V max for 74xx CMOS/TTL ICs)!`;
          diagnostics.push({ level: 'danger', message: `${comp.label} BURST! ${burstReason}` });
        } else if (!burst && vSupply >= 2.2) {
          active = true;
          const specs = IC_GATE_SPECS[comp.type];
          const highCount = specs.filter((g) => pv(g.out) - (useExternalPower ? pv('p7') : 0) >= 2.0).length;
          logicHigh = highCount > 0;
          currentMa = useExternalPower ? (vSupply / 2500) * 1000 : 2.0;
          readingText = useExternalPower
            ? `Vcc ${vSupply.toFixed(1)}V · ${highCount}/${specs.length} HIGH`
            : `5V Ready · ${highCount}/${specs.length} HIGH`;
        } else if (!burst) {
          active = false;
          readingText = 'Power Pin 14 (+5V) & Pin 7 (GND)';
        }
        break;
      }

      case 'multimeter': {
        const mode = comp.props.multimeterMode ?? 'voltage';
        vAcross = pv('pos') - pv('neg');
        active = true;
        if (mode === 'voltage') {
          readingText = `${vAcross.toFixed(2)} V`;
        } else if (mode === 'current') {
          currentMa = (vAcross / 0.1) * 1000;
          readingText =
            Math.abs(currentMa) >= 1000
              ? `${(currentMa / 1000).toFixed(2)} A`
              : `${currentMa.toFixed(1)} mA`;
        } else {
          // Resistance mode: 1V source through 1k -> R_ext = 1000 * V / (1 - V)
          if (vAcross >= 0.999) {
            readingText = 'OL (Open)';
          } else if (vAcross <= 0.001) {
            readingText = '0.0 Ω';
          } else {
            const rMeas = (1000 * vAcross) / (1 - vAcross);
            readingText =
              rMeas >= 1_000_000
                ? `${(rMeas / 1_000_000).toFixed(2)} MΩ`
                : rMeas >= 1000
                  ? `${(rMeas / 1000).toFixed(2)} kΩ`
                  : `${rMeas.toFixed(0)} Ω`;
          }
        }
        break;
      }

      case 'oscilloscope': {
        const vGnd = pv('gnd');
        ch1Voltage = pv('ch1') - vGnd;
        ch2Voltage = pv('ch2') - vGnd;
        vAcross = ch1Voltage;
        active = true;
        readingText = `CH1 ${ch1Voltage.toFixed(2)}V · CH2 ${ch2Voltage.toFixed(2)}V`;
        break;
      }

      case 'logic-probe': {
        vAcross = pv('in');
        logicHigh = vAcross >= 2.2;
        active = logicHigh;
        readingText = `${logicHigh ? 'HIGH' : 'LOW'} · ${vAcross.toFixed(1)}V`;
        break;
      }

      case 'ground':
      case 'breadboard':
      case 'junction':
        break;
    }

    compStates[comp.id] = {
      componentId: comp.id,
      voltageAcross: vAcross,
      currentMa,
      powerMw,
      active,
      intensity,
      burst,
      burstReason,
      direction,
      logicHigh,
      rpm,
      readingText,
      capacitorVoltage: comp.type === 'capacitor' ? vAcross : undefined,
      ch1Voltage,
      ch2Voltage,
    };
  }

  // Determine wire states for animated current flow visualization
  const wireStates: Record<string, WireSimState> = {};
  for (const wire of circuit.wires) {
    const vFrom = nodeVoltages[pinKey(wire.fromComponentId, wire.fromPinId)] ?? 0;
    const fromState = compStates[wire.fromComponentId];
    const toState = compStates[wire.toComponentId];
    const branchCurrent = Math.max(
      Math.abs(fromState?.currentMa ?? 0),
      Math.abs(toState?.currentMa ?? 0)
    );
    const active =
      branchCurrent > 0.08 ||
      vFrom >= 2.2 ||
      Boolean(
        (fromState?.logicHigh && wire.fromPinId === 'out') ||
          (fromState?.logicHigh && wire.fromPinId === 'y') ||
          (toState?.logicHigh && wire.toPinId === 'out') ||
          (toState?.logicHigh && wire.toPinId === 'y')
      );

    wireStates[wire.id] = {
      wireId: wire.id,
      voltage: vFrom,
      currentMa: branchCurrent,
      active,
      reverseDirection: (fromState?.currentMa ?? 0) < -0.05,
    };
  }

  return {
    nodeVoltages,
    components: compStates,
    wires: wireStates,
    totalSupplyCurrentMa,
    totalPowerMw,
    diagnostics,
    capacitorVoltages: nextCapVoltages,
  };
}
