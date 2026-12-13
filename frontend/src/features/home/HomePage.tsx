import React from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  Cpu,
  Flame,
  GraduationCap,
  Hammer,
  Wrench,
  Zap,
} from 'lucide-react';
import { getCategoryById } from '../../data/catalog';
import { useAuth } from '../auth/AuthContext';

interface HomePageProps {
  onNavigate: (route: string) => void;
}

const EASE_PREMIUM = [0.22, 1, 0.36, 1] as const;

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 as const },
  transition: { duration: 0.36, delay: Math.min(delay, 0.18), ease: EASE_PREMIUM },
});

interface MainOptionCard {
  id: string;
  number: string;
  title: string;
  route: string;
  badgeText: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: 'cyan' | 'emerald' | 'indigo' | 'amber';
  summary: string;
  highlights: string[];
  ctaLabel: string;
  progressPercent?: number;
}

const ACCENT_STYLES = {
  cyan: {
    icon: 'bg-cyan-500/12 dark:bg-cyan-500/15 border-cyan-500/25 dark:border-cyan-400/30 text-cyan-700 dark:text-cyan-300 dark:shadow-[0_0_24px_-6px_rgba(34,211,238,0.55)]',
    hover: 'hover:border-cyan-400/50 dark:hover:border-cyan-400/35 hover:shadow-[0_22px_50px_-24px_rgba(34,211,238,0.2)] dark:hover:shadow-[0_24px_60px_-24px_rgba(34,211,238,0.28)]',
    cta: 'text-cyan-700 group-hover:text-cyan-800 dark:text-cyan-300 dark:group-hover:text-cyan-200',
    count: 'text-cyan-700 dark:text-cyan-300/80',
    bar: 'from-cyan-500 to-sky-500',
  },
  emerald: {
    icon: 'bg-emerald-500/12 dark:bg-emerald-500/15 border-emerald-500/25 dark:border-emerald-400/30 text-emerald-700 dark:text-emerald-300 dark:shadow-[0_0_24px_-6px_rgba(16,185,129,0.55)]',
    hover: 'hover:border-emerald-400/50 dark:hover:border-emerald-400/35 hover:shadow-[0_22px_50px_-24px_rgba(16,185,129,0.18)] dark:hover:shadow-[0_24px_60px_-24px_rgba(16,185,129,0.28)]',
    cta: 'text-emerald-700 group-hover:text-emerald-800 dark:text-emerald-300 dark:group-hover:text-emerald-200',
    count: 'text-emerald-700 dark:text-emerald-300/80',
    bar: 'from-emerald-500 to-cyan-500',
  },
  indigo: {
    icon: 'bg-indigo-500/12 dark:bg-indigo-500/15 border-indigo-500/25 dark:border-indigo-400/30 text-indigo-700 dark:text-indigo-300 dark:shadow-[0_0_24px_-6px_rgba(99,102,241,0.55)]',
    hover: 'hover:border-indigo-400/50 dark:hover:border-indigo-400/35 hover:shadow-[0_22px_50px_-24px_rgba(99,102,241,0.18)] dark:hover:shadow-[0_24px_60px_-24px_rgba(99,102,241,0.28)]',
    cta: 'text-indigo-700 group-hover:text-indigo-800 dark:text-indigo-300 dark:group-hover:text-indigo-200',
    count: 'text-indigo-700 dark:text-indigo-300/80',
    bar: 'from-indigo-500 to-sky-500',
  },
  amber: {
    icon: 'bg-amber-500/12 dark:bg-amber-500/15 border-amber-500/25 dark:border-amber-400/30 text-amber-700 dark:text-amber-300 dark:shadow-[0_0_24px_-6px_rgba(245,158,11,0.55)]',
    hover: 'hover:border-amber-400/50 dark:hover:border-amber-400/35 hover:shadow-[0_22px_50px_-24px_rgba(245,158,11,0.2)] dark:hover:shadow-[0_24px_60px_-24px_rgba(245,158,11,0.26)]',
    cta: 'text-amber-700 group-hover:text-amber-800 dark:text-amber-300 dark:group-hover:text-amber-200',
    count: 'text-amber-700 dark:text-amber-300/80',
    bar: 'from-amber-500 to-orange-500',
  },
};

const LEARNING_STAGES = [
  {
    num: '01',
    title: 'Understand',
    summary: 'Clear physical intuition before equations—revealed one concept at a time.',
    numColor: 'text-cyan-700 dark:text-cyan-300',
  },
  {
    num: '02',
    title: 'Construct',
    summary: 'Realistic component values, 4-band color codes, wiring steps, and calculations.',
    numColor: 'text-emerald-700 dark:text-emerald-300',
  },
  {
    num: '03',
    title: 'Circuits',
    summary: 'Interactive sliders, dual current flow, live scopes, and component burst limits.',
    numColor: 'text-indigo-700 dark:text-indigo-300',
  },
  {
    num: '04',
    title: 'Master & Electro-Ground',
    summary: 'Verify mastery with 25 topic MCQs, then design and save your own circuits in Electro-Ground.',
    numColor: 'text-amber-700 dark:text-amber-300',
  },
];

const LAB_HIGHLIGHTS = [
  {
    icon: Zap,
    title: 'Dual Current Flow',
    summary: 'Compare physical electron drift (− → +) with conventional current (+ → −) and AC oscillation.',
    tint: 'bg-cyan-500/12 dark:bg-cyan-500/15 border-cyan-500/25 dark:border-cyan-400/25 text-cyan-700 dark:text-cyan-300',
  },
  {
    icon: Flame,
    title: 'Real Component Limits',
    summary: 'Push voltage or current past safe ratings to trigger LED, Zener, and IC failure states safely.',
    tint: 'bg-amber-500/12 dark:bg-amber-500/15 border-amber-500/25 dark:border-amber-400/25 text-amber-700 dark:text-amber-300',
  },
  {
    icon: Activity,
    title: 'Electro-Ground Studio',
    summary: 'Design unified analog and digital circuits with breadboards, 74xx logic gates, and live oscilloscopes, then save them to your library.',
    tint: 'bg-emerald-500/12 dark:bg-emerald-500/15 border-emerald-500/25 dark:border-emerald-400/25 text-emerald-700 dark:text-emerald-300',
  },
];

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const { completionSummary, learningState } = useAuth();
  const analogCount = getCategoryById('analog')?.items.length ?? 10;
  const digitalCount = getCategoryById('digital')?.items.length ?? 19;
  const miniProjectItems = getCategoryById('mini-projects')?.items ?? [];
  const miniProjectCount = miniProjectItems.length;
  const savedProjectCount = learningState.projects.length;

  const coreConcepts: MainOptionCard[] = [
    {
      id: 'level-0',
      number: '1',
      title: 'Basics of Electronics',
      route: '/level-0',
      badgeText: '11 components + breadboard',
      icon: GraduationCap,
      accent: 'cyan',
      summary:
        'Start from zero. Learn breadboard wiring, Ohm’s Law, KCL & KVL, basic components including inductors, resistor color bands, and binary 0/1 truth tables.',
      highlights: ['Breadboard X-Ray', 'Ohm · KCL · KVL', 'Inductors & E12 Series', '0/1 Truth Tables & 74xx ICs'],
      ctaLabel: 'Open Basics of Electronics',
      progressPercent: completionSummary.basicsPercent,
    },
    {
      id: 'analog',
      number: '2',
      title: 'Analog Electronics',
      route: '/analog',
      badgeText: `${analogCount} interactive labs`,
      icon: Activity,
      accent: 'emerald',
      summary:
        'Simulate color-coded resistors, LEDs, Wheatstone bridges, clippers, clampers, passive RC/RL/RLC filters, BJT amplifiers, automatic street light switches, and live scopes.',
      highlights: ['Passive RC/RL/RLC Filters', 'BJT Amp & Street Light', 'Clippers, Clampers & Zeners', 'Electro-Ground Lab'],
      ctaLabel: `Explore ${analogCount} Analog Labs`,
      progressPercent: completionSummary.analogPercent,
    },
    {
      id: 'digital',
      number: '3',
      title: 'Digital Electronics',
      route: '/digital',
      badgeText: `${digitalCount} labs + 2 simulators`,
      icon: Cpu,
      accent: 'indigo',
      summary:
        'Master logic gates, K-maps, adders, subtractors, parity, comparators, multipliers, CLA, ALU & BCD adders—plus Logic Gate Diagram & 74xx Breadboard sims.',
      highlights: ['Adders & Parity', 'Comparators & CLA', 'Ripple ALU & BCD', '74xx Breadboard Sim'],
      ctaLabel: `Explore ${digitalCount} Digital Labs`,
      progressPercent: completionSummary.digitalPercent,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-24 space-y-12 sm:space-y-16">
      {/* =====================================================================
       * SECTION 1 — Frosted Glass Hero Panel with Direct Electro-Ground CTA
       * =================================================================== */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: EASE_PREMIUM }}
        className="relative overflow-hidden rounded-3xl p-7 sm:p-10 lg:p-12 glass-panel"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full blur-[90px] bg-cyan-400/18 dark:bg-cyan-400/14"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full blur-[90px] bg-indigo-400/16 dark:bg-indigo-500/16"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          {/* Left Hero Heading */}
          <div className="max-w-2xl space-y-4">
            <p className="text-xs font-semibold tracking-[0.16em] uppercase text-cyan-700 dark:text-cyan-300">
              FluxLearn · Virtual Electronics Workbench
            </p>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-bold tracking-[-0.035em] leading-[1.06] [text-wrap:balance] text-slate-950 dark:text-white">
              Master Analog &amp; Digital Electronics{' '}
              <span className="bg-gradient-to-r from-cyan-700 via-sky-700 to-indigo-700 dark:from-cyan-300 dark:via-sky-300 dark:to-indigo-300 bg-clip-text text-transparent">
                Interactively.
              </span>
            </h1>
          </div>

          {/* Right Electro-Ground Primary Action */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end gap-3 shrink-0">
            <a
              href="/electro-ground"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/electro-ground');
              }}
              className="group inline-flex items-center gap-3 px-6 py-4 rounded-2xl bg-gradient-to-r from-cyan-500 via-sky-500 to-emerald-500 text-slate-950 text-sm sm:text-base font-bold hover:from-cyan-400 hover:via-sky-400 hover:to-emerald-400 transition-all hover:-translate-y-0.5 shadow-[0_14px_34px_-10px_rgba(34,211,238,0.55)] whitespace-nowrap"
            >
              <Hammer className="w-5 h-5 shrink-0" />
              <span>Electro-Ground</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </a>
            <p className="text-xs text-slate-600 dark:text-slate-400 lg:text-right">
              {savedProjectCount > 0
                ? `${savedProjectCount} saved ${savedProjectCount === 1 ? 'project' : 'projects'} · Analog & Digital console`
                : 'Open your circuit design console & saved projects'}
            </p>
          </div>
        </div>
      </motion.section>

      {/* =====================================================================
       * SECTION 2 — Main Learning Paths (Basics, Analog, Digital, Mini Projects)
       * =================================================================== */}
      <section className="space-y-7">
        <motion.div {...fadeUp(0)} className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold tracking-[0.16em] uppercase text-cyan-700 dark:text-cyan-300">
              Main Learning Paths
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-slate-950 dark:text-white">
              Core laboratories &amp; mini projects.
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Begin with Basics of Electronics, master Analog &amp; Digital labs, or explore Mini Projects.
          </p>
        </motion.div>

        {/* 3 Core Concepts in a Single Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {coreConcepts.map((option, idx) => {
            const styles = ACCENT_STYLES[option.accent];
            const Icon = option.icon;

            return (
              <motion.article
                key={option.id}
                {...fadeUp(idx * 0.06)}
                className={`group hover-lift rounded-2xl p-6 flex flex-col justify-between glass-panel ${styles.hover}`}
              >
                <a
                  href={option.route}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(option.route);
                  }}
                  className="flex flex-col flex-1 justify-between gap-6"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className={`w-11 h-11 rounded-xl border flex items-center justify-center ${styles.icon}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className={`text-xs font-mono font-medium tabular-nums ${styles.count}`}>
                        {option.badgeText}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xl font-bold tracking-tight text-slate-950 dark:text-white">
                        {option.number}. {option.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300/80">
                        {option.summary}
                      </p>
                    </div>

                    <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {option.highlights.join(' · ')}
                    </p>

                    {typeof option.progressPercent === 'number' && option.progressPercent > 0 && (
                      <div className="space-y-1 pt-1">
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          <span>Progress</span>
                          <span className="tabular-nums font-semibold">{option.progressPercent}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${styles.bar}`}
                            style={{ width: `${option.progressPercent}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div
                    className={`pt-4 border-t border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between text-xs font-semibold transition-colors ${styles.cta}`}
                  >
                    <span>{option.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </a>
              </motion.article>
            );
          })}
        </div>

        {/* Full-Width Horizontal Bar for Mini Projects */}
        <motion.article
          {...fadeUp(0.18)}
          className={`group hover-lift relative overflow-hidden rounded-2xl p-6 sm:px-8 sm:py-6 glass-panel border-amber-500/30 dark:border-amber-400/25 ${ACCENT_STYLES.amber.hover}`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 w-64 h-64 rounded-full blur-[80px] bg-amber-400/14 dark:bg-amber-500/14"
          />

          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 min-w-0">
              <div
                className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${ACCENT_STYLES.amber.icon}`}
              >
                <Wrench className="w-5 h-5" />
              </div>

              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono font-semibold uppercase tracking-[0.12em] text-amber-700 dark:text-amber-300">
                    Applied Hardware Builds
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{miniProjectCount} interactive projects</span>
                </div>

                <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
                  Mini Projects
                </h3>

                <p className="text-sm text-slate-600 dark:text-slate-300/85 leading-relaxed max-w-2xl">
                  Apply analog and digital fundamentals to complete real-world systems—including the{' '}
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    3-Band Audio Equalizer
                  </span>
                  ,{' '}
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    Examination Hall Management System
                  </span>
                  , Water-Level Detector, Automatic Street Light, and Temperature Monitor.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href="/mini-projects/audio-equalizer"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/mini-projects/audio-equalizer');
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl glass-subpanel text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-cyan-500/45 hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors whitespace-nowrap"
              >
                <span>Audio Equalizer</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>

              <a
                href="/mini-projects/exam-hall-management"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/mini-projects/exam-hall-management');
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl glass-subpanel text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-amber-500/45 hover:text-amber-700 dark:hover:text-amber-300 transition-colors whitespace-nowrap"
              >
                <span>Exam Hall System</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>

              <a
                href="/mini-projects"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/mini-projects');
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-xs sm:text-sm font-bold shadow-[0_10px_24px_-8px_rgba(245,158,11,0.5)] transition-all whitespace-nowrap"
              >
                <span>Explore Mini Projects</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </a>
            </div>
          </div>
        </motion.article>
      </section>

      {/* =====================================================================
       * SECTION 3 — Learning Rhythm (Frosted Glass Sequence)
       * =================================================================== */}
      <section className="space-y-7 pt-2">
        <motion.div {...fadeUp(0)} className="max-w-xl space-y-1.5">
          <p className="text-xs font-semibold tracking-[0.16em] uppercase text-cyan-700 dark:text-cyan-300">
            Learning Rhythm
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-slate-950 dark:text-white">
            From intuition to mastery.
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {LEARNING_STAGES.map((stage, idx) => (
            <motion.div
              key={stage.num}
              {...fadeUp(idx * 0.06)}
              className="rounded-2xl p-6 space-y-3 glass-panel"
            >
              <span className={`text-xs font-mono font-semibold tabular-nums ${stage.numColor}`}>
                {stage.num}
              </span>
              <h3 className="text-lg font-bold tracking-tight text-slate-950 dark:text-white">
                {stage.title}
              </h3>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300/80">
                {stage.summary}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* =====================================================================
       * SECTION 4 — Signature Frosted Glass Capabilities Band
       * =================================================================== */}
      <motion.section
        {...fadeUp(0)}
        className="relative overflow-hidden rounded-3xl px-7 py-10 sm:px-12 sm:py-12 glass-panel"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-1/2 -translate-y-1/2 w-64 h-64 rounded-full blur-[95px] bg-emerald-400/16 dark:bg-emerald-500/16"
        />

        <div className="relative grid grid-cols-1 md:grid-cols-3 gap-9">
          {LAB_HIGHLIGHTS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                {...fadeUp(0.05 + idx * 0.06)}
                className="space-y-3.5"
              >
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${item.tint}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold tracking-tight text-slate-950 dark:text-white">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300/80">
                  {item.summary}
                </p>
              </motion.div>
            );
          })}
        </div>
      </motion.section>
    </div>
  );
};
