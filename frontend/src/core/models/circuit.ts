export type CategoryId = 'analog' | 'digital' | 'mini-projects';

export type LearningStageId = 'understand' | 'construct' | 'simulate' | 'master' | 'build';

export type DifficultyLevel = 'Beginner' | 'Foundational' | 'Intermediate';

export type CurrentFlowMode = 'both' | 'electrons' | 'conventional' | 'none';

export type SymbolType =
  | 'resistor'
  | 'led'
  | 'battery'
  | 'ac-source'
  | 'ground'
  | 'diode'
  | 'zener'
  | 'capacitor'
  | 'inductor'
  | 'transistor-npn'
  | 'switch'
  | 'transformer'
  | 'regulator'
  | 'logic-gate'
  | 'ldr'
  | 'thermistor'
  | 'buzzer'
  | 'probe';

export interface ComponentSpec {
  id: string;
  name: string;
  symbol: SymbolType;
  typicalValue: string;
  role: string;
}

export interface ConceptBlock {
  title: string;
  summary: string;
  detail: string;
}

export interface ConstructionStep {
  stepNumber: number;
  title: string;
  instruction: string;
  connectionNote: string;
}

export interface CalculationExample {
  id: string;
  title: string;
  given: Array<{ label: string; value: string }>;
  required: string;
  formula: string;
  substitution: string;
  result: string;
  rationale: string;
}

export interface ChallengeQuestion {
  id: string;
  type: 'conceptual' | 'what-if' | 'observation';
  prompt: string;
  scenario?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  expectedOutcome: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  questionType?: string;
}

export interface CircuitDefinition {
  id: string;
  slug: string;
  route: string;
  category: CategoryId;
  title: string;
  shortDescription: string;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  previewKind: string;
  safetyNotice?: string;
  understand: {
    whatItIs: string;
    whyUsed: string;
    howItWorksSteps: ConceptBlock[];
    applications: string[];
    keyConcepts: Array<{ term: string; definition: string }>;
    problemSolved?: string;
    workingPrinciple?: string;
  };
  construct: {
    components: ComponentSpec[];
    steps: ConstructionStep[];
    calculations: CalculationExample[];
  };
  master: {
    challenges: ChallengeQuestion[];
    whatIfPrompts: Array<{ question: string; hint: string; answer: string }>;
  };
}

export interface WaveformPoint {
  t: number; // 0..1 normalized time
  input: number;
  output: number;
  secondary?: number;
}

export interface MeasurementReading {
  id: string;
  label: string;
  value: number;
  unit: string;
  precision?: number;
  kind: 'voltage' | 'current' | 'resistance' | 'power' | 'percent' | 'frequency' | 'temperature';
  status?: 'nominal' | 'warning' | 'danger' | 'off';
}

export interface SimulationStatus {
  level: 'nominal' | 'warning' | 'danger' | 'idle';
  label: string;
  detail: string;
}

/**
 * Clean interface for pluggable simulation backends.
 * Currently backed by structured analytical/mock services;
 * real SPICE / nodal solvers can implement this contract directly.
 */
export interface CircuitSimulatorService<TInput, TState> {
  readonly id: string;
  readonly defaultInput: TInput;
  evaluate(input: TInput): TState;
}
