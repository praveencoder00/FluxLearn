import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { LearningStageId } from '../core/models/circuit';
import { ANALOG_CIRCUITS } from '../data/analogCircuits';
import { DIGITAL_CIRCUITS } from '../data/digitalCircuits';

export type ElectroGroundMode = 'unified' | 'analog' | 'logic-diagram' | 'board-sim';

export interface TopicMcqProgress {
  circuitId: string;
  selectedAnswers: Record<string, number>;
  answeredCount: number;
  correctCount: number;
  totalCount: number;
  updatedAt: number;
}

export interface ElectroGroundProject {
  id: string;
  name: string;
  description?: string;
  mode: ElectroGroundMode;
  sourceTopicId?: string;
  sourceTopicTitle?: string;
  payload: string;
  componentCount: number;
  createdAt: number;
  updatedAt: number;
}

export type ConceptStageMap = Record<string, Partial<Record<LearningStageId, boolean>>>;

export interface CompletionSummary {
  basicsCompleted: number;
  basicsTotal: number;
  basicsPercent: number;
  analogCompleted: number;
  analogTotal: number;
  analogPercent: number;
  digitalCompleted: number;
  digitalTotal: number;
  digitalPercent: number;
}

export interface UserLearningState {
  basicsCompletedIds: string[];
  conceptStages: ConceptStageMap;
  mcqProgress: Record<string, TopicMcqProgress>;
  projects: ElectroGroundProject[];
}

export const BASICS_TOTAL_MODULES = 14; // 11 components + Breadboard + Ohm/KCL/KVL + Binary/74xx

const LS_BASICS_KEY = 'fluxlearn_basics_progress_v1';
const LS_STAGES_KEY = 'circuitlab_stage_progress_v1';
const LS_MCQ_KEY = 'fluxlearn_mcq_progress_v1';
const LS_PROJECTS_KEY = 'fluxlearn_electro_ground_projects_v1';

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadLocalLearningState(): UserLearningState {
  try {
    const basicsCompletedIds = safeParseJson<string[]>(localStorage.getItem(LS_BASICS_KEY), []);
    const conceptStages = safeParseJson<ConceptStageMap>(localStorage.getItem(LS_STAGES_KEY), {});
    const mcqProgress = safeParseJson<Record<string, TopicMcqProgress>>(
      localStorage.getItem(LS_MCQ_KEY),
      {},
    );
    const projects = safeParseJson<ElectroGroundProject[]>(
      localStorage.getItem(LS_PROJECTS_KEY),
      [],
    );
    return {
      basicsCompletedIds: Array.isArray(basicsCompletedIds) ? basicsCompletedIds : [],
      conceptStages: conceptStages && typeof conceptStages === 'object' ? conceptStages : {},
      mcqProgress: mcqProgress && typeof mcqProgress === 'object' ? mcqProgress : {},
      projects: Array.isArray(projects)
        ? projects.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
        : [],
    };
  } catch {
    return {
      basicsCompletedIds: [],
      conceptStages: {},
      mcqProgress: {},
      projects: [],
    };
  }
}

export function persistLocalBasics(ids: string[]): void {
  try {
    localStorage.setItem(LS_BASICS_KEY, JSON.stringify(ids));
  } catch {
    // ignore quota errors
  }
}

export function persistLocalConceptStages(stages: ConceptStageMap): void {
  try {
    localStorage.setItem(LS_STAGES_KEY, JSON.stringify(stages));
  } catch {
    // ignore quota errors
  }
}

export function persistLocalMcqProgress(mcqMap: Record<string, TopicMcqProgress>): void {
  try {
    localStorage.setItem(LS_MCQ_KEY, JSON.stringify(mcqMap));
  } catch {
    // ignore quota errors
  }
}

export function persistLocalProjects(projects: ElectroGroundProject[]): void {
  try {
    localStorage.setItem(LS_PROJECTS_KEY, JSON.stringify(projects));
  } catch {
    // ignore quota errors
  }
}

export function computeCompletionSummary(state: UserLearningState): CompletionSummary {
  const basicsCompleted = Math.min(state.basicsCompletedIds.length, BASICS_TOTAL_MODULES);
  const basicsPercent = Math.round((basicsCompleted / BASICS_TOTAL_MODULES) * 100);

  const countCompletedTopics = (ids: string[]) => {
    let completed = 0;
    for (const id of ids) {
      const st = state.conceptStages[id];
      const mcq = state.mcqProgress[id];
      const stageCount = st ? Object.values(st).filter(Boolean).length : 0;
      const mastered = Boolean(st?.master) || (mcq && mcq.answeredCount >= 10 && mcq.correctCount / Math.max(1, mcq.answeredCount) >= 0.6);
      if (mastered || stageCount >= 3) {
        completed += 1;
      }
    }
    return completed;
  };

  const analogIds = ANALOG_CIRCUITS.map((c) => c.id);
  const digitalIds = DIGITAL_CIRCUITS.map((c) => c.id);
  const analogCompleted = countCompletedTopics(analogIds);
  const digitalCompleted = countCompletedTopics(digitalIds);

  return {
    basicsCompleted,
    basicsTotal: BASICS_TOTAL_MODULES,
    basicsPercent,
    analogCompleted,
    analogTotal: analogIds.length,
    analogPercent: analogIds.length > 0 ? Math.round((analogCompleted / analogIds.length) * 100) : 0,
    digitalCompleted,
    digitalTotal: digitalIds.length,
    digitalPercent:
      digitalIds.length > 0 ? Math.round((digitalCompleted / digitalIds.length) * 100) : 0,
  };
}

export async function fetchCloudLearningState(uid: string): Promise<UserLearningState | null> {
  if (!isFirebaseConfigured || !db) return null;

  const [basicsSnap, conceptsSnap, mcqSnaps, projSnaps] = await Promise.all([
    getDoc(doc(db, 'users', uid, 'progress', 'basics')),
    getDoc(doc(db, 'users', uid, 'progress', 'concepts')),
    getDocs(query(collection(db, 'users', uid, 'mcqProgress'), limit(60))),
    getDocs(
      query(
        collection(db, 'users', uid, 'electroGroundProjects'),
        orderBy('updatedAt', 'desc'),
        limit(50),
      ),
    ),
  ]);

  const basicsCompletedIds: string[] = basicsSnap.exists()
    ? ((basicsSnap.data().completedIds as string[]) ?? [])
    : [];

  const conceptStages: ConceptStageMap = conceptsSnap.exists()
    ? ((conceptsSnap.data().stages as ConceptStageMap) ?? {})
    : {};

  const mcqProgress: Record<string, TopicMcqProgress> = {};
  mcqSnaps.forEach((snap) => {
    const data = snap.data() as TopicMcqProgress;
    if (data && data.circuitId) {
      mcqProgress[data.circuitId] = data;
    }
  });

  const projects: ElectroGroundProject[] = [];
  projSnaps.forEach((snap) => {
    const data = snap.data() as ElectroGroundProject;
    if (data && data.id) {
      projects.push(data);
    }
  });

  return {
    basicsCompletedIds,
    conceptStages,
    mcqProgress,
    projects: projects.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0)),
  };
}

export function mergeLearningStates(
  local: UserLearningState,
  cloud: UserLearningState,
): UserLearningState {
  const basicsCompletedIds = Array.from(
    new Set([...local.basicsCompletedIds, ...cloud.basicsCompletedIds]),
  );

  const conceptStages: ConceptStageMap = { ...local.conceptStages };
  for (const [circuitId, stages] of Object.entries(cloud.conceptStages)) {
    conceptStages[circuitId] = { ...(conceptStages[circuitId] ?? {}), ...stages };
  }

  const mcqProgress: Record<string, TopicMcqProgress> = { ...local.mcqProgress };
  for (const [circuitId, cloudMcq] of Object.entries(cloud.mcqProgress)) {
    const existing = mcqProgress[circuitId];
    if (!existing || (cloudMcq.updatedAt ?? 0) >= (existing.updatedAt ?? 0)) {
      mcqProgress[circuitId] = cloudMcq;
    }
  }

  const projectMap = new Map<string, ElectroGroundProject>();
  for (const p of local.projects) {
    projectMap.set(p.id, p);
  }
  for (const p of cloud.projects) {
    const existing = projectMap.get(p.id);
    if (!existing || (p.updatedAt ?? 0) >= (existing.updatedAt ?? 0)) {
      projectMap.set(p.id, p);
    }
  }
  const projects = Array.from(projectMap.values()).sort(
    (a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0),
  );

  return { basicsCompletedIds, conceptStages, mcqProgress, projects };
}

export async function syncUserProfileDoc(
  uid: string,
  profile: { email: string | null; displayName: string | null; photoURL: string | null },
  summary: CompletionSummary,
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(
    doc(db, 'users', uid),
    {
      uid,
      email: profile.email ?? '',
      displayName: profile.displayName ?? '',
      photoURL: profile.photoURL ?? '',
      completionSummary: summary,
      updatedAt: Date.now(),
    },
    { merge: true },
  );
}

export async function syncBasicsProgressToCloud(
  uid: string,
  completedIds: string[],
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(
    doc(db, 'users', uid, 'progress', 'basics'),
    {
      completedIds,
      completedCount: completedIds.length,
      totalModules: BASICS_TOTAL_MODULES,
      percent: Math.min(100, Math.round((completedIds.length / BASICS_TOTAL_MODULES) * 100)),
      updatedAt: Date.now(),
    },
    { merge: true },
  );
}

export async function syncConceptStagesToCloud(
  uid: string,
  stages: ConceptStageMap,
  summary: CompletionSummary,
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(
    doc(db, 'users', uid, 'progress', 'concepts'),
    {
      stages,
      analogPercent: summary.analogPercent,
      digitalPercent: summary.digitalPercent,
      updatedAt: Date.now(),
    },
    { merge: true },
  );
}

export async function syncMcqProgressToCloud(
  uid: string,
  progress: TopicMcqProgress,
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(doc(db, 'users', uid, 'mcqProgress', progress.circuitId), progress, {
    merge: true,
  });
}

export async function saveElectroGroundProjectToCloud(
  uid: string,
  project: ElectroGroundProject,
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(doc(db, 'users', uid, 'electroGroundProjects', project.id), project, {
    merge: true,
  });
}

export async function deleteElectroGroundProjectFromCloud(
  uid: string,
  projectId: string,
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await deleteDoc(doc(db, 'users', uid, 'electroGroundProjects', projectId));
}
