import React from 'react';
import { motion } from 'motion/react';
import { BookOpen, Wrench, Sliders, Award, Check, Hammer } from 'lucide-react';
import { LearningStageId } from '../../core/models/circuit';

interface LearningStageNavigationProps {
  activeStage: LearningStageId;
  onSelectStage: (stage: LearningStageId) => void;
  completedStages?: Partial<Record<LearningStageId, boolean>>;
}

const STAGES: Array<{
  id: LearningStageId;
  number: string;
  label: string;
  subtitle: string;
  icon: React.ReactNode;
}> = [
  { id: 'understand', number: '01', label: 'Understand', subtitle: 'Theory & intuition', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'construct', number: '02', label: 'Construct', subtitle: 'Build & calculate', icon: <Wrench className="w-4 h-4" /> },
  { id: 'simulate', number: '03', label: 'Circuits', subtitle: 'Interactive lab', icon: <Sliders className="w-4 h-4" /> },
  { id: 'master', number: '04', label: 'Master', subtitle: '25 MCQs & what-if', icon: <Award className="w-4 h-4" /> },
  { id: 'build', number: '05', label: 'Build with Electro-Ground', subtitle: 'Electro-Ground studio', icon: <Hammer className="w-4 h-4" /> },
];

export const LearningStageNavigation: React.FC<LearningStageNavigationProps> = ({
  activeStage,
  onSelectStage,
  completedStages = {},
}) => {
  return (
    <div
      role="tablist"
      aria-label="Circuit learning stages"
      className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2 p-1.5 rounded-2xl glass-panel"
    >
      {STAGES.map((stage) => {
        const isActive = activeStage === stage.id;
        const isDone = Boolean(completedStages[stage.id]);
        return (
          <motion.button
            key={stage.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            whileTap={{ scale: 0.985 }}
            onClick={() => onSelectStage(stage.id)}
            className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-colors duration-150 cursor-pointer whitespace-nowrap ${
              isActive
                ? 'text-slate-950 dark:text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-white/45 dark:hover:bg-white/[0.05]'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="active-stage-indicator"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                aria-hidden="true"
                className="absolute inset-0 rounded-xl bg-cyan-500/18 dark:bg-cyan-400/16 border border-cyan-500/40 dark:border-cyan-400/35 shadow-[0_0_20px_rgba(34,211,238,0.16)]"
              />
            )}
            <span
              className={`relative z-10 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-mono font-bold shrink-0 transition-transform duration-150 ${
                isActive
                  ? 'bg-gradient-to-br from-cyan-500 to-sky-500 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.45)]'
                  : isDone
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-400/35'
                    : 'bg-slate-200/70 dark:bg-white/[0.07] text-slate-600 dark:text-slate-300'
              }`}
            >
              {isDone && !isActive ? <Check className="w-3.5 h-3.5" /> : stage.number}
            </span>
            <div className="relative z-10 min-w-0">
              <div className="text-sm font-semibold leading-tight truncate">{stage.label}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5 truncate">
                {stage.subtitle}
              </div>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
};
