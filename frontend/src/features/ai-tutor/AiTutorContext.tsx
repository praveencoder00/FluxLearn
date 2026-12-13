import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  CircuitContextPayload,
  LearningLevel,
  sanitizeCircuitContext,
} from '../../services/aiTutorApi';

export type PartialCircuitContext = Partial<CircuitContextPayload>;

interface AiTutorContextValue {
  isOpen: boolean;
  openTutor: () => void;
  closeTutor: () => void;
  toggleTutor: () => void;
  learningLevelOverride: LearningLevel | null;
  setLearningLevelOverride: (level: LearningLevel | null) => void;
  setBaseContext: (ctx: PartialCircuitContext | null) => void;
  setLiveSimContext: (ctx: PartialCircuitContext | null) => void;
  effectiveContext: CircuitContextPayload | null;
  latestContextRef: React.MutableRefObject<CircuitContextPayload | null>;
}

const AiTutorContext = createContext<AiTutorContextValue | null>(null);

export const AiTutorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [learningLevelOverride, setLearningLevelOverride] = useState<LearningLevel | null>(null);
  const [baseContext, setBaseContext] = useState<PartialCircuitContext | null>(null);
  const [liveSimContext, setLiveSimContext] = useState<PartialCircuitContext | null>(null);

  const openTutor = useCallback(() => setIsOpen(true), []);
  const closeTutor = useCallback(() => setIsOpen(false), []);
  const toggleTutor = useCallback(() => setIsOpen((prev) => !prev), []);

  const effectiveContext = useMemo<CircuitContextPayload | null>(() => {
    if (!baseContext && !liveSimContext) return null;

    const merged: CircuitContextPayload = {
      circuit_name: liveSimContext?.circuit_name || baseContext?.circuit_name,
      description: liveSimContext?.description || baseContext?.description,
      component_values: {
        ...(baseContext?.component_values ?? {}),
        ...(liveSimContext?.component_values ?? {}),
      },
      simulation_state: {
        ...(baseContext?.simulation_state ?? {}),
        ...(liveSimContext?.simulation_state ?? {}),
      },
      simulation_results: {
        ...(baseContext?.simulation_results ?? {}),
        ...(liveSimContext?.simulation_results ?? {}),
      },
      learning_level:
        learningLevelOverride ??
        liveSimContext?.learning_level ??
        baseContext?.learning_level ??
        'beginner',
    };

    return sanitizeCircuitContext(merged) ?? null;
  }, [baseContext, liveSimContext, learningLevelOverride]);

  const latestContextRef = useRef<CircuitContextPayload | null>(effectiveContext);
  latestContextRef.current = effectiveContext;

  const value = useMemo<AiTutorContextValue>(
    () => ({
      isOpen,
      openTutor,
      closeTutor,
      toggleTutor,
      learningLevelOverride,
      setLearningLevelOverride,
      setBaseContext,
      setLiveSimContext,
      effectiveContext,
      latestContextRef,
    }),
    [
      isOpen,
      openTutor,
      closeTutor,
      toggleTutor,
      learningLevelOverride,
      effectiveContext,
    ],
  );

  return <AiTutorContext.Provider value={value}>{children}</AiTutorContext.Provider>;
};

export function useAiTutor(): AiTutorContextValue {
  const ctx = useContext(AiTutorContext);
  if (!ctx) {
    throw new Error('useAiTutor must be used inside an AiTutorProvider');
  }
  return ctx;
}

/**
 * Publishes page-level circuit metadata (title, description, default learning level).
 * Automatically clears on unmount so stale context is never sent on unrelated pages.
 */
export function usePublishCircuitBaseContext(context: PartialCircuitContext | null): void {
  const { setBaseContext } = useAiTutor();
  const serialized = context ? JSON.stringify(context) : '';

  useEffect(() => {
    setBaseContext(serialized ? (JSON.parse(serialized) as PartialCircuitContext) : null);
  }, [serialized, setBaseContext]);

  useEffect(() => {
    return () => {
      setBaseContext(null);
    };
  }, [setBaseContext]);
}

/**
 * Publishes live simulator inputs, switch states, and evaluated results directly
 * from whichever simulator or workbench is currently mounted.
 */
export function usePublishSimulationContext(
  context: PartialCircuitContext | null,
  enabled = true,
): void {
  const { setLiveSimContext } = useAiTutor();
  const serialized = enabled && context ? JSON.stringify(context) : '';

  useEffect(() => {
    if (!enabled) return;
    setLiveSimContext(serialized ? (JSON.parse(serialized) as PartialCircuitContext) : null);
  }, [serialized, enabled, setLiveSimContext]);

  useEffect(() => {
    return () => {
      setLiveSimContext(null);
    };
  }, [setLiveSimContext]);
}
