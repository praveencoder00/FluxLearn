import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Cpu, GitBranch, Hammer } from 'lucide-react';
import { CategoryMeta } from '../../data/catalog';
import { DifficultyLevel } from '../../core/models/circuit';
import { CircuitPreviewGraphic } from '../../components/circuit/SchematicSymbols';

interface CategoryOverviewPageProps {
  category: CategoryMeta;
  onNavigate: (route: string) => void;
}

const EASE_PREMIUM = [0.22, 1, 0.36, 1] as const;

type DigitalTrackFilter = 'all' | 'foundations' | '2a' | '2b' | '2c';

const DIGITAL_TRACK_IDS: Record<Exclude<DigitalTrackFilter, 'all'>, Set<string>> = {
  foundations: new Set(['logic-gates-basics', 'logic-gates', 'transistor-logic-gates', 'karnaugh-maps', 'universal-gates']),
  '2a': new Set(['half-adder', 'full-adder', 'half-subtractor', 'full-subtractor', 'parity-gen-checker']),
  '2b': new Set(['incrementer-4bit', 'decrementer-4bit', 'magnitude-comparator-1bit', 'multiplier-2bit', 'cla-adder-2bit']),
  '2c': new Set(['ripple-carry-adder', 'ripple-carry-subtractor', 'adder-subtractor', 'bcd-adder']),
};

export const CategoryOverviewPage: React.FC<CategoryOverviewPageProps> = ({
  category,
  onNavigate,
}) => {
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | DifficultyLevel>('All');
  const [digitalTrack, setDigitalTrack] = useState<DigitalTrackFilter>('all');

  const filteredItems = category.items.filter((item) => {
    const matchesDifficulty = difficultyFilter === 'All' || item.difficulty === difficultyFilter;
    const matchesTrack =
      category.id !== 'digital' ||
      digitalTrack === 'all' ||
      DIGITAL_TRACK_IDS[digitalTrack].has(item.id);
    return matchesDifficulty && matchesTrack;
  });

  const isMiniProjects = category.id === 'mini-projects';
  const isDigital = category.id === 'digital';
  const accentText = isMiniProjects
    ? 'text-amber-700 dark:text-amber-300'
    : 'text-indigo-700 dark:text-indigo-300';
  const hoverTitle = isMiniProjects
    ? 'group-hover:text-amber-700 dark:group-hover:text-amber-300'
    : 'group-hover:text-indigo-700 dark:group-hover:text-indigo-300';
  const cardHoverBorder = isMiniProjects
    ? 'hover:border-amber-400/50 dark:hover:border-amber-400/40 hover:shadow-[0_24px_56px_-22px_rgba(245,158,11,0.26)]'
    : 'hover:border-indigo-400/50 dark:hover:border-indigo-400/40 hover:shadow-[0_24px_56px_-22px_rgba(99,102,241,0.28)]';
  const activeFilterStyle = isMiniProjects
    ? 'bg-amber-500/20 dark:bg-amber-400/20 text-amber-900 dark:text-amber-200 border border-amber-500/35 shadow-[0_0_14px_rgba(245,158,11,0.18)]'
    : 'bg-indigo-500/20 dark:bg-indigo-400/20 text-indigo-900 dark:text-indigo-200 border border-indigo-500/35 shadow-[0_0_14px_rgba(99,102,241,0.22)]';
  const radialAccent = isMiniProjects
    ? 'bg-[radial-gradient(circle,rgba(245,158,11,0.18),transparent_70%)]'
    : 'bg-[radial-gradient(circle,rgba(99,102,241,0.22),transparent_70%)]';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 space-y-10">
      {/* Floating Frosted Header */}
      <section className="relative overflow-hidden rounded-3xl glass-panel px-6 py-8 sm:px-10 sm:py-10">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full blur-2xl ${radialAccent}`}
        />

        {isDigital && (
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 320"
            preserveAspectRatio="xMidYMid slice"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.11] dark:opacity-[0.18] text-indigo-600 dark:text-indigo-300"
          >
            {/* Primary Digital 0/1 Pulse Train */}
            <path
              d="M 0,220 L 90,220 L 90,96 L 210,96 L 210,220 L 330,220 L 330,96 L 450,96 L 450,220 L 540,220 L 540,96 L 720,96 L 720,220 L 840,220 L 840,96 L 960,96 L 960,220 L 1080,220 L 1080,96 L 1200,96"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="miter"
            />
            {/* Secondary Dashed Clock Pulse Train */}
            <path
              d="M 0,260 L 150,260 L 150,156 L 270,156 L 270,260 L 390,260 L 390,156 L 510,156 L 510,260 L 630,260 L 630,156 L 780,156 L 780,260 L 900,260 L 900,156 L 1020,156 L 1020,260 L 1200,260"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeDasharray="5 6"
            />
            {/* Crisp Binary 0 and 1 Level Markers */}
            {[
              { x: 45, y: 244, bit: '0' },
              { x: 150, y: 82, bit: '1' },
              { x: 270, y: 244, bit: '0' },
              { x: 390, y: 82, bit: '1' },
              { x: 495, y: 244, bit: '0' },
              { x: 630, y: 82, bit: '1' },
              { x: 780, y: 244, bit: '0' },
              { x: 900, y: 82, bit: '1' },
              { x: 1020, y: 244, bit: '0' },
              { x: 1140, y: 82, bit: '1' },
            ].map((marker) => (
              <text
                key={`${marker.x}-${marker.bit}`}
                x={marker.x}
                y={marker.y}
                textAnchor="middle"
                fill="currentColor"
                fontFamily="IBM Plex Mono, monospace"
                fontSize="16"
                fontWeight="700"
              >
                {marker.bit}
              </text>
            ))}
          </svg>
        )}

        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400"
            >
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
              <span className={`font-semibold ${accentText}`}>{category.title}</span>
            </nav>

            <div className={`text-xs font-semibold tracking-[0.14em] uppercase ${accentText}`}>
              {category.accentLabel} · {category.items.length} Interactive{' '}
              {isMiniProjects ? 'Projects' : 'Circuits'}
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[2.85rem] font-bold tracking-[-0.035em] leading-[1.08] text-slate-950 dark:text-white [text-wrap:balance]">
              {category.title}
            </h1>
            {!isDigital && (
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300/90 leading-relaxed">
                {category.description}
              </p>
            )}
          </div>

          {/* Build Your Own Action + Difficulty Filter */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 self-start lg:self-auto">
            {isDigital ? (
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href="/digital/build-logic-diagram"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/digital/build-logic-diagram');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-sky-500 text-white text-xs sm:text-sm font-bold hover:from-indigo-400 hover:to-sky-400 transition-all hover:-translate-y-0.5 shadow-[0_10px_28px_-8px_rgba(99,102,241,0.5)] whitespace-nowrap shrink-0"
                >
                  <GitBranch className="w-4 h-4" />
                  <span>Logic Gate Diagram</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
                <a
                  href="/digital/build-board-sim"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/digital/build-board-sim');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 text-xs sm:text-sm font-bold hover:from-cyan-400 hover:to-emerald-400 transition-all hover:-translate-y-0.5 shadow-[0_10px_28px_-8px_rgba(34,211,238,0.5)] whitespace-nowrap shrink-0"
                >
                  <Cpu className="w-4 h-4" />
                  <span>Board Simulation</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </div>
            ) : (
              <a
                href={`${category.route}/build-your-own`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`${category.route}/build-your-own`);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 text-xs sm:text-sm font-bold hover:from-cyan-400 hover:to-emerald-400 transition-all hover:-translate-y-0.5 shadow-[0_10px_28px_-8px_rgba(34,211,238,0.5)] whitespace-nowrap shrink-0"
              >
                <Hammer className="w-4 h-4" />
                <span>Build with Electro-Ground</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            )}

            <div
              role="group"
              aria-label="Filter by difficulty"
              className="inline-flex items-center gap-1 p-1 rounded-xl glass-subpanel"
            >
              {(['All', 'Beginner', 'Foundational', 'Intermediate'] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setDifficultyFilter(level)}
                  aria-pressed={difficultyFilter === level}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    difficultyFilter === level
                      ? activeFilterStyle
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white border border-transparent'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Digital Syllabus Track Filter Bar */}
      {isDigital && (
        <div
          role="group"
          aria-label="Filter Digital Electronics by syllabus level"
          className="flex flex-wrap items-center gap-2"
        >
          {(
            [
              { id: 'all', label: `All Modules (${category.items.length})` },
              { id: 'foundations', label: 'Foundations (5)' },
              { id: '2a', label: '2a · Adders, Subtractors & Parity (5)' },
              { id: '2b', label: '2b · Inc/Dec, Comparator, Multiplier & CLA (5)' },
              { id: '2c', label: '2c · Ripple ALU & BCD Adder (4)' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDigitalTrack(tab.id)}
              aria-pressed={digitalTrack === tab.id}
              className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                digitalTrack === tab.id
                  ? activeFilterStyle
                  : 'glass-subpanel text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Circuit Cards Glass Grid */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl glass-panel p-10 text-center space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            No {isMiniProjects ? 'projects' : 'circuits'} match the current filter selection.
          </p>
          <button
            type="button"
            onClick={() => {
              setDifficultyFilter('All');
              setDigitalTrack('all');
            }}
            className={`text-xs font-semibold hover:underline cursor-pointer ${accentText}`}
          >
            Show all {category.items.length} modules
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item, idx) => (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: Math.min(idx * 0.03, 0.22), ease: EASE_PREMIUM }}
              className={`group hover-lift rounded-2xl glass-panel p-5 flex flex-col justify-between gap-5 ${cardHoverBorder}`}
            >
              <a
                href={item.route}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.route);
                }}
                className="flex flex-col flex-1 justify-between gap-5"
              >
                <div className="space-y-4">
                  <CircuitPreviewGraphic kind={item.previewKind} />

                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className={`font-mono font-semibold tabular-nums ${accentText}`}>
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{item.estimatedMinutes} min</span>
                    </div>

                    <h2
                      className={`text-lg font-bold tracking-tight text-slate-950 dark:text-white transition-colors ${hoverTitle}`}
                    >
                      {item.title}
                    </h2>

                    <p className="text-sm text-slate-600 dark:text-slate-300/90 leading-relaxed">
                      {item.shortDescription}
                    </p>
                  </div>
                </div>

                <div className="pt-3.5 border-t border-slate-300/45 dark:border-white/10 flex items-center justify-between text-xs font-semibold">
                  <span className={accentText}>
                    {item.id === 'audio-equalizer'
                      ? 'Open Equalizer & Audio Lab'
                      : item.id === 'exam-hall-management'
                        ? 'Open Project & Simulator'
                        : 'Open Interactive Lab'}
                  </span>
                  <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                    <span>
                      {item.id === 'audio-equalizer'
                        ? 'Electro-Ground + Audio'
                        : item.id === 'exam-hall-management'
                          ? '7 Sections'
                          : '5 Stages'}
                    </span>
                    <ArrowUpRight
                      className={`w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${accentText}`}
                    />
                  </div>
                </div>
              </a>
            </motion.article>
          ))}

          {/* Build Your Own Sandbox Card(s) */}
          {isDigital ? (
            <>
              {/* Digital Build Option 1: Logic Gate Diagram */}
              <motion.article
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2, ease: EASE_PREMIUM }}
                className={`group rounded-2xl glass-panel p-5 flex flex-col justify-between gap-5 transition-all duration-300 hover:-translate-y-1 border-indigo-500/35 dark:border-indigo-400/35 ${cardHoverBorder}`}
              >
                <a
                  href="/digital/build-logic-diagram"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/digital/build-logic-diagram');
                  }}
                  className="flex flex-col flex-1 justify-between gap-5"
                >
                  <div className="space-y-4">
                    <div className="w-full h-32 rounded-xl border border-indigo-400/30 bg-slate-950/95 flex flex-col items-center justify-center gap-2 shadow-inner">
                      <div className="w-11 h-11 rounded-xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-300">
                        <GitBranch className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-mono font-semibold text-indigo-300">
                        Logic Gate Simulator
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-semibold text-indigo-700 dark:text-indigo-300">
                          ELECTRO-GROUND · DIAGRAM
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Truth Table + Boolean</span>
                      </div>

                      <h2
                        className={`text-lg font-bold tracking-tight text-slate-950 dark:text-white transition-colors ${hoverTitle}`}
                      >
                        Logic Gate Diagram
                      </h2>

                      <p className="text-sm text-slate-600 dark:text-slate-300/90 leading-relaxed">
                        Drag color-coded AND, OR, NOT, NAND, and XOR gates onto a glowing grid canvas with live signal flow, truth table, and symbolic explanation.
                      </p>
                    </div>
                  </div>

                  <div className="pt-3.5 border-t border-slate-300/45 dark:border-white/10 flex items-center justify-between text-xs font-semibold">
                    <span className={accentText}>Open Logic Gate Diagram</span>
                    <ArrowUpRight
                      className={`w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${accentText}`}
                    />
                  </div>
                </a>
              </motion.article>

              {/* Digital Build Option 2: Board Simulation */}
              <motion.article
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.26, ease: EASE_PREMIUM }}
                className="group rounded-2xl glass-panel p-5 flex flex-col justify-between gap-5 transition-all duration-300 hover:-translate-y-1 border-cyan-500/35 dark:border-cyan-400/35 hover:border-cyan-400/50 dark:hover:border-cyan-400/45 hover:shadow-[0_24px_56px_-22px_rgba(34,211,238,0.26)]"
              >
                <a
                  href="/digital/build-board-sim"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/digital/build-board-sim');
                  }}
                  className="flex flex-col flex-1 justify-between gap-5"
                >
                  <div className="space-y-4">
                    <div className="w-full h-32 rounded-xl border border-cyan-400/30 bg-[#f6f1e6] dark:bg-[#081326] flex flex-col items-center justify-center gap-2 shadow-inner">
                      <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-500/35 flex items-center justify-center text-cyan-700 dark:text-cyan-300">
                        <Cpu className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-mono font-semibold text-cyan-800 dark:text-cyan-300">
                        830-Point Breadboard + 74xx ICs
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-semibold text-cyan-700 dark:text-cyan-300">
                          ELECTRO-GROUND · BOARD
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>74HC08 / 04 / 32 / 00 / 86</span>
                      </div>

                      <h2 className="text-lg font-bold tracking-tight text-slate-950 dark:text-white transition-colors group-hover:text-cyan-700 dark:group-hover:text-cyan-300">
                        Board Simulation
                      </h2>

                      <p className="text-sm text-slate-600 dark:text-slate-300/90 leading-relaxed">
                        Plug real DIP-14 logic gate ICs across a realistic solderless breadboard trench, wire +5V/GND rails, toggle input switches, and light output LEDs.
                      </p>
                    </div>
                  </div>

                  <div className="pt-3.5 border-t border-slate-300/45 dark:border-white/10 flex items-center justify-between text-xs font-semibold">
                    <span className="text-cyan-700 dark:text-cyan-300">Open Board Simulation</span>
                    <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 text-cyan-700 dark:text-cyan-300" />
                  </div>
                </a>
              </motion.article>
            </>
          ) : (
            <motion.article
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2, ease: EASE_PREMIUM }}
              className={`group rounded-2xl glass-panel p-5 flex flex-col justify-between gap-5 transition-all duration-300 hover:-translate-y-1 border-cyan-500/35 dark:border-cyan-400/30 ${cardHoverBorder}`}
            >
              <a
                href={`${category.route}/build-your-own`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`${category.route}/build-your-own`);
                }}
                className="flex flex-col flex-1 justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="w-full h-32 rounded-xl border border-slate-300/60 dark:border-white/10 bg-slate-100/75 dark:bg-[#060c1a]/75 flex flex-col items-center justify-center gap-2 shadow-inner">
                    <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-500/35 flex items-center justify-center text-cyan-600 dark:text-cyan-300">
                      <Hammer className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-mono font-semibold text-cyan-700 dark:text-cyan-300">
                      Electro-Ground Console
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className={`font-mono font-semibold ${accentText}`}>ELECTRO-GROUND</span>
                      <span aria-hidden="true">·</span>
                      <span>Analog &amp; Digital Components</span>
                    </div>

                    <h2
                      className={`text-lg font-bold tracking-tight text-slate-950 dark:text-white transition-colors ${hoverTitle}`}
                    >
                      Build with Electro-Ground
                    </h2>

                    <p className="text-sm text-slate-600 dark:text-slate-300/90 leading-relaxed">
                      Assemble power sources, logic gates, transistors, sensors, breadboards, LEDs, motors, and oscilloscopes—and save your circuit to Electro-Ground.
                    </p>
                  </div>
                </div>

                <div className="pt-3.5 border-t border-slate-300/45 dark:border-white/10 flex items-center justify-between text-xs font-semibold">
                  <span className={accentText}>Open Electro-Ground</span>
                  <ArrowUpRight
                    className={`w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${accentText}`}
                  />
                </div>
              </a>
            </motion.article>
          )}
        </div>
      )}

      {/* Expandable Mini Projects Architecture Note */}
      {isMiniProjects && (
        <div className="rounded-2xl glass-panel p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="text-sm font-bold text-slate-950 dark:text-white">
              Expanding Practical Project Library
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300/90 leading-relaxed">
              Mini Projects remain independent from core analog and digital lessons. Additional builds—such as automatic plant watering and ultrasonic smart bins—plug cleanly into the same four-stage format.
            </p>
          </div>
          <a
            href="/analog"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/analog');
            }}
            className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:underline whitespace-nowrap shrink-0"
          >
            Review Analog Fundamentals →
          </a>
        </div>
      )}
    </div>
  );
};
