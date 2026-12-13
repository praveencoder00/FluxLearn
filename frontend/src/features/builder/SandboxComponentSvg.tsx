import React from 'react';
import { BurstOverlay } from '../../components/circuit/SchematicSymbols';
import { getResistorColorCode } from '../../utils/resistorColorCode';
import { CATALOG_MAP, formatResistance } from '../../simulator/sandbox/componentCatalog';
import {
  ComponentSimState,
  LedColorOption,
  SandboxComponent,
  SandboxComponentType,
} from '../../simulator/sandbox/types';

const LED_PALETTE: Record<
  LedColorOption,
  { off: string; on: string; core: string; glow: string; rim: string }
> = {
  red: { off: '#991b1b', on: '#ef4444', core: '#fecaca', glow: '#f87171', rim: '#7f1d1d' },
  emerald: { off: '#15803d', on: '#22c55e', core: '#bbf7d0', glow: '#34d399', rim: '#166534' },
  amber: { off: '#b45309', on: '#f59e0b', core: '#fef08a', glow: '#fbbf24', rim: '#92400e' },
  sky: { off: '#0369a1', on: '#0ea5e9', core: '#bae6fd', glow: '#38bdf8', rim: '#075985' },
  white: { off: '#94a3b8', on: '#f8fafc', core: '#ffffff', glow: '#e0f2fe', rim: '#475569' },
};

interface SandboxComponentSvgProps {
  component: SandboxComponent;
  simState?: ComponentSimState;
  simRunning: boolean;
  selected: boolean;
  wiringFromPin: { componentId: string; pinId: string } | null;
  hoveredPin: { componentId: string; pinId: string } | null;
  motorAngle?: number;
  onPointerDownComponent: (e: React.PointerEvent, component: SandboxComponent) => void;
  onClickInteractive?: (component: SandboxComponent) => void;
  onContextMenuComponent?: (e: React.MouseEvent, component: SandboxComponent) => void;
  onPinClick: (e: React.MouseEvent, componentId: string, pinId: string) => void;
  onPinHover: (pin: { componentId: string; pinId: string } | null) => void;
}

export const SandboxComponentSvg: React.FC<SandboxComponentSvgProps> = React.memo(({
  component,
  simState,
  simRunning,
  selected,
  wiringFromPin,
  hoveredPin,
  motorAngle = 0,
  onPointerDownComponent,
  onClickInteractive,
  onContextMenuComponent,
  onPinClick,
  onPinHover,
}) => {
  const meta = CATALOG_MAP[component.type];
  if (!meta) return null;

  const isBurst = Boolean(simRunning && simState?.burst);
  const isActive = Boolean(simRunning && simState?.active && !isBurst);
  const intensity = simRunning ? (simState?.intensity ?? 0) : 0;

  const isInteractiveDuringSim =
    component.type === 'switch' ||
    component.type === 'pushbutton' ||
    component.type === 'logic-input';

  const handleBodyClick = (e: React.MouseEvent) => {
    if (isInteractiveDuringSim && onClickInteractive) {
      e.stopPropagation();
      onClickInteractive(component);
    }
  };

  return (
    <g
      transform={`translate(${component.x}, ${component.y})`}
      className="select-none"
    >
      {/* Selection Halo */}
      {selected && (
        <rect
          x={-meta.width / 2 - 8}
          y={-meta.height / 2 - 8}
          width={meta.width + 16}
          height={meta.height + 16}
          rx={12}
          fill="rgba(34, 211, 238, 0.08)"
          stroke="#06b6d4"
          strokeWidth={1.8}
          strokeDasharray="5 3"
          className="pointer-events-none"
        />
      )}

      {/* Rotatable Component Body */}
      <g
        transform={`rotate(${component.rotation})`}
        onPointerDown={(e) => onPointerDownComponent(e, component)}
        onClick={handleBodyClick}
        onContextMenu={(e) => {
          if (onContextMenuComponent) {
            e.preventDefault();
            e.stopPropagation();
            onContextMenuComponent(e, component);
          }
        }}
        className={simRunning && isInteractiveDuringSim ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'}
      >
        <ComponentBodyGraphic
          type={component.type}
          props={component.props}
          simState={simRunning ? simState : undefined}
          isActive={isActive}
          isBurst={isBurst}
          intensity={intensity}
          motorAngle={motorAngle}
        />

        {/* Interactive Pins / Terminals */}
        {meta.pins.map((pin) => {
          const isSource =
            wiringFromPin?.componentId === component.id && wiringFromPin?.pinId === pin.id;
          const isHover =
            hoveredPin?.componentId === component.id && hoveredPin?.pinId === pin.id;
          const isBreadboardPin = component.type === 'breadboard';

          const pinFill =
            pin.polarity === 'pos'
              ? '#ef4444'
              : pin.polarity === 'neg'
                ? '#475569'
                : pin.polarity === 'out'
                  ? '#10b981'
                  : '#0284c7';

          return (
            <g
              key={pin.id}
              transform={`translate(${pin.dx}, ${pin.dy})`}
              onClick={(e) => {
                e.stopPropagation();
                onPinClick(e, component.id, pin.id);
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onMouseEnter={() => onPinHover({ componentId: component.id, pinId: pin.id })}
              onMouseLeave={() => onPinHover(null)}
              className="cursor-crosshair"
            >
              {/* Generous invisible hit area for effortless wiring */}
              <circle r={isBreadboardPin ? 7.5 : 12} fill="transparent" />
              {/* Outer hover/wiring snap ring */}
              {(isHover || isSource) && (
                <circle
                  r={isBreadboardPin ? 6.2 : 8.5}
                  fill={isSource ? 'rgba(16, 185, 129, 0.25)' : 'rgba(6, 182, 212, 0.22)'}
                  stroke={isSource ? '#10b981' : '#06b6d4'}
                  strokeWidth={isBreadboardPin ? 1.6 : 2}
                />
              )}
              {/* Terminal metallic solder pad / breadboard socket */}
              {isBreadboardPin ? (
                <rect
                  x={-3.1}
                  y={-3.1}
                  width={6.2}
                  height={6.2}
                  rx={1.2}
                  fill={isSource ? '#10b981' : isHover ? '#22d3ee' : '#1e293b'}
                  stroke={isSource || isHover ? '#ffffff' : '#64748b'}
                  strokeWidth={1.1}
                />
              ) : (
                <circle
                  r={4.2}
                  fill={isSource ? '#10b981' : isHover ? '#22d3ee' : pinFill}
                  stroke="#ffffff"
                  strokeWidth={1.6}
                />
              )}
            </g>
          );
        })}
      </g>

      {/* Tinkercad-Style Burst Starburst Overlay */}
      {isBurst && <BurstOverlay scale={1.08} badgeY={-meta.height / 2 - 14} />}

      {/* Upright Component Label + Live Reading */}
      <g
        transform={`translate(0, ${meta.height / 2 + 16})`}
        textAnchor="middle"
        className="pointer-events-none"
      >
        <text
          className={
            isBurst
              ? 'fill-red-600 dark:fill-red-400 text-[10.5px] font-bold font-mono'
              : 'fill-slate-700 dark:fill-slate-200 text-[10.5px] font-semibold'
          }
        >
          {component.label}
          {component.type === 'resistor' && ` · ${formatResistance(component.props.resistance ?? 330)}`}
          {component.type === 'potentiometer' && ` · ${Math.round((component.props.wiper ?? 0.5) * 100)}%`}
          {component.type === 'capacitor' && ` · ${component.props.capacitance ?? 100}µF`}
          {component.type === 'inductor' && ` · ${component.props.inductance ?? 10}mH`}
          {component.type === 'ac-source' && ` · ${component.props.voltage ?? 5}Vp ${component.props.frequency ?? 100}Hz`}
          {component.type === 'zener' && ` · ${component.props.zenerVoltage ?? 5.1}V`}
        </text>
        {simRunning && simState?.readingText && (
          <text
            y={12}
            className="fill-cyan-700 dark:fill-cyan-300 text-[9.5px] font-mono font-semibold"
          >
            {simState.readingText}
          </text>
        )}
        {simRunning && component.type === 'led' && !isBurst && Math.abs(simState?.currentMa ?? 0) > 0.1 && (
          <text
            y={12}
            className="fill-emerald-700 dark:fill-emerald-300 text-[9.5px] font-mono font-semibold"
          >
            {(simState?.currentMa ?? 0).toFixed(1)} mA
          </text>
        )}
      </g>
    </g>
  );
});

interface BodyProps {
  type: SandboxComponentType;
  props: SandboxComponent['props'];
  simState?: ComponentSimState;
  isActive: boolean;
  isBurst: boolean;
  intensity: number;
  motorAngle?: number;
}

export const ComponentBodyGraphic: React.FC<BodyProps> = ({
  type,
  props,
  simState,
  isActive,
  isBurst,
  intensity,
  motorAngle = 0,
}) => {
  switch (type) {
    case 'battery-9v': {
      const v = props.voltage ?? 9;
      return (
        <g>
          {/* Top snap terminals */}
          <rect x="-17" y="-40" width="10" height="8" rx="2" fill="#cbd5e1" stroke="#64748b" strokeWidth="1" />
          <circle cx="12" cy="-36" r="5" fill="#94a3b8" stroke="#475569" strokeWidth="1" />
          {/* Body */}
          <rect x="-24" y="-32" width="48" height="68" rx="6" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
          {/* Iconic copper top stripe */}
          <path
            d="M -23,-26 C -23,-29.5 -20.5,-31 -17,-31 L 17,-31 C 20.5,-31 23,-29.5 23,-26 L 23,-10 L -23,-10 Z"
            fill="#d97706"
          />
          <rect x="-18" y="-29" width="7" height="17" rx="1.5" fill="#fbbf24" opacity="0.38" />
          <text x="-12" y="-16" textAnchor="middle" className="fill-white text-[10px] font-bold font-mono">+</text>
          <text x="12" y="-16" textAnchor="middle" className="fill-white text-[10px] font-bold font-mono">−</text>
          <text x="0" y="10" textAnchor="middle" className="fill-amber-300 text-[12px] font-bold font-mono">
            {v}V
          </text>
          <text x="0" y="25" textAnchor="middle" className="fill-slate-400 text-[8px] font-mono">
            ALKALINE
          </text>
        </g>
      );
    }

    case 'dc-supply': {
      const v = props.voltage ?? 5;
      const curMa = simState?.currentMa ?? 0;
      return (
        <g>
          <rect x="-48" y="-34" width="96" height="68" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="1.6" />
          {/* Digital LCD Readout */}
          <rect x="-40" y="-26" width="80" height="32" rx="4" fill="#020617" stroke="#334155" strokeWidth="1" />
          <text x="34" y="-12" textAnchor="end" className="fill-emerald-400 text-[11px] font-bold font-mono">
            {v.toFixed(1)} V
          </text>
          <text x="34" y="1" textAnchor="end" className="fill-amber-400 text-[9.5px] font-mono">
            {curMa >= 1000 ? `${(curMa / 1000).toFixed(2)} A` : `${curMa.toFixed(1)} mA`}
          </text>
          {/* Banana jack sockets */}
          <circle cx="-24" cy="22" r="6" fill="#0f172a" stroke="#64748b" strokeWidth="1.8" />
          <circle cx="24" cy="22" r="6" fill="#991b1b" stroke="#ef4444" strokeWidth="1.8" />
          <text x="-24" y="14" textAnchor="middle" className="fill-slate-400 text-[8px] font-mono">−</text>
          <text x="24" y="14" textAnchor="middle" className="fill-red-400 text-[8px] font-mono">+</text>
          <line x1="-24" y1="28" x2="-24" y2="40" stroke="#64748b" strokeWidth="2.5" />
          <line x1="24" y1="28" x2="24" y2="40" stroke="#ef4444" strokeWidth="2.5" />
        </g>
      );
    }

    case 'ac-source': {
      const vp = props.voltage ?? 5;
      const freq = props.frequency ?? 100;
      const shape = props.waveformType ?? 'sine';
      const wavePath =
        shape === 'square'
          ? 'M -30,-8 L -20,-8 L -20,-20 L -4,-20 L -4,-8 L 12,-8 L 12,-20 L 28,-20'
          : shape === 'triangle'
            ? 'M -30,-14 L -20,-22 L -4,-6 L 12,-22 L 28,-6'
            : 'M -30,-14 Q -22,-25 -14,-14 T 2,-14 T 18,-14 T 30,-14';
      return (
        <g>
          <rect x="-48" y="-34" width="96" height="68" rx="8" fill="#1e293b" stroke="#0ea5e9" strokeWidth="1.6" />
          <rect x="-40" y="-26" width="80" height="32" rx="4" fill="#020617" stroke="#334155" strokeWidth="1" />
          <path d={wavePath} fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="34" y="2" textAnchor="end" className="fill-cyan-300 text-[8.5px] font-mono font-bold">
            {vp}Vp · {freq}Hz
          </text>
          <circle cx="-24" cy="22" r="6" fill="#0f172a" stroke="#64748b" strokeWidth="1.8" />
          <circle cx="24" cy="22" r="6" fill="#0369a1" stroke="#38bdf8" strokeWidth="1.8" />
          <text x="-24" y="14" textAnchor="middle" className="fill-slate-400 text-[7.5px] font-mono">GND</text>
          <text x="24" y="14" textAnchor="middle" className="fill-sky-300 text-[7.5px] font-mono">OUT</text>
          <line x1="-24" y1="28" x2="-24" y2="40" stroke="#64748b" strokeWidth="2.5" />
          <line x1="24" y1="28" x2="24" y2="40" stroke="#38bdf8" strokeWidth="2.5" />
        </g>
      );
    }

    case 'coin-cell': {
      return (
        <g>
          <line x1="-12" y1="16" x2="-12" y2="30" stroke="#ef4444" strokeWidth="2.4" />
          <line x1="12" y1="16" x2="12" y2="30" stroke="#64748b" strokeWidth="2.4" />
          <circle cx="0" cy="-2" r="24" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.8" />
          <circle cx="0" cy="-2" r="19" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
          <text x="0" y="-4" textAnchor="middle" className="fill-slate-800 text-[10px] font-bold font-mono">
            {props.voltage ?? 3}V
          </text>
          <text x="0" y="8" textAnchor="middle" className="fill-slate-600 text-[7.5px] font-mono">
            CR2032 +
          </text>
        </g>
      );
    }

    case 'ground': {
      return (
        <g>
          <line x1="0" y1="-20" x2="0" y2="0" className="stroke-slate-600 dark:stroke-slate-300" strokeWidth="2.6" />
          <line x1="-16" y1="0" x2="16" y2="0" className="stroke-slate-700 dark:stroke-slate-200" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="-10" y1="6" x2="10" y2="6" className="stroke-slate-700 dark:stroke-slate-200" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="-5" y1="12" x2="5" y2="12" className="stroke-slate-700 dark:stroke-slate-200" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    }

    case 'logic-input': {
      const high = Boolean(props.logicHigh);
      return (
        <g>
          <line x1="26" y1="0" x2="40" y2="0" stroke={high ? '#10b981' : '#64748b'} strokeWidth="2.8" />
          <rect
            x="-32"
            y="-20"
            width="58"
            height="40"
            rx="8"
            fill={high ? '#065f46' : '#1e293b'}
            stroke={high ? '#34d399' : '#64748b'}
            strokeWidth="1.8"
          />
          <circle cx="-12" cy="0" r="9" fill={high ? '#34d399' : '#475569'} />
          <text x="10" y="5" textAnchor="middle" className="fill-white text-[14px] font-bold font-mono">
            {high ? '1' : '0'}
          </text>
        </g>
      );
    }

    case 'resistor': {
      const ohms = props.resistance ?? 330;
      const [b1, b2, b3, b4] = getResistorColorCode(ohms).bands;
      const body =
        'M -24,-9 C -24,-11 -15,-11 -12,-9 L 12,-9 C 15,-11 24,-11 24,-9 L 24,9 C 24,11 15,11 12,9 L -12,9 C -15,11 -24,11 -24,9 Z';
      return (
        <g>
          <line x1="-40" y1="0" x2="-23" y2="0" stroke="#94a3b8" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="23" y1="0" x2="40" y2="0" stroke="#94a3b8" strokeWidth="3.2" strokeLinecap="round" />
          <path d={body} fill="#e6c794" stroke="#8c6d43" strokeWidth="1.3" />
          <rect x="-19.5" y="-10" width="4.8" height="20" rx="0.8" fill={b1.hex} />
          <rect x="-10" y="-8.8" width="4.5" height="17.6" rx="0.6" fill={b2.hex} />
          <rect x="-1.5" y="-8.8" width="4.5" height="17.6" rx="0.6" fill={b3.hex} />
          <rect x="13.5" y="-10" width="4.8" height="20" rx="0.8" fill={b4.hex} />
          <rect x="-21" y="-6.8" width="42" height="3.2" rx="1.5" fill="#ffffff" opacity="0.35" />
          <path d={body} fill="none" stroke="#8c6d43" strokeWidth="1.2" />
        </g>
      );
    }

    case 'potentiometer': {
      const w = props.wiper ?? 0.5;
      const angle = -135 + w * 270;
      return (
        <g>
          {/* 3 legs */}
          <line x1="-20" y1="20" x2="-20" y2="40" stroke="#94a3b8" strokeWidth="2.8" />
          <line x1="0" y1="20" x2="0" y2="40" stroke="#f59e0b" strokeWidth="2.8" />
          <line x1="20" y1="20" x2="20" y2="40" stroke="#94a3b8" strokeWidth="2.8" />
          {/* Blue trimmer body */}
          <rect x="-28" y="-26" width="56" height="48" rx="8" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="1.5" />
          <circle cx="0" cy="-2" r="18" fill="#0f172a" stroke="#60a5fa" strokeWidth="1.4" />
          {/* Rotating dial pointer */}
          <g transform={`translate(0, -2) rotate(${angle})`}>
            <circle cx="0" cy="0" r="12" fill="#334155" />
            <line x1="0" y1="0" x2="0" y2="-11" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
          </g>
        </g>
      );
    }

    case 'capacitor': {
      return (
        <g>
          <line x1="-20" y1="16" x2="-20" y2="30" stroke="#94a3b8" strokeWidth="2.8" />
          <line x1="20" y1="16" x2="20" y2="30" stroke="#94a3b8" strokeWidth="2.8" />
          {/* Electrolytic cylinder */}
          <rect x="-22" y="-28" width="44" height="46" rx="7" fill="#1e3a8a" stroke="#1e40af" strokeWidth="1.4" />
          {/* Negative stripe */}
          <rect x="8" y="-27" width="12" height="44" rx="2" fill="#93c5fd" opacity="0.85" />
          <text x="14" y="-6" textAnchor="middle" className="fill-slate-900 text-[11px] font-bold">−</text>
          <text x="-8" y="-6" textAnchor="middle" className="fill-white text-[10px] font-bold font-mono">+</text>
          <text x="-6" y="10" textAnchor="middle" className="fill-sky-200 text-[8px] font-mono">
            {props.capacitance ?? 100}µF
          </text>
        </g>
      );
    }

    case 'inductor': {
      return (
        <g>
          <line x1="-40" y1="0" x2="-24" y2="0" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
          <line x1="24" y1="0" x2="40" y2="0" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
          <rect x="-25" y="-5" width="50" height="10" rx="3" fill="#334155" opacity="0.65" />
          <path
            d="M -24,0 C -24,-13 -12,-13 -12,0 C -12,-13 0,-13 0,0 C 0,-13 12,-13 12,0 C 12,-13 24,-13 24,0"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <line x1="-22" y1="-13" x2="22" y2="-13" stroke="#94a3b8" strokeWidth="1.2" opacity="0.7" />
        </g>
      );
    }

    case 'diode':
    case 'zener': {
      const isZener = type === 'zener';
      return (
        <g>
          <line x1="-40" y1="0" x2="-22" y2="0" stroke="#94a3b8" strokeWidth="3" />
          <line x1="22" y1="0" x2="40" y2="0" stroke="#94a3b8" strokeWidth="3" />
          <rect
            x="-22"
            y="-10"
            width="44"
            height="20"
            rx="4"
            fill={isBurst ? '#334155' : isZener ? '#c2410c' : '#1e293b'}
            stroke={isBurst ? '#dc2626' : isActive ? '#38bdf8' : '#475569'}
            strokeWidth="1.5"
          />
          {/* Cathode band */}
          <rect x="11" y="-9.5" width="6" height="19" fill={isZener ? '#0f172a' : '#cbd5e1'} />
          <polygon points="-8,-6 -8,6 5,0" fill="none" stroke="#f8fafc" strokeWidth="1.4" opacity="0.7" />
        </g>
      );
    }

    case 'pushbutton': {
      const closed = Boolean(props.closed);
      return (
        <g>
          <line x1="-30" y1="0" x2="-18" y2="0" stroke="#94a3b8" strokeWidth="3" />
          <line x1="18" y1="0" x2="30" y2="0" stroke="#94a3b8" strokeWidth="3" />
          <rect x="-20" y="-20" width="40" height="40" rx="6" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />
          <circle cx="-13" cy="-13" r="2.2" fill="#475569" />
          <circle cx="13" cy="-13" r="2.2" fill="#475569" />
          <circle cx="-13" cy="13" r="2.2" fill="#475569" />
          <circle cx="13" cy="13" r="2.2" fill="#475569" />
          <circle
            cx="0"
            cy="0"
            r={closed ? 10 : 12}
            fill={closed ? '#10b981' : '#dc2626'}
            stroke="#1e293b"
            strokeWidth="1.5"
          />
          <text x="0" y="3.5" textAnchor="middle" className="fill-white text-[8px] font-bold font-mono">
            {closed ? 'ON' : 'OFF'}
          </text>
        </g>
      );
    }

    case 'switch': {
      const closed = Boolean(props.closed);
      return (
        <g>
          <line x1="-34" y1="0" x2="-24" y2="0" stroke="#94a3b8" strokeWidth="3" />
          <line x1="24" y1="0" x2="34" y2="0" stroke="#94a3b8" strokeWidth="3" />
          <rect x="-24" y="-14" width="48" height="28" rx="6" fill="#334155" stroke="#64748b" strokeWidth="1.5" />
          <rect x="-18" y="-7" width="36" height="14" rx="4" fill="#0f172a" />
          <rect
            x={closed ? 0 : -16}
            y="-6"
            width="16"
            height="12"
            rx="3"
            fill={closed ? '#22c55e' : '#94a3b8'}
          />
        </g>
      );
    }

    case 'ldr': {
      const light = props.lightLevel ?? 40;
      return (
        <g>
          <line x1="-30" y1="20" x2="-12" y2="8" stroke="#94a3b8" strokeWidth="2.6" />
          <line x1="30" y1="20" x2="12" y2="8" stroke="#94a3b8" strokeWidth="2.6" />
          <circle cx="0" cy="-4" r="20" fill="#fef3c7" stroke="#b45309" strokeWidth="1.8" />
          {/* Cadmium-sulfide serpentine track */}
          <path
            d="M -12,-10 L 12,-10 L 12,-4 L -12,-4 L -12,2 L 12,2 L 12,8 L -12,8"
            fill="none"
            stroke="#b91c1c"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Ambient sun indicator */}
          <circle cx="17" cy="-18" r={4 + light * 0.04} fill="#f59e0b" opacity={0.3 + light / 140} />
        </g>
      );
    }

    case 'thermistor': {
      const temp = props.temperature ?? 25;
      const hot = temp > 50;
      return (
        <g>
          <line x1="-30" y1="20" x2="-10" y2="6" stroke="#94a3b8" strokeWidth="2.6" />
          <line x1="30" y1="20" x2="10" y2="6" stroke="#94a3b8" strokeWidth="2.6" />
          <circle
            cx="0"
            cy="-6"
            r="17"
            fill={hot ? '#dc2626' : '#0284c7'}
            stroke={hot ? '#fca5a5' : '#7dd3fc'}
            strokeWidth="1.6"
          />
          <text x="0" y="-3" textAnchor="middle" className="fill-white text-[9.5px] font-bold font-mono">
            {temp}°C
          </text>
        </g>
      );
    }

    case 'led': {
      const colorKey = props.ledColor ?? 'red';
      const pal = LED_PALETTE[colorKey];
      const lit = isActive && !isBurst;
      return (
        <g>
          {/* Radiant optical glow when lit */}
          {lit && (
            <>
              <circle cx="0" cy="-6" r={26 + intensity * 14} fill={pal.glow} opacity={0.22 + intensity * 0.35} />
              <circle cx="0" cy="-6" r={16 + intensity * 6} fill={pal.on} opacity={0.35 + intensity * 0.45} />
            </>
          )}
          {/* Leads (Anode left slightly longer feel, Cathode right) */}
          <line x1="-12" y1="12" x2="-12" y2="34" stroke="#94a3b8" strokeWidth="2.8" />
          <line x1="12" y1="12" x2="12" y2="34" stroke="#94a3b8" strokeWidth="2.8" />
          {/* 5mm Upright LED Dome */}
          <path
            d="M -14,10 L -14,-8 C -14,-20 -8,-26 0,-26 C 8,-26 14,-20 14,-8 L 14,10 Z"
            fill={isBurst ? '#334155' : lit ? pal.on : pal.off}
            fillOpacity={isBurst ? 0.95 : lit ? 0.95 : 0.8}
            stroke={isBurst ? '#dc2626' : pal.rim}
            strokeWidth="1.5"
          />
          {/* Base Flange */}
          <rect x="-17" y="8" width="34" height="5" rx="1.8" fill={isBurst ? '#1e293b' : lit ? pal.on : pal.rim} />
          {lit && <circle cx="0" cy="-8" r={5 + intensity * 2.5} fill={pal.core} opacity="0.92" />}
          {!isBurst && (
            <path d="M -8,-12 C -7,-18 -3,-21 2,-21" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.78" />
          )}
          <text x="-18" y="25" textAnchor="middle" className="fill-red-500 text-[8.5px] font-bold font-mono">+</text>
          <text x="18" y="25" textAnchor="middle" className="fill-slate-500 text-[8.5px] font-bold font-mono">−</text>
        </g>
      );
    }

    case 'bulb': {
      const lit = isActive && !isBurst;
      return (
        <g>
          {lit && (
            <circle cx="0" cy="-10" r={28 + intensity * 14} fill="#fde047" opacity={0.2 + intensity * 0.45} />
          )}
          <line x1="-14" y1="20" x2="-14" y2="34" stroke="#94a3b8" strokeWidth="2.8" />
          <line x1="14" y1="20" x2="14" y2="34" stroke="#94a3b8" strokeWidth="2.8" />
          {/* Glass envelope */}
          <circle
            cx="0"
            cy="-10"
            r="20"
            fill={isBurst ? '#334155' : lit ? '#fef08a' : '#e2e8f0'}
            fillOpacity={lit ? 0.92 : 0.45}
            stroke={isBurst ? '#dc2626' : lit ? '#eab308' : '#64748b'}
            strokeWidth="1.6"
          />
          {/* Filament */}
          <path
            d="M -6,6 L -6,-8 Q -3,-14 0,-8 Q 3,-14 6,-8 L 6,6"
            fill="none"
            stroke={lit ? '#ea580c' : '#475569'}
            strokeWidth="2"
          />
          {/* Screw Base */}
          <rect x="-11" y="8" width="22" height="13" rx="3" fill="#94a3b8" stroke="#475569" strokeWidth="1.3" />
        </g>
      );
    }

    case 'buzzer': {
      return (
        <g>
          {isActive && (
            <>
              <circle cx="0" cy="-4" r="28" fill="none" stroke="#f59e0b" strokeWidth="1.8" strokeDasharray="4 4" opacity="0.8" />
              <circle cx="0" cy="-4" r="35" fill="none" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="3 5" opacity="0.45" />
            </>
          )}
          <line x1="-14" y1="18" x2="-14" y2="32" stroke="#ef4444" strokeWidth="2.8" />
          <line x1="14" y1="18" x2="14" y2="32" stroke="#64748b" strokeWidth="2.8" />
          <circle cx="0" cy="-4" r="22" fill="#0f172a" stroke={isActive ? '#f59e0b' : '#475569'} strokeWidth="2" />
          <circle cx="0" cy="-4" r="8" fill="#334155" stroke="#94a3b8" strokeWidth="1.2" />
          <text x="-10" y="-12" textAnchor="middle" className="fill-red-400 text-[9px] font-bold font-mono">+</text>
        </g>
      );
    }

    case 'speaker': {
      return (
        <g>
          {isActive && (
            <>
              <circle cx="0" cy="-4" r="30" fill="none" stroke="#38bdf8" strokeWidth="1.8" strokeDasharray="5 4" opacity="0.85">
                <animate attributeName="r" values="26;35;26" dur="0.7s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.85;0.15;0.85" dur="0.7s" repeatCount="indefinite" />
              </circle>
              <circle cx="0" cy="-4" r="36" fill="none" stroke="#22c55e" strokeWidth="1.3" strokeDasharray="4 6" opacity="0.5">
                <animate attributeName="r" values="30;41;30" dur="0.7s" begin="0.2s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.65;0.05;0.65" dur="0.7s" begin="0.2s" repeatCount="indefinite" />
              </circle>
            </>
          )}
          <line x1="-16" y1="20" x2="-16" y2="34" stroke="#ef4444" strokeWidth="2.8" />
          <line x1="16" y1="20" x2="16" y2="34" stroke="#64748b" strokeWidth="2.8" />
          {/* Outer speaker frame */}
          <rect x="-28" y="-32" width="56" height="56" rx="10" fill="#1e293b" stroke={isActive ? '#38bdf8' : '#475569'} strokeWidth="1.8" />
          {/* Corner mounting screws */}
          {[-22, 22].map((sx) =>
            [-26, 18].map((sy) => <circle key={`${sx}-${sy}`} cx={sx} cy={sy} r="2.2" fill="#64748b" />)
          )}
          {/* Surround & paper cone */}
          <circle cx="0" cy="-4" r="22" fill="#0f172a" stroke="#334155" strokeWidth="2.5" />
          <circle cx="0" cy="-4" r="16" fill="#1e293b" stroke={isActive ? '#38bdf8' : '#475569'} strokeWidth="1.2" />
          {/* Dust cap */}
          <circle cx="0" cy="-4" r={isActive ? '8.5' : '7.5'} fill="#020617" stroke="#64748b" strokeWidth="1.3" />
          <text x="0" y="30" textAnchor="middle" className="fill-cyan-300 text-[7.5px] font-bold font-mono">8Ω</text>
        </g>
      );
    }

    case 'dc-motor': {
      return (
        <g>
          <line x1="-20" y1="18" x2="-20" y2="34" stroke="#ef4444" strokeWidth="2.8" />
          <line x1="20" y1="18" x2="20" y2="34" stroke="#64748b" strokeWidth="2.8" />
          {/* Metal motor housing */}
          <circle cx="0" cy="-4" r="25" fill="#94a3b8" stroke="#475569" strokeWidth="1.8" />
          <circle cx="0" cy="-4" r="19" fill="#cbd5e1" stroke="#64748b" strokeWidth="1" />
          {/* Spinning Rotor Propeller */}
          <g transform={`translate(0, -4) rotate(${motorAngle})`}>
            <rect x="-15" y="-3.5" width="30" height="7" rx="3.5" fill={isActive ? '#0284c7' : '#475569'} />
            <rect x="-3.5" y="-15" width="7" height="30" rx="3.5" fill={isActive ? '#0ea5e9' : '#64748b'} />
            <circle cx="0" cy="0" r="4.5" fill="#0f172a" />
          </g>
        </g>
      );
    }

    case 'logic-probe': {
      const high = Boolean(simState?.logicHigh);
      return (
        <g>
          <line x1="-34" y1="0" x2="-24" y2="0" stroke="#94a3b8" strokeWidth="2.8" />
          <rect
            x="-24"
            y="-18"
            width="52"
            height="36"
            rx="8"
            fill="#0f172a"
            stroke={high ? '#22c55e' : '#475569'}
            strokeWidth="1.8"
          />
          <circle cx="-10" cy="0" r="6" fill={high ? '#22c55e' : '#334155'} />
          <text x="11" y="4.5" textAnchor="middle" className={high ? 'fill-emerald-400 text-[12px] font-bold font-mono' : 'fill-slate-400 text-[12px] font-bold font-mono'}>
            {simState ? (high ? '1' : '0') : '?'}
          </text>
        </g>
      );
    }

    case 'npn-transistor': {
      return (
        <g>
          {/* Leads */}
          <line x1="-30" y1="0" x2="-8" y2="0" stroke="#94a3b8" strokeWidth="2.6" />
          <line x1="20" y1="-30" x2="10" y2="-14" stroke="#94a3b8" strokeWidth="2.6" />
          <line x1="20" y1="30" x2="10" y2="14" stroke="#94a3b8" strokeWidth="2.6" />
          <circle
            cx="0"
            cy="0"
            r="22"
            fill={isActive ? 'rgba(16, 185, 129, 0.16)' : '#0f172a'}
            stroke={isActive ? '#10b981' : '#64748b'}
            strokeWidth="2"
          />
          <line x1="-8" y1="-12" x2="-8" y2="12" stroke="#f8fafc" strokeWidth="3" />
          <line x1="-8" y1="-5" x2="10" y2="-14" stroke="#f8fafc" strokeWidth="2.2" />
          <line x1="-8" y1="5" x2="10" y2="14" stroke="#f8fafc" strokeWidth="2.2" />
          <polygon points="8,13 1,12 5,7" fill="#f8fafc" />
          <text x="12" y="-22" className="fill-slate-500 dark:fill-slate-400 text-[8px] font-mono font-bold">C</text>
          <text x="-26" y="-7" className="fill-slate-500 dark:fill-slate-400 text-[8px] font-mono font-bold">B</text>
          <text x="12" y="28" className="fill-slate-500 dark:fill-slate-400 text-[8px] font-mono font-bold">E</text>
        </g>
      );
    }

    case 'gate-and':
    case 'gate-or':
    case 'gate-not':
    case 'gate-nand':
    case 'gate-nor':
    case 'gate-xor': {
      const high = Boolean(simState?.logicHigh);
      const isNot = type === 'gate-not';
      const hasBubble = type === 'gate-not' || type === 'gate-nand' || type === 'gate-nor';
      const gateName = type.replace('gate-', '').toUpperCase();
      return (
        <g>
          {/* Input / Output pins */}
          {isNot ? (
            <line x1="-40" y1="0" x2="-22" y2="0" stroke="#94a3b8" strokeWidth="2.4" />
          ) : (
            <>
              <line x1="-44" y1="-12" x2="-24" y2="-12" stroke="#94a3b8" strokeWidth="2.4" />
              <line x1="-44" y1="12" x2="-24" y2="12" stroke="#94a3b8" strokeWidth="2.4" />
            </>
          )}
          <line x1={hasBubble ? 28 : 22} y1="0" x2={isNot ? 40 : 44} y2="0" stroke={high ? '#22c55e' : '#94a3b8'} strokeWidth="2.6" />

          {isNot && (
            <polygon
              points="-22,-18 -22,18 18,0"
              fill={high ? 'rgba(16,185,129,0.16)' : '#0f172a'}
              stroke={high ? '#34d399' : '#94a3b8'}
              strokeWidth="2.2"
            />
          )}
          {(type === 'gate-and' || type === 'gate-nand') && (
            <path
              d="M -24,-22 L 0,-22 A 22,22 0 0,1 0,22 L -24,22 Z"
              fill={high ? 'rgba(16,185,129,0.16)' : '#0f172a'}
              stroke={high ? '#34d399' : '#94a3b8'}
              strokeWidth="2.2"
            />
          )}
          {(type === 'gate-or' || type === 'gate-nor') && (
            <path
              d="M -26,-22 Q -12,0 -26,22 L -4,22 Q 16,22 22,0 Q 16,-22 -4,-22 Z"
              fill={high ? 'rgba(16,185,129,0.16)' : '#0f172a'}
              stroke={high ? '#34d399' : '#94a3b8'}
              strokeWidth="2.2"
            />
          )}
          {type === 'gate-xor' && (
            <>
              <path d="M -32,-22 Q -18,0 -32,22" fill="none" stroke={high ? '#34d399' : '#94a3b8'} strokeWidth="2.2" />
              <path
                d="M -24,-22 Q -10,0 -24,22 L -2,22 Q 16,22 22,0 Q 16,-22 -2,-22 Z"
                fill={high ? 'rgba(16,185,129,0.16)' : '#0f172a'}
                stroke={high ? '#34d399' : '#94a3b8'}
                strokeWidth="2.2"
              />
            </>
          )}
          {hasBubble && (
            <circle
              cx={isNot ? 23 : 27}
              cy="0"
              r="4.8"
              fill="#0f172a"
              stroke={high ? '#34d399' : '#94a3b8'}
              strokeWidth="2"
            />
          )}
          <text x={isNot ? -8 : -4} y="3.5" textAnchor="middle" className="fill-slate-100 text-[9.5px] font-bold font-mono">
            {gateName}
          </text>
        </g>
      );
    }

    case 'ic-7408':
    case 'ic-7432':
    case 'ic-7404':
    case 'ic-7400':
    case 'ic-7402':
    case 'ic-7486': {
      const icMeta: Record<string, { code: string; sub: string; accent: string }> = {
        'ic-7408': { code: '74HC08', sub: 'QUAD AND · 4 GATES', accent: '#38bdf8' },
        'ic-7432': { code: '74HC32', sub: 'QUAD OR · 4 GATES', accent: '#22c55e' },
        'ic-7400': { code: '74HC00', sub: 'QUAD NAND · 4 GATES', accent: '#a855f7' },
        'ic-7402': { code: '74HC02', sub: 'QUAD NOR · 4 GATES', accent: '#f59e0b' },
        'ic-7486': { code: '74HC86', sub: 'QUAD XOR · 4 GATES', accent: '#ec4899' },
        'ic-7404': { code: '74HC04', sub: 'HEX NOT · 6 GATES', accent: '#06b6d4' },
      };
      const info = icMeta[type];
      const pinXs = [-60, -40, -20, 0, 20, 40, 60];
      return (
        <g>
          {/* Metallic DIP-14 Legs (Top Row Pins 14..8, Bottom Row Pins 1..7) */}
          {pinXs.map((px, idx) => (
            <g key={px}>
              {/* Top leg */}
              <rect x={px - 3} y="-31" width="6" height="11" rx="1" fill="#cbd5e1" stroke="#475569" strokeWidth="0.8" />
              {/* Bottom leg */}
              <rect x={px - 3} y="20" width="6" height="11" rx="1" fill="#cbd5e1" stroke="#475569" strokeWidth="0.8" />
              {/* Subtle pin numbers on package edge */}
              <text x={px} y="-13" textAnchor="middle" fill={idx === 0 ? '#f87171' : '#94a3b8'} fontSize="6.5" fontFamily="monospace" fontWeight="700">
                {14 - idx}
              </text>
              <text x={px} y="17.5" textAnchor="middle" fill={idx === 6 ? '#38bdf8' : '#94a3b8'} fontSize="6.5" fontFamily="monospace" fontWeight="700">
                {idx + 1}
              </text>
            </g>
          ))}
          {/* Matte Epoxy Black DIP-14 IC Package */}
          <rect
            x="-72"
            y="-22"
            width="144"
            height="44"
            rx="4"
            fill="#111827"
            stroke={isActive ? info.accent : '#475569'}
            strokeWidth={isActive ? '1.8' : '1.4'}
          />
          {/* Top Chamfer Highlight */}
          <rect x="-69" y="-20" width="138" height="3.5" rx="1.5" fill="rgba(255,255,255,0.06)" />
          {/* Left Orientation Semi-Circle Notch (Pin 1 Marker) */}
          <path d="M -72,-6 A 6,6 0 0,1 -72,6 Z" fill="#020617" stroke="#334155" strokeWidth="1" />
          <circle cx="-63" cy="8" r="2.2" fill="#475569" />
          {/* Live Power / Activity Indicator LED Dot */}
          <circle
            cx="63"
            cy="-8"
            r="2.6"
            fill={isBurst ? '#ef4444' : isActive ? '#22c55e' : '#334155'}
          />
          {/* Laser-Etched IC Part Number & Gate Count */}
          <text x="0" y="-1" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontFamily="monospace" fontWeight="800" letterSpacing="0.8">
            {info.code}
          </text>
          <text x="0" y="9" textAnchor="middle" fill={info.accent} fontSize="6.2" fontFamily="monospace" fontWeight="700" letterSpacing="0.4">
            {info.sub}
          </text>
        </g>
      );
    }

    case 'multimeter': {
      const mode = props.multimeterMode ?? 'voltage';
      const modeLabel = mode === 'voltage' ? 'V' : mode === 'current' ? 'A' : 'Ω';
      const displayVal = simState?.readingText ?? (mode === 'voltage' ? '0.00 V' : mode === 'current' ? '0.0 mA' : '0 Ω');
      return (
        <g>
          {/* Probe leads */}
          <line x1="-20" y1="38" x2="-20" y2="48" stroke="#334155" strokeWidth="3" />
          <line x1="20" y1="38" x2="20" y2="48" stroke="#ef4444" strokeWidth="3" />
          {/* Classic Yellow Tinkercad Multimeter Shell */}
          <rect x="-40" y="-44" width="80" height="84" rx="10" fill="#eab308" stroke="#a16207" strokeWidth="1.8" />
          {/* LCD Screen */}
          <rect x="-32" y="-34" width="64" height="28" rx="4" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
          <text x="27" y="-15" textAnchor="end" className="fill-slate-950 text-[11px] font-bold font-mono">
            {displayVal}
          </text>
          {/* Mode Dial Indicator */}
          <circle cx="0" cy="12" r="12" fill="#1e293b" stroke="#0f172a" strokeWidth="1.4" />
          <text x="0" y="16" textAnchor="middle" className="fill-amber-300 text-[10px] font-bold font-mono">
            {modeLabel}
          </text>
          {/* Probe sockets */}
          <circle cx="-20" cy="30" r="4.5" fill="#0f172a" />
          <circle cx="20" cy="30" r="4.5" fill="#dc2626" />
        </g>
      );
    }

    case 'oscilloscope': {
      const ch1 = simState?.ch1Voltage ?? 0;
      const ch2 = simState?.ch2Voltage ?? 0;
      return (
        <g>
          {/* Probe jacks */}
          <line x1="-32" y1="32" x2="-32" y2="44" stroke="#475569" strokeWidth="3" />
          <line x1="0" y1="32" x2="0" y2="44" stroke="#f59e0b" strokeWidth="3" />
          <line x1="32" y1="32" x2="32" y2="44" stroke="#06b6d4" strokeWidth="3" />
          {/* Benchtop Chassis */}
          <rect x="-54" y="-38" width="108" height="72" rx="9" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.6" />
          {/* Phosphor CRT Screen */}
          <rect x="-46" y="-30" width="92" height="44" rx="4" fill="#020617" stroke="#1e293b" strokeWidth="1.2" />
          {/* Subtle graticule */}
          <line x1="-46" y1="-8" x2="46" y2="-8" stroke="#1e293b" strokeWidth="0.9" strokeDasharray="2 2" />
          <line x1="0" y1="-30" x2="0" y2="14" stroke="#1e293b" strokeWidth="0.9" strokeDasharray="2 2" />
          {/* CH1 & CH2 mini traces */}
          <path
            d="M -42,-8 Q -32,-24 -22,-8 T -2,-8 T 18,-8 T 38,-8"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="1.8"
            opacity={isActive ? 0.95 : 0.45}
          />
          <path
            d="M -42,-8 Q -32,4 -22,-8 T -2,-8 T 18,-8 T 38,-8"
            fill="none"
            stroke="#22d3ee"
            strokeWidth="1.6"
            opacity={isActive ? 0.9 : 0.4}
          />
          {/* Live CH1/CH2 Voltage labels */}
          <text x="-42" y="-20" className="fill-amber-300 text-[7.5px] font-mono font-bold">
            CH1 {ch1.toFixed(1)}V
          </text>
          <text x="42" y="-20" textAnchor="end" className="fill-cyan-300 text-[7.5px] font-mono font-bold">
            CH2 {ch2.toFixed(1)}V
          </text>
          {/* BNC labels */}
          <text x="-32" y="27" textAnchor="middle" className="fill-slate-400 text-[7.5px] font-mono font-bold">GND</text>
          <text x="0" y="27" textAnchor="middle" className="fill-amber-400 text-[7.5px] font-mono font-bold">CH1</text>
          <text x="32" y="27" textAnchor="middle" className="fill-cyan-400 text-[7.5px] font-mono font-bold">CH2</text>
        </g>
      );
    }

    case 'breadboard': {
      const cols = Array.from({ length: 15 }, (_, i) => -210 + i * 30);
      return (
        <g>
          {/* Molded Side Interlock Tabs (Real Breadboard Silhouette) */}
          <rect x="-266" y="-58" width="8" height="22" rx="2" fill="#e6e1d3" stroke="#94a3b8" strokeWidth="1.2" />
          <rect x="-266" y="36" width="8" height="22" rx="2" fill="#e6e1d3" stroke="#94a3b8" strokeWidth="1.2" />
          <rect x="258" y="-58" width="8" height="22" rx="2" fill="#e6e1d3" stroke="#94a3b8" strokeWidth="1.2" />
          <rect x="258" y="36" width="8" height="22" rx="2" fill="#e6e1d3" stroke="#94a3b8" strokeWidth="1.2" />

          {/* Warm-Ivory ABS Full-Size Breadboard Chassis */}
          <rect
            x="-260"
            y="-113"
            width="520"
            height="226"
            rx="10"
            fill="#f5f1e6"
            stroke="#94a3b8"
            strokeWidth="2"
          />
          {/* Subtle inner recessed tray */}
          <rect
            x="-252"
            y="-105"
            width="504"
            height="210"
            rx="6"
            fill="#faf8f2"
            stroke="#d6d0c0"
            strokeWidth="1.1"
          />

          {/* Top Power Bus Divider */}
          <line x1="-248" y1="-62" x2="248" y2="-62" stroke="#d8d2c3" strokeWidth="1.3" />
          {/* Top + Red Rail */}
          <line x1="-238" y1="-98" x2="238" y2="-98" stroke="#ef4444" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="-220" y1="-88" x2="220" y2="-88" stroke="#ef4444" strokeWidth="1.4" opacity="0.28" strokeDasharray="4 4" />
          <text x="-242" y="-85" textAnchor="middle" className="fill-red-600 text-[10px] font-mono font-bold">+</text>
          <text x="242" y="-85" textAnchor="middle" className="fill-red-600 text-[10px] font-mono font-bold">+</text>
          {/* Top − Blue Rail */}
          <line x1="-238" y1="-66" x2="238" y2="-66" stroke="#2563eb" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="-220" y1="-74" x2="220" y2="-74" stroke="#2563eb" strokeWidth="1.4" opacity="0.28" strokeDasharray="4 4" />
          <text x="-242" y="-71" textAnchor="middle" className="fill-blue-600 text-[10.5px] font-mono font-bold">−</text>
          <text x="242" y="-71" textAnchor="middle" className="fill-blue-600 text-[10.5px] font-mono font-bold">−</text>

          {/* Row Letters (Left & Right) */}
          {(['A', 'B', 'C'] as const).map((letter, idx) => (
            <React.Fragment key={letter}>
              <text x="-238" y={-43 + idx * 14} textAnchor="middle" className="fill-slate-500 text-[8.5px] font-mono font-bold">
                {letter}
              </text>
              <text x="238" y={-43 + idx * 14} textAnchor="middle" className="fill-slate-500 text-[8.5px] font-mono font-bold">
                {letter}
              </text>
            </React.Fragment>
          ))}
          {(['F', 'G', 'H'] as const).map((letter, idx) => (
            <React.Fragment key={letter}>
              <text x="-238" y={23 + idx * 14} textAnchor="middle" className="fill-slate-500 text-[8.5px] font-mono font-bold">
                {letter}
              </text>
              <text x="238" y={23 + idx * 14} textAnchor="middle" className="fill-slate-500 text-[8.5px] font-mono font-bold">
                {letter}
              </text>
            </React.Fragment>
          ))}

          {/* Sculpted Center DIP IC Ravine */}
          <rect x="-244" y="-8" width="488" height="18" rx="3.5" fill="#e2ddd0" stroke="#c8c2b3" strokeWidth="1.2" />
          <text x="0" y="4" textAnchor="middle" className="fill-slate-500 text-[7.5px] font-mono font-bold tracking-[0.2em]">
            SOLDERLESS BREADBOARD · CENTER DIP TRENCH
          </text>

          {/* 15 Vertical Column Internal Bus Guides & Column Numbers */}
          {cols.map((cx, i) => (
            <g key={cx}>
              <line x1={cx} y1="-46" x2={cx} y2="-18" stroke="#10b981" strokeWidth="2.8" opacity="0.28" strokeLinecap="round" />
              <line x1={cx} y1="20" x2={cx} y2="48" stroke="#10b981" strokeWidth="2.8" opacity="0.28" strokeLinecap="round" />
              <text x={cx} y="-53" textAnchor="middle" className="fill-slate-500 text-[7.5px] font-mono font-bold">
                {i + 1}
              </text>
              <text x={cx} y="59" textAnchor="middle" className="fill-slate-500 text-[7.5px] font-mono font-bold">
                {i + 1}
              </text>
            </g>
          ))}

          {/* Bottom Power Bus Divider */}
          <line x1="-248" y1="63" x2="248" y2="63" stroke="#d8d2c3" strokeWidth="1.3" />
          {/* Bottom + Red Rail */}
          <line x1="-238" y1="67" x2="238" y2="67" stroke="#ef4444" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="-220" y1="74" x2="220" y2="74" stroke="#ef4444" strokeWidth="1.4" opacity="0.28" strokeDasharray="4 4" />
          <text x="-242" y="77" textAnchor="middle" className="fill-red-600 text-[10px] font-mono font-bold">+</text>
          <text x="242" y="77" textAnchor="middle" className="fill-red-600 text-[10px] font-mono font-bold">+</text>
          {/* Bottom − Blue Rail */}
          <line x1="-238" y1="98" x2="238" y2="98" stroke="#2563eb" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="-220" y1="88" x2="220" y2="88" stroke="#2563eb" strokeWidth="1.4" opacity="0.28" strokeDasharray="4 4" />
          <text x="-242" y="91" textAnchor="middle" className="fill-blue-600 text-[10.5px] font-mono font-bold">−</text>
          <text x="242" y="91" textAnchor="middle" className="fill-blue-600 text-[10.5px] font-mono font-bold">−</text>
        </g>
      );
    }

    case 'junction': {
      return (
        <g>
          <rect x="-30" y="-10" width="60" height="20" rx="5" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.4" />
          <line x1="-24" y1="0" x2="24" y2="0" stroke="#10b981" strokeWidth="2.5" strokeDasharray="2 2" />
        </g>
      );
    }
  }
};

/**
 * Compact preview thumbnail for the right-hand Basic Components Sidebar
 */
export const ComponentCatalogThumb: React.FC<{ type: SandboxComponentType }> = ({ type }) => {
  const meta = CATALOG_MAP[type];
  const viewBox =
    type === 'breadboard'
      ? '-276 -125 552 250'
      : type.startsWith('ic-')
        ? '-86 -42 172 84'
        : '-56 -50 112 100';
  return (
    <svg viewBox={viewBox} className="w-full h-12" aria-hidden="true">
      <ComponentBodyGraphic
        type={type}
        props={meta.defaultProps}
        isActive={type === 'led' || type === 'bulb' || type.startsWith('ic-')}
        isBurst={false}
        intensity={0.55}
      />
    </svg>
  );
};
