import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Cpu, GitBranch, Hammer, ShieldAlert } from 'lucide-react';
import { CircuitDefinition, LearningStageId } from '../../core/models/circuit';
import { getCategoryById } from '../../data/catalog';
import { LearningStageNavigation } from '../../components/learning/LearningStageNavigation';
import { UnderstandStage } from '../../components/learning/UnderstandStage';
import { ConstructStage } from '../../components/learning/ConstructStage';
import { MasterStage } from '../../components/learning/MasterStage';
import { AnalogSimulatorView } from '../analog/AnalogSimulatorView';
import { DigitalSimulatorView } from '../digital/DigitalSimulatorView';
import { MiniProjectSimulatorView } from '../mini-projects/MiniProjectSimulatorView';
import { CircuitBuilderWorkbench } from '../builder/CircuitBuilderWorkbench';
import { LogicGateDiagramWorkbench } from '../builder/LogicGateDiagramWorkbench';
import { DigitalBreadboardWorkbench } from '../builder/DigitalBreadboardWorkbench';
import { usePublishCircuitBaseContext } from '../ai-tutor/AiTutorContext';
import { mapDifficultyToLearningLevel } from '../../services/aiTutorApi';
import { prefetchMcqBank } from '../../data/mcqBank';
import { useAuth } from '../auth/AuthContext';

interface CircuitDetailPageProps {
  circuit: CircuitDefinition;
  onNavigate: (route: string) => void;
}

export const CircuitDetailPage: React.FC<CircuitDetailPageProps> = ({ circuit, onNavigate }) => {
  const [activeStage, setActiveStage] = useState<LearningStageId>('understand');
  const [digitalBuildMode, setDigitalBuildMode] = useState<'logic-diagram' | 'board-sim'>('logic-diagram');
  const { learningState, markConceptStageDone } = useAuth();
  const completedStages = learningState.conceptStages[circuit.id] ?? {};

  const category = getCategoryById(circuit.category);
  const isDigital = circuit.category === 'digital';

  useEffect(() => {
    setActiveStage('understand');
    setDigitalBuildMode('logic-diagram');
    prefetchMcqBank();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [circuit.id]);

  usePublishCircuitBaseContext({
    circuit_name: circuit.title,
    description: circuit.shortDescription,
    learning_level: mapDifficultyToLearningLevel(circuit.difficulty),
    simulation_state: {
      active_stage: activeStage,
      category: circuit.category,
    },
  });

  const handleStageSelect = (next: LearningStageId) => {
    markConceptStageDone(circuit.id, activeStage);
    setActiveStage(next);
  };

  const handleMasteryComplete = () => {
    markConceptStageDone(circuit.id, 'master');
  };

  const accentText =
    circuit.category === 'analog'
      ? 'text-emerald-700 dark:text-emerald-300 hover:text-emerald-600 dark:hover:text-emerald-200'
      : circuit.category === 'digital'
      ? 'text-indigo-700 dark:text-indigo-300 hover:text-indigo-600 dark:hover:text-indigo-200'
      : 'text-amber-700 dark:text-amber-300 hover:text-amber-600 dark:hover:text-amber-200';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 space-y-6">
      {/* Frosted Breadcrumb & Header Panel */}
      <div className="rounded-2xl glass-panel px-6 py-5 sm:px-7 sm:py-6 space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <a
            href={category?.route ?? '/'}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(category?.route ?? '/');
            }}
            className={`inline-flex items-center gap-1.5 font-semibold transition-colors ${accentText}`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {category?.title ?? 'Overview'}</span>
          </a>
          <span aria-hidden="true">·</span>
          <span>{circuit.difficulty}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{circuit.estimatedMinutes} min lab</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-3xl">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-slate-950 dark:text-white [text-wrap:balance]">
              {circuit.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300/90 mt-1.5 leading-relaxed">
              {circuit.shortDescription}
            </p>
          </div>

          {isDigital ? (
            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
              <button
                type="button"
                onClick={() => {
                  setDigitalBuildMode('logic-diagram');
                  handleStageSelect('build');
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  activeStage === 'build' && digitalBuildMode === 'logic-diagram'
                    ? 'bg-indigo-500/20 dark:bg-indigo-400/25 text-indigo-900 dark:text-indigo-200 border border-indigo-500/45'
                    : 'bg-gradient-to-r from-indigo-500 to-sky-500 text-white hover:from-indigo-400 hover:to-sky-400 shadow-[0_8px_22px_-6px_rgba(99,102,241,0.45)]'
                }`}
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>Logic Gate Diagram</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDigitalBuildMode('board-sim');
                  handleStageSelect('build');
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  activeStage === 'build' && digitalBuildMode === 'board-sim'
                    ? 'bg-cyan-500/20 dark:bg-cyan-400/25 text-cyan-900 dark:text-cyan-200 border border-cyan-500/45'
                    : 'bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 hover:from-cyan-400 hover:to-emerald-400 shadow-[0_8px_22px_-6px_rgba(34,211,238,0.45)]'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>Board Simulation</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleStageSelect('build')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto ${
                activeStage === 'build'
                  ? 'bg-cyan-500/20 dark:bg-cyan-400/20 text-cyan-900 dark:text-cyan-200 border border-cyan-500/45'
                  : 'bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 hover:from-cyan-400 hover:to-emerald-400 shadow-[0_8px_22px_-6px_rgba(34,211,238,0.45)]'
              }`}
            >
              <Hammer className="w-4 h-4" />
              <span>Build with Electro-Ground</span>
            </button>
          )}
        </div>
      </div>

      {/* Safety Notice */}
      {circuit.safetyNotice && (
        <div className="rounded-2xl border border-amber-400/45 dark:border-amber-400/35 bg-amber-100/70 dark:bg-amber-950/40 backdrop-blur-md px-5 py-4 flex items-start gap-3 shadow-sm">
          <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-amber-950 dark:text-amber-100 leading-relaxed">
            {circuit.safetyNotice}
          </p>
        </div>
      )}

      {/* 4-Stage Learning Navigation */}
      <LearningStageNavigation
        activeStage={activeStage}
        onSelectStage={handleStageSelect}
        completedStages={completedStages}
      />

      {/* Active Stage Content with smooth transition */}
      <div className="pt-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${circuit.id}:${activeStage}:${activeStage === 'build' && isDigital ? digitalBuildMode : ''}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            {activeStage === 'understand' && (
              <UnderstandStage circuit={circuit} onNextStage={() => handleStageSelect('construct')} />
            )}

            {activeStage === 'construct' && (
              <ConstructStage circuit={circuit} onNextStage={() => handleStageSelect('simulate')} />
            )}

            {activeStage === 'simulate' && (
              <div className="space-y-6">
                {circuit.category === 'analog' && <AnalogSimulatorView circuitId={circuit.id} />}
                {circuit.category === 'digital' && <DigitalSimulatorView circuitId={circuit.id} />}
                {circuit.category === 'mini-projects' && <MiniProjectSimulatorView projectId={circuit.id} />}

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => handleStageSelect('master')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 text-slate-950 text-sm font-bold hover:from-cyan-400 hover:to-sky-400 shadow-[0_8px_24px_-6px_rgba(34,211,238,0.45)] transition-all cursor-pointer"
                  >
                    <span>Proceed to Stage 4: Master & Challenges</span>
                  </button>
                </div>
              </div>
            )}

            {activeStage === 'master' && (
              <MasterStage circuit={circuit} onMasteryComplete={handleMasteryComplete} />
            )}

            {activeStage === 'build' &&
              (isDigital ? (
                <div className="space-y-4">
                  <div className="rounded-2xl glass-panel px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold text-slate-950 dark:text-white">
                        Choose Digital Build Mode
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-300/85">
                        Build {circuit.title} as a schematic logic gate diagram or assemble 74xx gate ICs on a real solderless breadboard.
                      </p>
                    </div>
                    <div
                      role="tablist"
                      aria-label="Digital topic build mode"
                      className="inline-flex items-center gap-1.5 p-1.5 rounded-xl glass-subpanel self-start sm:self-auto shrink-0"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={digitalBuildMode === 'logic-diagram'}
                        onClick={() => setDigitalBuildMode('logic-diagram')}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                          digitalBuildMode === 'logic-diagram'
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
                        aria-selected={digitalBuildMode === 'board-sim'}
                        onClick={() => setDigitalBuildMode('board-sim')}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                          digitalBuildMode === 'board-sim'
                            ? 'bg-cyan-500 text-slate-950 shadow-[0_6px_18px_-6px_rgba(34,211,238,0.65)]'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                        }`}
                      >
                        <Cpu className="w-3.5 h-3.5" />
                        <span>Board Simulation</span>
                      </button>
                    </div>
                  </div>

                  {digitalBuildMode === 'logic-diagram' ? (
                    <LogicGateDiagramWorkbench
                      storageKey={`topic:${circuit.id}`}
                      topicId={circuit.id}
                      sourceTopicTitle={circuit.title}
                      title={`${circuit.title} — Electro-Ground Logic Diagram`}
                    />
                  ) : (
                    <DigitalBreadboardWorkbench
                      topicId={circuit.id}
                      sourceTopicTitle={circuit.title}
                      title={`${circuit.title} — Electro-Ground Board Simulation`}
                    />
                  )}
                </div>
              ) : (
                <CircuitBuilderWorkbench
                  storageKey={`topic:${circuit.id}`}
                  category={circuit.category}
                  topicId={circuit.id}
                  sourceTopicTitle={circuit.title}
                  contextTitle={`${circuit.title} — Electro-Ground`}
                />
              ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};
