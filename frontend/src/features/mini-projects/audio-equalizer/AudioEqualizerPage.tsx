import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  AudioLines,
  CheckCircle2,
  Cpu,
  Disc3,
  Pause,
  Play,
  Power,
  RotateCcw,
  ShieldAlert,
  Sliders,
  Upload,
  Volume2,
} from 'lucide-react';
import { getResistorColorCode } from '../../../utils/resistorColorCode';
import {
  usePublishCircuitBaseContext,
  usePublishSimulationContext,
} from '../../ai-tutor/AiTutorContext';
import {
  AudioEqualizerEngine,
  CD4067B_WIRING_SPEC,
  DEFAULT_EQ_PARAMS,
  EqCircuitParams,
  LADDER_SERIES_OHMS,
  computeEqCurveDb,
  computeLadderTap,
  solveEqualizerCircuit,
  to4BitBinary,
} from './audioEqEngine';
import {
  AudioEqBreadboardSvg,
  EqBandKey,
  EqSelectedPartId,
} from './AudioEqBreadboardSvg';

interface AudioEqualizerPageProps {
  onNavigate: (route: string) => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatOhms(ohms: number): string {
  if (ohms >= 1000) {
    const k = ohms / 1000;
    return `${Number.isInteger(k) ? k : k.toFixed(2).replace(/\.?0+$/, '')} kΩ`;
  }
  return `${Math.round(ohms)} Ω`;
}

function formatHz(hz: number): string {
  if (hz >= 1000) return `${(hz / 1000).toFixed(2)} kHz`;
  return `${Math.round(hz)} Hz`;
}

const EQ_PRESETS: Array<{
  id: string;
  label: string;
  bassDip: number;
  midDip: number;
  trebleDip: number;
}> = [
  { id: 'flat', label: 'Flat 1000 (0 dB)', bassDip: 8, midDip: 8, trebleDip: 8 },
  { id: 'bass', label: 'Bass Boost', bassDip: 14, midDip: 7, trebleDip: 8 },
  { id: 'vocal', label: 'Mid Presence', bassDip: 6, midDip: 13, trebleDip: 9 },
  { id: 'treble', label: 'Treble Air', bassDip: 7, midDip: 8, trebleDip: 14 },
  { id: 'vshape', label: 'V-Contour', bassDip: 13, midDip: 4, trebleDip: 13 },
];

const INSPECTOR_TABS: Array<{ id: EqSelectedPartId; label: string }> = [
  { id: 'bass-filter', label: 'Bass RC' },
  { id: 'mid-filter', label: 'Mid RC' },
  { id: 'treble-filter', label: 'Treble RC' },
  { id: 'qa-ladder', label: 'QA / Ladder' },
  { id: 'qsum-amp', label: 'Q_sum / LM386' },
  { id: 'power-rails', label: '9V / Vref' },
  { id: 'input-q1', label: 'Q1 / Bus' },
];

const ResistorColorStrip: React.FC<{ ohms: number }> = ({ ohms }) => {
  const code = getResistorColorCode(ohms);
  return (
    <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
      <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#e6c794] border border-[#8c6d43]/70 shrink-0">
        {code.bands.map((b, i) => (
          <span
            key={i}
            className="w-1.5 h-3 rounded-[1px]"
            style={{ backgroundColor: b.hex }}
            title={b.name}
          />
        ))}
      </div>
      <span className="truncate">{code.label}</span>
    </div>
  );
};

export const AudioEqualizerPage: React.FC<AudioEqualizerPageProps> = ({ onNavigate }) => {
  const [params, setParams] = useState<EqCircuitParams>({ ...DEFAULT_EQ_PARAMS });
  const [activeBand, setActiveBand] = useState<EqBandKey>('bass');
  const [selectedPart, setSelectedPart] = useState<EqSelectedPartId>('bass-filter');
  const [trackName, setTrackName] = useState<string>('Demo Groove (Built-in)');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(8);
  const [speakerExcursion, setSpeakerExcursion] = useState(0);
  const [bassPulse, setBassPulse] = useState(0);
  const [rmsDisplay, setRmsDisplay] = useState<{ inText: string; outText: string }>({
    inText: '0.0 mV (idle)',
    outText: '0.0 mV (idle)',
  });

  const solved = useMemo(() => solveEqualizerCircuit(params), [params]);

  const engineRef = useRef<AudioEqualizerEngine | null>(null);
  const paramsRef = useRef<EqCircuitParams>(params);
  paramsRef.current = params;
  const solvedRef = useRef(solved);
  solvedRef.current = solved;

  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const freqCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const engine = new AudioEqualizerEngine();
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.updateParams(params);
  }, [params]);

  usePublishCircuitBaseContext({
    circuit_name: '9V CMOS + 2N3904 + LM386 3-Band Analog Audio Equalizer',
    description:
      'Physically modeled 9V 3-band equalizer with 3 complete channels: Q1 emitter follower -> bus -> Bass/Mid/Treble RC filters -> QA -> 16-step E96 resistor ladder -> CD4067B 16:1 CMOS mux (A=10,B=11,C=14,D=13,INH=15,COM=1) driven by 4-bit DIP + 10k pull-downs + CD4008B 4-bit full adder (+1 Cin) -> QB -> 15k summing resistors -> Q_sum CE -> Q_out EF -> 10 uF -> 10k volume pot -> LM386 power amp (Av=20, 220 uF + 10 ohm/47 nF Zobel) -> 8 ohm speaker.',
    learning_level: 'intermediate',
  });

  usePublishSimulationContext({
    circuit_name: '9V CMOS + 2N3904 + LM386 3-Band Analog Audio Equalizer',
    component_values: {
      supply: `Vcc=${solved.dc.vcc.toFixed(2)}V, VA=${solved.dc.va.toFixed(2)}V, Vref=${solved.dc.vref.toFixed(2)}V`,
      bass_band: `DIP=${solved.bass.dipBinary}, Cin=${params.bassCarryIn ? 1 : 0}, Step=${solved.bass.stepBinary} (${solved.bass.ladderGainRelFlatDb.toFixed(2)} dB), fc=${formatHz(solved.bassFcHz)}`,
      mid_band: `DIP=${solved.mid.dipBinary}, Cin=${params.midCarryIn ? 1 : 0}, Step=${solved.mid.stepBinary} (${solved.mid.ladderGainRelFlatDb.toFixed(2)} dB), ${formatHz(solved.midHpFcHz)}-${formatHz(solved.midLpFcHz)}`,
      treble_band: `DIP=${solved.treble.dipBinary}, Cin=${params.trebleCarryIn ? 1 : 0}, Step=${solved.treble.stepBinary} (${solved.treble.ladderGainRelFlatDb.toFixed(2)} dB), fc=${formatHz(solved.trebleFcHz)}`,
      q_sum_lm386: `RC=${formatOhms(params.rSumCollectorOhm)}, RE=${formatOhms(params.rSumEmitterOhm)}, VC=${solved.dc.qSum.vc.toFixed(2)}V, VolPot=${Math.round(params.volumePotFraction * 100)}%, LM386 Av=20x`,
    },
    simulation_results: {
      mux_window_v: `${solved.vMuxMinV.toFixed(2)}V to ${solved.vMuxMaxV.toFixed(2)}V`,
      qsum_peak_v: Number(solved.vOutPeakLineV.toFixed(2)),
      lm386_vpp: Number(solved.vOutSpeakerVpp.toFixed(2)),
      lm386_soft_clipping: solved.isLm386SoftClipping,
      qsum_clipping: solved.isQsumClipping,
      speaker_rms_mv: Number(solved.vOutSpeakerRmsMv.toFixed(1)),
      speaker_power_mw: Number(solved.pSpeakerMw.toFixed(1)),
    },
  });

  const handleTogglePlay = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    setAudioError(null);
    if (isPlaying) {
      engine.pause();
      setIsPlaying(false);
      setSpeakerExcursion(0);
      setBassPulse(0);
      setRmsDisplay({ inText: '0.0 mV (idle)', outText: '0.0 mV (idle)' });
    } else {
      try {
        if (!engine.hasBuffer()) {
          const info = engine.loadDemoTrack();
          setDuration(info.duration);
          setTrackName('Demo Groove (Built-in)');
        }
        await engine.play();
        setIsPlaying(true);
      } catch (err) {
        setAudioError(err instanceof Error ? err.message : 'Unable to start audio playback.');
      }
    }
  }, [isPlaying]);

  const handleLoadDemo = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    setAudioError(null);
    const info = engine.loadDemoTrack();
    setTrackName('Demo Groove (Built-in)');
    setDuration(info.duration);
    setCurrentTime(0);
    try {
      await engine.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  }, []);

  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !engineRef.current) return;
    setIsLoadingFile(true);
    setAudioError(null);
    try {
      const info = await engineRef.current.loadAudioFile(file);
      setTrackName(file.name);
      setDuration(info.duration);
      setCurrentTime(0);
      await engineRef.current.play();
      setIsPlaying(true);
    } catch {
      setAudioError('Could not decode that audio file. Please try an MP3, WAV, OGG, or M4A file.');
      setIsPlaying(false);
    } finally {
      setIsLoadingFile(false);
      e.target.value = '';
    }
  }, []);

  const handleSeek = useCallback((nextSec: number) => {
    setCurrentTime(nextSec);
    void engineRef.current?.seek(nextSec);
  }, []);

  const handleResetCircuit = useCallback(() => {
    setParams({ ...DEFAULT_EQ_PARAMS });
  }, []);

  // 60fps Canvas Loop:
  // - CH1 & CH2 waveforms are COMPLETELY FLAT (0.00 V) when no audio is playing!
  // - Bode EQ Magnitude Curve is always computed directly from the complex impedance circuit model.
  useEffect(() => {
    let rafId = 0;
    let tick = 0;

    const renderFrame = () => {
      tick += 1;
      const engine = engineRef.current;
      const p = paramsRef.current;
      const s = solvedRef.current;
      const frame = engine?.getVisualFrame();
      const livePlaying = Boolean(frame && frame.isPlaying);

      if (frame && tick % 3 === 0) {
        setCurrentTime(frame.currentTime);
        if (frame.duration > 0) setDuration(frame.duration);

        if (livePlaying) {
          const exc = s.dc.powered ? Math.min(1, frame.rmsOutput * 3.1) : 0;
          setSpeakerExcursion(exc);
          setBassPulse(s.dc.powered ? frame.bassEnergy : 0);
          const inMv = frame.rmsInput * p.inputAmplitudeVrms * 1000 * 2.2;
          const outMv = s.dc.powered ? frame.rmsOutput * p.inputAmplitudeVrms * 1000 * 2.2 : 0;
          setRmsDisplay({
            inText: `${inMv.toFixed(1)} mVrms`,
            outText: s.dc.powered ? `${outMv.toFixed(1)} mVrms` : '0.0 mV (OFF)',
          });
        } else {
          setSpeakerExcursion(0);
          setBassPulse(0);
          setRmsDisplay({ inText: '0.0 mV (idle)', outText: '0.0 mV (idle)' });
        }
      }

      // ---- CANVAS 1: CH1 INPUT vs CH2 EQUALIZED OUTPUT (STRICTLY FLAT WHEN IDLE!) ----
      const waveCanvas = waveCanvasRef.current;
      if (waveCanvas) {
        const ctx = waveCanvas.getContext('2d');
        if (ctx) {
          const w = waveCanvas.width;
          const h = waveCanvas.height;
          ctx.clearRect(0, 0, w, h);
          ctx.fillStyle = '#050b16';
          ctx.fillRect(0, 0, w, h);

          // Graticule grid
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.11)';
          ctx.lineWidth = 1;
          for (let gx = 1; gx < 10; gx++) {
            const x = (w / 10) * gx;
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
            ctx.stroke();
          }
          for (let gy = 1; gy < 6; gy++) {
            const y = (h / 6) * gy;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
          }

          const midY = h / 2;
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(0, midY);
          ctx.lineTo(w, midY);
          ctx.stroke();
          ctx.setLineDash([]);

          const inZero = h * 0.27;
          const outZero = h * 0.77;
          const ampScale = h * 0.2;

          // Zero baselines
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
          ctx.beginPath();
          ctx.moveTo(0, inZero);
          ctx.lineTo(w, inZero);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(52, 211, 153, 0.22)';
          ctx.beginPath();
          ctx.moveTo(0, outZero);
          ctx.lineTo(w, outZero);
          ctx.stroke();

          // CH1 Input Trace
          ctx.beginPath();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          if (livePlaying && frame) {
            const n = frame.inputWave.length;
            for (let i = 0; i < n; i++) {
              const x = (i / (n - 1)) * w;
              const y = inZero - Math.max(-1, Math.min(1, frame.inputWave[i])) * ampScale;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
          } else {
            // Flat 0 V line when no audio is playing
            ctx.moveTo(0, inZero);
            ctx.lineTo(w, inZero);
          }
          ctx.stroke();

          // CH2 Equalized Output Trace (LM386 soft-clipping at ~7 Vpp / Q_sum clipping)
          ctx.beginPath();
          ctx.strokeStyle = !s.dc.powered
            ? '#64748b'
            : s.isQsumClipping
              ? '#f43f5e'
              : s.isLm386SoftClipping
                ? '#fbbf24'
                : '#34d399';
          ctx.lineWidth = 2.2;
          if (livePlaying && frame && s.dc.powered) {
            const n = frame.outputWave.length;
            const driveRatio = s.dc.lm386.maxVpp > 0 ? s.vLm386UnclippedVpp / s.dc.lm386.maxVpp : 1;
            for (let i = 0; i < n; i++) {
              const x = (i / (n - 1)) * w;
              let v = frame.outputWave[i];
              if (s.isLm386SoftClipping) {
                const k = Math.min(4.5, Math.max(1.3, driveRatio * 1.4));
                v = Math.tanh(v * k) * 0.92;
              } else if (s.isQsumClipping) {
                v = Math.max(-0.88, Math.min(0.88, v * 1.3));
              } else {
                v = Math.max(-1, Math.min(1, v));
              }
              const y = outZero - v * ampScale;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
          } else {
            // Flat 0 V line when idle or unpowered
            ctx.moveTo(0, outZero);
            ctx.lineTo(w, outZero);
          }
          ctx.stroke();

          ctx.font = 'bold 11px ui-monospace, SFMono-Regular, monospace';
          ctx.fillStyle = '#7dd3fc';
          ctx.fillText(
            livePlaying ? 'CH1 · AUDIO INPUT (PRE-EQ)' : 'CH1 · AUDIO INPUT (0.00 V — PRESS PLAY)',
            12,
            18,
          );
          ctx.fillStyle = !s.dc.powered
            ? '#94a3b8'
            : s.isQsumClipping
              ? '#fda4af'
              : s.isLm386SoftClipping
                ? '#fde68a'
                : '#6ee7b7';
          ctx.fillText(
            !s.dc.powered
              ? 'CH2 · LM386 8 Ω OUTPUT (0.00 V — SUPPLY OFF)'
              : !livePlaying
                ? 'CH2 · LM386 8 Ω OUTPUT (0.00 V — NO AUDIO PLAYING)'
                : s.isQsumClipping
                  ? 'CH2 · OUTPUT (Q_sum CLIPPING!)'
                  : s.isLm386SoftClipping
                    ? `CH2 · LM386 OUTPUT (SOFT-CLIPPING ~${s.dc.lm386.maxVpp.toFixed(1)} Vpp · ${s.pSpeakerMw.toFixed(0)} mW)`
                    : `CH2 · LM386 8 Ω OUTPUT (${s.vOutSpeakerVpp.toFixed(2)} Vpp · ${s.pSpeakerMw.toFixed(1)} mW)`,
            12,
            midY + 18,
          );
        }
      }

      // ---- CANVAS 2: EXACT COMPUTED BODE FREQUENCY RESPONSE (20 Hz - 20 kHz) + LIVE FFT ----
      const freqCanvas = freqCanvasRef.current;
      if (freqCanvas) {
        const ctx = freqCanvas.getContext('2d');
        if (ctx) {
          const w = freqCanvas.width;
          const h = freqCanvas.height;
          ctx.clearRect(0, 0, w, h);
          ctx.fillStyle = '#050b16';
          ctx.fillRect(0, 0, w, h);

          const padL = 40;
          const padR = 14;
          const padT = 24;
          const padB = 26;
          const plotW = w - padL - padR;
          const plotH = h - padT - padB;

          const minLog = Math.log10(20);
          const maxLog = Math.log10(20000);
          const freqToX = (f: number) =>
            padL + ((Math.log10(Math.max(20, Math.min(20000, f))) - minLog) / (maxLog - minLog)) * plotW;
          const dbToY = (db: number) => padT + ((18 - Math.max(-18, Math.min(18, db))) / 36) * plotH;

          // dB grid lines (-12, -6, 0, +6, +12 dB)
          ctx.font = '10px ui-monospace, SFMono-Regular, monospace';
          [-12, -6, 0, 6, 12].forEach((db) => {
            const y = dbToY(db);
            ctx.strokeStyle = db === 0 ? 'rgba(148, 163, 184, 0.38)' : 'rgba(148, 163, 184, 0.12)';
            ctx.lineWidth = db === 0 ? 1.2 : 1;
            ctx.beginPath();
            ctx.moveTo(padL, y);
            ctx.lineTo(w - padR, y);
            ctx.stroke();
            ctx.fillStyle = '#94a3b8';
            ctx.fillText(`${db > 0 ? `+${db}` : db}`, 4, y + 3.5);
          });

          // Log frequency ticks
          [30, 100, 250, 500, 1000, 2500, 5000, 10000].forEach((f) => {
            const x = freqToX(f);
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
            ctx.beginPath();
            ctx.moveTo(x, padT);
            ctx.lineTo(x, h - padB);
            ctx.stroke();
            ctx.fillStyle = '#64748b';
            ctx.fillText(f >= 1000 ? `${f / 1000}k` : `${f}`, x - 9, h - 8);
          });

          // Live FFT bars ONLY when audio is playing and powered
          if (livePlaying && frame && s.dc.powered) {
            const bins = frame.outputSpectrum;
            const nyquist = 24000;
            for (let i = 1; i < bins.length; i++) {
              const f = (i / bins.length) * nyquist;
              if (f < 22 || f > 19500) continue;
              const x = freqToX(f);
              const barH = (bins[i] / 255) * plotH * 0.85;
              ctx.fillStyle =
                f < s.bassFcHz * 1.4
                  ? 'rgba(56, 189, 248, 0.34)'
                  : f < s.trebleFcHz * 0.8
                    ? 'rgba(52, 211, 153, 0.32)'
                    : 'rgba(251, 191, 36, 0.34)';
              ctx.fillRect(x - 2.5, h - padB - barH, 5, barH);
            }
          }

          // Computed Filter Cutoff Vertical Markers (257 Hz, 3.93 kHz, 4.08 kHz)
          const cutoffs = [
            { f: s.bassFcHz, color: '#38bdf8', label: `B ${Math.round(s.bassFcHz)}Hz` },
            { f: s.midLpFcHz, color: '#34d399', label: `M ${(s.midLpFcHz / 1000).toFixed(1)}k` },
            { f: s.trebleFcHz, color: '#fbbf24', label: `T ${(s.trebleFcHz / 1000).toFixed(2)}k` },
          ];
          cutoffs.forEach((mk, idx) => {
            const x = freqToX(mk.f);
            ctx.strokeStyle = mk.color;
            ctx.lineWidth = 1.1;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(x, padT);
            ctx.lineTo(x, h - padB);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = mk.color;
            const yText = idx === 1 ? padT - 12 : padT - 4;
            ctx.fillText(mk.label, Math.min(w - 58, Math.max(padL + 2, x - 20)), yText);
          });

          // Exact Complex-Impedance Transfer Curve H_line(f) relative to flat 1 kHz
          ctx.beginPath();
          const steps = 110;
          for (let i = 0; i <= steps; i++) {
            const frac = i / steps;
            const f = Math.pow(10, minLog + frac * (maxLog - minLog));
            const db = computeEqCurveDb(p, s, f);
            const x = padL + frac * plotW;
            const y = dbToY(db);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = s.dc.powered ? '#f59e0b' : '#64748b';
          ctx.lineWidth = 2.5;
          ctx.stroke();

          ctx.lineTo(w - padR, dbToY(0));
          ctx.lineTo(padL, dbToY(0));
          ctx.closePath();
          ctx.fillStyle = s.dc.powered ? 'rgba(245, 158, 11, 0.13)' : 'rgba(100, 116, 139, 0.08)';
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const toggleDipBit = (band: EqBandKey, bitIdxFromMsb: number) => {
    const mask = 1 << (3 - bitIdxFromMsb);
    setParams((prev) => ({
      ...prev,
      bassDip: band === 'bass' ? prev.bassDip ^ mask : prev.bassDip,
      midDip: band === 'mid' ? prev.midDip ^ mask : prev.midDip,
      trebleDip: band === 'treble' ? prev.trebleDip ^ mask : prev.trebleDip,
    }));
  };

  const toggleCarryIn = (band: EqBandKey) => {
    setParams((prev) => ({
      ...prev,
      bassCarryIn: band === 'bass' ? !prev.bassCarryIn : prev.bassCarryIn,
      midCarryIn: band === 'mid' ? !prev.midCarryIn : prev.midCarryIn,
      trebleCarryIn: band === 'treble' ? !prev.trebleCarryIn : prev.trebleCarryIn,
    }));
  };

  const ladderTableRows = useMemo(() => {
    const flatTap = computeLadderTap(8, params.rLadderBottomOhm);
    return Array.from({ length: 16 }, (_, idx) => {
      const step = 15 - idx; // I15 down to I0
      const tap = computeLadderTap(step, params.rLadderBottomOhm);
      const relDb = 20 * Math.log10(tap.ratio / flatTap.ratio);
      const resBelowLabel =
        step > 0 ? formatOhms(LADDER_SERIES_OHMS[15 - step]) : `${formatOhms(params.rLadderBottomOhm)} → Vref`;
      return {
        step,
        binary: to4BitBinary(step),
        node: `I${step} (Pin ${CD4067B_WIRING_SPEC.channelPins[step]})`,
        rSegment: step === 15 ? 'Top (QA 10 µF)' : formatOhms(LADDER_SERIES_OHMS[14 - step]),
        rNext: resBelowLabel,
        ratio: tap.ratio,
        relDb,
        targetDb: 1.5 * (step - 8),
      };
    });
  }, [params.rLadderBottomOhm]);

  return (
    <div className="max-w-[1460px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 space-y-6">
      {/* ===================================================================
       * HEADER & AUDIO TRANSPORT BAR
       * ================================================================= */}
      <section className="rounded-3xl glass-panel p-5 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={() => onNavigate('/mini-projects')}
                className="inline-flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Mini Projects</span>
              </button>
              <span aria-hidden="true">/</span>
              <span className="font-mono text-cyan-700 dark:text-cyan-300 font-semibold">
                9 V CMOS (CD4008B · CD4067B) + 2N3904 Analog Equalizer
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-[-0.03em] text-slate-950 dark:text-white [text-wrap:balance]">
              3-Band Analog Audio Equalizer Simulator
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300/90 leading-relaxed">
              Three complete wired channels (Bass, Mid, Treble) solved directly from exact 9 V component values: 2N3904 followers, passive RC filters (257 Hz / 257 Hz–3.9 kHz / 4.08 kHz), discrete 16-resistor E96 ladders, CD4008B adders, CD4067B 16:1 multiplexers, Q_sum/Q_out summing stage, 10 kΩ volume potentiometer, and LM386 power amplifier (220 µF + 10 Ω/47 nF Zobel → 8 Ω speaker).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoadingFile}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-400 hover:to-sky-400 text-slate-950 text-xs sm:text-sm font-bold shadow-[0_10px_24px_-8px_rgba(34,211,238,0.5)] transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              <span>{isLoadingFile ? 'Decoding…' : 'Upload Audio'}</span>
            </button>

            <button
              type="button"
              onClick={handleLoadDemo}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl glass-subpanel text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-emerald-400/50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Disc3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Demo Track</span>
            </button>

            <button
              type="button"
              onClick={handleResetCircuit}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl glass-subpanel text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-amber-400/50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Nominal</span>
            </button>
          </div>
        </div>

        {/* Audio Transport + Quick Presets */}
        <div className="rounded-2xl border border-slate-300/60 dark:border-white/10 bg-slate-950/92 text-white p-3.5 sm:px-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3.5 flex-1 min-w-0">
            <button
              type="button"
              onClick={handleTogglePlay}
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                isPlaying
                  ? 'bg-emerald-500 text-slate-950 shadow-[0_0_24px_-4px_rgba(16,185,129,0.7)]'
                  : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_20px_-4px_rgba(34,211,238,0.6)]'
              }`}
              aria-label={isPlaying ? 'Pause audio' : 'Play equalized audio'}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 translate-x-0.5" />}
            </button>

            <div className="flex-1 min-w-[190px] space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-semibold text-cyan-300 truncate flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{trackName}</span>
                </span>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(0.1, duration)}
                step={0.05}
                value={Math.min(currentTime, duration)}
                onChange={(e) => handleSeek(Number(e.target.value))}
                aria-label="Audio playback scrubber"
                className="w-full h-1.5 accent-cyan-400 cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={() => setParams((prev) => ({ ...prev, powerOn: !prev.powerOn }))}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                params.powerOn
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                  : 'bg-slate-800 border-slate-600 text-slate-400'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>{params.powerOn ? `${solved.dc.vcc.toFixed(1)}V ON` : 'POWER OFF'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {EQ_PRESETS.map((preset) => {
              const active =
                params.bassDip === preset.bassDip &&
                params.midDip === preset.midDip &&
                params.trebleDip === preset.trebleDip &&
                !params.bassCarryIn &&
                !params.midCarryIn &&
                !params.trebleCarryIn;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    setParams((prev) => ({
                      ...prev,
                      bassDip: preset.bassDip,
                      midDip: preset.midDip,
                      trebleDip: preset.trebleDip,
                      bassCarryIn: false,
                      midCarryIn: false,
                      trebleCarryIn: false,
                    }))
                  }
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-white/5 hover:bg-white/12 text-slate-300 border border-white/10'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Computed DC Bias & Operating Point Strip (Clean unboxed tabular telemetry) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 pt-1 text-xs font-mono tabular-nums border-t border-slate-300/45 dark:border-white/10">
          <div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Supply Vcc</div>
            <div className="font-bold text-slate-900 dark:text-white">{solved.dc.vcc.toFixed(2)} V</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Analog VA (22Ω)</div>
            <div className="font-bold text-orange-600 dark:text-orange-300">{solved.dc.va.toFixed(2)} V</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Vref (4.7k/4.7k)</div>
            <div className="font-bold text-violet-700 dark:text-violet-300">{solved.dc.vref.toFixed(2)} V</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Total Analog I</div>
            <div className="font-bold text-slate-900 dark:text-white">{solved.dc.totalAnalogCurrentMa.toFixed(2)} mA</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Q_sum VC / Av</div>
            <div className="font-bold text-emerald-700 dark:text-emerald-300">
              {solved.dc.qSum.vc.toFixed(2)} V · {solved.dc.qSum.avApprox.toFixed(1)}×
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">CD4067B Ron</div>
            <div className="font-bold text-cyan-700 dark:text-cyan-300">
              {solved.dc.powered ? `${Math.round(solved.dc.cd4067RonOhm)} Ω` : 'OFF'}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Mux Swing (V)</div>
            <div className="font-bold text-slate-900 dark:text-white">
              {solved.vMuxMinV.toFixed(2)}–{solved.vMuxMaxV.toFixed(2)} V
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">LM386 8 Ω Spk</div>
            <div
              className={`font-bold ${
                solved.isLm386SoftClipping
                  ? 'text-rose-600 dark:text-rose-300'
                  : 'text-amber-700 dark:text-amber-300'
              }`}
            >
              {solved.vOutSpeakerVpp.toFixed(2)} Vpp · {solved.pSpeakerMw.toFixed(1)} mW
              {solved.isLm386SoftClipping ? ' (CLIP)' : ''}
            </div>
          </div>
        </div>

        {audioError && (
          <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{audioError}</p>
        )}
      </section>

      {/* ===================================================================
       * LIVE SCOPE (FLAT WHEN IDLE!) & COMPUTED BODE FREQUENCY RESPONSE
       * ================================================================= */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl glass-panel p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <AudioLines className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>Input Audio vs. Equalized Output Waveform</span>
            </div>
            <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
              <span className="text-cyan-700 dark:text-cyan-300">IN: {rmsDisplay.inText}</span>
              <span className="text-emerald-700 dark:text-emerald-300">OUT: {rmsDisplay.outText}</span>
            </div>
          </div>
          <div className="rounded-xl overflow-hidden border border-slate-300/60 dark:border-white/10">
            <canvas ref={waveCanvasRef} width={640} height={196} className="w-full h-[185px] block" />
          </div>
        </div>

        <div className="rounded-2xl glass-panel p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <Activity className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Computed Transfer Response H(f) &amp; Live Spectrum</span>
            </div>
            <div className="flex items-center gap-2.5 font-mono text-[11px] tabular-nums">
              <span className="text-sky-600 dark:text-sky-300">100Hz: {solved.bass100HzRelDb >= 0 ? '+' : ''}{solved.bass100HzRelDb.toFixed(1)}dB</span>
              <span className="text-emerald-600 dark:text-emerald-300">1k: {solved.mid1kHzRelDb >= 0 ? '+' : ''}{solved.mid1kHzRelDb.toFixed(1)}dB</span>
              <span className="text-amber-600 dark:text-amber-300">10k: {solved.treble10kHzRelDb >= 0 ? '+' : ''}{solved.treble10kHzRelDb.toFixed(1)}dB</span>
            </div>
          </div>
          <div className="rounded-xl overflow-hidden border border-slate-300/60 dark:border-white/10">
            <canvas ref={freqCanvasRef} width={640} height={196} className="w-full h-[185px] block" />
          </div>
        </div>
      </section>

      {/* ===================================================================
       * ELECTRICAL CORRECTNESS CHECKS (LIVE STATUS PANEL)
       * ================================================================= */}
      <section className="rounded-2xl glass-panel p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-950 dark:text-white">
            Electrical Correctness Checks (Computed Live from Circuit Values)
          </h2>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Test Input Amplitude: {params.inputAmplitudeVrms.toFixed(2)} Vrms ({solved.vInPeakV.toFixed(2)} Vpk)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {solved.checks.map((chk) => {
            const Icon =
              chk.status === 'pass'
                ? CheckCircle2
                : chk.status === 'warn'
                  ? AlertTriangle
                  : ShieldAlert;
            const statusText = chk.status === 'pass' ? 'PASS' : chk.status === 'warn' ? 'CHECK' : 'WARNING';
            const style =
              chk.status === 'pass'
                ? 'border-emerald-500/35 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300'
                : chk.status === 'warn'
                  ? 'border-amber-500/40 bg-amber-500/8 text-amber-700 dark:text-amber-300'
                  : 'border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-300';

            return (
              <div key={chk.id} className={`rounded-xl border p-3.5 space-y-1.5 ${style}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{chk.title}</span>
                  </div>
                  <span className="text-[10px] font-mono font-bold tracking-wider">{statusText}</span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-mono">
                  {chk.detail}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ===================================================================
       * MAIN INTERACTIVE WORKBENCH: FULL-WIDTH 3-CHANNEL SCHEMATIC + CONTROL DECK
       * ================================================================= */}
      <section className="space-y-5">
        <AudioEqBreadboardSvg
          params={params}
          solved={solved}
          activeBand={activeBand}
          onSelectBand={setActiveBand}
          selectedPart={selectedPart}
          onSelectPart={setSelectedPart}
          onChangeParams={setParams}
          isPlaying={isPlaying}
          speakerExcursion={speakerExcursion}
          bassPulse={bassPulse}
        />

        {/* Control & Live Component Editor Deck (2-column below full-width 3-channel schematic) */}
        <aside className="rounded-2xl glass-panel p-5 grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* 1. 3-Band CMOS Digital Control (DIP + CD4008B +1 Cin + Saturate) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-300 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" />
                <span>CD4008B + DIP Controls</span>
              </h2>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={params.saturateAdder}
                  onChange={(e) => setParams((p) => ({ ...p, saturateAdder: e.target.checked }))}
                  className="accent-cyan-500 cursor-pointer"
                />
                <span>Saturate 1111+1</span>
              </label>
            </div>

            <div className="space-y-2.5">
              {(
                [
                  {
                    key: 'bass' as const,
                    label: 'BASS',
                    dip: params.bassDip,
                    cin: params.bassCarryIn,
                    st: solved.bass,
                    fc: formatHz(solved.bassFcHz),
                    accent: 'text-sky-600 dark:text-sky-300',
                    ledColor: '#38bdf8',
                  },
                  {
                    key: 'mid' as const,
                    label: 'MID',
                    dip: params.midDip,
                    cin: params.midCarryIn,
                    st: solved.mid,
                    fc: `${Math.round(solved.midHpFcHz)}–${(solved.midLpFcHz / 1000).toFixed(1)}k`,
                    accent: 'text-emerald-600 dark:text-emerald-300',
                    ledColor: '#34d399',
                  },
                  {
                    key: 'treble' as const,
                    label: 'TREBLE',
                    dip: params.trebleDip,
                    cin: params.trebleCarryIn,
                    st: solved.treble,
                    fc: formatHz(solved.trebleFcHz),
                    accent: 'text-amber-600 dark:text-amber-300',
                    ledColor: '#fbbf24',
                  },
                ] as const
              ).map((b) => (
                <div
                  key={b.key}
                  onClick={() => setActiveBand(b.key)}
                  className={`rounded-xl glass-subpanel p-3 space-y-2 cursor-pointer transition-colors ${
                    activeBand === b.key ? 'border-cyan-500/50' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-mono">
                    <div className="flex items-center gap-1.5">
                      <span className={`font-bold ${b.accent}`}>{b.label}</span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">{b.fc}</span>
                    </div>
                    <span className="font-bold tabular-nums text-slate-900 dark:text-white">
                      I{b.st.selectedStep} ({b.st.stepBinary}) · {b.st.ladderGainRelFlatDb >= 0 ? '+' : ''}
                      {b.st.ladderGainRelFlatDb.toFixed(1)} dB
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    {/* 6-LED computed bar */}
                    <div className="flex items-center gap-1" aria-label={`${b.st.ledCount} of 6 LEDs`}>
                      {[0, 1, 2, 3, 4, 5].map((i) => (
                        <span
                          key={i}
                          className="w-2.5 h-2.5 rounded-full"
                          style={{
                            backgroundColor: i < b.st.ledCount ? b.ledColor : '#334155',
                            boxShadow: i < b.st.ledCount ? `0 0 6px ${b.ledColor}` : undefined,
                          }}
                        />
                      ))}
                      <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 ml-1 tabular-nums">
                        {b.st.ledCount}/6
                      </span>
                    </div>

                    {/* 4 DIP Bits (B3..B0) + "+1" Cin button */}
                    <div className="flex items-center gap-1">
                      {b.st.dipBinary.split('').map((bit, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveBand(b.key);
                            toggleDipBit(b.key, idx);
                          }}
                          className={`w-6 h-6 rounded-md text-[11px] font-mono font-bold cursor-pointer transition-colors ${
                            bit === '1'
                              ? 'bg-cyan-500 text-slate-950'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                          title={`Toggle ${b.label} DIP B${3 - idx}`}
                        >
                          {bit}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveBand(b.key);
                          toggleCarryIn(b.key);
                        }}
                        className={`px-2 h-6 rounded-md text-[11px] font-mono font-bold cursor-pointer transition-colors ${
                          b.cin
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-white/20'
                        }`}
                        title={`Toggle CD4008B Carry-In (+1) for ${b.label}`}
                      >
                        +1
                      </button>
                    </div>
                  </div>

                  {b.st.carryOut && (
                    <div className="text-[10px] font-mono text-amber-700 dark:text-amber-300">
                      COUT = 1 (1111 + 1) → {b.st.saturated ? 'Saturated at 1111 (I15)' : 'Wrapped to 0000 (I0)'}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Input Amplitude & 10k Volume Pot Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-xl glass-subpanel p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-600 dark:text-slate-300">Input Vin</span>
                  <span className="font-bold text-slate-950 dark:text-white tabular-nums">
                    {params.inputAmplitudeVrms.toFixed(2)} Vrms
                  </span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={1.2}
                  step={0.05}
                  value={params.inputAmplitudeVrms}
                  onChange={(e) => setParams((p) => ({ ...p, inputAmplitudeVrms: Number(e.target.value) }))}
                  className="w-full accent-cyan-500 cursor-pointer"
                />
              </div>

              <div className="rounded-xl glass-subpanel p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-600 dark:text-slate-300">10 kΩ Vol Pot</span>
                  <span
                    className={`font-bold tabular-nums ${
                      solved.isLm386SoftClipping
                        ? 'text-rose-600 dark:text-rose-300'
                        : 'text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {Math.round(params.volumePotFraction * 100)}% · {solved.pSpeakerMw.toFixed(0)} mW
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={params.volumePotFraction}
                  onChange={(e) => setParams((p) => ({ ...p, volumePotFraction: Number(e.target.value) }))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* 2. Live Component Editor (Synced with Breadboard Clicks) */}
          <div className="pt-4 lg:pt-0 lg:pl-6 border-t lg:border-t-0 lg:border-l border-slate-300/50 dark:border-white/10 space-y-3">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5" />
              <span>Edit Component Values Live</span>
            </h2>

            <div className="flex flex-wrap gap-1.5">
              {INSPECTOR_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedPart(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    selectedPart === tab.id ||
                    (tab.id === 'qa-ladder' && (selectedPart === 'cmos-digital' || selectedPart === 'qb-buffer')) ||
                    (tab.id === 'qsum-amp' && selectedPart === 'qout-speaker')
                      ? 'bg-cyan-500/20 text-cyan-800 dark:text-cyan-200 border border-cyan-500/40'
                      : 'glass-subpanel text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {selectedPart === 'bass-filter' && (
              <div className="rounded-xl glass-subpanel p-3.5 space-y-3">
                <div className="flex justify-between text-xs font-mono">
                  <span className="font-bold text-slate-900 dark:text-white">Bass Low-Pass Filter</span>
                  <span className="font-bold text-sky-600 dark:text-sky-300">fc = {formatHz(solved.bassFcHz)}</span>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span>Series R_bass</span>
                    <span className="font-bold">{formatOhms(params.rBassOhm)}</span>
                  </div>
                  <input type="range" min={1000} max={22000} step={100} value={params.rBassOhm} onChange={(e) => setParams((p) => ({ ...p, rBassOhm: Number(e.target.value) }))} className="w-full accent-sky-500 cursor-pointer" />
                  <ResistorColorStrip ohms={params.rBassOhm} />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span>Shunt C_bass (to GND)</span>
                    <span className="font-bold">{params.cBassNf} nF</span>
                  </div>
                  <input type="range" min={22} max={330} step={1} value={params.cBassNf} onChange={(e) => setParams((p) => ({ ...p, cBassNf: Number(e.target.value) }))} className="w-full accent-sky-500 cursor-pointer" />
                </div>
              </div>
            )}

            {selectedPart === 'mid-filter' && (
              <div className="rounded-xl glass-subpanel p-3.5 space-y-3">
                <div className="flex justify-between text-xs font-mono">
                  <span className="font-bold text-slate-900 dark:text-white">Mid Band-Pass (HP + LP)</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-300">
                    {Math.round(solved.midHpFcHz)} Hz – {(solved.midLpFcHz / 1000).toFixed(2)} kHz
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span>HP R_mid1 (to Vref) · C = {params.cMidHpNf} nF</span>
                    <span className="font-bold">{formatOhms(params.rMidHpOhm)}</span>
                  </div>
                  <input type="range" min={1500} max={18000} step={100} value={params.rMidHpOhm} onChange={(e) => setParams((p) => ({ ...p, rMidHpOhm: Number(e.target.value) }))} className="w-full accent-emerald-500 cursor-pointer" />
                  <ResistorColorStrip ohms={params.rMidHpOhm} />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span>LP R_mid2 (series)</span>
                    <span className="font-bold">{formatOhms(params.rMidLpOhm)}</span>
                  </div>
                  <input type="range" min={4700} max={68000} step={200} value={params.rMidLpOhm} onChange={(e) => setParams((p) => ({ ...p, rMidLpOhm: Number(e.target.value) }))} className="w-full accent-emerald-500 cursor-pointer" />
                  <ResistorColorStrip ohms={params.rMidLpOhm} />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span>LP C_mid2 (to GND)</span>
                    <span className="font-bold">{params.cMidLpNf.toFixed(1)} nF</span>
                  </div>
                  <input type="range" min={0.4} max={6.8} step={0.1} value={params.cMidLpNf} onChange={(e) => setParams((p) => ({ ...p, cMidLpNf: Number(e.target.value) }))} className="w-full accent-emerald-500 cursor-pointer" />
                </div>
              </div>
            )}

            {selectedPart === 'treble-filter' && (
              <div className="rounded-xl glass-subpanel p-3.5 space-y-3">
                <div className="flex justify-between text-xs font-mono">
                  <span className="font-bold text-slate-900 dark:text-white">Treble High-Pass Filter</span>
                  <span className="font-bold text-amber-600 dark:text-amber-300">fc = {formatHz(solved.trebleFcHz)}</span>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span>Shunt R_treble (to Vref)</span>
                    <span className="font-bold">{formatOhms(params.rTrebleOhm)}</span>
                  </div>
                  <input type="range" min={1000} max={15000} step={100} value={params.rTrebleOhm} onChange={(e) => setParams((p) => ({ ...p, rTrebleOhm: Number(e.target.value) }))} className="w-full accent-amber-500 cursor-pointer" />
                  <ResistorColorStrip ohms={params.rTrebleOhm} />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span>Series C_treble</span>
                    <span className="font-bold">{params.cTrebleNf} nF</span>
                  </div>
                  <input type="range" min={2} max={47} step={1} value={params.cTrebleNf} onChange={(e) => setParams((p) => ({ ...p, cTrebleNf: Number(e.target.value) }))} className="w-full accent-amber-500 cursor-pointer" />
                </div>
              </div>
            )}

            {(selectedPart === 'qa-ladder' || selectedPart === 'cmos-digital' || selectedPart === 'qb-buffer') && (
              <div className="rounded-xl glass-subpanel p-3.5 space-y-3">
                <div className="flex justify-between text-xs font-mono">
                  <span className="font-bold text-slate-900 dark:text-white">QA / Ladder / CD4067B / QB</span>
                  <span className="font-bold text-cyan-600 dark:text-cyan-300">
                    Ron ≈ {Math.round(solved.dc.cd4067RonOhm)} Ω
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span>Ladder Bottom I0→Vref</span>
                    <span className="font-bold">{formatOhms(params.rLadderBottomOhm)}</span>
                  </div>
                  <input type="range" min={330} max={4700} step={10} value={params.rLadderBottomOhm} onChange={(e) => setParams((p) => ({ ...p, rLadderBottomOhm: Number(e.target.value) }))} className="w-full accent-cyan-500 cursor-pointer" />
                  <ResistorColorStrip ohms={params.rLadderBottomOhm} />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span>Summing Series R_sum (×3)</span>
                    <span className="font-bold">{formatOhms(params.rSumOhm)}</span>
                  </div>
                  <input type="range" min={4700} max={47000} step={100} value={params.rSumOhm} onChange={(e) => setParams((p) => ({ ...p, rSumOhm: Number(e.target.value) }))} className="w-full accent-cyan-500 cursor-pointer" />
                  <ResistorColorStrip ohms={params.rSumOhm} />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span>DIP Pull-Downs (to GND)</span>
                    <span className="font-bold">{formatOhms(params.rDipPulldownOhm)}</span>
                  </div>
                  <input type="range" min={1000} max={100000} step={1000} value={params.rDipPulldownOhm} onChange={(e) => setParams((p) => ({ ...p, rDipPulldownOhm: Number(e.target.value) }))} className="w-full accent-cyan-500 cursor-pointer" />
                </div>
              </div>
            )}

            {(selectedPart === 'qsum-amp' || selectedPart === 'qout-speaker') && (
              <div className="rounded-xl glass-subpanel p-3.5 space-y-3">
                <div className="flex justify-between text-xs font-mono">
                  <span className="font-bold text-slate-900 dark:text-white">Q_sum (CE) → Q_out → 10k Pot → LM386</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-300">
                    Q_sum {solved.dc.qSum.avApprox.toFixed(1)}× · LM386 20×
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span>Q_sum Collector RC</span>
                    <span className="font-bold">{formatOhms(params.rSumCollectorOhm)}</span>
                  </div>
                  <input type="range" min={1000} max={10000} step={100} value={params.rSumCollectorOhm} onChange={(e) => setParams((p) => ({ ...p, rSumCollectorOhm: Number(e.target.value) }))} className="w-full accent-emerald-500 cursor-pointer" />
                  <ResistorColorStrip ohms={params.rSumCollectorOhm} />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span>Q_sum Unbypassed RE</span>
                    <span className="font-bold">{formatOhms(params.rSumEmitterOhm)}</span>
                  </div>
                  <input type="range" min={100} max={1500} step={10} value={params.rSumEmitterOhm} onChange={(e) => setParams((p) => ({ ...p, rSumEmitterOhm: Number(e.target.value) }))} className="w-full accent-emerald-500 cursor-pointer" />
                  <ResistorColorStrip ohms={params.rSumEmitterOhm} />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span>10 kΩ Volume Pot Wiper → LM386 Pin 3</span>
                    <span className="font-bold text-amber-700 dark:text-amber-300">
                      {Math.round(params.volumePotFraction * 100)}% ({solved.vLm386InRmsMv.toFixed(1)} mVrms in)
                    </span>
                  </div>
                  <input type="range" min={0} max={1} step={0.02} value={params.volumePotFraction} onChange={(e) => setParams((p) => ({ ...p, volumePotFraction: Number(e.target.value) }))} className="w-full accent-amber-500 cursor-pointer" />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span>LM386 Output Coupling Cap (Pin 5 → 8 Ω)</span>
                    <span className="font-bold">{params.cLm386OutUf} µF</span>
                  </div>
                  <input type="range" min={47} max={470} step={10} value={params.cLm386OutUf} onChange={(e) => setParams((p) => ({ ...p, cLm386OutUf: Number(e.target.value) }))} className="w-full accent-pink-500 cursor-pointer" />
                </div>
                <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300 pt-1 border-t border-slate-300/40 dark:border-white/10">
                  LM386 Pin 5: {solved.dc.lm386.pin5QuiescentV.toFixed(2)} V DC · Zobel {params.rZobelOhm} Ω + {params.cZobelNf} nF → GND · Output {solved.vOutSpeakerVpp.toFixed(2)} Vpp ({solved.pSpeakerMw.toFixed(1)} mW into {params.rSpeakerOhm} Ω)
                </div>
              </div>
            )}

            {selectedPart === 'power-rails' && (
              <div className="rounded-xl glass-subpanel p-3.5 space-y-3">
                <div className="flex justify-between text-xs font-mono">
                  <span className="font-bold text-slate-900 dark:text-white">Supply &amp; Vref Divider</span>
                  <span className="font-bold text-violet-600 dark:text-violet-300">
                    Vref = {solved.dc.vref.toFixed(2)} V
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span>DC Supply Vcc (3–18 V CMOS)</span>
                    <span className="font-bold">{params.vccVolts.toFixed(1)} V</span>
                  </div>
                  <input type="range" min={2} max={18} step={0.5} value={params.vccVolts} onChange={(e) => setParams((p) => ({ ...p, vccVolts: Number(e.target.value) }))} className="w-full accent-amber-500 cursor-pointer" />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span>VA Decoupling R (470 µF)</span>
                    <span className="font-bold">{params.rDecoupleOhm} Ω</span>
                  </div>
                  <input type="range" min={0} max={220} step={2} value={params.rDecoupleOhm} onChange={(e) => setParams((p) => ({ ...p, rDecoupleOhm: Number(e.target.value) }))} className="w-full accent-orange-500 cursor-pointer" />
                </div>
              </div>
            )}

            {selectedPart === 'input-q1' && (
              <div className="rounded-xl glass-subpanel p-3.5 space-y-3">
                <div className="flex justify-between text-xs font-mono">
                  <span className="font-bold text-slate-900 dark:text-white">Q1 Buffer &amp; Bus</span>
                  <span className="font-bold text-sky-600 dark:text-sky-300">
                    IE1 = {solved.dc.q1.ieMa.toFixed(2)} mA
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span>Input Cap C1</span>
                    <span className="font-bold">{params.cInUf.toFixed(1)} µF</span>
                  </div>
                  <input type="range" min={0.1} max={10} step={0.1} value={params.cInUf} onChange={(e) => setParams((p) => ({ ...p, cInUf: Number(e.target.value) }))} className="w-full accent-sky-500 cursor-pointer" />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span>Q1 Emitter Resistor</span>
                    <span className="font-bold">{formatOhms(params.rQ1EmitterOhm)}</span>
                  </div>
                  <input type="range" min={1000} max={10000} step={100} value={params.rQ1EmitterOhm} onChange={(e) => setParams((p) => ({ ...p, rQ1EmitterOhm: Number(e.target.value) }))} className="w-full accent-sky-500 cursor-pointer" />
                  <ResistorColorStrip ohms={params.rQ1EmitterOhm} />
                </div>
              </div>
            )}
          </div>
        </aside>
      </section>

      {/* ===================================================================
       * 16-STEP E96 RESISTOR LADDER & PINOUT REFERENCE TABLE (LIVE COMPUTED)
       * ================================================================= */}
      <section className="rounded-2xl glass-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-950 dark:text-white">
              16-Step E96 Resistor Ladder Gain Table (Computed Directly from Resistor Ratios)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Active {activeBand.toUpperCase()} tap highlighted · Total ladder resistance: {formatOhms(solved.bass.ladderTotalOhm)} (I0 → {formatOhms(params.rLadderBottomOhm)} → Vref)
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono tabular-nums border-collapse">
            <thead>
              <tr className="border-b border-slate-300/60 dark:border-white/10 text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-3">Step n</th>
                <th className="py-2 pr-3">CD4008B S3..S0</th>
                <th className="py-2 pr-3">CD4067B Input</th>
                <th className="py-2 pr-3">Series Segment Above</th>
                <th className="py-2 pr-3">Exact Divider V(In)/V(I15)</th>
                <th className="py-2 pr-3">Computed Gain vs Flat (1000)</th>
                <th className="py-2">1.5 dB × (n − 8) Target</th>
              </tr>
            </thead>
            <tbody>
              {ladderTableRows.map((row) => {
                const activeStep =
                  activeBand === 'bass'
                    ? solved.bass.selectedStep
                    : activeBand === 'mid'
                      ? solved.mid.selectedStep
                      : solved.treble.selectedStep;
                const isSelectedRow = row.step === activeStep;
                return (
                  <tr
                    key={row.step}
                    className={`border-b border-slate-200/50 dark:border-white/5 ${
                      isSelectedRow
                        ? 'bg-cyan-500/15 text-cyan-950 dark:text-cyan-200 font-bold'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <td className="py-1.5 pr-3">{row.step}</td>
                    <td className="py-1.5 pr-3">{row.binary}</td>
                    <td className="py-1.5 pr-3">{row.node}</td>
                    <td className="py-1.5 pr-3">{row.rSegment}</td>
                    <td className="py-1.5 pr-3">{row.ratio.toFixed(4)}</td>
                    <td className="py-1.5 pr-3">
                      {row.relDb >= 0 ? '+' : ''}
                      {row.relDb.toFixed(2)} dB
                    </td>
                    <td className="py-1.5">
                      {row.targetDb >= 0 ? '+' : ''}
                      {row.targetDb.toFixed(1)} dB
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
