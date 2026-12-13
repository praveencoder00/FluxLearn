import { useEffect, useState } from 'react';
import { ChallengeQuestion } from '../core/models/circuit';

const MCQ_BANK_URL = '/assets/aistudio/FluxLearn_725_Electronics_MCQs_2b909f9d.json';

interface RawMcqQuestion {
  id: string;
  question: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correct_answer: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  question_type?: string;
}

interface RawMcqTopic {
  topic_id: string;
  topic: string;
  question_count: number;
  questions: RawMcqQuestion[];
}

interface RawMcqBank {
  title: string;
  total_topics: number;
  questions_per_topic: number;
  total_questions: number;
  categories: Array<{
    category: string;
    topics: RawMcqTopic[];
  }>;
}

/**
 * Exact 1-to-1 mapping from FluxLearn circuit IDs to the 29 topics (725 MCQs)
 * in /assets/aistudio/FluxLearn_725_Electronics_MCQs_2b909f9d.json.
 */
export const CIRCUIT_ID_TO_MCQ_TOPIC_ID: Record<string, string> = {
  // Analog Electronics (10 topics × 25 = 250 MCQs)
  'led-resistor-calculator': 'A01',
  'wheatstone-bridge': 'A02',
  'clipper-circuits': 'A03',
  'clamper-circuits': 'A04',
  'voltage-multiplier': 'A05',
  'zener-regulator': 'A06',
  'dc-power-supply': 'A07',
  'passive-filters': 'A08',
  'bjt-amplifier': 'A09',
  'bjt-street-light': 'A10',

  // Digital Electronics (19 topics × 25 = 475 MCQs)
  'logic-gates-basics': 'D01',
  'logic-gates': 'D02',
  'transistor-logic-gates': 'D03',
  'karnaugh-maps': 'D04',
  'universal-gates': 'D05',
  'half-adder': 'D06',
  'full-adder': 'D07',
  'half-subtractor': 'D08',
  'full-subtractor': 'D09',
  'parity-gen-checker': 'D10',
  'incrementer-4bit': 'D11',
  'decrementer-4bit': 'D12',
  'magnitude-comparator-1bit': 'D13',
  'multiplier-2bit': 'D14',
  'cla-adder-2bit': 'D15',
  'ripple-carry-adder': 'D16',
  'ripple-carry-subtractor': 'D17',
  'adder-subtractor': 'D18',
  'bcd-adder': 'D19',
};

const ANSWER_TO_INDEX: Record<'A' | 'B' | 'C' | 'D', number> = {
  A: 0,
  B: 1,
  C: 2,
  D: 3,
};

function mapQuestionType(raw?: string): ChallengeQuestion['type'] {
  const lower = (raw ?? '').toLowerCase();
  if (lower.includes('application') || lower.includes('numerical')) return 'what-if';
  if (lower.includes('analysis') || lower.includes('troubleshoot')) return 'observation';
  return 'conceptual';
}

function convertRawQuestions(rawQuestions: RawMcqQuestion[]): ChallengeQuestion[] {
  return rawQuestions.map((q) => {
    const options = [q.options.A, q.options.B, q.options.C, q.options.D];
    const correctIndex = ANSWER_TO_INDEX[q.correct_answer] ?? 0;
    return {
      id: q.id,
      type: mapQuestionType(q.question_type),
      prompt: q.question,
      options,
      correctIndex,
      explanation: q.explanation,
      expectedOutcome: q.explanation,
      difficulty: q.difficulty,
      questionType: q.question_type,
    };
  });
}

let cachedByTopicId: Record<string, ChallengeQuestion[]> | null = null;
let inflightLoad: Promise<Record<string, ChallengeQuestion[]>> | null = null;

export function loadMcqBank(): Promise<Record<string, ChallengeQuestion[]>> {
  if (cachedByTopicId) {
    return Promise.resolve(cachedByTopicId);
  }
  if (!inflightLoad) {
    inflightLoad = fetch(MCQ_BANK_URL)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Failed to load MCQ bank (${res.status})`);
        }
        return res.json() as Promise<RawMcqBank>;
      })
      .then((bank) => {
        const index: Record<string, ChallengeQuestion[]> = {};
        for (const cat of bank.categories ?? []) {
          for (const topic of cat.topics ?? []) {
            index[topic.topic_id] = convertRawQuestions(topic.questions ?? []);
          }
        }
        cachedByTopicId = index;
        return index;
      })
      .catch((err) => {
        inflightLoad = null;
        throw err;
      });
  }
  return inflightLoad;
}

export function prefetchMcqBank(): void {
  void loadMcqBank().catch(() => {
    // Fallback challenges remain available if network fetch fails.
  });
}

export interface TopicMcqResult {
  questions: ChallengeQuestion[];
  loading: boolean;
  isFromBank: boolean;
  topicCode?: string;
}

export function useTopicMcqs(
  circuitId: string,
  fallbackChallenges: ChallengeQuestion[],
): TopicMcqResult {
  const topicCode = CIRCUIT_ID_TO_MCQ_TOPIC_ID[circuitId];
  const initialFromCache = topicCode && cachedByTopicId ? cachedByTopicId[topicCode] : undefined;

  const [questions, setQuestions] = useState<ChallengeQuestion[]>(
    () => initialFromCache ?? (topicCode ? [] : fallbackChallenges),
  );
  const [loading, setLoading] = useState<boolean>(() => Boolean(topicCode && !initialFromCache));
  const [isFromBank, setIsFromBank] = useState<boolean>(() => Boolean(initialFromCache));

  useEffect(() => {
    if (!topicCode) {
      setQuestions(fallbackChallenges);
      setLoading(false);
      setIsFromBank(false);
      return;
    }

    if (cachedByTopicId && cachedByTopicId[topicCode]?.length) {
      setQuestions(cachedByTopicId[topicCode]);
      setLoading(false);
      setIsFromBank(true);
      return;
    }

    let cancelled = false;
    setLoading(true);

    loadMcqBank()
      .then((bank) => {
        if (cancelled) return;
        const topicQuestions = bank[topicCode];
        if (topicQuestions && topicQuestions.length > 0) {
          setQuestions(topicQuestions);
          setIsFromBank(true);
        } else {
          setQuestions(fallbackChallenges);
          setIsFromBank(false);
        }
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setQuestions(fallbackChallenges);
        setIsFromBank(false);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [circuitId, topicCode, fallbackChallenges]);

  return { questions, loading, isFromBank, topicCode };
}
