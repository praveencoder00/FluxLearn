import React from 'react';
import { AlertTriangle, CheckCircle2, Info, OctagonAlert } from 'lucide-react';
import { MeasurementReading, SimulationStatus, WaveformPoint } from '../../core/models/circuit';

/* ============================================================================
 * Dual-Coded Simulation Status Banner (Never Hue-Only)
 * ========================================================================== */
export const StatusBanner: React.FC<{ status: SimulationStatus }> = ({ status }) => {
  const styles = {
    nominal: {
      box: 'border-emerald-400/45 dark:border-emerald-400/30 bg-emerald-500/12 dark:bg-emerald-950/45 text-emerald-950 dark:text-emerald-100',
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0 mt-0.5" />,
    },
    warning: {
      box: 'border-amber-400/45 dark:border-amber-400/35 bg-amber-500/12 dark:bg-amber-950/45 text-amber-950 dark:text-amber-100',
      icon: <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />,
    },
    danger: {
      box: 'border-red-400/50 dark:border-red-400/35 bg-red-500/12 dark:bg-red-950/45 text-red-950 dark:text-red-100',
      icon: <OctagonAlert className="w-4 h-4 text-red-600 dark:text-red-300 shrink-0 mt-0.5" />,
    },
    idle: {
      box: 'border-slate-300/60 dark:border-white/12 bg-white/60 dark:bg-slate-900/55 text-slate-800 dark:text-slate-200',
      icon: <Info className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" />,
    },
  }[status.level];

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-2xl border backdrop-blur-md px-4 py-3.5 flex items-start gap-3 shadow-sm ${styles.box}`}
    >
      {styles.icon}
      <div className="min-w-0">
        <p className="text-sm font-bold leading-snug">{status.label}</p>
        <p className="text-xs opacity-90 mt-0.5 leading-relaxed">{status.detail}</p>
      </div>
    </div>
  );
};

/* ============================================================================
 * VoltageMeter & CurrentMeter Live Readout Grid (Tabular Numerals)
 * ========================================================================== */
export const MeasurementGrid: React.FC<{ readings: MeasurementReading[] }> = ({ readings }) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {readings.map((m) => {
        const valueColor =
          m.status === 'danger'
            ? 'text-red-600 dark:text-red-400'
            : m.status === 'warning'
              ? 'text-amber-600 dark:text-amber-300'
              : m.status === 'off'
                ? 'text-slate-400 dark:text-slate-500'
                : 'text-slate-950 dark:text-cyan-200';

        return (
          <div
            key={m.id}
            className="rounded-xl glass-panel px-3.5 py-2.5"
          >
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
              {m.label}
            </div>
            <div className={`mt-1 text-lg font-bold font-mono tabular-nums ${valueColor}`}>
              {m.value.toFixed(m.precision ?? 1)}{' '}
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{m.unit}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ============================================================================
 * High-Accuracy Reusable Oscilloscope WaveformPanel (Interactive Crosshair)
 * ========================================================================== */
function getNiceAxisLimit(rawMax: number): number {
  const safe = Math.max(0.05, rawMax * 1.12);
  const exp = Math.floor(Math.log10(safe));
  const base = Math.pow(10, exp);
  const norm = safe / base;
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  return nice * base;
}

function formatAxisValue(val: number, unit: string): string {
  if (Math.abs(val) < 1e-6) return `0${unit}`;
  const sign = val > 0 ? '+' : '';
  const abs = Math.abs(val);
  if (unit === 'V' && abs < 0.5) {
    return `${sign}${Math.round(val * 1000)}mV`;
  }
  if (abs < 2) return `${sign}${val.toFixed(2)}${unit}`;
  if (abs < 10) return `${sign}${Number(val.toFixed(1))}${unit}`;
  return `${sign}${Math.round(val)}${unit}`;
}

function formatExactReading(val: number, unit: string): string {
  if (unit === 'V' && Math.abs(val) > 0 && Math.abs(val) < 0.2) {
    return `${(val * 1000).toFixed(1)} mV`;
  }
  return `${val >= 0 ? '+' : ''}${val.toFixed(2)} ${unit}`;
}

function computeTraceStats(values: number[]) {
  if (values.length === 0) return { vpp: 0, vmax: 0, vmin: 0, vrms: 0 };
  let vmin = Infinity;
  let vmax = -Infinity;
  let sumSq = 0;
  for (const v of values) {
    if (v < vmin) vmin = v;
    if (v > vmax) vmax = v;
    sumSq += v * v;
  }
  return {
    vpp: vmax - vmin,
    vmax,
    vmin,
    vrms: Math.sqrt(sumSq / values.length),
  };
}

interface WaveformPanelProps {
  title: string;
  points: WaveformPoint[];
  inputLabel?: string;
  outputLabel?: string;
  secondaryLabel?: string;
  unit?: string;
  /** Optional total time span in milliseconds for calibrated X-axis labels */
  timeSpanMs?: number;
  /** Optional custom X-axis labels (5 evenly spaced ticks from 0..1) */
  xAxisLabels?: [string, string, string, string, string];
  /** Optional subtitle shown in the header */
  subtitle?: string;
}

export const WaveformPanel: React.FC<WaveformPanelProps> = ({
  title,
  points,
  inputLabel = 'Input (Ch 1)',
  outputLabel = 'Output (Ch 2)',
  secondaryLabel,
  unit = 'V',
  timeSpanMs,
  xAxisLabels,
  subtitle,
}) => {
  const [hoverIdx, setHoverIdx] = React.useState<number | null>(null);
  const svgRef = React.useRef<SVGSVGElement | null>(null);

  const width = 660;
  const height = 228;
  const padLeft = 58;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  let maxAbs = 0.05;
  for (const pt of points) {
    maxAbs = Math.max(maxAbs, Math.abs(pt.input), Math.abs(pt.output), Math.abs(pt.secondary ?? 0));
  }
  const yLimit = getNiceAxisLimit(maxAbs);

  const toX = (t: number) => padLeft + t * plotW;
  const toY = (v: number) => padTop + ((yLimit - v) / (2 * yLimit)) * plotH;

  const buildPath = (accessor: (p: WaveformPoint) => number) =>
    points
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(p.t).toFixed(2)},${toY(accessor(p)).toFixed(2)}`)
      .join(' ');

  const inputPath = React.useMemo(() => buildPath((p) => p.input), [points, yLimit]);
  const outputPath = React.useMemo(() => buildPath((p) => p.output), [points, yLimit]);
  const secondaryPath = React.useMemo(
    () => (secondaryLabel ? buildPath((p) => p.secondary ?? 0) : null),
    [points, secondaryLabel, yLimit]
  );

  const inStats = React.useMemo(() => computeTraceStats(points.map((p) => p.input)), [points]);
  const outStats = React.useMemo(() => computeTraceStats(points.map((p) => p.output)), [points]);

  const zeroY = toY(0);

  const formatTimeTick = (frac: number): string => {
    if (xAxisLabels) {
      const idx = Math.round(frac * 4);
      return xAxisLabels[idx] ?? '';
    }
    if (timeSpanMs !== undefined) {
      const ms = frac * timeSpanMs;
      if (timeSpanMs < 1) return `${(ms * 1000).toFixed(0)}µs`;
      if (timeSpanMs < 20) return `${ms.toFixed(1)}ms`;
      if (timeSpanMs >= 1000) return `${(ms / 1000).toFixed(2)}s`;
      return `${ms.toFixed(0)}ms`;
    }
    const deg = Math.round(frac * 720);
    return `${deg}°`;
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (points.length < 2 || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * width;
    const normT = Math.max(0, Math.min(1, (svgX - padLeft) / plotW));
    const idx = Math.round(normT * (points.length - 1));
    setHoverIdx(idx);
  };

  const hoveredPoint = hoverIdx !== null && points[hoverIdx] ? points[hoverIdx] : null;

  return (
    <div className="rounded-2xl glass-panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-300/45 dark:border-white/10 bg-white/40 dark:bg-white/[0.03]">
        <div>
          <span className="text-xs font-bold text-slate-950 dark:text-white">{title}</span>
          {subtitle && (
            <span className="ml-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
              {subtitle}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-sky-500 rounded-full" />
            <span>{inputLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-amber-500 rounded-full" />
            <span>{outputLabel}</span>
          </span>
          {secondaryLabel && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-emerald-500 rounded-full" />
              <span>{secondaryLabel}</span>
            </span>
          )}
        </div>
      </div>

      <div className="p-3 bg-slate-100/75 dark:bg-[#050b18]/85">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto cursor-crosshair select-none"
          role="img"
          aria-label={title}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Minor oscilloscope graticule lines */}
          {[0.75, 0.25, -0.25, -0.75].map((frac) => {
            const y = toY(yLimit * frac);
            return (
              <line
                key={`minor-y-${frac}`}
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                className="stroke-slate-200/70 dark:stroke-slate-800/55"
                strokeWidth="0.7"
              />
            );
          })}
          {[0.125, 0.375, 0.625, 0.875].map((t) => (
            <line
              key={`minor-x-${t}`}
              x1={toX(t)}
              y1={padTop}
              x2={toX(t)}
              y2={height - padBottom}
              className="stroke-slate-200/70 dark:stroke-slate-800/55"
              strokeWidth="0.7"
            />
          ))}

          {/* Major horizontal grid & calibrated voltage ticks */}
          {[yLimit, yLimit / 2, 0, -yLimit / 2, -yLimit].map((val) => {
            const y = toY(val);
            const isZero = Math.abs(val) < 1e-6;
            return (
              <g key={val}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  className={
                    isZero
                      ? 'stroke-slate-400 dark:stroke-slate-500'
                      : 'stroke-slate-300/80 dark:stroke-slate-700/80'
                  }
                  strokeWidth={isZero ? 1.4 : 1}
                  strokeDasharray={isZero ? undefined : '3 3'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-600 dark:fill-slate-400 text-[10px] font-mono tabular-nums"
                >
                  {formatAxisValue(val, unit)}
                </text>
              </g>
            );
          })}

          {/* Major vertical time grid & calibrated X ticks */}
          {[0, 0.25, 0.5, 0.75, 1].map((t) => (
            <g key={t}>
              <line
                x1={toX(t)}
                y1={padTop}
                x2={toX(t)}
                y2={height - padBottom}
                className="stroke-slate-300/80 dark:stroke-slate-700/80"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <text
                x={toX(t)}
                y={height - 10}
                textAnchor={t === 0 ? 'start' : t === 1 ? 'end' : 'middle'}
                className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono tabular-nums"
              >
                {formatTimeTick(t)}
              </text>
            </g>
          ))}

          {/* Plot frame border */}
          <rect
            x={padLeft}
            y={padTop}
            width={plotW}
            height={plotH}
            fill="none"
            className="stroke-slate-300 dark:stroke-slate-700"
            strokeWidth="1"
          />

          {/* Traces */}
          <path
            d={inputPath}
            fill="none"
            className="stroke-sky-500 dark:stroke-sky-400"
            strokeWidth="2"
            strokeDasharray="5 3"
            opacity="0.88"
            strokeLinejoin="round"
          />
          <path
            d={outputPath}
            fill="none"
            className="stroke-amber-600 dark:stroke-amber-400"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {secondaryPath && (
            <path
              d={secondaryPath}
              fill="none"
              className="stroke-emerald-600 dark:stroke-emerald-400"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          )}

          {/* Zero axis caption */}
          <text
            x={width - padRight - 4}
            y={zeroY - 5}
            textAnchor="end"
            className="fill-slate-400 text-[9px] font-mono"
          >
            0 {unit}
          </text>

          {/* Interactive Hover Crosshair */}
          {hoveredPoint && (
            <g className="pointer-events-none">
              <line
                x1={toX(hoveredPoint.t)}
                y1={padTop}
                x2={toX(hoveredPoint.t)}
                y2={height - padBottom}
                stroke="#22d3ee"
                strokeWidth="1.2"
                strokeDasharray="3 2"
              />
              <circle
                cx={toX(hoveredPoint.t)}
                cy={toY(hoveredPoint.input)}
                r="4"
                className="fill-sky-400 stroke-slate-950"
                strokeWidth="1.2"
              />
              <circle
                cx={toX(hoveredPoint.t)}
                cy={toY(hoveredPoint.output)}
                r="4.5"
                className="fill-amber-400 stroke-slate-950"
                strokeWidth="1.2"
              />
              {secondaryLabel && (
                <circle
                  cx={toX(hoveredPoint.t)}
                  cy={toY(hoveredPoint.secondary ?? 0)}
                  r="4"
                  className="fill-emerald-400 stroke-slate-950"
                  strokeWidth="1.2"
                />
              )}
            </g>
          )}
        </svg>
      </div>

      {/* Calibrated Oscilloscope Measurement & Hover Cursor Strip */}
      <div className="px-4 py-2 border-t border-slate-300/45 dark:border-white/10 bg-white/45 dark:bg-white/[0.025] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
        {hoveredPoint ? (
          <div className="flex flex-wrap items-center gap-3 text-slate-800 dark:text-slate-200">
            <span className="text-cyan-700 dark:text-cyan-300 font-bold">
              Cursor @ {formatTimeTick(hoveredPoint.t)}
            </span>
            <span className="text-sky-700 dark:text-sky-300">
              {inputLabel}: {formatExactReading(hoveredPoint.input, unit)}
            </span>
            <span className="text-amber-700 dark:text-amber-300 font-semibold">
              {outputLabel}: {formatExactReading(hoveredPoint.output, unit)}
            </span>
            {secondaryLabel && (
              <span className="text-emerald-700 dark:text-emerald-300">
                {secondaryLabel}: {formatExactReading(hoveredPoint.secondary ?? 0, unit)}
              </span>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-4 text-slate-600 dark:text-slate-400">
            <span>
              Ch1 Vpp:{' '}
              <strong className="text-sky-700 dark:text-sky-300">
                {inStats.vpp.toFixed(2)} {unit}
              </strong>
            </span>
            <span>
              Ch2 Vpp:{' '}
              <strong className="text-amber-700 dark:text-amber-300">
                {outStats.vpp.toFixed(2)} {unit}
              </strong>
            </span>
            <span>
              Ch2 Vrms:{' '}
              <strong className="text-slate-900 dark:text-slate-100">
                {outStats.vrms.toFixed(2)} {unit}
              </strong>
            </span>
          </div>
        )}
        <span className="font-sans text-[10.5px] text-slate-400 dark:text-slate-500">
          Hover trace for exact sample
        </span>
      </div>
    </div>
  );
};

/* ============================================================================
 * High-Accuracy Logarithmic Bode Frequency Response Panel
 * ========================================================================== */
export interface BodePoint {
  freqHz: number;
  gainDb: number;
  phaseDeg: number;
}

interface BodePlotPanelProps {
  title: string;
  points: BodePoint[];
  cutoffHz?: number;
  cutoffLabel?: string;
  activeFreqHz?: number;
}

function formatFreqLabel(hz: number): string {
  if (hz >= 1_000_000) return `${Number((hz / 1_000_000).toFixed(2))} MHz`;
  if (hz >= 1_000) return `${Number((hz / 1_000).toFixed(hz >= 10_000 ? 1 : 2))} kHz`;
  return `${Math.round(hz)} Hz`;
}

export const BodePlotPanel: React.FC<BodePlotPanelProps> = ({
  title,
  points,
  cutoffHz,
  cutoffLabel = 'fc (-3 dB)',
  activeFreqHz,
}) => {
  const [hoverIdx, setHoverIdx] = React.useState<number | null>(null);
  const svgRef = React.useRef<SVGSVGElement | null>(null);

  const width = 660;
  const height = 224;
  const padLeft = 56;
  const padRight = 22;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const minFreq = points.length > 0 ? points[0].freqHz : 10;
  const maxFreq = points.length > 0 ? points[points.length - 1].freqHz : 1_000_000;
  const logMin = Math.log10(Math.max(1, minFreq));
  const logMax = Math.log10(Math.max(10, maxFreq));

  const dbMax = 6;
  const dbMin = -42;

  const toX = (hz: number) => {
    const clamped = Math.max(minFreq, Math.min(maxFreq, hz));
    return padLeft + ((Math.log10(clamped) - logMin) / Math.max(0.1, logMax - logMin)) * plotW;
  };
  const toY = (db: number) => {
    const clamped = Math.max(dbMin, Math.min(dbMax, db));
    return padTop + ((dbMax - clamped) / (dbMax - dbMin)) * plotH;
  };

  const gainPath = React.useMemo(
    () =>
      points
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.freqHz).toFixed(2)},${toY(p.gainDb).toFixed(2)}`)
        .join(' '),
    [points, logMin, logMax]
  );

  // Decade ticks
  const decades: number[] = [];
  for (let exp = Math.ceil(logMin); exp <= Math.floor(logMax); exp++) {
    decades.push(Math.pow(10, exp));
  }

  // Active point nearest to activeFreqHz
  const activePoint = React.useMemo(() => {
    if (!activeFreqHz || points.length === 0) return null;
    let best = points[0];
    let bestDiff = Math.abs(Math.log10(best.freqHz) - Math.log10(activeFreqHz));
    for (const p of points) {
      const diff = Math.abs(Math.log10(p.freqHz) - Math.log10(activeFreqHz));
      if (diff < bestDiff) {
        bestDiff = diff;
        best = p;
      }
    }
    return best;
  }, [activeFreqHz, points]);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (points.length < 2 || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * width;
    const norm = Math.max(0, Math.min(1, (svgX - padLeft) / plotW));
    const idx = Math.round(norm * (points.length - 1));
    setHoverIdx(idx);
  };

  const hovered = hoverIdx !== null && points[hoverIdx] ? points[hoverIdx] : null;

  return (
    <div className="rounded-2xl glass-panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-300/45 dark:border-white/10 bg-white/40 dark:bg-white/[0.03]">
        <span className="text-xs font-bold text-slate-950 dark:text-white">{title}</span>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-cyan-500 rounded-full" />
            <span>Magnitude |H(jω)| (dB)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-rose-500 rounded-full" />
            <span>-3 dB Cutoff</span>
          </span>
        </div>
      </div>

      <div className="p-3 bg-slate-100/75 dark:bg-[#050b18]/85">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto cursor-crosshair select-none"
          role="img"
          aria-label={title}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Horizontal dB gridlines */}
          {[0, -3, -10, -20, -30, -40].map((db) => {
            const y = toY(db);
            const isMinus3 = db === -3;
            const isZero = db === 0;
            return (
              <g key={db}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  className={
                    isMinus3
                      ? 'stroke-rose-500/70'
                      : isZero
                        ? 'stroke-slate-400 dark:stroke-slate-500'
                        : 'stroke-slate-300/75 dark:stroke-slate-800'
                  }
                  strokeWidth={isMinus3 ? 1.3 : isZero ? 1.2 : 1}
                  strokeDasharray={isMinus3 ? '5 3' : isZero ? undefined : '3 3'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className={`text-[9.5px] font-mono tabular-nums ${
                    isMinus3
                      ? 'fill-rose-600 dark:fill-rose-400 font-bold'
                      : 'fill-slate-500 dark:fill-slate-400'
                  }`}
                >
                  {db} dB
                </text>
              </g>
            );
          })}

          {/* Logarithmic Decade Gridlines */}
          {decades.map((dec) => {
            const x = toX(dec);
            return (
              <g key={dec}>
                <line
                  x1={x}
                  y1={padTop}
                  x2={x}
                  y2={height - padBottom}
                  className="stroke-slate-300/80 dark:stroke-slate-700/80"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <text
                  x={x}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono tabular-nums"
                >
                  {formatFreqLabel(dec)}
                </text>
              </g>
            );
          })}

          {/* Plot Border */}
          <rect
            x={padLeft}
            y={padTop}
            width={plotW}
            height={plotH}
            fill="none"
            className="stroke-slate-300 dark:stroke-slate-700"
            strokeWidth="1"
          />

          {/* Cutoff / Resonance Vertical Marker */}
          {cutoffHz !== undefined && cutoffHz >= minFreq && cutoffHz <= maxFreq && (
            <g>
              <line
                x1={toX(cutoffHz)}
                y1={padTop}
                x2={toX(cutoffHz)}
                y2={height - padBottom}
                stroke="#f43f5e"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <text
                x={Math.min(width - padRight - 6, toX(cutoffHz) + 5)}
                y={padTop + 12}
                className="fill-rose-600 dark:fill-rose-400 text-[9.5px] font-mono font-bold"
              >
                {cutoffLabel}: {formatFreqLabel(cutoffHz)}
              </text>
            </g>
          )}

          {/* Gain Curve */}
          <path
            d={gainPath}
            fill="none"
            className="stroke-cyan-600 dark:stroke-cyan-400"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />

          {/* Active Signal Frequency Marker */}
          {activePoint && (
            <g>
              <circle
                cx={toX(activePoint.freqHz)}
                cy={toY(activePoint.gainDb)}
                r="5.5"
                className="fill-amber-400 stroke-slate-950"
                strokeWidth="1.6"
              />
            </g>
          )}

          {/* Hover Crosshair */}
          {hovered && (
            <g className="pointer-events-none">
              <line
                x1={toX(hovered.freqHz)}
                y1={padTop}
                x2={toX(hovered.freqHz)}
                y2={height - padBottom}
                stroke="#22d3ee"
                strokeWidth="1.2"
                strokeDasharray="3 2"
              />
              <circle
                cx={toX(hovered.freqHz)}
                cy={toY(hovered.gainDb)}
                r="4.5"
                className="fill-cyan-400 stroke-slate-950"
                strokeWidth="1.2"
              />
            </g>
          )}
        </svg>
      </div>

      {/* Bode Live Cursor / Operating Frequency Readout */}
      <div className="px-4 py-2 border-t border-slate-300/45 dark:border-white/10 bg-white/45 dark:bg-white/[0.025] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
        {hovered ? (
          <div className="flex flex-wrap items-center gap-4 text-slate-800 dark:text-slate-200">
            <span className="text-cyan-700 dark:text-cyan-300 font-bold">
              f = {formatFreqLabel(hovered.freqHz)}
            </span>
            <span>
              Gain: <strong>{hovered.gainDb.toFixed(2)} dB</strong>
            </span>
            <span>
              Phase: <strong>{hovered.phaseDeg.toFixed(1)}°</strong>
            </span>
          </div>
        ) : activePoint ? (
          <div className="flex flex-wrap items-center gap-4 text-slate-700 dark:text-slate-300">
            <span className="text-amber-700 dark:text-amber-300 font-bold">
              Test Freq: {formatFreqLabel(activePoint.freqHz)}
            </span>
            <span>
              Gain: <strong>{activePoint.gainDb.toFixed(2)} dB</strong>
            </span>
            <span>
              Phase Shift: <strong>{activePoint.phaseDeg.toFixed(1)}°</strong>
            </span>
          </div>
        ) : (
          <span className="text-slate-500 dark:text-slate-400">
            Logarithmic Frequency Response (20·log₁₀|Vout/Vin|)
          </span>
        )}
        <span className="font-sans text-[10.5px] text-slate-400 dark:text-slate-500">
          Hover curve to inspect dB &amp; phase
        </span>
      </div>
    </div>
  );
};

/* ============================================================================
 * Labeled Slider & Control Panel Wrappers
 * ========================================================================== */
interface SliderControlProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  onChange: (value: number) => void;
  helperText?: string;
}

export const SliderControl: React.FC<SliderControlProps> = ({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
  helperText,
}) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between gap-2">
      <label htmlFor={id} className="text-xs font-medium text-slate-700 dark:text-slate-300">
        {label}
      </label>
      <span className="text-xs font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
        {Number.isInteger(step) ? value : value.toFixed(1)} {unit}
      </span>
    </div>
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="lab-slider w-full cursor-pointer"
    />
    <div className="flex items-center justify-between text-[10.5px] font-mono text-slate-400 dark:text-slate-500">
      <span>
        {min} {unit}
      </span>
      {helperText && <span className="font-sans text-slate-500 dark:text-slate-400">{helperText}</span>}
      <span>
        {max} {unit}
      </span>
    </div>
  </div>
);

export const ComponentControlPanel: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => (
  <div className="rounded-2xl glass-panel p-4 space-y-4">
    <h3 className="text-sm font-bold text-slate-950 dark:text-white pb-2.5 border-b border-slate-300/45 dark:border-white/10">
      {title}
    </h3>
    <div className="space-y-4">{children}</div>
  </div>
);
