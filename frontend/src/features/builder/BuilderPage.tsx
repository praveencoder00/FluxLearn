import React, { useEffect, useState } from 'react';
import { ArrowLeft, Cpu, GitBranch } from 'lucide-react';
import { CategoryMeta } from '../../data/catalog';
import { CircuitBuilderWorkbench } from './CircuitBuilderWorkbench';
import { LogicGateDiagramWorkbench } from './LogicGateDiagramWorkbench';
import { DigitalBreadboardWorkbench } from './DigitalBreadboardWorkbench';
import { usePublishCircuitBaseContext } from '../ai-tutor/AiTutorContext';

export type DigitalBuildMode = 'logic-diagram' | 'board-sim';

interface BuilderPageProps {
  category: CategoryMeta;
  initialDigitalMode?: DigitalBuildMode;
  onNavigate: (route: string) => void;
}

export const BuilderPage: React.FC<BuilderPageProps> = ({
  category,
  initialDigitalMode = 'logic-diagram',
  onNavigate,
}) => {
  const [digitalMode, setDigitalMode] = useState<DigitalBuildMode>(initialDigitalMode);

  useEffect(() => {
    setDigitalMode(initialDigitalMode);
  }, [initialDigitalMode]);

  const isDigital = category.id === 'digital';

  usePublishCircuitBaseContext({
    circuit_name: isDigital
      ? digitalMode === 'logic-diagram'
        ? 'Electro-Ground — Digital Logic Gate Diagram'
        : 'Electro-Ground — Digital Breadboard & 74xx ICs'
      : `Electro-Ground — ${category.title}`,
    description: isDigital
      ? digitalMode === 'logic-diagram'
        ? 'Interactive schematic logic gate simulator with live truth table and Boolean expression.'
        : 'Interactive solderless breadboard with 74xx DIP-14 logic gate ICs, DIP switches, resistors, and LEDs.'
      : `Interactive freeform ${category.title.toLowerCase()} circuit builder and real-time MNA circuit solver in Electro-Ground.`,
    learning_level: 'intermediate',
  });

  const accentText =
    category.id === 'analog'
      ? 'text-emerald-700 dark:text-emerald-300 hover:text-emerald-600 dark:hover:text-emerald-200'
      : isDigital
        ? 'text-indigo-700 dark:text-indigo-300 hover:text-indigo-600 dark:hover:text-indigo-200'
        : 'text-amber-700 dark:text-amber-300 hover:text-amber-600 dark:hover:text-amber-200';

  const handleDigitalModeChange = (mode: DigitalBuildMode) => {
    setDigitalMode(mode);
    onNavigate(mode === 'logic-diagram' ? '/digital/build-logic-diagram' : '/digital/build-board-sim');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-20 space-y-6">
      {/* Level Electro-Ground Header */}
      <div className="rounded-2xl glass-panel px-6 py-5 sm:px-7 sm:py-6 space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <a
            href={category.route}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(category.route);
            }}
            className={`inline-flex items-center gap-1.5 font-semibold transition-colors ${accentText}`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {category.title}</span>
          </a>
          <span aria-hidden="true">·</span>
          <span>
            {isDigital
              ? digitalMode === 'logic-diagram'
                ? 'Electro-Ground · Logic Gate Diagram'
                : 'Electro-Ground · Breadboard & 74xx ICs'
              : 'Electro-Ground Circuit Console'}
          </span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-3xl">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-slate-950 dark:text-white [text-wrap:balance]">
              {isDigital
                ? digitalMode === 'logic-diagram'
                  ? 'Electro-Ground — Logic Gate Diagram'
                  : 'Electro-Ground — Board Simulation'
                : `Build with Electro-Ground — ${category.title}`}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300/90 mt-1.5 leading-relaxed">
              {isDigital
                ? digitalMode === 'logic-diagram'
                  ? 'Drag logic gates onto the schematic canvas, wire inputs to outputs, step through combinations, and save your diagram to Electro-Ground.'
                  : 'Snap real 74xx DIP-14 logic gate ICs across the solderless breadboard center trench, power Pin 14 (+5V) and Pin 7 (GND), and save your board to Electro-Ground.'
                : 'Pick components from the sidebar, wire them onto the workbench, adjust values, simulate live signals, and save your design to Electro-Ground.'}
            </p>
          </div>

          {isDigital && (
            <div
              role="tablist"
              aria-label="Digital Electro-Ground mode"
              className="inline-flex items-center gap-1.5 p-1.5 rounded-xl glass-subpanel self-start lg:self-auto shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={digitalMode === 'logic-diagram'}
                onClick={() => handleDigitalModeChange('logic-diagram')}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  digitalMode === 'logic-diagram'
                    ? 'bg-indigo-600 text-white shadow-[0_6px_18px_-6px_rgba(99,102,241,0.65)]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>Logic Gate Diagram</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={digitalMode === 'board-sim'}
                onClick={() => handleDigitalModeChange('board-sim')}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  digitalMode === 'board-sim'
                    ? 'bg-cyan-500 text-slate-950 shadow-[0_6px_18px_-6px_rgba(34,211,238,0.65)]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>Board Simulation</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {isDigital ? (
        digitalMode === 'logic-diagram' ? (
          <LogicGateDiagramWorkbench
            storageKey="level:digital"
            sourceTopicTitle="Digital Electronics"
            title="Electro-Ground — Logic Gate Diagram"
          />
        ) : (
          <DigitalBreadboardWorkbench
            sourceTopicTitle="Digital Electronics"
            title="Electro-Ground — Breadboard & 74xx IC Simulation"
          />
        )
      ) : (
        <CircuitBuilderWorkbench
          storageKey={`level:${category.id}`}
          category={category.id === 'mini-projects' ? 'electro-ground' : category.id}
          sourceTopicTitle={category.title}
          contextTitle={`Electro-Ground — ${category.shortTitle}`}
        />
      )}
    </div>
  );
};
