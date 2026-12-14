import { DifficultyLevel, MeasurementReading } from '../core/models/circuit';

export type LearningLevel = 'beginner' | 'intermediate' | 'advanced';

export interface AiTutorHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface CircuitContextPayload {
  circuit_name?: string;
  description?: string;
  component_values?: Record<string, unknown>;
  simulation_state?: Record<string, unknown>;
  simulation_results?: Record<string, unknown>;
  learning_level: LearningLevel;
}

export interface AiTutorChatRequest {
  message: string;
  history: AiTutorHistoryMessage[];
  circuit_context?: CircuitContextPayload;
}

export interface AiTutorChatResponse {
  reply: string;
  model: string;
}

const MAX_MESSAGE_LENGTH = 4000;

export const AI_TUTOR_API_BASE = (
  (import.meta.env.VITE_AI_TUTOR_API_URL as string | undefined)?.trim() ||
  'https://flux-learn-pearl.vercel.app'
).replace(/\/+$/, '');

export const AI_TUTOR_CHAT_ENDPOINT = `${AI_TUTOR_API_BASE}/api/assistant/chat`;

export function mapDifficultyToLearningLevel(difficulty?: DifficultyLevel): LearningLevel {
  switch (difficulty) {
    case 'Beginner':
      return 'beginner';
    case 'Foundational':
      return 'intermediate';
    case 'Intermediate':
      return 'advanced';
    default:
      return 'beginner';
  }
}

/**
 * Converts FluxLearn's MeasurementReading[] directly into a clean key/value map
 * so the AI Tutor reuses existing simulation outputs without duplicating formulas.
 */
export function measurementsToRecord(readings?: MeasurementReading[]): Record<string, string> {
  if (!readings || readings.length === 0) return {};
  const result: Record<string, string> = {};
  for (const reading of readings) {
    const key = reading.label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    if (!key) continue;
    const formatted =
      typeof reading.value === 'number' && Number.isFinite(reading.value)
        ? reading.value.toFixed(reading.precision ?? 2)
        : String(reading.value);
    result[key] = reading.unit ? `${formatted} ${reading.unit}` : formatted;
  }
  return result;
}

/**
 * Strips undefined/function/NaN entries so serialized circuit_context stays crisp and JSON-safe.
 */
export function sanitizeRecord(
  record?: Record<string, unknown>,
): Record<string, unknown> | undefined {
  if (!record) return undefined;
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    if (value === undefined || typeof value === 'function') continue;
    if (typeof value === 'number' && !Number.isFinite(value)) continue;
    if (typeof value === 'number') {
      cleaned[key] = Math.round(value * 1000) / 1000;
    } else {
      cleaned[key] = value;
    }
  }
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

export function sanitizeCircuitContext(
  ctx?: CircuitContextPayload | null,
): CircuitContextPayload | undefined {
  if (!ctx) return undefined;
  const componentValues = sanitizeRecord(ctx.component_values) ?? {};
  const simulationState = sanitizeRecord(ctx.simulation_state) ?? {};
  const simulationResults = sanitizeRecord(ctx.simulation_results) ?? {};

  const hasAnyContent =
    Boolean(ctx.circuit_name?.trim()) ||
    Boolean(ctx.description?.trim()) ||
    Object.keys(componentValues).length > 0 ||
    Object.keys(simulationState).length > 0 ||
    Object.keys(simulationResults).length > 0;

  if (!hasAnyContent) return undefined;

  return {
    circuit_name: ctx.circuit_name?.trim() || undefined,
    description: ctx.description?.trim() || undefined,
    component_values: componentValues,
    simulation_state: simulationState,
    simulation_results: simulationResults,
    learning_level: ctx.learning_level ?? 'beginner',
  };
}

export class AiTutorApiError extends Error {
  status?: number;
  isNetworkError: boolean;

  constructor(message: string, options?: { status?: number; isNetworkError?: boolean }) {
    super(message);
    this.name = 'AiTutorApiError';
    this.status = options?.status;
    this.isNetworkError = Boolean(options?.isNetworkError);
  }
}

export async function sendAiTutorMessage(
  request: AiTutorChatRequest,
  signal?: AbortSignal,
): Promise<AiTutorChatResponse> {
  const trimmedMessage = request.message.trim().slice(0, MAX_MESSAGE_LENGTH);
  if (!trimmedMessage) {
    throw new AiTutorApiError('Please enter a question before sending.');
  }

  const sanitizedHistory: AiTutorHistoryMessage[] = request.history
    .filter((item) => item.content.trim().length > 0)
    .slice(-12)
    .map((item) => ({
      role: item.role,
      content: item.content.trim().slice(0, MAX_MESSAGE_LENGTH),
    }));

  const payload: AiTutorChatRequest = {
    message: trimmedMessage,
    history: sanitizedHistory,
    circuit_context: sanitizeCircuitContext(request.circuit_context),
  };

  let response: Response;
  try {
    response = await fetch(AI_TUTOR_CHAT_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new AiTutorApiError(
      `Could not reach the AI Tutor backend at ${AI_TUTOR_API_BASE}. Make sure the backend server is reachable and allows CORS from this origin, then try again.`,
      { isNetworkError: true },
    );
  }

  if (!response.ok) {
    let detail = '';
    try {
      const errBody = (await response.json()) as { detail?: unknown; message?: string };
      if (typeof errBody?.detail === 'string') {
        detail = errBody.detail;
      } else if (Array.isArray(errBody?.detail)) {
        detail = errBody.detail
          .map((d) => (typeof d === 'object' && d && 'msg' in d ? String((d as { msg: unknown }).msg) : String(d)))
          .join('; ');
      } else if (typeof errBody?.message === 'string') {
        detail = errBody.message;
      }
    } catch {
      // response body wasn't JSON
    }

    throw new AiTutorApiError(
      detail || `The AI Tutor backend returned an error (HTTP ${response.status}).`,
      { status: response.status },
    );
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new AiTutorApiError('Received an unexpected non-JSON response from the AI Tutor backend.');
  }

  if (
    !data ||
    typeof data !== 'object' ||
    typeof (data as { reply?: unknown }).reply !== 'string'
  ) {
    throw new AiTutorApiError('The AI Tutor backend response did not include a valid reply.');
  }

  const parsed = data as { reply: string; model?: string };
  return {
    reply: parsed.reply,
    model: typeof parsed.model === 'string' ? parsed.model : 'ai-tutor',
  };
}
