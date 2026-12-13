import React from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { CurrentFlowMode } from '../../core/models/circuit';

interface CircuitCanvasProps {
  title: string;
  viewBox?: string;
  flowMode: CurrentFlowMode;
  onFlowModeChange: (mode: CurrentFlowMode) => void;
  paused: boolean;
  onTogglePause: () => void;
  onReset: () => void;
  hasAcPath?: boolean;
  hideFlowControls?: boolean;
  children: React.ReactNode;
}

const FLOW_OPTIONS: Array<{ id: CurrentFlowMode; label: string }> = [
  { id: 'both', label: 'Both Flows' },
  { id: 'electrons', label: 'Electrons (−→+)' },
  { id: 'conventional', label: 'Conventional (+→−)' },
  { id: 'none', label: 'Hidden' },
];

export const CircuitCanvas: React.FC<CircuitCanvasProps> = ({
  title,
  viewBox = '0 0 680 380',
  flowMode,
  onFlowModeChange,
  paused,
  onTogglePause,
  onReset,
  hasAcPath = false,
  hideFlowControls = false,
  children,
}) => {
  return (
    <div className="rounded-2xl glass-panel overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-300/45 dark:border-white/10 bg-white/40 dark:bg-white/[0.03]">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-slate-950 dark:text-white">{title}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!hideFlowControls && (
            <div
              role="group"
              aria-label="Current flow visualization mode"
              className="flex items-center gap-0.5 p-0.5 rounded-xl glass-subpanel"
            >
              {FLOW_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onFlowModeChange(opt.id)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    flowMode === opt.id
                      ? 'bg-cyan-500/20 dark:bg-cyan-400/20 text-cyan-900 dark:text-cyan-200 border border-cyan-500/35'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1.5">
            {!hideFlowControls && (
              <button
                type="button"
                onClick={onTogglePause}
                aria-label={paused ? 'Resume simulation animation' : 'Pause simulation animation'}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl glass-subpanel text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{paused ? 'Play' : 'Pause'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onReset}
              aria-label="Reset simulation parameters"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl glass-subpanel text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* SVG Schematic Viewport */}
      <div
        data-testid="circuit-canvas"
        className="relative w-full bg-slate-100/70 dark:bg-[#050b18]/80 p-2 sm:p-4"
      >
        <svg
          viewBox={viewBox}
          className="w-full h-auto max-h-[430px] select-none"
          role="img"
          aria-label={`Interactive schematic diagram for ${title}`}
        >
          <defs>
            <pattern id="circuit-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="1" className="fill-slate-400/55 dark:fill-slate-700/60" />
            </pattern>
            <marker
              id="conv-arrow"
              viewBox="0 0 10 10"
              refX="6"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#d97706" />
            </marker>
            <marker
              id="conv-arrow-rev"
              viewBox="0 0 10 10"
              refX="4"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#d97706" />
            </marker>
          </defs>

          <rect x="0" y="0" width="100%" height="100%" fill="url(#circuit-grid)" rx="8" />
          {children}
        </svg>
      </div>

      {/* Consistent Circuit Color Language Legend & Scientific Note */}
      <div className="px-4 py-2.5 border-t border-slate-300/45 dark:border-white/10 bg-white/35 dark:bg-white/[0.025] flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-slate-600 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-0.5 bg-red-600 dark:bg-red-500 rounded-full" />
            <span>Positive (+V)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-0.5 bg-slate-600 dark:bg-slate-400 rounded-full" />
            <span>Ground (0 V)</span>
          </span>
          {!hideFlowControls && (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-500 dark:bg-cyan-400" />
                <span>Electrons (− → +)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-0.5 bg-amber-600 dark:bg-amber-400 rounded-full" />
                <span>Conventional (+ → −)</span>
              </span>
            </>
          )}
        </div>
        {!hideFlowControls && (
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {hasAcPath
              ? 'Direction visual only (not physical drift speed); AC segments oscillate back and forth.'
              : 'Particle animation illustrates direction only, not physical electron drift speed.'}
          </span>
        )}
      </div>
    </div>
  );
};
