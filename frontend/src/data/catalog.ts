import { CategoryId, CircuitDefinition } from '../core/models/circuit';
import { ANALOG_CIRCUITS } from './analogCircuits';
import { DIGITAL_CIRCUITS } from './digitalCircuits';
import { MINI_PROJECTS } from './miniProjects';

export interface CategoryMeta {
  id: CategoryId;
  route: string;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  accentLabel: string;
  items: CircuitDefinition[];
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'analog',
    route: '/analog',
    title: 'Analog Electronics',
    shortTitle: 'Analog',
    tagline: 'Continuous voltages, currents, bridges, and power conversion',
    description:
      'Build intuition for Ohm’s law, Wheatstone bridges, wave-shaping diode circuits, voltage multipliers, Zener regulation, and full AC-to-DC power supplies.',
    accentLabel: 'Continuous Signals',
    items: ANALOG_CIRCUITS,
  },
  {
    id: 'digital',
    route: '/digital',
    title: 'Digital Electronics',
    shortTitle: 'Digital',
    tagline: 'Binary logic, transistor switching, and Boolean minimization',
    description:
      'Interact with pushbutton logic gates, discrete transistor switches, interactive Karnaugh maps in SOP/POS forms, and universal NAND/NOR synthesis.',
    accentLabel: 'Binary Logic',
    items: DIGITAL_CIRCUITS,
  },
  {
    id: 'mini-projects',
    route: '/mini-projects',
    title: 'Mini Projects',
    shortTitle: 'Mini Projects',
    tagline: 'Practical sensor-driven circuits solving real-world problems',
    description:
      'Apply core electronics concepts to complete practical builds—from water-level detectors to automatic dusk-to-dawn lighting and thermal safety monitors.',
    accentLabel: 'Applied Systems',
    items: MINI_PROJECTS,
  },
];

export const ALL_CIRCUITS: CircuitDefinition[] = [
  ...ANALOG_CIRCUITS,
  ...DIGITAL_CIRCUITS,
  ...MINI_PROJECTS,
];

export function getCategoryById(id: CategoryId): CategoryMeta | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

export function getCircuitByRoute(pathname: string): CircuitDefinition | undefined {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return ALL_CIRCUITS.find((c) => c.route === normalized);
}
