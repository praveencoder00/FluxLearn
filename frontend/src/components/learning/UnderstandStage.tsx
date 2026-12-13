import React, { useState } from 'react';
import { ChevronDown, ChevronRight, ArrowRight } from 'lucide-react';
import { CircuitDefinition } from '../../core/models/circuit';

interface UnderstandStageProps {
  circuit: CircuitDefinition;
  onNextStage: () => void;
}

const ZenerBreakdownDiagram: React.FC = () => (
  <section className="rounded-2xl glass-panel p-6 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 className="text-base font-bold text-slate-950 dark:text-white">
          Zener Diode V–I Breakdown Characteristic Curve
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Forward bias behaves like a standard silicon diode (+0.7 V); reverse bias breaks down sharply at −Vz to hold voltage constant.
        </p>
      </div>
      <span className="text-xs font-mono font-semibold text-cyan-700 dark:text-cyan-300">
        Regulation Region: I_Z(min) → I_Z(max)
      </span>
    </div>

    <div className="rounded-xl border border-slate-300/60 dark:border-white/10 bg-white/80 dark:bg-[#060c1a]/90 p-3 sm:p-4 overflow-x-auto">
      <svg viewBox="0 0 680 300" className="w-full h-auto min-w-[520px]" role="img" aria-label="Zener Diode V-I Breakdown Characteristic Graph">
        {/* Background subtle quadrant grid */}
        <defs>
          <pattern id="zener-vi-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" className="stroke-slate-200/70 dark:stroke-slate-800/70" strokeWidth="0.8" />
          </pattern>
        </defs>
        <rect x="24" y="18" width="632" height="258" rx="8" fill="url(#zener-vi-grid)" />

        {/* Shaded Zener Regulation Band */}
        <rect x="112" y="160" width="96" height="104" rx="4" className="fill-cyan-500/12 dark:fill-cyan-400/15" />
        <line x1="162" y1="138" x2="162" y2="268" className="stroke-cyan-600/70 dark:stroke-cyan-400/70" strokeWidth="1.4" strokeDasharray="4 4" />

        {/* Axes: Origin at (380, 140) */}
        <line x1="36" y1="140" x2="646" y2="140" className="stroke-slate-500 dark:stroke-slate-400" strokeWidth="1.6" />
        <line x1="380" y1="24" x2="380" y2="270" className="stroke-slate-500 dark:stroke-slate-400" strokeWidth="1.6" />
        {/* Axis arrows */}
        <polygon points="646,140 638,136 638,144" className="fill-slate-500 dark:fill-slate-400" />
        <polygon points="36,140 44,136 44,144" className="fill-slate-500 dark:fill-slate-400" />
        <polygon points="380,24 376,32 384,32" className="fill-slate-500 dark:fill-slate-400" />
        <polygon points="380,270 376,262 384,262" className="fill-slate-500 dark:fill-slate-400" />

        {/* Axis Titles */}
        <text x="642" y="128" textAnchor="end" className="fill-slate-700 dark:fill-slate-200 text-[11px] font-mono font-bold">+V_F (Forward)</text>
        <text x="42" y="128" className="fill-slate-700 dark:fill-slate-200 text-[11px] font-mono font-bold">−V_R (Reverse)</text>
        <text x="390" y="36" className="fill-slate-700 dark:fill-slate-200 text-[11px] font-mono font-bold">+I_F (mA)</text>
        <text x="390" y="266" className="fill-slate-700 dark:fill-slate-200 text-[11px] font-mono font-bold">−I_Z (Reverse mA)</text>
        <text x="388" y="155" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">0</text>

        {/* Forward Bias Curve (Quadrant I): flat to ~+0.7V then exponential rise */}
        <path
          d="M 380,140 L 456,139 Q 486,138 498,122 Q 512,96 524,34"
          fill="none"
          className="stroke-emerald-600 dark:stroke-emerald-400"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* +0.7V Knee Marker */}
        <line x1="484" y1="140" x2="484" y2="132" className="stroke-emerald-600 dark:stroke-emerald-400" strokeWidth="1.5" />
        <text x="486" y="156" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-300 text-[10.5px] font-mono font-bold">+0.7 V</text>
        <text x="536" y="56" className="fill-emerald-700 dark:fill-emerald-300 text-[11px] font-semibold">Forward Bias</text>
        <text x="536" y="70" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">(Normal Diode)</text>

        {/* Reverse Leakage & Zener Breakdown Curve (Quadrant III) */}
        <path
          d="M 380,140 L 188,144 Q 168,145 164,158 L 156,262"
          fill="none"
          className="stroke-cyan-600 dark:stroke-cyan-400"
          strokeWidth="3.2"
          strokeLinecap="round"
        />

        {/* Key Points: -Vz Knee, Iz(min), Iz(max) */}
        <circle cx="164" cy="158" r="4.5" className="fill-amber-500 stroke-white dark:stroke-slate-950" strokeWidth="1.5" />
        <circle cx="161" cy="186" r="4.5" className="fill-cyan-500 stroke-white dark:stroke-slate-950" strokeWidth="1.5" />
        <circle cx="157" cy="244" r="4.5" className="fill-rose-500 stroke-white dark:stroke-slate-950" strokeWidth="1.5" />

        {/* Horizontal projections to -Iz axis */}
        <line x1="161" y1="186" x2="380" y2="186" className="stroke-cyan-500/60" strokeWidth="1.2" strokeDasharray="3 3" />
        <line x1="157" y1="244" x2="380" y2="244" className="stroke-rose-500/60" strokeWidth="1.2" strokeDasharray="3 3" />

        {/* Labels */}
        <text x="162" y="128" textAnchor="middle" className="fill-amber-600 dark:fill-amber-400 text-[11.5px] font-mono font-bold">−V_Z (Breakdown)</text>
        <text x="275" y="132" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">Tiny Reverse Leakage (I_R ≈ µA)</text>

        <text x="388" y="190" className="fill-cyan-700 dark:fill-cyan-300 text-[10.5px] font-mono font-bold">I_Z(min) Knee</text>
        <text x="388" y="248" className="fill-rose-600 dark:fill-rose-400 text-[10.5px] font-mono font-bold">I_Z(max) = P_max / V_Z</text>

        {/* Callout Box inside Breakdown Zone */}
        <text x="104" y="206" textAnchor="end" className="fill-cyan-700 dark:fill-cyan-300 text-[11px] font-bold">Zener Breakdown</text>
        <text x="104" y="221" textAnchor="end" className="fill-slate-600 dark:fill-slate-300 text-[9.5px]">V_out stays clamped</text>
        <text x="104" y="234" textAnchor="end" className="fill-slate-600 dark:fill-slate-300 text-[9.5px]">at V_Z even as I_Z varies</text>
      </svg>
    </div>
  </section>
);

const PowerSupplyFourStepGraphs: React.FC = () => {
  // Generate 4 accurate waveforms (2 full mains cycles = 40 ms at 50 Hz)
  const buildPath = (fn: (t: number) => number, yMin: number, yMax: number, w = 260, h = 92) => {
    const padX = 12;
    const padY = 12;
    const plotW = w - padX * 2;
    const plotH = h - padY * 2;
    const samples = 120;
    const pts: string[] = [];
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const v = fn(t);
      const x = padX + t * plotW;
      const y = padY + (1 - (v - yMin) / (yMax - yMin)) * plotH;
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  // Step 1: 230 Vrms (325 Vpk) stepped down to 12 Vrms (17 Vpk) 50 Hz AC Sine
  const step1Mains = buildPath((t) => 17 * Math.sin(2 * Math.PI * 2 * t), -20, 20);
  // Step 2: Bridge Rectifier Output (100 Hz full-wave pulsating DC, ~15.6 Vpk)
  const step2Rect = buildPath((t) => Math.max(0, 15.6 * Math.abs(Math.sin(2 * Math.PI * 2 * t))), -2, 18);
  // Step 3: Filter Capacitor Output (~15.6 V peak, exponential RC droop to ~13.8 V, recharged every 10 ms)
  const step3Filter = buildPath((t) => {
    const halfCyclePhase = (4 * t) % 1; // 4 humps in 2 full cycles
    const rectified = 15.6 * Math.abs(Math.sin(Math.PI * halfCyclePhase));
    const shifted = (halfCyclePhase + 0.5) % 1;
    const decay = 15.6 * Math.exp(-shifted * 0.14);
    return Math.max(rectified, decay);
  }, -2, 18);
  // Step 4: LM7805 Regulated Flat 5.00 V DC
  const step4Reg = buildPath(() => 5.0, -2, 18);

  const zeroY1 = 12 + (1 - (0 - -20) / 40) * (92 - 24);
  const zeroYPos = 12 + (1 - (0 - -2) / 20) * (92 - 24);
  const fiveVPos = 12 + (1 - (5 - -2) / 20) * (92 - 24);

  const steps = [
    {
      num: 'Step 1',
      title: '230 V AC Mains → 12 V AC Step-Down',
      badge: '±17 Vpk · 50 Hz Sine',
      colorClass: 'stroke-sky-500',
      badgeClass: 'text-sky-700 dark:text-sky-300 bg-sky-500/12 border-sky-500/30',
      desc: 'The step-down transformer isolates mains hazards and reduces 230 Vrms (±325 Vpk) to a safe 12 Vrms (±17 Vpk) AC sine wave.',
      path: step1Mains,
      zeroY: zeroY1,
      refLabel: '0 V',
      peakLabel: '+17 V / −17 V',
    },
    {
      num: 'Step 2',
      title: 'Full-Wave Bridge Rectifier Output',
      badge: '15.6 Vpk · 100 Hz Pulsating DC',
      colorClass: 'stroke-amber-500',
      badgeClass: 'text-amber-700 dark:text-amber-300 bg-amber-500/12 border-amber-500/30',
      desc: 'Four 1N4007 diodes flip every negative half-cycle upward, producing unipolar 100 Hz humps minus two diode drops (1.4 V).',
      path: step2Rect,
      zeroY: zeroYPos,
      refLabel: '0 V',
      peakLabel: '+15.6 Vpk',
    },
    {
      num: 'Step 3',
      title: 'Electrolytic Capacitor Filter (1000 µF)',
      badge: '~14.8 V DC · Low Sawtooth Ripple',
      colorClass: 'stroke-violet-500 dark:stroke-violet-400',
      badgeClass: 'text-violet-700 dark:text-violet-300 bg-violet-500/12 border-violet-500/30',
      desc: 'The reservoir capacitor charges on each 100 Hz crest and discharges slowly through the regulator, smoothing valleys into a steady DC bus.',
      path: step3Filter,
      zeroY: zeroYPos,
      refLabel: '0 V',
      peakLabel: '13.8–15.6 V',
    },
    {
      num: 'Step 4',
      title: 'LM7805 Linear Voltage Regulator',
      badge: '5.00 V Pure Regulated DC',
      colorClass: 'stroke-emerald-500',
      badgeClass: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/12 border-emerald-500/30',
      desc: 'An internal series pass transistor and bandgap reference eliminate remaining ripple, locking the output rock-steady at exactly 5.00 V DC.',
      path: step4Reg,
      zeroY: zeroYPos,
      refLabel: '0 V',
      peakLabel: '5.00 V DC',
      highlightY: fiveVPos,
    },
  ];

  return (
    <section className="rounded-2xl glass-panel p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-950 dark:text-white">
            Step-by-Step Waveform Conversion: 230 V AC → 5 V DC (4 Stages)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Watch how each hardware block transforms an alternating wall-outlet sine wave into clean, flat 5 V DC power.
          </p>
        </div>
        <span className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-300">
          4 Conversion Graphs
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {steps.map((st) => (
          <div
            key={st.num}
            className="rounded-xl border border-slate-300/55 dark:border-white/10 bg-white/75 dark:bg-[#060c1a]/85 p-4 space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                  {st.num}
                </div>
                <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                  {st.title}
                </h3>
              </div>
              <span className={`px-2 py-0.5 rounded-lg border text-[10.5px] font-mono font-semibold whitespace-nowrap ${st.badgeClass}`}>
                {st.badge}
              </span>
            </div>

            <div className="rounded-lg bg-slate-100/80 dark:bg-slate-950/80 border border-slate-200/80 dark:border-slate-800/80 px-2 py-1.5">
              <svg viewBox="0 0 260 92" className="w-full h-24" role="img" aria-label={st.title}>
                {/* 0 V Baseline */}
                <line
                  x1="12"
                  y1={st.zeroY}
                  x2="248"
                  y2={st.zeroY}
                  className="stroke-slate-400/70 dark:stroke-slate-600"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                {/* Vertical time divisions */}
                {[71, 130, 189].map((gx) => (
                  <line
                    key={gx}
                    x1={gx}
                    y1="10"
                    x2={gx}
                    y2="82"
                    className="stroke-slate-300/45 dark:stroke-slate-800"
                    strokeWidth="0.8"
                  />
                ))}
                {/* Faint reference of rectified humps behind Step 3 filter */}
                {st.num === 'Step 3' && (
                  <path d={step2Rect} fill="none" className="stroke-amber-500/30" strokeWidth="1.2" strokeDasharray="2 2" />
                )}
                {/* Faint reference of unfiltered bus behind Step 4 regulator */}
                {st.num === 'Step 4' && (
                  <path d={step3Filter} fill="none" className="stroke-violet-500/30" strokeWidth="1.2" strokeDasharray="2 2" />
                )}
                {/* Primary Stage Waveform */}
                <path
                  d={st.path}
                  fill="none"
                  className={st.colorClass}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <text x="14" y={st.zeroY - 3} className="fill-slate-500 dark:fill-slate-400 text-[8.5px] font-mono">
                  {st.refLabel}
                </text>
                <text x="246" y={st.highlightY ? st.highlightY - 5 : 18} textAnchor="end" className="fill-slate-700 dark:fill-slate-200 text-[9px] font-mono font-bold">
                  {st.peakLabel}
                </text>
              </svg>
            </div>

            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {st.desc}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};

export const UnderstandStage: React.FC<UnderstandStageProps> = ({ circuit, onNextStage }) => {
  const [openStepIndex, setOpenStepIndex] = useState<number>(0);
  const { understand } = circuit;

  return (
    <div className="space-y-6">
      {/* Core Overview: What & Why */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl glass-panel p-6 space-y-3">
          <h2 className="text-base font-bold text-slate-950 dark:text-white">
            {understand.problemSolved ? 'Project Overview & Problem Solved' : 'What This Circuit Is'}
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300/95">
            {understand.whatItIs}
          </p>
          {understand.problemSolved && (
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300/95 pt-3 border-t border-slate-300/45 dark:border-white/10">
              <span className="font-semibold text-slate-900 dark:text-white">Problem addressed: </span>
              {understand.problemSolved}
            </p>
          )}
        </section>

        <section className="rounded-2xl glass-panel p-6 space-y-3">
          <h2 className="text-base font-bold text-slate-950 dark:text-white">
            {understand.workingPrinciple ? 'Working Principle' : 'Why Engineers Use It'}
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300/95">
            {understand.workingPrinciple ?? understand.whyUsed}
          </p>
          {understand.workingPrinciple && (
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300/95 pt-3 border-t border-slate-300/45 dark:border-white/10">
              <span className="font-semibold text-slate-900 dark:text-white">Learning value: </span>
              {understand.whyUsed}
            </p>
          )}
        </section>
      </div>

      {/* Topic-Specific Educational Characteristic & Waveform Graphs */}
      {circuit.id === 'zener-regulator' && <ZenerBreakdownDiagram />}
      {circuit.id === 'dc-power-supply' && <PowerSupplyFourStepGraphs />}

      {/* Progressive Disclosure: How It Works */}
      <section className="rounded-2xl glass-panel overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-300/45 dark:border-white/10 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              How It Works — Step by Step
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Expand one idea at a time to build intuition before inspecting component calculations.
            </p>
          </div>
          <span className="text-xs font-mono text-cyan-700 dark:text-cyan-300 whitespace-nowrap">
            {understand.howItWorksSteps.length} concepts
          </span>
        </div>

        <div className="divide-y divide-slate-300/40 dark:divide-white/10">
          {understand.howItWorksSteps.map((step, idx) => {
            const isOpen = openStepIndex === idx;
            return (
              <div key={step.title}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenStepIndex(isOpen ? -1 : idx)}
                  className="w-full px-6 py-4 flex items-start justify-between gap-4 text-left hover:bg-white/40 dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="text-xs font-mono font-bold text-cyan-700 dark:text-cyan-300 mt-0.5 shrink-0">
                      0{idx + 1}.
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-slate-950 dark:text-white">
                        {step.title}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {step.summary}
                      </p>
                    </div>
                  </div>
                  <span className="text-slate-400 dark:text-slate-500 mt-0.5 shrink-0">
                    {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </span>
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 pl-14">
                    <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200 glass-subpanel rounded-xl p-4">
                      {step.detail}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Key Concepts & Real-World Applications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-2xl glass-panel p-6">
          <h2 className="text-base font-bold text-slate-950 dark:text-white mb-4">
            Key Theoretical Concepts
          </h2>
          <dl className="space-y-4">
            {understand.keyConcepts.map((concept) => (
              <div
                key={concept.term}
                className="pb-3.5 border-b border-slate-300/40 dark:border-white/10 last:border-b-0 last:pb-0"
              >
                <dt className="text-sm font-semibold text-slate-950 dark:text-white">
                  {concept.term}
                </dt>
                <dd className="text-sm text-slate-600 dark:text-slate-300/95 mt-1 leading-relaxed">
                  {concept.definition}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="lg:col-span-5 rounded-2xl glass-panel p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-950 dark:text-white mb-4">
              Real-World Applications
            </h2>
            <ul className="space-y-3">
              {understand.applications.map((app, i) => (
                <li key={app} className="flex items-start gap-3 text-sm text-slate-600 dark:text-slate-300/95">
                  <span className="font-mono text-xs font-semibold text-cyan-700 dark:text-cyan-300 mt-0.5">
                    0{i + 1}
                  </span>
                  <span className="leading-relaxed">{app}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-6 mt-6 border-t border-slate-300/40 dark:border-white/10">
            <button
              type="button"
              onClick={onNextStage}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 text-slate-950 text-sm font-bold hover:from-cyan-400 hover:to-sky-400 shadow-[0_8px_24px_-6px_rgba(34,211,238,0.45)] transition-all cursor-pointer"
            >
              <span>Continue to Stage 2: Construct & Calculate</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
