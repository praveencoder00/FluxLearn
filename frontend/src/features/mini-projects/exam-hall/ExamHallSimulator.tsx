import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  DoorClosed,
  LogIn,
  LogOut,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { usePublishSimulationContext } from '../../ai-tutor/AiTutorContext';
import { ExamHallBreadboardSvg } from './ExamHallBreadboardSvg';

export type ExamHallFsmState = 'IDLE' | 'CHECK_ID' | 'ENTRY' | 'EXIT' | 'FULL' | 'ALERT';

interface EventLogItem {
  id: number;
  time: string;
  event: string;
  detail: string;
  tone: 'entry' | 'exit' | 'full' | 'alert' | 'reset';
}

const SEVEN_SEG_MAP: Record<number, [boolean, boolean, boolean, boolean, boolean, boolean, boolean]> = {
  //        a      b      c      d      e      f      g
  0: [true, true, true, true, true, true, false],
  1: [false, true, true, false, false, false, false],
  2: [true, true, false, true, true, false, true],
  3: [true, true, true, true, false, false, true],
  4: [false, true, true, false, false, true, true],
  5: [true, false, true, true, false, true, true],
  6: [true, false, true, true, true, true, true],
  7: [true, true, true, false, false, false, false],
  8: [true, true, true, true, true, true, true],
  9: [true, true, true, true, false, true, true],
};

const FSM_STATES: Array<{ state: ExamHallFsmState; code: string; desc: string }> = [
  { state: 'IDLE', code: '000', desc: 'Waiting for gate pulse' },
  { state: 'CHECK_ID', code: '001', desc: 'Validating 4-bit ID' },
  { state: 'ENTRY', code: '010', desc: 'Clocking 74192 UP' },
  { state: 'EXIT', code: '011', desc: 'Clocking 74192 DOWN' },
  { state: 'FULL', code: '100', desc: 'A = B · Entry blocked' },
  { state: 'ALERT', code: '101', desc: 'Invalid ID · Buzzer ON' },
];

function toBcdBits(digit: number): [number, number, number, number] {
  const clamped = Math.max(0, Math.min(9, Math.floor(digit)));
  return [
    (clamped >> 3) & 1,
    (clamped >> 2) & 1,
    (clamped >> 1) & 1,
    clamped & 1,
  ];
}

function nowTimeString(): string {
  const d = new Date();
  return d.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

/** Realistic single seven-segment LED digit */
const SevenSegmentDigit: React.FC<{ digit: number; color: string; glowColor: string }> = ({
  digit,
  color,
  glowColor,
}) => {
  const segs = SEVEN_SEG_MAP[digit] ?? SEVEN_SEG_MAP[0];
  const offFill = 'rgba(148,163,184,0.11)';

  return (
    <svg viewBox="0 0 54 88" className="w-10 h-16 sm:w-12 sm:h-[74px]" aria-hidden="true">
      {/* a (top) */}
      <polygon
        points="11,6 43,6 38,13 16,13"
        fill={segs[0] ? color : offFill}
        style={segs[0] ? { filter: `drop-shadow(0 0 5px ${glowColor})` } : undefined}
      />
      {/* b (top-right) */}
      <polygon
        points="45,8 49,13 47,40 42,43 38,38 40,14"
        fill={segs[1] ? color : offFill}
        style={segs[1] ? { filter: `drop-shadow(0 0 5px ${glowColor})` } : undefined}
      />
      {/* c (bottom-right) */}
      <polygon
        points="42,46 47,49 45,76 40,81 36,75 38,51"
        fill={segs[2] ? color : offFill}
        style={segs[2] ? { filter: `drop-shadow(0 0 5px ${glowColor})` } : undefined}
      />
      {/* d (bottom) */}
      <polygon
        points="14,76 38,76 42,83 9,83"
        fill={segs[3] ? color : offFill}
        style={segs[3] ? { filter: `drop-shadow(0 0 5px ${glowColor})` } : undefined}
      />
      {/* e (bottom-left) */}
      <polygon
        points="8,49 13,46 16,51 14,74 8,80 6,75"
        fill={segs[4] ? color : offFill}
        style={segs[4] ? { filter: `drop-shadow(0 0 5px ${glowColor})` } : undefined}
      />
      {/* f (top-left) */}
      <polygon
        points="11,13 15,8 19,14 17,38 12,43 8,40"
        fill={segs[5] ? color : offFill}
        style={segs[5] ? { filter: `drop-shadow(0 0 5px ${glowColor})` } : undefined}
      />
      {/* g (middle) */}
      <polygon
        points="14,44 19,40 37,40 41,44 36,48 18,48"
        fill={segs[6] ? color : offFill}
        style={segs[6] ? { filter: `drop-shadow(0 0 5px ${glowColor})` } : undefined}
      />
    </svg>
  );
};

const TwoDigitSevenSeg: React.FC<{
  value: number;
  label: string;
  color: string;
  glowColor: string;
  sublabel?: string;
}> = ({ value, label, color, glowColor, sublabel }) => {
  const clamped = Math.max(0, Math.min(99, value));
  const tens = Math.floor(clamped / 10);
  const units = clamped % 10;

  return (
    <div className="rounded-xl bg-[#040812] border border-slate-700/80 px-4 py-3 flex flex-col items-center gap-1.5 shadow-inner">
      <span className="text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-slate-400">
        {label}
      </span>
      <div className="flex items-center gap-1.5" aria-label={`${label}: ${clamped}`}>
        <SevenSegmentDigit digit={tens} color={color} glowColor={glowColor} />
        <SevenSegmentDigit digit={units} color={color} glowColor={glowColor} />
      </div>
      {sublabel && (
        <span className="text-[10px] font-mono text-slate-400">{sublabel}</span>
      )}
    </div>
  );
};

export const ExamHallSimulator: React.FC = () => {
  const [capacity, setCapacity] = useState<number>(30);
  const [occupied, setOccupied] = useState<number>(0);
  const [idBits, setIdBits] = useState<[boolean, boolean, boolean, boolean]>([
    false,
    false,
    false,
    true,
  ]); // Default 0001 = ID 1 (Valid)
  const [fsmState, setFsmState] = useState<ExamHallFsmState>('IDLE');
  const [activeWireFlow, setActiveWireFlow] = useState<
    'idle' | 'entry' | 'exit' | 'full' | 'alert' | 'reset'
  >('idle');
  const [alertActive, setAlertActive] = useState<boolean>(false);
  const [buzzerSoundOn, setBuzzerSoundOn] = useState<boolean>(true);
  const [capacityWarning, setCapacityWarning] = useState<string | null>(null);
  const [logs, setLogs] = useState<EventLogItem[]>([
    {
      id: 1,
      time: nowTimeString(),
      event: 'SYSTEM READY',
      detail: 'Hall initialized · Capacity 30 · Occupied 0',
      tone: 'reset',
    },
  ]);

  const timersRef = useRef<number[]>([]);
  const logSeqRef = useRef<number>(2);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const clearScheduled = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearScheduled();
      try {
        audioCtxRef.current?.close();
      } catch {
        // ignore audio context cleanup error
      }
    };
  }, [clearScheduled]);

  const getAudioContext = useCallback((): AudioContext | null => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      return ctx;
    } catch {
      return null;
    }
  }, []);

  /** Pleasant ascending dual-tone chime when a valid student entry is allowed */
  const playEntryGrantedTone = useCallback(() => {
    if (!buzzerSoundOn) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + 0.01;
      const notes = [
        { freq: 880, harmonic: 1760, start: 0.0, dur: 0.12 },     // A5
        { freq: 1318.5, harmonic: 2637, start: 0.10, dur: 0.24 }, // E6 (bright positive fifth)
      ];

      notes.forEach(({ freq, harmonic, start, dur }) => {
        const t0 = now + start;
        const tEnd = t0 + dur;

        const oscMain = ctx.createOscillator();
        oscMain.type = 'triangle';
        oscMain.frequency.setValueAtTime(freq, t0);

        const oscOver = ctx.createOscillator();
        oscOver.type = 'sine';
        oscOver.frequency.setValueAtTime(harmonic, t0);

        const gainMain = ctx.createGain();
        gainMain.gain.setValueAtTime(0.0001, t0);
        gainMain.gain.linearRampToValueAtTime(0.18, t0 + 0.012);
        gainMain.gain.exponentialRampToValueAtTime(0.0001, tEnd);

        const gainOver = ctx.createGain();
        gainOver.gain.setValueAtTime(0.0001, t0);
        gainOver.gain.linearRampToValueAtTime(0.05, t0 + 0.012);
        gainOver.gain.exponentialRampToValueAtTime(0.0001, tEnd);

        oscMain.connect(gainMain);
        oscOver.connect(gainOver);
        gainMain.connect(ctx.destination);
        gainOver.connect(ctx.destination);

        oscMain.start(t0);
        oscOver.start(t0);
        oscMain.stop(tEnd + 0.02);
        oscOver.stop(tEnd + 0.02);
      });
    } catch {
      // ignore audio error
    }
  }, [buzzerSoundOn, getAudioContext]);

  /** Unmistakable urgent HI-LO security breach alarm siren (unauthorized entry) */
  const playAlertTone = useCallback(() => {
    if (!buzzerSoundOn) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + 0.01;
      // Classic 6-step alternating HI-LO-HI-LO-HI-LO electronic security alarm klaxon
      const steps = [
        { freq: 1080, start: 0.00, dur: 0.18 },
        { freq: 740,  start: 0.19, dur: 0.18 },
        { freq: 1080, start: 0.38, dur: 0.18 },
        { freq: 740,  start: 0.57, dur: 0.18 },
        { freq: 1080, start: 0.76, dur: 0.18 },
        { freq: 740,  start: 0.95, dur: 0.28 },
      ];

      // Warm lowpass preserves full punch on laptop speakers without harsh aliasing
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(3600, now);
      lowpass.Q.setValueAtTime(1.1, now);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.24, now);
      lowpass.connect(master);
      master.connect(ctx.destination);

      steps.forEach(({ freq, start, dur }) => {
        const t0 = now + start;
        const tEnd = t0 + dur;

        // Bold square wave body (classic hardware alarm)
        const osc1 = ctx.createOscillator();
        osc1.type = 'square';
        osc1.frequency.setValueAtTime(freq, t0);

        // Detuned sawtooth octave upper harmonic for urgent siren bite
        const osc2 = ctx.createOscillator();
        osc2.type = 'sawtooth';
        osc2.frequency.setValueAtTime(freq * 2.006, t0);

        const g1 = ctx.createGain();
        g1.gain.setValueAtTime(0.0001, t0);
        g1.gain.linearRampToValueAtTime(0.75, t0 + 0.01);
        g1.gain.setValueAtTime(0.72, tEnd - 0.02);
        g1.gain.exponentialRampToValueAtTime(0.0001, tEnd);

        const g2 = ctx.createGain();
        g2.gain.setValueAtTime(0.0001, t0);
        g2.gain.linearRampToValueAtTime(0.32, t0 + 0.01);
        g2.gain.setValueAtTime(0.30, tEnd - 0.02);
        g2.gain.exponentialRampToValueAtTime(0.0001, tEnd);

        osc1.connect(g1);
        osc2.connect(g2);
        g1.connect(lowpass);
        g2.connect(lowpass);

        osc1.start(t0);
        osc2.start(t0);
        osc1.stop(tEnd + 0.015);
        osc2.stop(tEnd + 0.015);
      });
    } catch {
      // Audio playback blocked or unavailable
    }
  }, [buzzerSoundOn, getAudioContext]);

  /** Short low-pitched double-buzz when entry is blocked because the hall is FULL */
  const playFullBlockedTone = useCallback(() => {
    if (!buzzerSoundOn) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + 0.01;
      [0, 0.16].forEach((offset, idx) => {
        const t0 = now + offset;
        const tEnd = t0 + 0.12;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(idx === 0 ? 440 : 330, t0);
        env.gain.setValueAtTime(0.0001, t0);
        env.gain.linearRampToValueAtTime(0.09, t0 + 0.01);
        env.gain.exponentialRampToValueAtTime(0.0001, tEnd);
        osc.connect(env);
        env.connect(ctx.destination);
        osc.start(t0);
        osc.stop(tEnd + 0.01);
      });
    } catch {
      // ignore audio error
    }
  }, [buzzerSoundOn, getAudioContext]);

  const appendLog = useCallback(
    (event: string, detail: string, tone: EventLogItem['tone']) => {
      const entry: EventLogItem = {
        id: logSeqRef.current++,
        time: nowTimeString(),
        event,
        detail,
        tone,
      };
      setLogs((prev) => [entry, ...prev].slice(0, 12));
    },
    [],
  );

  // Derived Digital Logic Signals
  const studentId =
    (idBits[0] ? 8 : 0) + (idBits[1] ? 4 : 0) + (idBits[2] ? 2 : 0) + (idBits[3] ? 1 : 0);
  const idBinary = idBits.map((b) => (b ? '1' : '0')).join('');
  const isValidId = studentId >= 1 && studentId <= 10;
  const available = Math.max(0, capacity - occupied);
  const isFull = occupied >= capacity;

  const compAltB = occupied < capacity;
  const compAeqB = occupied === capacity;
  const compAgtB = occupied > capacity;

  const occTens = Math.floor(occupied / 10);
  const occUnits = occupied % 10;
  const tensBits = useMemo(() => toBcdBits(occTens), [occTens]);
  const unitsBits = useMemo(() => toBcdBits(occUnits), [occUnits]);

  // Publish live context for AI Tutor
  usePublishSimulationContext(
    useMemo(
      () => ({
        circuit_name: 'Examination Hall Management System',
        description:
          'Digital logic occupancy management system using 74192 BCD up/down counters, 7485 magnitude comparators, 7474 D flip-flop FSM controller, 7447 7-segment decoders, 4-bit ID validation (1–10), and unauthorized entry buzzer.',
        component_values: {
          hall_capacity: capacity,
          student_id_decimal: studentId,
          student_id_binary: idBinary,
          valid_id_range: '1 to 10 (0001 to 1010)',
        },
        simulation_state: {
          fsm_state: fsmState,
          id_valid: isValidId,
          hall_full: isFull,
          alert_buzzer_on: alertActive,
        },
        simulation_results: {
          occupied_seats: occupied,
          available_seats: available,
          comparator_A_lt_B: compAltB ? 1 : 0,
          comparator_A_eq_B: compAeqB ? 1 : 0,
          comparator_A_gt_B: compAgtB ? 1 : 0,
          counter_tens_bcd: tensBits.join(''),
          counter_units_bcd: unitsBits.join(''),
        },
        learning_level: 'intermediate',
      }),
      [
        capacity,
        studentId,
        idBinary,
        fsmState,
        isValidId,
        isFull,
        alertActive,
        occupied,
        available,
        compAltB,
        compAeqB,
        compAgtB,
        tensBits,
        unitsBits,
      ],
    ),
  );

  const handleCapacityChange = (rawNext: number) => {
    const clamped = Math.max(1, Math.min(99, Math.round(rawNext)));
    if (clamped < occupied) {
      setCapacityWarning(`Capacity cannot be set below current occupied count (${occupied}).`);
      setCapacity(occupied);
      return;
    }
    setCapacityWarning(null);
    setCapacity(clamped);
    if (occupied === clamped) {
      setFsmState('FULL');
      setActiveWireFlow('full');
    } else if (fsmState === 'FULL' && occupied < clamped) {
      setFsmState('IDLE');
      setActiveWireFlow('idle');
    }
  };

  const toggleIdBit = (idx: 0 | 1 | 2 | 3) => {
    setIdBits((prev) => {
      const next: [boolean, boolean, boolean, boolean] = [...prev];
      next[idx] = !next[idx];
      return next;
    });
  };

  const handleStudentEntry = () => {
    clearScheduled();
    setCapacityWarning(null);

    // Step 1: Enter CHECK_ID state briefly to visualize real FSM progression
    setFsmState('CHECK_ID');
    setAlertActive(false);

    // Invalid ID triggers ALERT regardless of capacity (count unchanged, buzzer + alert LED ON)
    if (!isValidId) {
      const t1 = window.setTimeout(() => {
        setFsmState('ALERT');
        setAlertActive(true);
        setActiveWireFlow('alert');
        playAlertTone();
        appendLog(
          'UNAUTHORIZED ENTRY',
          `ID ${idBinary} (#${studentId}) rejected · Valid IDs: 1–10 · Buzzer ON`,
          'alert',
        );
      }, 170);
      timersRef.current.push(t1);
      return;
    }

    // Valid ID but hall is already FULL -> block entry
    if (occupied >= capacity) {
      const t1 = window.setTimeout(() => {
        setFsmState('FULL');
        setActiveWireFlow('full');
        playFullBlockedTone();
        appendLog(
          'ENTRY BLOCKED (FULL)',
          `ID ${idBinary} (#${studentId}) blocked · Hall at capacity (${occupied}/${capacity})`,
          'full',
        );
      }, 170);
      timersRef.current.push(t1);
      return;
    }

    // Valid ID and hall not full -> ENTRY (count + 1) -> FULL or IDLE
    const nextOcc = occupied + 1;
    const t1 = window.setTimeout(() => {
      setFsmState('ENTRY');
      setActiveWireFlow('entry');
      setOccupied(nextOcc);
      playEntryGrantedTone();
      appendLog(
        nextOcc >= capacity ? 'ENTRY GRANTED · HALL FULL' : 'ENTRY GRANTED',
        `ID ${idBinary} (#${studentId}) entered · Occupied ${nextOcc}/${capacity}`,
        nextOcc >= capacity ? 'full' : 'entry',
      );
    }, 170);

    const t2 = window.setTimeout(() => {
      if (nextOcc >= capacity) {
        setFsmState('FULL');
        setActiveWireFlow('full');
      } else {
        setFsmState('IDLE');
        setActiveWireFlow('idle');
      }
    }, 820);

    timersRef.current.push(t1, t2);
  };

  const handleStudentExit = () => {
    clearScheduled();
    setCapacityWarning(null);
    setAlertActive(false);

    if (occupied <= 0) {
      setFsmState('IDLE');
      setActiveWireFlow('idle');
      appendLog('EXIT IGNORED', 'Hall is already empty (Occupied = 0, underflow blocked)', 'exit');
      return;
    }

    const nextOcc = occupied - 1;
    setFsmState('EXIT');
    setActiveWireFlow('exit');
    setOccupied(nextOcc);
    appendLog(
      'STUDENT EXIT',
      `Counter decremented · Occupied ${nextOcc}/${capacity} · Available ${capacity - nextOcc}`,
      'exit',
    );

    const t1 = window.setTimeout(() => {
      setFsmState('IDLE');
      setActiveWireFlow('idle');
    }, 760);
    timersRef.current.push(t1);
  };

  const handleReset = () => {
    clearScheduled();
    setCapacityWarning(null);
    setOccupied(0);
    setCapacity(30);
    setIdBits([false, false, false, true]);
    setFsmState('IDLE');
    setAlertActive(false);
    setActiveWireFlow('reset');
    appendLog('MASTER RESET', '74192 MR & 7474 CLR pulsed · Occupied = 0, Capacity = 30', 'reset');

    const t1 = window.setTimeout(() => {
      setActiveWireFlow('idle');
    }, 650);
    timersRef.current.push(t1);
  };

  // Wire highlight helpers for the pre-built animated signal flow SVG
  const entryWireHot = activeWireFlow === 'entry' || fsmState === 'CHECK_ID';
  const exitWireHot = activeWireFlow === 'exit';
  const idWireHot = fsmState === 'CHECK_ID' || activeWireFlow === 'entry' || activeWireFlow === 'alert';
  const counterBusHot = activeWireFlow === 'entry' || activeWireFlow === 'exit' || activeWireFlow === 'reset';
  const compFeedbackHot = isFull || activeWireFlow === 'full' || activeWireFlow === 'entry';
  const alertWireHot = alertActive || fsmState === 'ALERT';
  const fullWireHot = isFull || fsmState === 'FULL';

  return (
    <div className="space-y-12">
      {/* ===================================================================
       * SECTION 5: REAL BREADBOARD CIRCUIT SIMULATION
       * ================================================================= */}
      <section id="sec-breadboard" className="scroll-mt-24 space-y-5">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            05. Real Breadboard Circuit Simulation
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Hole-by-hole wired 5V TTL dual-breadboard build matching the IC schematic above — toggle the 4-bit DIP switches or press ENTRY, EXIT, and RESET right on the board to see live signals, LEDs, displays, and buzzer react.
          </p>
        </div>

        <ExamHallBreadboardSvg
          occupied={occupied}
          capacity={capacity}
          available={available}
          idBits={idBits}
          studentId={studentId}
          isValidId={isValidId}
          isFull={isFull}
          fsmState={fsmState}
          activeWireFlow={activeWireFlow}
          alertActive={alertActive}
          compAltB={compAltB}
          compAeqB={compAeqB}
          tensBits={tensBits}
          unitsBits={unitsBits}
          onToggleIdBit={toggleIdBit}
          onEntry={handleStudentEntry}
          onExit={handleStudentExit}
          onReset={handleReset}
        />
      </section>

      {/* ===================================================================
       * SECTION 6: INTERACTIVE SIMULATOR
       * ================================================================= */}
      <section id="sec-sim" className="scroll-mt-24 space-y-5">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            06. Interactive Simulator
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Control hall capacity (1–99), set the 4-bit Student ID (1–10 valid), and trigger Student Entry, Student Exit, or Reset — synchronized live with the breadboard above.
          </p>
        </div>

        <div className="space-y-6">
          {/* Top Instrument Panel: 7-Segment Displays + Physical Status Indicators + Controls */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* LEFT (7 cols): Live Hardware Display & Pre-built Animated Signal-Flow Circuit */}
        <div className="xl:col-span-7 space-y-4">
          {/* 7-Segment Readouts + LED / Buzzer Panel */}
          <div className="rounded-2xl bg-[#070D1A] border border-slate-700/70 p-4 sm:p-5 space-y-4 shadow-inner">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-cyan-400 font-bold">
                  Live Digital Console · Pre-Built Circuit
                </p>
                <p className="text-xs text-slate-400">
                  Real-time 74192 BCD counters, 7485 comparator, 7474 FSM &amp; 7447 display drivers
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBuzzerSoundOn((s) => !s)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-medium text-slate-300 hover:border-cyan-500/60 hover:text-white transition-colors cursor-pointer"
                title={buzzerSoundOn ? 'Mute alert buzzer audio' : 'Unmute alert buzzer audio'}
              >
                {buzzerSoundOn ? <Volume2 className="w-3.5 h-3.5 text-cyan-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-500" />}
                <span>{buzzerSoundOn ? 'Buzzer Audio On' : 'Muted'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch">
              <TwoDigitSevenSeg
                value={occupied}
                label="Occupied Seats"
                color={isFull ? '#fb7185' : '#38bdf8'}
                glowColor={isFull ? 'rgba(244,63,94,0.75)' : 'rgba(56,189,248,0.7)'}
                sublabel={`74192 BCD · Cap ${capacity}`}
              />

              <TwoDigitSevenSeg
                value={available}
                label="Available Seats"
                color={available === 0 ? '#f43f5e' : '#34d399'}
                glowColor={available === 0 ? 'rgba(244,63,94,0.7)' : 'rgba(52,211,153,0.7)'}
                sublabel={`Cap (${capacity}) − Occ (${occupied})`}
              />

              {/* Physical Status LEDs & Buzzer */}
              <div className="rounded-xl bg-[#040812] border border-slate-700/80 px-4 py-3 flex flex-col justify-between gap-2.5">
                <span className="text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-slate-400 text-center">
                  Indicators &amp; Buzzer
                </span>

                {/* FULL Red LED */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-3.5 h-3.5 rounded-full transition-all ${
                        isFull
                          ? 'bg-red-500 shadow-[0_0_14px_3px_rgba(239,68,68,0.85)]'
                          : 'bg-slate-800 border border-slate-600'
                      }`}
                    />
                    <span className={`text-xs font-mono font-bold ${isFull ? 'text-red-400' : 'text-slate-400'}`}>
                      HALL FULL
                    </span>
                  </div>
                  <span className={`text-[10px] font-mono font-bold ${isFull ? 'text-red-300' : 'text-slate-600'}`}>
                    {isFull ? 'BLOCKED' : 'OPEN'}
                  </span>
                </div>

                {/* UNAUTHORIZED Alert LED */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-3.5 h-3.5 rounded-full transition-all ${
                        alertActive
                          ? 'bg-amber-400 animate-pulse shadow-[0_0_14px_3px_rgba(251,191,36,0.9)]'
                          : 'bg-slate-800 border border-slate-600'
                      }`}
                    />
                    <span className={`text-xs font-mono font-bold ${alertActive ? 'text-amber-300' : 'text-slate-400'}`}>
                      ALERT LED
                    </span>
                  </div>
                  <span className={`text-[10px] font-mono font-bold ${alertActive ? 'text-amber-300' : 'text-slate-600'}`}>
                    {alertActive ? 'ON' : 'OFF'}
                  </span>
                </div>

                {/* Piezo Buzzer */}
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-3.5 h-3.5 rounded-full flex items-center justify-center transition-all ${
                        alertActive
                          ? 'bg-rose-500/30 ring-2 ring-rose-400 animate-ping'
                          : 'bg-slate-800 border border-slate-600'
                      }`}
                    />
                    <span className={`text-xs font-mono font-bold ${alertActive ? 'text-rose-300' : 'text-slate-400'}`}>
                      BUZZER
                    </span>
                  </div>
                  <span className={`text-[10px] font-mono font-bold ${alertActive ? 'text-rose-300' : 'text-slate-600'}`}>
                    {alertActive ? 'SOUNDING' : 'SILENT'}
                  </span>
                </div>
              </div>
            </div>

            {/* Live Pre-Built Circuit Signal Flow Diagram (SVG) */}
            <div className="rounded-xl bg-[#040812] border border-slate-800 p-3 overflow-x-auto">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-2 px-1">
                <span>LIVE SIGNAL FLOW TRACE</span>
                <span className="text-cyan-300">STATE: {fsmState}</span>
              </div>
              <svg
                viewBox="0 0 640 218"
                className="w-full min-w-[520px] h-auto"
                role="img"
                aria-label="Live signal flow across Examination Hall ICs"
              >
                {/* --- WIRES (Base + Highlighted Animated Overlay) --- */}
                {/* Entry -> FSM */}
                <path
                  d="M 118,40 L 154,40 L 154,84 L 190,84"
                  fill="none"
                  stroke={entryWireHot ? '#22c55e' : '#1e293b'}
                  strokeWidth={entryWireHot ? 3 : 2}
                  strokeDasharray={entryWireHot ? '6 4' : undefined}
                >
                  {entryWireHot && (
                    <animate attributeName="stroke-dashoffset" from="20" to="0" dur="0.55s" repeatCount="indefinite" />
                  )}
                </path>

                {/* Exit -> FSM */}
                <path
                  d="M 118,104 L 190,104"
                  fill="none"
                  stroke={exitWireHot ? '#f59e0b' : '#1e293b'}
                  strokeWidth={exitWireHot ? 3 : 2}
                  strokeDasharray={exitWireHot ? '6 4' : undefined}
                >
                  {exitWireHot && (
                    <animate attributeName="stroke-dashoffset" from="20" to="0" dur="0.55s" repeatCount="indefinite" />
                  )}
                </path>

                {/* ID Validator -> FSM */}
                <path
                  d="M 118,168 L 154,168 L 154,124 L 190,124"
                  fill="none"
                  stroke={idWireHot ? (isValidId ? '#38bdf8' : '#f43f5e') : '#1e293b'}
                  strokeWidth={idWireHot ? 3 : 2}
                  strokeDasharray={idWireHot ? '6 4' : undefined}
                >
                  {idWireHot && (
                    <animate attributeName="stroke-dashoffset" from="20" to="0" dur="0.55s" repeatCount="indefinite" />
                  )}
                </path>

                {/* FSM -> 74192 Counters */}
                <path
                  d="M 310,92 L 368,92"
                  fill="none"
                  stroke={counterBusHot ? '#38bdf8' : '#1e293b'}
                  strokeWidth={counterBusHot ? 3.2 : 2}
                  strokeDasharray={counterBusHot ? '6 4' : undefined}
                >
                  {counterBusHot && (
                    <animate attributeName="stroke-dashoffset" from="20" to="0" dur="0.5s" repeatCount="indefinite" />
                  )}
                </path>

                {/* 74192 -> 7447 Decoder/Display */}
                <path
                  d="M 488,78 L 526,78"
                  fill="none"
                  stroke={counterBusHot ? '#a855f7' : '#334155'}
                  strokeWidth={counterBusHot ? 3 : 2}
                />

                {/* 74192 -> 7485 Comparator */}
                <path
                  d="M 428,118 L 428,148"
                  fill="none"
                  stroke={compFeedbackHot || counterBusHot ? '#f59e0b' : '#334155'}
                  strokeWidth={compFeedbackHot || counterBusHot ? 2.8 : 2}
                />

                {/* 7485 Comparator Feedback -> FSM */}
                <path
                  d="M 368,176 L 268,176 L 268,136"
                  fill="none"
                  stroke={fullWireHot ? '#f43f5e' : compFeedbackHot ? '#f59e0b' : '#1e293b'}
                  strokeWidth={fullWireHot ? 3 : 2}
                  strokeDasharray={fullWireHot ? '6 4' : undefined}
                >
                  {fullWireHot && (
                    <animate attributeName="stroke-dashoffset" from="20" to="0" dur="0.6s" repeatCount="indefinite" />
                  )}
                </path>

                {/* FSM -> Full / Alert Output */}
                <path
                  d="M 236,136 L 236,200 L 574,200 L 574,176"
                  fill="none"
                  stroke={alertWireHot || fullWireHot ? '#f43f5e' : '#1e293b'}
                  strokeWidth={alertWireHot || fullWireHot ? 3 : 2}
                  strokeDasharray={alertWireHot || fullWireHot ? '6 4' : undefined}
                >
                  {alertWireHot && (
                    <animate attributeName="stroke-dashoffset" from="20" to="0" dur="0.45s" repeatCount="indefinite" />
                  )}
                </path>

                {/* --- HARDWARE NODES --- */}
                <g transform="translate(10, 18)">
                  <rect width="108" height="44" rx="8" fill={entryWireHot ? '#0e291e' : '#0f172a'} stroke={entryWireHot ? '#22c55e' : '#334155'} strokeWidth="1.6" />
                  <text x="54" y="20" textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="700">Entry Sensor</text>
                  <text x="54" y="34" textAnchor="middle" fill={entryWireHot ? '#4ade80' : '#64748b'} fontSize="8.5" fontFamily="monospace">
                    {entryWireHot ? 'PULSE HIGH' : 'IDLE (0)'}
                  </text>
                </g>

                <g transform="translate(10, 82)">
                  <rect width="108" height="44" rx="8" fill={exitWireHot ? '#291c0d' : '#0f172a'} stroke={exitWireHot ? '#f59e0b' : '#334155'} strokeWidth="1.6" />
                  <text x="54" y="20" textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="700">Exit Sensor</text>
                  <text x="54" y="34" textAnchor="middle" fill={exitWireHot ? '#fbbf24' : '#64748b'} fontSize="8.5" fontFamily="monospace">
                    {exitWireHot ? 'PULSE HIGH' : 'IDLE (0)'}
                  </text>
                </g>

                <g transform="translate(10, 146)">
                  <rect width="108" height="44" rx="8" fill={isValidId ? '#0d1e2e' : '#2b1019'} stroke={isValidId ? '#38bdf8' : '#f43f5e'} strokeWidth="1.6" />
                  <text x="54" y="20" textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="700">ID Check</text>
                  <text x="54" y="34" textAnchor="middle" fill={isValidId ? '#7dd3fc' : '#fda4af'} fontSize="8.5" fontFamily="monospace">
                    {idBinary} · {isValidId ? 'VALID' : 'INVALID'}
                  </text>
                </g>

                {/* FSM Controller Block */}
                <g transform="translate(190, 66)">
                  <rect width="120" height="70" rx="10" fill="#111d36" stroke="#60a5fa" strokeWidth="2" />
                  <text x="60" y="22" textAnchor="middle" fill="#93c5fd" fontSize="8.5" fontFamily="monospace" fontWeight="700">7474 FSM</text>
                  <text x="60" y="42" textAnchor="middle" fill="#ffffff" fontSize="12.5" fontFamily="monospace" fontWeight="800">{fsmState}</text>
                  <text x="60" y="58" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">
                    {activeWireFlow === 'entry' ? 'UP_CLK →' : activeWireFlow === 'exit' ? 'DN_CLK →' : 'READY'}
                  </text>
                </g>

                {/* 74192 Up/Down Counters */}
                <g transform="translate(368, 56)">
                  <rect width="120" height="62" rx="9" fill="#0d222f" stroke={counterBusHot ? '#22d3ee' : '#0891b2'} strokeWidth="1.8" />
                  <text x="60" y="21" textAnchor="middle" fill="#67e8f9" fontSize="8.5" fontFamily="monospace" fontWeight="700">2×74192 BCD</text>
                  <text x="60" y="40" textAnchor="middle" fill="#ffffff" fontSize="11.5" fontFamily="monospace" fontWeight="800">
                    {tensBits.join('')} {unitsBits.join('')}
                  </text>
                  <text x="60" y="54" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">
                    OCC = {String(occupied).padStart(2, '0')}
                  </text>
                </g>

                {/* 7485 Comparator */}
                <g transform="translate(368, 148)">
                  <rect width="120" height="46" rx="9" fill={isFull ? '#2b1019' : '#21180d'} stroke={isFull ? '#f43f5e' : '#f59e0b'} strokeWidth="1.8" />
                  <text x="60" y="19" textAnchor="middle" fill="#fcd34d" fontSize="8.5" fontFamily="monospace" fontWeight="700">2×7485 COMP</text>
                  <text x="60" y="36" textAnchor="middle" fill={isFull ? '#fda4af' : '#fde68a'} fontSize="10" fontFamily="monospace" fontWeight="800">
                    {compAeqB ? 'A = B (FULL)' : compAltB ? 'A < B (OK)' : 'A > B'}
                  </text>
                </g>

                {/* 7447 Decoder -> 7-Seg */}
                <g transform="translate(526, 52)">
                  <rect width="104" height="54" rx="9" fill="#1a112e" stroke="#a855f7" strokeWidth="1.6" />
                  <text x="52" y="21" textAnchor="middle" fill="#d8b4fe" fontSize="8.5" fontFamily="monospace" fontWeight="700">7447 → 7-SEG</text>
                  <text x="52" y="40" textAnchor="middle" fill="#ffffff" fontSize="11" fontFamily="monospace" fontWeight="800">
                    {String(occupied).padStart(2, '0')} / {String(available).padStart(2, '0')}
                  </text>
                </g>

                {/* Alert / Full Output */}
                <g transform="translate(526, 126)">
                  <rect width="104" height="50" rx="9" fill={alertWireHot || fullWireHot ? '#2e1019' : '#0f172a'} stroke={alertWireHot || fullWireHot ? '#f43f5e' : '#334155'} strokeWidth="1.6" />
                  <text x="52" y="21" textAnchor="middle" fill={alertWireHot || fullWireHot ? '#fda4af' : '#94a3b8'} fontSize="8.5" fontFamily="monospace" fontWeight="700">
                    ALERT / FULL
                  </text>
                  <text x="52" y="38" textAnchor="middle" fill={alertWireHot || fullWireHot ? '#fb7185' : '#64748b'} fontSize="9.5" fontFamily="monospace" fontWeight="800">
                    {alertWireHot ? 'BUZZER ON' : fullWireHot ? 'RED LED ON' : 'NORMAL'}
                  </text>
                </g>
              </svg>
            </div>
          </div>

          {/* Hardware Telemetry Strip: FSM State + Comparator Output + BCD Counter Bits */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* FSM States Panel */}
            <div className="rounded-2xl glass-panel p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  FSM State (7474 Register)
                </h4>
                <span className="font-mono text-xs font-bold text-cyan-700 dark:text-cyan-300">
                  {fsmState}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {FSM_STATES.map((item) => {
                  const active = fsmState === item.state;
                  const activeClass =
                    item.state === 'FULL' || item.state === 'ALERT'
                      ? 'bg-rose-500/20 border-rose-500/60 text-rose-700 dark:text-rose-200'
                      : item.state === 'ENTRY'
                        ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-700 dark:text-emerald-200'
                        : item.state === 'EXIT'
                          ? 'bg-amber-500/20 border-amber-500/60 text-amber-800 dark:text-amber-200'
                          : 'bg-cyan-500/20 border-cyan-500/60 text-cyan-800 dark:text-cyan-200';
                  return (
                    <div
                      key={item.state}
                      className={`rounded-lg border px-2 py-1.5 text-center transition-all ${
                        active
                          ? `${activeClass} font-bold shadow-sm`
                          : 'border-slate-300/60 dark:border-white/10 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <div className="font-mono text-[11px]">{item.state}</div>
                      <div className="font-mono text-[9px] opacity-75">{item.code}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Comparator & 74192 BCD Counter Bits */}
            <div className="rounded-2xl glass-panel p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  7485 Comparator &amp; 74192 BCD Bits
                </h4>
              </div>

              {/* 7485 Comparator Outputs */}
              <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                <div
                  className={`rounded-lg border py-1.5 ${
                    compAltB
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold'
                      : 'border-slate-300/50 dark:border-white/10 text-slate-400'
                  }`}
                >
                  A &lt; B : {compAltB ? '1' : '0'}
                </div>
                <div
                  className={`rounded-lg border py-1.5 ${
                    compAeqB
                      ? 'border-rose-500/60 bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold'
                      : 'border-slate-300/50 dark:border-white/10 text-slate-400'
                  }`}
                >
                  A = B : {compAeqB ? '1' : '0'}
                </div>
                <div
                  className={`rounded-lg border py-1.5 ${
                    compAgtB
                      ? 'border-amber-500/60 bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold'
                      : 'border-slate-300/50 dark:border-white/10 text-slate-400'
                  }`}
                >
                  A &gt; B : {compAgtB ? '1' : '0'}
                </div>
              </div>

              {/* BCD Counter Bits (Tens & Units) */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mb-1">
                    Tens BCD (Q3–Q0) = {occTens}
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {tensBits.map((bit, i) => (
                      <div
                        key={`t-${i}`}
                        className={`rounded-md py-1 text-center font-mono text-xs font-bold border ${
                          bit === 1
                            ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-700 dark:text-cyan-200'
                            : 'bg-slate-200/50 dark:bg-slate-900/60 border-slate-300/50 dark:border-white/10 text-slate-500'
                        }`}
                      >
                        {bit}
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mb-1">
                    Units BCD (Q3–Q0) = {occUnits}
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {unitsBits.map((bit, i) => (
                      <div
                        key={`u-${i}`}
                        className={`rounded-md py-1 text-center font-mono text-xs font-bold border ${
                          bit === 1
                            ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-700 dark:text-cyan-200'
                            : 'bg-slate-200/50 dark:bg-slate-900/60 border-slate-300/50 dark:border-white/10 text-slate-500'
                        }`}
                      >
                        {bit}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT (5 cols): User Controls + Short Event Log */}
        <div className="xl:col-span-5 flex flex-col gap-4">
          {/* Interactive Controls Box */}
          <div className="rounded-2xl glass-panel p-5 space-y-5">
            <div>
              <h3 className="text-base font-bold text-slate-950 dark:text-white">
                Hall &amp; Access Controls
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Configure capacity, toggle the 4-bit Student ID switches, and trigger gate sensors.
              </p>
            </div>

            {/* 1. Hall Capacity Selector (1 to 99, default 30, >= occupied) */}
            <div className="space-y-2 pb-4 border-b border-slate-300/50 dark:border-white/10">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="exam-hall-capacity"
                  className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                >
                  Hall Capacity (1–99)
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCapacityChange(capacity - 1)}
                    disabled={capacity <= Math.max(1, occupied)}
                    className="w-7 h-7 rounded-lg glass-subpanel text-sm font-bold text-slate-800 dark:text-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    aria-label="Decrease hall capacity"
                  >
                    −
                  </button>
                  <input
                    id="exam-hall-capacity"
                    type="number"
                    min={Math.max(1, occupied)}
                    max={99}
                    value={capacity}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) handleCapacityChange(val);
                    }}
                    className="w-16 text-center py-1 rounded-lg bg-white/80 dark:bg-slate-950/70 border border-slate-300 dark:border-white/15 font-mono text-sm font-bold text-slate-950 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => handleCapacityChange(capacity + 1)}
                    disabled={capacity >= 99}
                    className="w-7 h-7 rounded-lg glass-subpanel text-sm font-bold text-slate-800 dark:text-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    aria-label="Increase hall capacity"
                  >
                    +
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={1}
                max={99}
                value={capacity}
                onChange={(e) => handleCapacityChange(Number(e.target.value))}
                aria-label="Hall capacity slider"
                className="lab-slider w-full"
              />
              {capacityWarning ? (
                <p className="text-xs text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{capacityWarning}</span>
                </p>
              ) : (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Minimum allowed right now: <span className="font-mono font-semibold">{Math.max(1, occupied)}</span> (cannot go below occupied count).
                </p>
              )}
            </div>

            {/* 2. 4-Bit Student ID Toggle Switches (Valid: 1 to 10) */}
            <div className="space-y-3 pb-4 border-b border-slate-300/50 dark:border-white/10">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  4-Bit Student ID Switches
                </span>
                <span
                  className={`inline-flex items-center gap-1 font-mono text-xs font-bold ${
                    isValidId ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {isValidId ? <ShieldCheck className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                  <span>
                    {idBinary} = ID #{studentId} ({isValidId ? 'Valid 1–10' : 'Invalid'})
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2.5">
                {(['B3 (8)', 'B2 (4)', 'B1 (2)', 'B0 (1)'] as const).map((label, idx) => {
                  const on = idBits[idx];
                  return (
                    <button
                      key={label}
                      type="button"
                      role="switch"
                      aria-checked={on}
                      onClick={() => toggleIdBit(idx as 0 | 1 | 2 | 3)}
                      className={`rounded-xl border p-2.5 flex flex-col items-center gap-2 transition-all cursor-pointer ${
                        on
                          ? 'bg-cyan-500/15 border-cyan-500/55 shadow-[0_0_16px_-4px_rgba(34,211,238,0.4)]'
                          : 'bg-slate-100/70 dark:bg-slate-900/60 border-slate-300/70 dark:border-white/10 hover:border-slate-400'
                      }`}
                    >
                      <span className="text-[10px] font-mono font-semibold text-slate-500 dark:text-slate-400">
                        {label}
                      </span>
                      {/* Physical vertical rocker toggle visual */}
                      <div
                        className={`w-7 h-11 rounded-md p-1 flex flex-col transition-colors ${
                          on ? 'bg-cyan-600 justify-start' : 'bg-slate-400 dark:bg-slate-700 justify-end'
                        }`}
                      >
                        <div className="w-full h-4 rounded-sm bg-white shadow-sm" />
                      </div>
                      <span
                        className={`font-mono text-xs font-bold ${
                          on ? 'text-cyan-700 dark:text-cyan-200' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {on ? '1' : '0'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Authorized Student IDs: <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">0001–1010 (1 to 10)</span>. IDs <span className="font-mono">0000 (0)</span> and <span className="font-mono">1011–1111 (11–15)</span> trigger the unauthorized buzzer alert.
              </p>
            </div>

            {/* 3. Primary Action Buttons: Student Entry, Student Exit, Reset */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={handleStudentEntry}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isFull && isValidId
                    ? 'bg-rose-500/20 border border-rose-500/50 text-rose-700 dark:text-rose-200 hover:bg-rose-500/30'
                    : 'bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 shadow-[0_10px_24px_-8px_rgba(16,185,129,0.55)]'
                }`}
              >
                {isFull && isValidId ? <DoorClosed className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                <span>Student Entry</span>
              </button>

              <button
                type="button"
                onClick={handleStudentExit}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold border border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-200 hover:bg-amber-500/25 transition-all cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Student Exit</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold glass-subpanel text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/10 transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Short Event Log */}
          <div className="rounded-2xl glass-panel p-4 flex-1 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Event Log
              </h4>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                Latest {logs.length} events
              </span>
            </div>
            <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
              {logs.map((entry) => {
                const dotColor =
                  entry.tone === 'entry'
                    ? 'bg-emerald-500'
                    : entry.tone === 'exit'
                      ? 'bg-amber-500'
                      : entry.tone === 'full'
                        ? 'bg-rose-500'
                        : entry.tone === 'alert'
                          ? 'bg-red-500'
                          : 'bg-cyan-500';
                return (
                  <div
                    key={entry.id}
                    className="rounded-xl bg-slate-100/75 dark:bg-slate-900/65 border border-slate-300/45 dark:border-white/8 px-3 py-2 flex items-start gap-2.5"
                  >
                    <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${dotColor}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono font-bold text-slate-900 dark:text-slate-100">
                          {entry.event}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                          {entry.time}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300/90 leading-snug">
                        {entry.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        </div>
        </div>
      </section>
    </div>
  );
};
