import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  ChevronDown,
  ChevronUp,
  Cpu,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  AiTutorApiError,
  AiTutorHistoryMessage,
  LearningLevel,
  sendAiTutorMessage,
} from '../../services/aiTutorApi';
import { useAiTutor } from './AiTutorContext';
import { MarkdownMessage } from './MarkdownMessage';

interface ChatItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

function formatKeyLabel(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatValuePreview(val: unknown): string {
  if (val === null || val === undefined) return '—';
  if (typeof val === 'boolean') return val ? 'ON / True' : 'OFF / False';
  if (typeof val === 'number') return String(Math.round(val * 1000) / 1000);
  if (typeof val === 'string') return val;
  if (Array.isArray(val)) return val.map((v) => formatValuePreview(v)).join(', ');
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

export const AiTutorDrawer: React.FC = () => {
  const {
    isOpen,
    openTutor,
    closeTutor,
    effectiveContext,
    latestContextRef,
    learningLevelOverride,
    setLearningLevelOverride,
  } = useAiTutor();

  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [showContextDetails, setShowContextDetails] = useState(false);

  const isSendingRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
    }
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, errorMessage]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const contextHighlights = useMemo(() => {
    if (!effectiveContext) return [];
    const items: Array<{ label: string; value: string; group: 'component' | 'state' | 'result' }> = [];

    for (const [k, v] of Object.entries(effectiveContext.component_values ?? {})) {
      if (typeof v === 'object' && v !== null && !Array.isArray(v)) continue;
      items.push({ label: formatKeyLabel(k), value: formatValuePreview(v), group: 'component' });
    }
    for (const [k, v] of Object.entries(effectiveContext.simulation_state ?? {})) {
      if (typeof v === 'object' && v !== null && !Array.isArray(v)) continue;
      items.push({ label: formatKeyLabel(k), value: formatValuePreview(v), group: 'state' });
    }
    for (const [k, v] of Object.entries(effectiveContext.simulation_results ?? {})) {
      if (typeof v === 'object' && v !== null && !Array.isArray(v)) continue;
      items.push({ label: formatKeyLabel(k), value: formatValuePreview(v), group: 'result' });
    }
    return items;
  }, [effectiveContext]);

  const suggestedPrompts = useMemo(() => {
    const name = effectiveContext?.circuit_name;
    const hasResults =
      Object.keys(effectiveContext?.simulation_results ?? {}).length > 0 ||
      Object.keys(effectiveContext?.component_values ?? {}).length > 0;

    if (name && hasResults) {
      return [
        `Explain the current simulation results for ${name}.`,
        'Walk me through the step-by-step calculation using my current values.',
        'What happens if I change the main resistor or supply voltage?',
      ];
    }
    if (name) {
      return [
        `How does ${name} work?`,
        'What are the key formulas I should know for this circuit?',
        'What common mistakes should I avoid when building this?',
      ];
    }
    return [
      'How do I choose a current-limiting resistor for an LED?',
      'Explain KVL and KCL with a simple circuit example.',
      'How do 74xx logic gate ICs connect on a breadboard?',
    ];
  }, [effectiveContext]);

  const handleSend = async (overridePrompt?: string) => {
    const prompt = (overridePrompt ?? inputText).trim();
    if (!prompt || isSendingRef.current || isLoading) return;

    isSendingRef.current = true;
    setIsLoading(true);
    setErrorMessage(null);
    setLastFailedPrompt(null);

    // Build history strictly from prior completed turns (never duplicate current message!)
    const historyPayload: AiTutorHistoryMessage[] = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const userMsg: ChatItem = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      role: 'user',
      content: prompt,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!overridePrompt) {
      setInputText('');
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await sendAiTutorMessage(
        {
          message: prompt,
          history: historyPayload,
          circuit_context: latestContextRef.current ?? undefined,
        },
        controller.signal,
      );

      const assistantMsg: ChatItem = {
        id: `assistant-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role: 'assistant',
        content: response.reply,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      // Remove the unsent user turn from history so a retry won't duplicate it
      setMessages((prev) => prev.filter((item) => item.id !== userMsg.id));
      setLastFailedPrompt(prompt);
      if (err instanceof AiTutorApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Unable to get a response from the AI Tutor right now. Please try again.');
      }
    } finally {
      isSendingRef.current = false;
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
    abortControllerRef.current?.abort();
    isSendingRef.current = false;
    setIsLoading(false);
    setMessages([]);
    setErrorMessage(null);
    setLastFailedPrompt(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const activeLevelLabel = effectiveContext?.learning_level ?? learningLevelOverride ?? 'beginner';

  return (
    <>
      {/* Floating quick-open launcher when drawer is closed */}
      {!isOpen && (
        <button
          type="button"
          onClick={openTutor}
          aria-label="Open FluxLearn AI Tutor"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-white font-semibold text-sm shadow-[0_14px_34px_-8px_rgba(14,165,233,0.65)] hover:from-cyan-400 hover:to-indigo-500 hover:scale-[1.02] active:scale-[0.99] transition-all cursor-pointer border border-white/25"
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>AI Tutor</span>
        </button>
      )}

      {/* Slide-over AI Tutor Panel (non-blocking on desktop so sliders remain interactive!) */}
      <aside
        aria-label="FluxLearn AI Tutor"
        aria-hidden={!isOpen}
        className={`fixed top-0 right-0 z-50 h-dvh w-full sm:w-[440px] max-w-full flex flex-col border-l border-slate-200/90 dark:border-white/12 bg-white/95 dark:bg-[#081021]/95 backdrop-blur-2xl shadow-2xl transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0 pointer-events-auto' : 'translate-x-full pointer-events-none'
        }`}
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl flex items-center justify-center bg-gradient-to-br from-cyan-500/20 to-indigo-500/25 border border-cyan-500/35 text-cyan-700 dark:text-cyan-300 shrink-0">
              <Bot className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-sm font-bold text-slate-950 dark:text-white truncate">
                FluxLearn AI Tutor
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Explains your live circuit values
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <select
              aria-label="Tutor explanation depth"
              value={learningLevelOverride ?? 'auto'}
              onChange={(e) => {
                const v = e.target.value;
                setLearningLevelOverride(v === 'auto' ? null : (v as LearningLevel));
              }}
              className="text-[11px] font-semibold px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value="auto">Auto ({activeLevelLabel})</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearChat}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={closeTutor}
              title="Close AI Tutor"
              aria-label="Close AI Tutor"
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Circuit Context Sync Bar */}
        <div className="px-4 py-2.5 border-b border-slate-200/70 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] shrink-0">
          {effectiveContext ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Cpu className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {effectiveContext.circuit_name || 'Active Circuit'}
                  </span>
                </div>
                {contextHighlights.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowContextDetails((s) => !s)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-700 dark:text-cyan-300 hover:underline shrink-0 cursor-pointer"
                  >
                    <span>
                      {showContextDetails ? 'Hide live values' : `${contextHighlights.length} live values`}
                    </span>
                    {showContextDetails ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>
                )}
              </div>

              {showContextDetails && contextHighlights.length > 0 && (
                <div className="max-h-36 overflow-y-auto grid grid-cols-2 gap-1.5 pt-1">
                  {contextHighlights.slice(0, 18).map((item) => (
                    <div
                      key={`${item.group}-${item.label}`}
                      className="rounded-lg px-2 py-1 bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10 text-[11px]"
                    >
                      <div className="text-slate-500 dark:text-slate-400 truncate">{item.label}</div>
                      <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {item.value}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Cpu className="w-3.5 h-3.5 shrink-0" />
              <span>General Electronics Mode — open any circuit lab to sync live readings</span>
            </div>
          )}
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {messages.length === 0 ? (
            <div className="space-y-4 py-3">
              <div className="rounded-2xl p-4 bg-gradient-to-br from-cyan-500/10 via-sky-500/8 to-indigo-500/10 border border-cyan-500/20 dark:border-cyan-400/20 space-y-1.5">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Ask anything about your circuit
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Adjust sliders, toggle switches, or wire components on the canvas—your latest values are sent automatically with every question.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Suggested questions
                </p>
                <div className="space-y-2">
                  {suggestedPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={isLoading}
                      onClick={() => void handleSend(prompt)}
                      className="w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100/80 dark:bg-white/[0.05] hover:bg-cyan-500/12 dark:hover:bg-cyan-400/12 border border-slate-200/80 dark:border-white/10 hover:border-cyan-500/35 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      isUser
                        ? 'bg-indigo-600 text-white'
                        : 'bg-cyan-500/15 border border-cyan-500/30 text-cyan-700 dark:text-cyan-300'
                    }`}
                  >
                    {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                  </div>

                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 ${
                      isUser
                        ? 'bg-indigo-600 text-white text-[13.5px] leading-relaxed whitespace-pre-wrap break-words rounded-tr-sm'
                        : 'bg-slate-100/90 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 rounded-tl-sm'
                    }`}
                  >
                    {isUser ? msg.content : <MarkdownMessage content={msg.content} />}
                  </div>
                </div>
              );
            })
          )}

          {/* Loading Indicator */}
          {isLoading && (
            <div className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-cyan-500/15 border border-cyan-500/30 text-cyan-700 dark:text-cyan-300">
                <Bot className="w-3.5 h-3.5" />
              </div>
              <div className="rounded-2xl rounded-tl-sm px-3.5 py-2.5 bg-slate-100/90 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-600 dark:text-cyan-400" />
                <span>Analyzing your circuit…</span>
              </div>
            </div>
          )}

          {/* Friendly Error Banner */}
          {errorMessage && (
            <div className="rounded-xl border border-rose-400/45 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-3 text-xs text-rose-800 dark:text-rose-200 space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <p className="leading-relaxed">{errorMessage}</p>
              </div>
              {lastFailedPrompt && (
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => void handleSend(lastFailedPrompt)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-500 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Retry question</span>
                </button>
              )}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="p-3.5 border-t border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-950/60 shrink-0"
        >
          <div className="flex items-end gap-2 rounded-2xl border border-slate-300/90 dark:border-white/15 bg-white dark:bg-slate-900/90 px-3 py-2 focus-within:border-cyan-500 dark:focus-within:border-cyan-400 transition-colors">
            <textarea
              ref={inputRef}
              rows={1}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              placeholder="Ask about this circuit or its values…"
              className="flex-1 resize-none bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none max-h-28 py-1 leading-relaxed disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isLoading || inputText.trim().length === 0}
              aria-label="Send message to AI Tutor"
              className="w-9 h-9 rounded-xl flex items-center justify-center bg-gradient-to-r from-cyan-500 to-indigo-600 text-white hover:from-cyan-400 hover:to-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all shrink-0 cursor-pointer"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </div>
          <p className="mt-1.5 text-[10.5px] text-slate-400 dark:text-slate-500 text-center">
            Press Enter to send · Shift+Enter for a new line
          </p>
        </form>
      </aside>
    </>
  );
};
