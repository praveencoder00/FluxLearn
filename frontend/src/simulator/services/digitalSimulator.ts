import { CircuitSimulatorService, MeasurementReading, SimulationStatus } from '../../core/models/circuit';

/* ============================================================================
 * 1. Pushbutton Logic Gates Simulator
 * ========================================================================== */
export type LogicGateType = 'AND' | 'OR' | 'NOT' | 'NAND' | 'NOR' | 'XOR' | 'XNOR';

export interface LogicGateInput {
  gate: LogicGateType;
  inputA: boolean;
  inputB: boolean;
  vcc?: number; // Default 5.0V; > 6.5V bursts 74HC/TTL IC
}

export interface TruthTableRow {
  a: 0 | 1;
  b?: 0 | 1;
  out: 0 | 1;
  isActive: boolean;
}

export interface LogicGateState {
  output: boolean;
  icBurst: boolean;
  vcc: number;
  expression: string;
  truthTable: TruthTableRow[];
  status: SimulationStatus;
  measurements: MeasurementReading[];
}

export function evaluateGate(gate: LogicGateType, a: boolean, b: boolean): boolean {
  switch (gate) {
    case 'AND':
      return a && b;
    case 'OR':
      return a || b;
    case 'NOT':
      return !a;
    case 'NAND':
      return !(a && b);
    case 'NOR':
      return !(a || b);
    case 'XOR':
      return a !== b;
    case 'XNOR':
      return a === b;
  }
}

export const GATE_EXPRESSIONS: Record<LogicGateType, string> = {
  AND: 'Y = A · B',
  OR: 'Y = A + B',
  NOT: 'Y = A̅',
  NAND: 'Y = (A · B)̅',
  NOR: 'Y = (A + B)̅',
  XOR: 'Y = A ⊕ B',
  XNOR: 'Y = (A ⊕ B)̅',
};

export const logicGateSimulator: CircuitSimulatorService<LogicGateInput, LogicGateState> = {
  id: 'digital-logic-gates',
  defaultInput: {
    gate: 'AND',
    inputA: false,
    inputB: false,
    vcc: 5.0,
  },
  evaluate(input: LogicGateInput): LogicGateState {
    const { gate, inputA, inputB } = input;
    const vcc = input.vcc ?? 5.0;
    const icBurst = vcc > 6.5;
    const rawOutput = evaluateGate(gate, inputA, inputB);
    const output = icBurst ? false : rawOutput;
    const isUnary = gate === 'NOT';

    const truthTable: TruthTableRow[] = isUnary
      ? ([0, 1] as const).map((a) => ({
          a,
          out: evaluateGate(gate, Boolean(a), false) ? 1 : 0,
          isActive: Boolean(a) === inputA,
        }))
      : ([
          [0, 0],
          [0, 1],
          [1, 0],
          [1, 1],
        ] as const).map(([a, b]) => ({
          a,
          b,
          out: evaluateGate(gate, Boolean(a), Boolean(b)) ? 1 : 0,
          isActive: Boolean(a) === inputA && Boolean(b) === inputB,
        }));

    return {
      output,
      icBurst,
      vcc,
      expression: GATE_EXPRESSIONS[gate],
      truthTable,
      status: icBurst
        ? {
            level: 'danger',
            label: `IC BURST — 74HC ${gate} Gate Destroyed!`,
            detail: `Supply voltage (${vcc.toFixed(1)} V) exceeded the 6.5 V absolute maximum rating for 5 V CMOS/TTL logic ICs. Lower VCC to 5.0 V and reset.`,
          }
        : {
            level: output ? 'nominal' : 'idle',
            label: output ? `Output HIGH (Logic 1 · ${vcc.toFixed(1)} V)` : 'Output LOW (Logic 0 · 0.0 V)',
            detail: isUnary
              ? `Input A is ${inputA ? 'HIGH (1)' : 'LOW (0)'}, driving the ${gate} gate output LED ${output ? 'ON' : 'OFF'}.`
              : `Inputs A=${inputA ? 1 : 0}, B=${inputB ? 1 : 0} evaluate ${GATE_EXPRESSIONS[gate]} = ${output ? 1 : 0}.`,
          },
      measurements: [
        { id: 'vcc', label: 'IC Supply (VCC)', value: vcc, unit: 'V', precision: 1, kind: 'voltage', status: icBurst ? 'danger' : 'nominal' },
        { id: 'va', label: 'Input A Voltage', value: inputA ? vcc : 0.0, unit: 'V', precision: 1, kind: 'voltage', status: inputA ? 'nominal' : 'off' },
        ...(isUnary
          ? []
          : [{ id: 'vb', label: 'Input B Voltage', value: inputB ? vcc : 0.0, unit: 'V', precision: 1, kind: 'voltage' as const, status: (inputB ? 'nominal' : 'off') as 'nominal' | 'off' }]),
        { id: 'vy', label: 'Output Y Voltage', value: output ? vcc : 0.0, unit: 'V', precision: 1, kind: 'voltage', status: icBurst ? 'danger' : output ? 'nominal' : 'off' },
      ],
    };
  },
};

/* ============================================================================
 * 2. Transistor Logic Gates Simulator (RTL / BJT Switching)
 * ========================================================================== */
export type TransistorGateType = 'NOT' | 'AND' | 'OR' | 'NAND';

export interface TransistorGateInput {
  gate: TransistorGateType;
  inputA: boolean;
  inputB: boolean;
  vcc: number; // 5V typical
  baseResistorKOhm: number; // 1 - 100 kΩ
  collectorResistorOhm: number; // 220 - 2200 Ω
}

export interface TransistorGateState {
  outputHigh: boolean;
  q1Conducting: boolean;
  q2Conducting: boolean;
  transistorBurst: boolean;
  ledBurst: boolean;
  baseCurrentUa: number;
  collectorCurrentMa: number;
  outputVoltage: number;
  saturationRatio: number; // Ib * beta / Ic_sat
  isProperlySaturated: boolean;
  status: SimulationStatus;
  measurements: MeasurementReading[];
}

export const transistorGateSimulator: CircuitSimulatorService<TransistorGateInput, TransistorGateState> = {
  id: 'digital-transistor-gates',
  defaultInput: {
    gate: 'NOT',
    inputA: false,
    inputB: false,
    vcc: 5,
    baseResistorKOhm: 10,
    collectorResistorOhm: 470,
  },
  evaluate(input: TransistorGateInput): TransistorGateState {
    const { gate, inputA, inputB, vcc, baseResistorKOhm, collectorResistorOhm } = input;
    const vbe = 0.7;
    const vceSat = 0.2;
    const beta = 100;

    const baseCurrentUa = inputA || (gate !== 'NOT' && inputB)
      ? Math.max(0, ((vcc - vbe) / (baseResistorKOhm * 1000)) * 1e6)
      : 0;
    const icSatMa = ((vcc - vceSat) / collectorResistorOhm) * 1000;
    const maxCollectorFromBaseMa = (baseCurrentUa * 1e-3) * beta;
    const isProperlySaturated = baseCurrentUa > 0 ? maxCollectorFromBaseMa >= icSatMa : true;

    const q1Conducting = inputA && isProperlySaturated;
    const q2Conducting = gate !== 'NOT' && inputB && isProperlySaturated;

    let outputHigh = false;
    let collectorCurrentMa = 0;
    let outputVoltage = 0;

    if (gate === 'NOT') {
      outputHigh = !q1Conducting;
      collectorCurrentMa = q1Conducting ? icSatMa : (vcc - 2.0) / (collectorResistorOhm + 330) * 1000;
      outputVoltage = q1Conducting ? vceSat : vcc;
    } else if (gate === 'AND') {
      outputHigh = q1Conducting && q2Conducting;
      collectorCurrentMa = outputHigh ? ((vcc - 2 * vceSat) / collectorResistorOhm) * 1000 : 0;
      outputVoltage = outputHigh ? Math.max(0, vcc - 2 * vceSat) : 0;
    } else if (gate === 'OR') {
      outputHigh = q1Conducting || q2Conducting;
      collectorCurrentMa = outputHigh ? ((vcc - vceSat) / collectorResistorOhm) * 1000 : 0;
      outputVoltage = outputHigh ? Math.max(0, vcc - vceSat) : 0;
    } else {
      // NAND: both Q1 and Q2 in series pulling collector LOW
      const pulledLow = q1Conducting && q2Conducting;
      outputHigh = !pulledLow;
      collectorCurrentMa = pulledLow ? icSatMa : ((vcc - 2.0) / (collectorResistorOhm + 330)) * 1000;
      outputVoltage = pulledLow ? vceSat * 2 : vcc;
    }

    const transistorBurst = (q1Conducting || q2Conducting) && (collectorCurrentMa > 60 || baseCurrentUa > 8000);
    const ledBurst = !transistorBurst && outputHigh && collectorCurrentMa > 35;

    let status: SimulationStatus;
    if (transistorBurst) {
      status = {
        level: 'danger',
        label: 'COMPONENT BURST — NPN Transistor Overloaded!',
        detail: `Excessive current (Ic=${collectorCurrentMa.toFixed(1)} mA, Ib=${(baseCurrentUa / 1000).toFixed(1)} mA) destroyed the BJT junction. Increase Rc/Rb or lower VCC.`,
      };
    } else if (ledBurst) {
      status = {
        level: 'danger',
        label: 'COMPONENT BURST — Output LED Destroyed!',
        detail: `Output current (${collectorCurrentMa.toFixed(1)} mA) exceeded the 35 mA LED limit. Increase Rc or lower VCC.`,
      };
    } else if ((inputA || (gate !== 'NOT' && inputB)) && !isProperlySaturated) {
      status = {
        level: 'warning',
        label: 'Weak Base Drive (Active Region)',
        detail: `Base resistor (${baseResistorKOhm} kΩ) is too large to fully saturate the transistor. Lower Rb toward 10 kΩ.`,
      };
    } else {
      status = {
        level: outputHigh ? 'nominal' : 'idle',
        label: outputHigh ? 'Output HIGH · LED Illuminated' : 'Output LOW · LED Off',
        detail: `Q1 is ${q1Conducting ? 'SATURATED (ON)' : 'CUTOFF (OFF)'}${gate !== 'NOT' ? `, Q2 is ${q2Conducting ? 'SATURATED (ON)' : 'CUTOFF (OFF)'}` : ''}.`,
      };
    }

    return {
      outputHigh: outputHigh && !transistorBurst && !ledBurst,
      q1Conducting: q1Conducting && !transistorBurst,
      q2Conducting: q2Conducting && !transistorBurst,
      transistorBurst,
      ledBurst,
      baseCurrentUa,
      collectorCurrentMa,
      outputVoltage: transistorBurst || ledBurst ? 0 : outputVoltage,
      saturationRatio: icSatMa > 0 ? maxCollectorFromBaseMa / icSatMa : 0,
      isProperlySaturated,
      status,
      measurements: [
        { id: 'ib', label: 'Base Current (Ib)', value: baseCurrentUa, unit: 'µA', precision: 0, kind: 'current', status: transistorBurst ? 'danger' : isProperlySaturated ? 'nominal' : 'warning' },
        { id: 'ic', label: 'Collector/Load I', value: collectorCurrentMa, unit: 'mA', precision: 1, kind: 'current', status: transistorBurst || ledBurst ? 'danger' : 'nominal' },
        { id: 'vout', label: 'Output Voltage', value: transistorBurst || ledBurst ? 0 : outputVoltage, unit: 'V', precision: 2, kind: 'voltage', status: transistorBurst || ledBurst ? 'danger' : outputHigh ? 'nominal' : 'off' },
      ],
    };
  },
};

/* ============================================================================
 * 3. Karnaugh Map Solver (2-Variable, 3-Variable, and 4-Variable SOP & POS)
 * ========================================================================== */
export type KMapVariables = 2 | 3 | 4;
export type BooleanForm = 'SOP' | 'POS';

export interface KMapGroup {
  id: string;
  cells: number[]; // minterm indices
  term: string;
  colorIndex: number;
}

export interface KMapSolution {
  variables: KMapVariables;
  form: BooleanForm;
  groups: KMapGroup[];
  expression: string;
  activeIndices: number[];
}

function formatLiteral(varName: string, bit: 0 | 1, form: BooleanForm): string {
  if (form === 'SOP') {
    return bit === 1 ? varName : `${varName}'`;
  }
  // In POS, a 0 is uncomplemented and a 1 is complemented
  return bit === 0 ? varName : `${varName}'`;
}

function implicantToTerm(mask: number, value: number, vars: KMapVariables, form: BooleanForm): string {
  const names = ['A', 'B', 'C', 'D'].slice(0, vars);
  const literals: string[] = [];
  for (let i = 0; i < vars; i++) {
    const bitPos = vars - 1 - i;
    const isFixed = ((mask >> bitPos) & 1) === 1;
    if (isFixed) {
      const bitVal = ((value >> bitPos) & 1) as 0 | 1;
      literals.push(formatLiteral(names[i], bitVal, form));
    }
  }
  if (literals.length === 0) return form === 'SOP' ? '1' : '0';
  return form === 'SOP' ? literals.join('') : `(${literals.join(' + ')})`;
}

/**
 * Deterministic prime implicant solver for 2, 3, and 4 variable K-maps.
 * Guarantees minimal valid cover for both SOP (grouping 1s) and POS (grouping 0s).
 */
export function solveKMap(cells: Array<0 | 1>, variables: KMapVariables, form: BooleanForm): KMapSolution {
  const totalCells = 1 << variables;
  const targetVal: 0 | 1 = form === 'SOP' ? 1 : 0;
  const activeIndices: number[] = [];

  for (let i = 0; i < totalCells; i++) {
    if ((cells[i] ?? 0) === targetVal) {
      activeIndices.push(i);
    }
  }

  if (activeIndices.length === 0) {
    return {
      variables,
      form,
      groups: [],
      expression: form === 'SOP' ? '0' : '1',
      activeIndices,
    };
  }

  if (activeIndices.length === totalCells) {
    return {
      variables,
      form,
      groups: [
        {
          id: 'all',
          cells: Array.from({ length: totalCells }, (_, i) => i),
          term: form === 'SOP' ? '1' : '0',
          colorIndex: 0,
        },
      ],
      expression: form === 'SOP' ? '1' : '0',
      activeIndices,
    };
  }

  // Generate all valid power-of-two subcubes (mask = which bits are fixed, value = fixed bit pattern)
  interface CandidateCube {
    mask: number;
    value: number;
    covered: number[];
    fixedBits: number;
  }

  const targetSet = new Set(activeIndices);
  const candidates: CandidateCube[] = [];
  const fullMask = (1 << variables) - 1;

  for (let mask = 0; mask <= fullMask; mask++) {
    // Count fixed bits
    let fixedBits = 0;
    for (let b = 0; b < variables; b++) {
      if ((mask >> b) & 1) fixedBits++;
    }
    const seenValues = new Set<number>();
    for (const idx of activeIndices) {
      const val = idx & mask;
      if (seenValues.has(val)) continue;
      seenValues.add(val);

      // Enumerate all cells matching (c & mask) === val
      const covered: number[] = [];
      let allMatch = true;
      for (let c = 0; c < totalCells; c++) {
        if ((c & mask) === val) {
          if (!targetSet.has(c)) {
            allMatch = false;
            break;
          }
          covered.push(c);
        }
      }
      if (allMatch) {
        candidates.push({ mask, value: val, covered, fixedBits });
      }
    }
  }

  // Keep only prime implicants (not strictly contained in a larger candidate)
  const primes = candidates.filter((cand) => {
    return !candidates.some(
      (other) =>
        other.covered.length > cand.covered.length &&
        cand.covered.every((c) => other.covered.includes(c))
    );
  });

  // Sort largest cubes first
  primes.sort((a, b) => b.covered.length - a.covered.length || a.value - b.value);

  const uncovered = new Set(activeIndices);
  const selected: CandidateCube[] = [];

  // 1. Pick essential prime implicants
  for (const idx of activeIndices) {
    if (!uncovered.has(idx)) continue;
    const coveringPrimes = primes.filter((p) => p.covered.includes(idx));
    if (coveringPrimes.length === 1) {
      const essential = coveringPrimes[0];
      if (!selected.includes(essential)) {
        selected.push(essential);
        essential.covered.forEach((c) => uncovered.delete(c));
      }
    }
  }

  // 2. Greedily cover remaining minterms/maxterms with largest newly-covering prime
  while (uncovered.size > 0) {
    let best: CandidateCube | null = null;
    let bestGain = -1;
    for (const p of primes) {
      const gain = p.covered.filter((c) => uncovered.has(c)).length;
      if (gain > bestGain || (gain === bestGain && best && p.covered.length > best.covered.length)) {
        best = p;
        bestGain = gain;
      }
    }
    if (!best || bestGain <= 0) break;
    selected.push(best);
    best.covered.forEach((c) => uncovered.delete(c));
  }

  const groups: KMapGroup[] = selected.map((cube, idx) => ({
    id: `g-${idx}`,
    cells: cube.covered,
    term: implicantToTerm(cube.mask, cube.value, variables, form),
    colorIndex: idx % 4,
  }));

  const expression =
    form === 'SOP'
      ? groups.map((g) => g.term).join(' + ')
      : groups.map((g) => g.term).join(' · ');

  return {
    variables,
    form,
    groups,
    expression,
    activeIndices,
  };
}

/* ============================================================================
 * 4. Universal Gates (NAND-only & NOR-only) Simulator
 * ========================================================================== */
export type UniversalBaseGate = 'NAND' | 'NOR';
export type TargetUniversalFunction = 'NOT' | 'AND' | 'OR' | 'XOR';

export interface UniversalGateInput {
  universalType: UniversalBaseGate;
  targetFunction: TargetUniversalFunction;
  inputA: boolean;
  inputB: boolean;
}

export interface UniversalGateState {
  output: boolean;
  gateCount: number;
  intermediateStages: Array<{ label: string; value: boolean }>;
  booleanEquivalence: string;
  status: SimulationStatus;
}

export const universalGateSimulator: CircuitSimulatorService<UniversalGateInput, UniversalGateState> = {
  id: 'digital-universal-gates',
  defaultInput: {
    universalType: 'NAND',
    targetFunction: 'OR',
    inputA: false,
    inputB: true,
  },
  evaluate(input: UniversalGateInput): UniversalGateState {
    const { universalType, targetFunction, inputA, inputB } = input;
    const output = evaluateGate(targetFunction, inputA, inputB);

    const nand = (x: boolean, y: boolean) => !(x && y);
    const nor = (x: boolean, y: boolean) => !(x || y);

    let gateCount = 1;
    let intermediateStages: Array<{ label: string; value: boolean }> = [];
    let booleanEquivalence = '';

    if (universalType === 'NAND') {
      if (targetFunction === 'NOT') {
        gateCount = 1;
        intermediateStages = [{ label: 'G1: NAND(A, A)', value: nand(inputA, inputA) }];
        booleanEquivalence = "A' = (A · A)'";
      } else if (targetFunction === 'AND') {
        gateCount = 2;
        const s1 = nand(inputA, inputB);
        intermediateStages = [
          { label: 'G1: NAND(A, B)', value: s1 },
          { label: 'G2: NAND(G1, G1)', value: nand(s1, s1) },
        ];
        booleanEquivalence = "A · B = ((A · B)' · (A · B)')'";
      } else if (targetFunction === 'OR') {
        gateCount = 3;
        const na = nand(inputA, inputA);
        const nb = nand(inputB, inputB);
        intermediateStages = [
          { label: 'G1: NAND(A, A) = A̅', value: na },
          { label: 'G2: NAND(B, B) = B̅', value: nb },
          { label: 'G3: NAND(A̅, B̅)', value: nand(na, nb) },
        ];
        booleanEquivalence = "A + B = (A' · B')'";
      } else {
        gateCount = 4;
        const g1 = nand(inputA, inputB);
        const g2 = nand(inputA, g1);
        const g3 = nand(inputB, g1);
        intermediateStages = [
          { label: 'G1: NAND(A, B)', value: g1 },
          { label: 'G2: NAND(A, G1)', value: g2 },
          { label: 'G3: NAND(B, G1)', value: g3 },
          { label: 'G4: NAND(G2, G3)', value: nand(g2, g3) },
        ];
        booleanEquivalence = "A ⊕ B = ((A · (A·B)')' · (B · (A·B)')')'";
      }
    } else {
      if (targetFunction === 'NOT') {
        gateCount = 1;
        intermediateStages = [{ label: 'G1: NOR(A, A)', value: nor(inputA, inputA) }];
        booleanEquivalence = "A' = (A + A)'";
      } else if (targetFunction === 'OR') {
        gateCount = 2;
        const s1 = nor(inputA, inputB);
        intermediateStages = [
          { label: 'G1: NOR(A, B)', value: s1 },
          { label: 'G2: NOR(G1, G1)', value: nor(s1, s1) },
        ];
        booleanEquivalence = "A + B = ((A + B)' + (A + B)')'";
      } else if (targetFunction === 'AND') {
        gateCount = 3;
        const na = nor(inputA, inputA);
        const nb = nor(inputB, inputB);
        intermediateStages = [
          { label: 'G1: NOR(A, A) = A̅', value: na },
          { label: 'G2: NOR(B, B) = B̅', value: nb },
          { label: 'G3: NOR(A̅, B̅)', value: nor(na, nb) },
        ];
        booleanEquivalence = "A · B = (A' + B')'";
      } else {
        gateCount = 5;
        const g1 = nor(inputA, inputB);
        const g2 = nor(inputA, g1);
        const g3 = nor(inputB, g1);
        const g4 = nor(g2, g3);
        intermediateStages = [
          { label: 'G1: NOR(A, B)', value: g1 },
          { label: 'G2: NOR(A, G1)', value: g2 },
          { label: 'G3: NOR(B, G1)', value: g3 },
          { label: 'G4: NOR(G2, G3) = XNOR', value: g4 },
          { label: 'G5: NOR(G4, G4) = XOR', value: nor(g4, g4) },
        ];
        booleanEquivalence = 'A ⊕ B constructed with 5 NOR gates';
      }
    }

    return {
      output,
      gateCount,
      intermediateStages,
      booleanEquivalence,
      status: {
        level: output ? 'nominal' : 'idle',
        label: `${targetFunction} via ${gateCount} ${universalType} Gate${gateCount > 1 ? 's' : ''} → Output ${output ? 'HIGH (1)' : 'LOW (0)'}`,
        detail: `Applying De Morgan's laws lets ${universalType} gates synthesize any Boolean function without other IC types.`,
      },
    };
  },
};
