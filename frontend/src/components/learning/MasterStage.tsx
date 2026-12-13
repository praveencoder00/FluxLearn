import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  LayoutList,
  SquareStack,
  Award,
} from 'lucide-react';
import { ChallengeQuestion, CircuitDefinition } from '../../core/models/circuit';
import { useTopicMcqs } from '../../data/mcqBank';
import { useAuth } from '../../features/auth/AuthContext';

interface MasterStageProps {
  circuit: CircuitDefinition;
  onMasteryComplete?: () => void;
}

type DifficultyFilter = 'All' | 'Easy' | 'Medium' | 'Hard' | 'Unanswered' | 'Incorrect';
type QuizViewMode = 'focused' | 'list';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
const EASE_SNAPPY = [0.22, 1, 0.36, 1] as const;

export const MasterStage: React.FC<MasterStageProps> = ({ circuit, onMasteryComplete }) => {
  const { master } = circuit;
  const { questions, loading } = useTopicMcqs(circuit.id, master.challenges);
  const { learningState, saveTopicMcqProgress } = useAuth();
  const savedMcq = learningState.mcqProgress[circuit.id];

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>(
    () => savedMcq?.selectedAnswers ?? {},
  );
  const [revealedHints, setRevealedHints] = useState<Record<number, boolean>>({});
  const [revealedAnswers, setRevealedAnswers] = useState<Record<number, boolean>>({});
  const [filter, setFilter] = useState<DifficultyFilter>('All');
  const [viewMode, setViewMode] = useState<QuizViewMode>('focused');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);

  // Sync saved answers when navigating to a different topic or after cloud hydration
  useEffect(() => {
    setSelectedAnswers(learningState.mcqProgress[circuit.id]?.selectedAnswers ?? {});
    setRevealedHints({});
    setRevealedAnswers({});
    setFilter('All');
    setActiveIndex(0);
    setSlideDir(1);
  }, [circuit.id, savedMcq?.updatedAt]);

  const totalCount = questions.length;
  const answeredCount = useMemo(
    () => questions.filter((q) => selectedAnswers[q.id] !== undefined).length,
    [questions, selectedAnswers],
  );
  const correctCount = useMemo(
    () => questions.filter((q) => selectedAnswers[q.id] === q.correctIndex).length,
    [questions, selectedAnswers],
  );
  const incorrectCount = answeredCount - correctCount;
  const accuracyPct = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
  const progressRatio = totalCount > 0 ? answeredCount / totalCount : 0;

  const difficultyCounts = useMemo(() => {
    let easy = 0;
    let medium = 0;
    let hard = 0;
    for (const q of questions) {
      if (q.difficulty === 'Easy') easy++;
      else if (q.difficulty === 'Medium') medium++;
      else if (q.difficulty === 'Hard') hard++;
    }
    return { easy, medium, hard };
  }, [questions]);

  const hasDifficultyMetadata =
    difficultyCounts.easy + difficultyCounts.medium + difficultyCounts.hard > 0;

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (filter === 'All') return true;
      if (filter === 'Unanswered') return selectedAnswers[q.id] === undefined;
      if (filter === 'Incorrect') {
        const picked = selectedAnswers[q.id];
        return picked !== undefined && picked !== q.correctIndex;
      }
      return q.difficulty === filter;
    });
  }, [questions, filter, selectedAnswers]);

  // Keep activeIndex safely in bounds when filters change
  useEffect(() => {
    if (activeIndex >= filteredQuestions.length) {
      setActiveIndex(Math.max(0, filteredQuestions.length - 1));
    }
  }, [filteredQuestions.length, activeIndex]);

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    const next = { ...selectedAnswers, [questionId]: optionIdx };
    setSelectedAnswers(next);
    const nextAnswered = questions.filter((q) => next[q.id] !== undefined).length;
    const nextCorrect = questions.filter((q) => next[q.id] === q.correctIndex).length;
    saveTopicMcqProgress({
      circuitId: circuit.id,
      selectedAnswers: next,
      answeredCount: nextAnswered,
      correctCount: nextCorrect,
      totalCount: questions.length,
    });
    if (
      questions.length > 0 &&
      nextAnswered === questions.length &&
      nextCorrect >= Math.ceil(questions.length * 0.7) &&
      onMasteryComplete
    ) {
      onMasteryComplete();
    }
  };

  const handleResetQuiz = () => {
    setSelectedAnswers({});
    saveTopicMcqProgress({
      circuitId: circuit.id,
      selectedAnswers: {},
      answeredCount: 0,
      correctCount: 0,
      totalCount: questions.length,
    });
    setFilter('All');
    setActiveIndex(0);
    setSlideDir(-1);
  };

  const goToIndex = (targetIdx: number) => {
    if (targetIdx < 0 || targetIdx >= filteredQuestions.length) return;
    setSlideDir(targetIdx >= activeIndex ? 1 : -1);
    setActiveIndex(targetIdx);
  };

  const renderQuestionCard = (q: ChallengeQuestion, globalIdx: number) => {
    const picked = selectedAnswers[q.id];
    const isAnswered = picked !== undefined;
    const isCorrect = picked === q.correctIndex;
    const showDistinctExpected =
      Boolean(q.expectedOutcome) && q.expectedOutcome.trim() !== q.explanation.trim();

    const difficultyColor =
      q.difficulty === 'Easy'
        ? 'text-emerald-700 dark:text-emerald-300'
        : q.difficulty === 'Medium'
        ? 'text-amber-700 dark:text-amber-300'
        : q.difficulty === 'Hard'
        ? 'text-rose-700 dark:text-rose-300'
        : 'text-slate-500 dark:text-slate-400';

    return (
      <article className="rounded-2xl glass-panel p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono font-bold tabular-nums text-cyan-700 dark:text-cyan-300">
              Question {String(globalIdx + 1).padStart(2, '0')} / {totalCount}
            </span>
            {q.difficulty && (
              <>
                <span aria-hidden="true">·</span>
                <span className={`font-semibold ${difficultyColor}`}>{q.difficulty}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="capitalize">
              {q.questionType ?? `${q.type.replace('-', ' ')} check`}
            </span>
          </div>
          {isAnswered && (
            <span
              className={`font-mono font-semibold text-xs ${
                isCorrect
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-rose-700 dark:text-rose-300'
              }`}
            >
              {isCorrect ? 'Correct' : `Correct: ${OPTION_LETTERS[q.correctIndex]}`}
            </span>
          )}
        </div>

        <h3 className="text-base sm:text-[1.06rem] font-bold text-slate-950 dark:text-white leading-snug">
          {q.prompt}
        </h3>

        <div className="space-y-2.5" role="radiogroup" aria-label={q.prompt}>
          {q.options.map((option, optIdx) => {
            const isSelected = picked === optIdx;
            const showRight = isAnswered && optIdx === q.correctIndex;
            const showWrong = isAnswered && isSelected && optIdx !== q.correctIndex;

            let buttonCls =
              'border-slate-300/65 dark:border-white/10 hover:border-cyan-500/55 text-slate-800 dark:text-slate-200 bg-white/55 dark:bg-white/[0.04] hover:bg-white/80 dark:hover:bg-white/[0.08]';
            let badgeCls =
              'bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-slate-300';

            if (showRight) {
              buttonCls =
                'border-emerald-500/65 bg-emerald-500/15 dark:bg-emerald-500/15 text-emerald-950 dark:text-emerald-100';
              badgeCls = 'bg-emerald-600 text-white';
            } else if (showWrong) {
              buttonCls =
                'border-rose-400/65 bg-rose-500/15 dark:bg-rose-500/15 text-rose-950 dark:text-rose-100';
              badgeCls = 'bg-rose-600 text-white';
            } else if (isSelected) {
              buttonCls = 'border-cyan-500/65 bg-cyan-500/15 dark:bg-cyan-500/15';
              badgeCls = 'bg-cyan-600 text-white';
            }

            return (
              <motion.button
                key={`${q.id}-opt-${optIdx}`}
                type="button"
                role="radio"
                aria-checked={isSelected}
                whileTap={{ scale: 0.992 }}
                transition={{ duration: 0.12 }}
                onClick={() => handleSelectOption(q.id, optIdx)}
                className={`w-full text-left px-3.5 py-3 rounded-xl border text-sm transition-colors duration-150 flex items-center justify-between gap-3 cursor-pointer ${buttonCls}`}
              >
                <span className="flex items-start gap-3">
                  <span
                    className={`w-6 h-6 rounded-lg text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 transition-colors ${badgeCls}`}
                  >
                    {OPTION_LETTERS[optIdx] ?? optIdx + 1}
                  </span>
                  <span className="leading-relaxed">{option}</span>
                </span>
                {showRight && (
                  <motion.span
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.18, ease: EASE_SNAPPY }}
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0" />
                  </motion.span>
                )}
                {showWrong && (
                  <motion.span
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.18, ease: EASE_SNAPPY }}
                  >
                    <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-300 shrink-0" />
                  </motion.span>
                )}
              </motion.button>
            );
          })}
        </div>

        <AnimatePresence initial={false}>
          {isAnswered && (
            <motion.div
              key={`explain-${q.id}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: EASE_SNAPPY }}
              className={`rounded-xl border p-4 text-sm space-y-1.5 backdrop-blur-md ${
                isCorrect
                  ? 'border-emerald-400/45 bg-emerald-500/12 text-emerald-950 dark:text-emerald-100'
                  : 'border-amber-400/45 bg-amber-500/12 text-amber-950 dark:text-amber-100'
              }`}
            >
              <p className="font-bold">
                {isCorrect
                  ? 'Correct!'
                  : `Not quite — Option ${OPTION_LETTERS[q.correctIndex]} is correct`}
              </p>
              <p className="text-xs sm:text-[13px] leading-relaxed opacity-95">{q.explanation}</p>
              {showDistinctExpected && (
                <p className="text-xs leading-relaxed pt-1.5 border-t border-current/15">
                  <span className="font-semibold">Expected simulator output: </span>
                  {q.expectedOutcome}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </article>
    );
  };

  const currentQuestion = filteredQuestions[activeIndex];
  const currentGlobalIndex = currentQuestion
    ? questions.findIndex((q) => q.id === currentQuestion.id)
    : 0;

  return (
    <div className="space-y-6">
      {/* Progress & Score Header */}
      <div className="rounded-2xl glass-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              Topic Mastery Quiz ({totalCount} Questions)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Practice conceptual, analytical, and application MCQs with instant explanations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-5">
            <div className="flex items-center gap-4 text-right">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Correct
                </div>
                <div className="text-base sm:text-lg font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {correctCount} / {totalCount}
                </div>
              </div>
              <div className="h-7 w-px bg-slate-300/60 dark:bg-white/10" aria-hidden="true" />
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Accuracy
                </div>
                <div className="text-base sm:text-lg font-mono font-bold tabular-nums text-cyan-700 dark:text-cyan-300">
                  {answeredCount > 0 ? `${accuracyPct}%` : '—'}
                </div>
              </div>
            </div>

            {answeredCount > 0 && (
              <button
                type="button"
                onClick={handleResetQuiz}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl glass-subpanel text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            )}
          </div>
        </div>

        {/* Smooth GPU-Accelerated Progress Bar */}
        <div className="space-y-1.5">
          <div className="h-2 rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
            <motion.div
              className="h-full origin-left rounded-full bg-gradient-to-r from-cyan-500 to-emerald-500"
              initial={false}
              animate={{ scaleX: progressRatio }}
              transition={{ duration: 0.28, ease: EASE_SNAPPY }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            <span>
              {answeredCount} of {totalCount} answered
            </span>
            <span>{totalCount - answeredCount} remaining</span>
          </div>
        </div>

        {/* Filter & View Mode Toolbar */}
        <div className="pt-2 border-t border-slate-300/40 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Filter quiz questions"
            className="flex flex-wrap items-center gap-1.5"
          >
            {(
              [
                { id: 'All', label: `All (${totalCount})`, show: true },
                { id: 'Easy', label: `Easy (${difficultyCounts.easy})`, show: hasDifficultyMetadata && difficultyCounts.easy > 0 },
                { id: 'Medium', label: `Medium (${difficultyCounts.medium})`, show: hasDifficultyMetadata && difficultyCounts.medium > 0 },
                { id: 'Hard', label: `Hard (${difficultyCounts.hard})`, show: hasDifficultyMetadata && difficultyCounts.hard > 0 },
                { id: 'Unanswered', label: `Unanswered (${totalCount - answeredCount})`, show: answeredCount > 0 && answeredCount < totalCount },
                { id: 'Incorrect', label: `Review Wrong (${incorrectCount})`, show: incorrectCount > 0 },
              ] as const
            )
              .filter((f) => f.show)
              .map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setFilter(tab.id);
                    setActiveIndex(0);
                  }}
                  aria-pressed={filter === tab.id}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    filter === tab.id
                      ? 'bg-cyan-500/20 dark:bg-cyan-400/20 text-cyan-900 dark:text-cyan-200 border border-cyan-500/40'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white border border-transparent hover:bg-white/40 dark:hover:bg-white/5'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
          </div>

          {/* Focused vs List All Toggle */}
          <div
            role="group"
            aria-label="Quiz layout mode"
            className="inline-flex items-center gap-1 p-1 rounded-xl glass-subpanel"
          >
            <button
              type="button"
              onClick={() => setViewMode('focused')}
              aria-pressed={viewMode === 'focused'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                viewMode === 'focused'
                  ? 'bg-white/90 dark:bg-white/15 text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <SquareStack className="w-3.5 h-3.5" />
              <span>Focused</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white/90 dark:bg-white/15 text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
              <span>All ({filteredQuestions.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Completion Summary Banner */}
      <AnimatePresence>
        {totalCount > 0 && answeredCount === totalCount && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: EASE_SNAPPY }}
            className="rounded-2xl border border-emerald-500/40 bg-emerald-500/12 dark:bg-emerald-500/15 p-5 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/35 flex items-center justify-center text-emerald-700 dark:text-emerald-300 shrink-0">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-emerald-950 dark:text-emerald-100">
                  All {totalCount} Questions Completed — {correctCount}/{totalCount} ({accuracyPct}%)
                </h3>
                <p className="text-xs sm:text-sm text-emerald-900/80 dark:text-emerald-200/85 mt-0.5">
                  {accuracyPct >= 80
                    ? 'Strong mastery of this circuit topic! Feel free to test edge cases in Electro-Ground.'
                    : 'Good progress — review the missed questions below to lock in every concept.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {incorrectCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setFilter('Incorrect');
                    setActiveIndex(0);
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500/20 border border-amber-500/40 text-amber-950 dark:text-amber-100 hover:bg-amber-500/30 transition-colors cursor-pointer"
                >
                  Review {incorrectCount} Missed
                </button>
              )}
              <button
                type="button"
                onClick={handleResetQuiz}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 transition-colors cursor-pointer"
              >
                Retry All {totalCount}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading Skeleton */}
      {loading ? (
        <div className="rounded-2xl glass-panel p-6 space-y-4 animate-pulse">
          <div className="h-4 w-44 rounded bg-slate-300/60 dark:bg-white/10" />
          <div className="h-6 w-3/4 rounded bg-slate-300/60 dark:bg-white/10" />
          <div className="space-y-2.5 pt-2">
            {[0, 1, 2, 3].map((n) => (
              <div key={n} className="h-12 w-full rounded-xl bg-slate-200/70 dark:bg-white/5" />
            ))}
          </div>
        </div>
      ) : filteredQuestions.length === 0 ? (
        <div className="rounded-2xl glass-panel p-8 text-center space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            No questions match the current filter.
          </p>
          <button
            type="button"
            onClick={() => setFilter('All')}
            className="text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:underline cursor-pointer"
          >
            Show all {totalCount} questions
          </button>
        </div>
      ) : viewMode === 'focused' ? (
        <div className="space-y-4">
          {/* Interactive Question Number Navigator Strip */}
          <div className="rounded-2xl glass-subpanel p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
              <span>Jump to Question</span>
              <span>
                {activeIndex + 1} / {filteredQuestions.length} shown
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {filteredQuestions.map((q, idx) => {
                const picked = selectedAnswers[q.id];
                const isCurrent = idx === activeIndex;
                const isRight = picked !== undefined && picked === q.correctIndex;
                const isWrong = picked !== undefined && picked !== q.correctIndex;

                let tileCls =
                  'bg-white/55 dark:bg-white/[0.05] border-slate-300/60 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-cyan-500/50';
                if (isRight) {
                  tileCls =
                    'bg-emerald-500/20 border-emerald-500/50 text-emerald-900 dark:text-emerald-200';
                } else if (isWrong) {
                  tileCls = 'bg-rose-500/20 border-rose-500/50 text-rose-900 dark:text-rose-200';
                }
                if (isCurrent) {
                  tileCls += ' ring-2 ring-cyan-500 dark:ring-cyan-400 font-bold scale-105';
                }

                const displayNum = questions.findIndex((item) => item.id === q.id) + 1;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => goToIndex(idx)}
                    aria-label={`Question ${displayNum}`}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`w-8 h-8 rounded-lg border text-xs font-mono tabular-nums transition-all duration-150 cursor-pointer flex items-center justify-center ${tileCls}`}
                  >
                    {displayNum}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Animated Single Question Card */}
          <AnimatePresence mode="wait" initial={false}>
            {currentQuestion && (
              <motion.div
                key={currentQuestion.id}
                initial={{ opacity: 0, x: slideDir * 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: slideDir * -16 }}
                transition={{ duration: 0.18, ease: EASE_SNAPPY }}
              >
                {renderQuestionCard(currentQuestion, currentGlobalIndex)}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Prev / Next Navigation Footer */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => goToIndex(activeIndex - 1)}
              disabled={activeIndex <= 0}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl glass-panel text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-40 disabled:cursor-not-allowed hover:border-cyan-400/50 transition-all cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {activeIndex + 1} / {filteredQuestions.length}
            </span>

            <button
              type="button"
              onClick={() => goToIndex(activeIndex + 1)}
              disabled={activeIndex >= filteredQuestions.length - 1}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 text-xs sm:text-sm font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:from-cyan-400 hover:to-emerald-400 transition-all shadow-sm cursor-pointer"
            >
              <span>Next Question</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Scrollable All-Questions List View */
        <div className="space-y-4">
          {filteredQuestions.map((q) => {
            const globalIdx = questions.findIndex((item) => item.id === q.id);
            return (
              <motion.div
                key={q.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: EASE_SNAPPY }}
              >
                {renderQuestionCard(q, globalIdx)}
              </motion.div>
            );
          })}
        </div>
      )}

      {/* What-If Experiments */}
      {master.whatIfPrompts.length > 0 && (
        <section className="rounded-2xl glass-panel p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              Guided What-If Experiments
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Try predicting the result first, test it in Stage 3 (Circuits), then reveal the explanation.
            </p>
          </div>

          <div className="space-y-3">
            {master.whatIfPrompts.map((item, idx) => (
              <div
                key={item.question}
                className="rounded-xl glass-subpanel p-4 space-y-2.5"
              >
                <p className="text-sm font-semibold text-slate-950 dark:text-white">
                  {item.question}
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedHints((prev) => ({ ...prev, [idx]: !prev[idx] }))
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white cursor-pointer"
                  >
                    {revealedHints[idx] ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                    <span>{revealedHints[idx] ? 'Hide Hint' : 'Show Hint'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setRevealedAnswers((prev) => ({ ...prev, [idx]: !prev[idx] }))
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:underline cursor-pointer"
                  >
                    <span>
                      {revealedAnswers[idx] ? 'Hide Expected Result' : 'Reveal Expected Result'}
                    </span>
                  </button>
                </div>

                <AnimatePresence initial={false}>
                  {revealedHints[idx] && (
                    <motion.p
                      key={`hint-${idx}`}
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16, ease: EASE_SNAPPY }}
                      className="text-xs text-slate-600 dark:text-slate-300 italic"
                    >
                      Hint: {item.hint}
                    </motion.p>
                  )}
                </AnimatePresence>

                <AnimatePresence initial={false}>
                  {revealedAnswers[idx] && (
                    <motion.p
                      key={`ans-${idx}`}
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: EASE_SNAPPY }}
                      className="text-sm text-slate-700 dark:text-slate-200 pt-2 border-t border-slate-300/40 dark:border-white/10 leading-relaxed"
                    >
                      {item.answer}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
