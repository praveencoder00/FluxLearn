import React from 'react';
import { ArrowRight } from 'lucide-react';
import { CalculationExample, CircuitDefinition } from '../../core/models/circuit';
import { ComponentSymbolBadge } from '../circuit/SchematicSymbols';

interface ConstructStageProps {
  circuit: CircuitDefinition;
  onNextStage: () => void;
}

export const CalculationPanel: React.FC<{ calculation: CalculationExample }> = ({ calculation }) => (
  <article className="rounded-2xl glass-panel overflow-hidden">
    <div className="px-5 py-3.5 border-b border-slate-300/45 dark:border-white/10 bg-white/40 dark:bg-white/[0.03]">
      <h3 className="text-sm font-bold text-slate-950 dark:text-white">{calculation.title}</h3>
    </div>

    <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="space-y-4">
        <div>
          <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Given Values</h4>
          <dl className="space-y-1.5">
            {calculation.given.map((item) => (
              <div
                key={item.label}
                className="flex items-baseline justify-between gap-4 text-sm border-b border-slate-300/40 dark:border-white/10 pb-1.5 last:border-0"
              >
                <dt className="text-slate-600 dark:text-slate-300">{item.label}</dt>
                <dd className="font-mono text-xs font-semibold text-slate-950 dark:text-white text-right">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div>
          <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Required Quantity</h4>
          <p className="text-sm font-semibold text-slate-950 dark:text-white">{calculation.required}</p>
        </div>
      </div>

      <div className="space-y-3.5">
        <div className="rounded-xl glass-subpanel p-4 space-y-2.5">
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Formula</div>
            <div className="font-mono text-sm font-bold text-cyan-700 dark:text-cyan-300 mt-0.5">
              {calculation.formula}
            </div>
          </div>
          <div className="pt-2 border-t border-slate-300/40 dark:border-white/10">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Substitution</div>
            <div className="font-mono text-xs text-slate-800 dark:text-slate-200 mt-0.5 leading-relaxed">
              {calculation.substitution}
            </div>
          </div>
          <div className="pt-2 border-t border-slate-300/40 dark:border-white/10">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Final Result</div>
            <div className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
              {calculation.result}
            </div>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Why This Component Value Is Selected
          </h4>
          <p className="text-sm text-slate-600 dark:text-slate-300/95 leading-relaxed">{calculation.rationale}</p>
        </div>
      </div>
    </div>
  </article>
);

export const ConstructStage: React.FC<ConstructStageProps> = ({ circuit, onNextStage }) => {
  const { construct } = circuit;

  return (
    <div className="space-y-8">
      {/* Component List & Symbols */}
      <section>
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-950 dark:text-white">
            Required Components & Schematic Symbols
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Identify each component’s symbol, typical rating, and electrical function before wiring.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {construct.components.map((comp) => (
            <div
              key={comp.id}
              className="rounded-2xl glass-panel p-4 flex items-start gap-4"
            >
              <ComponentSymbolBadge symbol={comp.symbol} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <h3 className="text-sm font-bold text-slate-950 dark:text-white">{comp.name}</h3>
                  <span className="text-xs font-mono font-semibold text-cyan-700 dark:text-cyan-300">{comp.typicalValue}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300/95 mt-1.5 leading-relaxed">{comp.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Component Calculations — Core Pedagogical Requirement */}
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-950 dark:text-white">
            Design Calculations & Value Selection
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Follow each formula from given values to real-world standard component selection.
          </p>
        </div>

        <div className="space-y-4">
          {construct.calculations.map((calc) => (
            <CalculationPanel key={calc.id} calculation={calc} />
          ))}
        </div>
      </section>

      {/* Step-by-Step Construction Guide */}
      <section className="rounded-2xl glass-panel p-6">
        <h2 className="text-base font-bold text-slate-950 dark:text-white mb-5">
          Step-by-Step Connection Guide
        </h2>
        <ol className="space-y-5">
          {construct.steps.map((step) => (
            <li
              key={step.stepNumber}
              className="flex items-start gap-4 pb-5 border-b border-slate-300/40 dark:border-white/10 last:border-b-0 last:pb-0"
            >
              <span className="w-7 h-7 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-cyan-700 dark:text-cyan-300 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                {step.stepNumber}
              </span>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-950 dark:text-white">{step.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300/95 leading-relaxed">{step.instruction}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">Connection note: </span>
                  {step.connectionNote}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="pt-6 mt-6 border-t border-slate-300/40 dark:border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onNextStage}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 text-slate-950 text-sm font-bold hover:from-cyan-400 hover:to-sky-400 shadow-[0_8px_24px_-6px_rgba(34,211,238,0.45)] transition-all cursor-pointer"
          >
            <span>Open Stage 3: Circuits</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
};
