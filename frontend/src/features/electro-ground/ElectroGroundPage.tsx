import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  Clock,
  Cloud,
  Cpu,
  FolderOpen,
  GitBranch,
  Hammer,
  Layers,
  Plus,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { ElectroGroundMode, ElectroGroundProject } from '../../services/userProgressService';
import { CircuitBuilderWorkbench } from '../builder/CircuitBuilderWorkbench';
import { LogicGateDiagramWorkbench } from '../builder/LogicGateDiagramWorkbench';
import { DigitalBreadboardWorkbench } from '../builder/DigitalBreadboardWorkbench';
import { usePublishCircuitBaseContext } from '../ai-tutor/AiTutorContext';

interface ElectroGroundPageProps {
  onNavigate: (route: string) => void;
}

const MODE_LABELS: Record<ElectroGroundMode, { label: string; accent: string }> = {
  unified: {
    label: 'Unified Analog + Digital',
    accent: 'text-cyan-700 dark:text-cyan-300',
  },
  analog: {
    label: 'Analog Circuit',
    accent: 'text-emerald-700 dark:text-emerald-300',
  },
  'logic-diagram': {
    label: 'Logic Gate Diagram',
    accent: 'text-indigo-700 dark:text-indigo-300',
  },
  'board-sim': {
    label: '74xx Breadboard Sim',
    accent: 'text-sky-700 dark:text-sky-300',
  },
};

function formatDate(ts: number): string {
  try {
    return new Date(ts).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Saved recently';
  }
}

export const ElectroGroundPage: React.FC<ElectroGroundPageProps> = ({ onNavigate }) => {
  const { user, learningState, deleteElectroGroundProject } = useAuth();
  const projects = learningState.projects;

  const [studioOpen, setStudioOpen] = useState(false);
  const [studioMode, setStudioMode] = useState<ElectroGroundMode>('unified');
  const [activeProject, setActiveProject] = useState<ElectroGroundProject | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  usePublishCircuitBaseContext({
    circuit_name: activeProject
      ? `Electro-Ground — ${activeProject.name}`
      : 'Electro-Ground Circuit Design Console',
    description:
      'Unified analog and digital circuit design console with breadboards, resistors, capacitors, inductors, transistors, 74xx logic gate ICs, multimeters, and oscilloscopes.',
    learning_level: 'intermediate',
  });

  const handleStartNew = (mode: ElectroGroundMode = 'unified') => {
    setActiveProject(null);
    setStudioMode(mode);
    setStudioOpen(true);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleOpenProject = (project: ElectroGroundProject) => {
    setActiveProject(project);
    setStudioMode(project.mode);
    setStudioOpen(true);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleBackToHub = () => {
    setStudioOpen(false);
    setActiveProject(null);
  };

  const handleDelete = async (id: string) => {
    await deleteElectroGroundProject(id);
    setConfirmDeleteId(null);
  };

  if (studioOpen) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-20 space-y-5">
        <div className="rounded-2xl glass-panel px-5 py-4 sm:px-6 sm:py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={handleBackToHub}
                className="inline-flex items-center gap-1.5 font-semibold text-cyan-700 dark:text-cyan-300 hover:underline cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>All Saved Projects</span>
              </button>
              <span aria-hidden="true">·</span>
              <span>{MODE_LABELS[studioMode].label}</span>
              {activeProject?.sourceTopicTitle && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>From {activeProject.sourceTopicTitle}</span>
                </>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
              {activeProject ? activeProject.name : 'Electro-Ground Studio'}
            </h1>
          </div>

          {!activeProject && (
            <div
              role="tablist"
              aria-label="Electro-Ground workspace mode"
              className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-xl glass-subpanel self-start lg:self-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={studioMode === 'unified'}
                onClick={() => setStudioMode('unified')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  studioMode === 'unified'
                    ? 'bg-cyan-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>All Components</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={studioMode === 'logic-diagram'}
                onClick={() => setStudioMode('logic-diagram')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  studioMode === 'logic-diagram'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>Logic Diagram</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={studioMode === 'board-sim'}
                onClick={() => setStudioMode('board-sim')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  studioMode === 'board-sim'
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>74xx Board Sim</span>
              </button>
            </div>
          )}
        </div>

        {studioMode === 'logic-diagram' ? (
          <LogicGateDiagramWorkbench
            storageKey={activeProject ? `eg:${activeProject.id}` : 'electro-ground:logic-new'}
            initialProject={activeProject ?? undefined}
            title={activeProject ? activeProject.name : 'Electro-Ground — Logic Gate Diagram'}
            onProjectSaved={(saved) => setActiveProject(saved)}
          />
        ) : studioMode === 'board-sim' ? (
          <DigitalBreadboardWorkbench
            initialProject={activeProject ?? undefined}
            title={activeProject ? activeProject.name : 'Electro-Ground — 74xx Breadboard Sim'}
            onProjectSaved={(saved) => setActiveProject(saved)}
          />
        ) : (
          <CircuitBuilderWorkbench
            storageKey={activeProject ? `eg:${activeProject.id}` : 'electro-ground:unified-new'}
            category="electro-ground"
            initialProject={activeProject ?? undefined}
            contextTitle={activeProject ? activeProject.name : 'Electro-Ground — Analog & Digital Console'}
            onProjectSaved={(saved) => setActiveProject(saved)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 space-y-10">
      {/* Electro-Ground Hero Header */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-3xl glass-panel px-6 py-8 sm:px-10 sm:py-10"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.20),transparent_70%)] blur-2xl"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/');
                }}
                className="hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                Home
              </a>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-cyan-700 dark:text-cyan-300">Electro-Ground</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-[0.14em] uppercase text-cyan-700 dark:text-cyan-300">
              <span>Circuit Design Console</span>
              <span aria-hidden="true">·</span>
              <span>Analog + Digital + Breadboard + 74xx ICs</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-[-0.035em] leading-[1.08] text-slate-950 dark:text-white">
              Electro-Ground
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300/90 leading-relaxed">
              Design complete analog and digital circuits with breadboards, logic gate ICs, transistors, sensors, and oscilloscopes—and access every project you save from anywhere in FluxLearn.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto shrink-0">
            <button
              type="button"
              onClick={() => handleStartNew('unified')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 text-xs sm:text-sm font-bold hover:from-cyan-400 hover:to-emerald-400 transition-all hover:-translate-y-0.5 shadow-[0_10px_28px_-8px_rgba(34,211,238,0.55)] cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{projects.length > 0 ? 'New Project' : 'Start Creating'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleStartNew('logic-diagram')}
              className="inline-flex items-center gap-1.5 px-3.5 py-3 rounded-xl glass-subpanel text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:border-indigo-400/50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>Logic Diagram</span>
            </button>

            <button
              type="button"
              onClick={() => handleStartNew('board-sim')}
              className="inline-flex items-center gap-1.5 px-3.5 py-3 rounded-xl glass-subpanel text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:border-cyan-400/50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>74xx Board</span>
            </button>
          </div>
        </div>
      </motion.section>

      {/* Saved Projects Library */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-950 dark:text-white">
              Your Saved Projects ({projects.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Includes projects created here and circuits saved from Analog or Digital concept labs.
            </p>
          </div>

          {user ? (
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              <Cloud className="w-3.5 h-3.5" />
              <span>Cloud synced as {user.displayName || user.email}</span>
            </div>
          ) : (
            <a
              href="/login"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/login');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:underline"
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>Sign in to sync projects across devices →</span>
            </a>
          )}
        </div>

        {projects.length === 0 ? (
          /* Clean Empty State with Start Creating CTA */
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="rounded-3xl glass-panel p-10 sm:p-14 text-center space-y-5"
          >
            <div className="w-14 h-14 mx-auto rounded-2xl bg-cyan-500/15 border border-cyan-500/35 flex items-center justify-center text-cyan-600 dark:text-cyan-300">
              <FolderOpen className="w-7 h-7" />
            </div>
            <div className="max-w-md mx-auto space-y-2">
              <h3 className="text-xl font-bold text-slate-950 dark:text-white">
                No saved Electro-Ground projects yet
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Launch the unified Electro-Ground console with all Analog &amp; Digital components—breadboards, resistors, capacitors, inductors, BJTs, 74xx logic gates, and oscilloscopes—and save your first design.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleStartNew('unified')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 text-sm font-bold hover:from-cyan-400 hover:to-emerald-400 transition-all hover:-translate-y-0.5 shadow-[0_12px_30px_-8px_rgba(34,211,238,0.55)] cursor-pointer"
              >
                <Hammer className="w-4 h-4" />
                <span>Start Creating</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ) : (
          /* Saved Projects Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map((project, idx) => {
              const modeMeta = MODE_LABELS[project.mode] ?? MODE_LABELS.unified;
              const isConfirming = confirmDeleteId === project.id;

              return (
                <motion.article
                  key={project.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.2) }}
                  className="hover-lift rounded-2xl glass-panel p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={`font-mono font-semibold ${modeMeta.accent}`}>
                        {modeMeta.label}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {project.componentCount} parts
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-slate-950 dark:text-white leading-snug">
                        {project.name}
                      </h3>
                      {project.sourceTopicTitle && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Created from {project.sourceTopicTitle}
                        </p>
                      )}
                      {project.description && (
                        <p className="text-xs text-slate-600 dark:text-slate-300/90 leading-relaxed line-clamp-2">
                          {project.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-300/45 dark:border-white/10 space-y-3">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                      <Clock className="w-3 h-3" />
                      <span>Updated {formatDate(project.updatedAt)}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenProject(project)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500/18 dark:bg-cyan-400/18 border border-cyan-500/35 text-cyan-900 dark:text-cyan-200 text-xs font-bold hover:bg-cyan-500/28 transition-colors cursor-pointer"
                      >
                        <span>Open Project</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>

                      {isConfirming ? (
                        <button
                          type="button"
                          onClick={() => handleDelete(project.id)}
                          className="px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-500 transition-colors cursor-pointer"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(project.id)}
                          aria-label={`Delete ${project.name}`}
                          className="p-2 rounded-xl glass-subpanel text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
