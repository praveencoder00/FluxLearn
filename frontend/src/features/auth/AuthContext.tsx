import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../../lib/firebase';
import { LearningStageId } from '../../core/models/circuit';
import {
  CompletionSummary,
  ElectroGroundMode,
  ElectroGroundProject,
  TopicMcqProgress,
  UserLearningState,
  computeCompletionSummary,
  deleteElectroGroundProjectFromCloud,
  fetchCloudLearningState,
  loadLocalLearningState,
  mergeLearningStates,
  persistLocalBasics,
  persistLocalConceptStages,
  persistLocalMcqProgress,
  persistLocalProjects,
  saveElectroGroundProjectToCloud,
  syncBasicsProgressToCloud,
  syncConceptStagesToCloud,
  syncMcqProgressToCloud,
  syncUserProfileDoc,
} from '../../services/userProgressService';

interface SaveProjectInput {
  id?: string;
  name: string;
  description?: string;
  mode: ElectroGroundMode;
  sourceTopicId?: string;
  sourceTopicTitle?: string;
  payload: string;
  componentCount: number;
}

interface AuthContextValue {
  user: User | null;
  authLoading: boolean;
  firebaseReady: boolean;
  syncing: boolean;
  learningState: UserLearningState;
  completionSummary: CompletionSummary;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (name: string, email: string, password: string) => Promise<void>;
  signInGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  markBasicsModuleDone: (moduleId: string) => void;
  markConceptStageDone: (circuitId: string, stage: LearningStageId) => void;
  saveTopicMcqProgress: (progress: Omit<TopicMcqProgress, 'updatedAt'>) => void;
  saveElectroGroundProject: (input: SaveProjectInput) => Promise<ElectroGroundProject>;
  deleteElectroGroundProject: (projectId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isFirebaseConfigured);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [learningState, setLearningState] = useState<UserLearningState>(() =>
    loadLocalLearningState(),
  );

  const completionSummary = useMemo(
    () => computeCompletionSummary(learningState),
    [learningState],
  );

  // Subscribe to Firebase Auth & hydrate user's cloud data on sign-in
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);

      if (!nextUser) {
        return;
      }

      setSyncing(true);
      try {
        const local = loadLocalLearningState();
        const cloud = await fetchCloudLearningState(nextUser.uid);
        const merged = cloud ? mergeLearningStates(local, cloud) : local;
        setLearningState(merged);
        persistLocalBasics(merged.basicsCompletedIds);
        persistLocalConceptStages(merged.conceptStages);
        persistLocalMcqProgress(merged.mcqProgress);
        persistLocalProjects(merged.projects);

        const summary = computeCompletionSummary(merged);
        await syncUserProfileDoc(
          nextUser.uid,
          {
            email: nextUser.email,
            displayName: nextUser.displayName,
            photoURL: nextUser.photoURL,
          },
          summary,
        );

        // Push any local-only progress up to cloud so both devices stay in sync
        await Promise.all([
          syncBasicsProgressToCloud(nextUser.uid, merged.basicsCompletedIds),
          syncConceptStagesToCloud(nextUser.uid, merged.conceptStages, summary),
        ]);
      } catch (err) {
        console.warn('Firestore initial sync skipped:', err);
      } finally {
        setSyncing(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const signInEmail = useCallback(async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase is not configured yet.');
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signUpEmail = useCallback(async (name: string, email: string, password: string) => {
    if (!auth) throw new Error('Firebase is not configured yet.');
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
  }, []);

  const signInGoogle = useCallback(async () => {
    if (!auth) throw new Error('Firebase is not configured yet.');
    await signInWithPopup(auth, googleProvider);
  }, []);

  const logout = useCallback(async () => {
    if (!auth) return;
    await signOut(auth);
  }, []);

  const markBasicsModuleDone = useCallback(
    (moduleId: string) => {
      setLearningState((prev) => {
        if (prev.basicsCompletedIds.includes(moduleId)) return prev;
        const nextIds = [...prev.basicsCompletedIds, moduleId];
        const nextState = { ...prev, basicsCompletedIds: nextIds };
        persistLocalBasics(nextIds);
        if (user) {
          const summary = computeCompletionSummary(nextState);
          void syncBasicsProgressToCloud(user.uid, nextIds).catch(() => {});
          void syncUserProfileDoc(
            user.uid,
            { email: user.email, displayName: user.displayName, photoURL: user.photoURL },
            summary,
          ).catch(() => {});
        }
        return nextState;
      });
    },
    [user],
  );

  const markConceptStageDone = useCallback(
    (circuitId: string, stage: LearningStageId) => {
      setLearningState((prev) => {
        if (prev.conceptStages[circuitId]?.[stage]) return prev;
        const nextStages = {
          ...prev.conceptStages,
          [circuitId]: { ...(prev.conceptStages[circuitId] ?? {}), [stage]: true },
        };
        const nextState = { ...prev, conceptStages: nextStages };
        persistLocalConceptStages(nextStages);
        if (user) {
          const summary = computeCompletionSummary(nextState);
          void syncConceptStagesToCloud(user.uid, nextStages, summary).catch(() => {});
          void syncUserProfileDoc(
            user.uid,
            { email: user.email, displayName: user.displayName, photoURL: user.photoURL },
            summary,
          ).catch(() => {});
        }
        return nextState;
      });
    },
    [user],
  );

  const saveTopicMcqProgress = useCallback(
    (progress: Omit<TopicMcqProgress, 'updatedAt'>) => {
      const entry: TopicMcqProgress = {
        ...progress,
        updatedAt: Date.now(),
      };
      setLearningState((prev) => {
        const nextMcq = { ...prev.mcqProgress, [progress.circuitId]: entry };
        const nextState = { ...prev, mcqProgress: nextMcq };
        persistLocalMcqProgress(nextMcq);
        if (user) {
          const summary = computeCompletionSummary(nextState);
          void syncMcqProgressToCloud(user.uid, entry).catch(() => {});
          void syncUserProfileDoc(
            user.uid,
            { email: user.email, displayName: user.displayName, photoURL: user.photoURL },
            summary,
          ).catch(() => {});
        }
        return nextState;
      });
    },
    [user],
  );

  const saveElectroGroundProject = useCallback(
    async (input: SaveProjectInput): Promise<ElectroGroundProject> => {
      const now = Date.now();
      const existing = input.id
        ? learningState.projects.find((p) => p.id === input.id)
        : undefined;

      const project: ElectroGroundProject = {
        id:
          existing?.id ??
          input.id ??
          `eg_${now.toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
        name: input.name.trim().slice(0, 120) || 'Untitled Electro-Ground Circuit',
        description: input.description?.trim().slice(0, 260) ?? '',
        mode: input.mode,
        sourceTopicId: input.sourceTopicId,
        sourceTopicTitle: input.sourceTopicTitle,
        payload: input.payload,
        componentCount: input.componentCount,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };

      setLearningState((prev) => {
        const filtered = prev.projects.filter((p) => p.id !== project.id);
        const nextProjects = [project, ...filtered];
        persistLocalProjects(nextProjects);
        return { ...prev, projects: nextProjects };
      });

      if (user) {
        await saveElectroGroundProjectToCloud(user.uid, project);
      }

      return project;
    },
    [learningState.projects, user],
  );

  const deleteElectroGroundProject = useCallback(
    async (projectId: string) => {
      setLearningState((prev) => {
        const nextProjects = prev.projects.filter((p) => p.id !== projectId);
        persistLocalProjects(nextProjects);
        return { ...prev, projects: nextProjects };
      });
      if (user) {
        await deleteElectroGroundProjectFromCloud(user.uid, projectId);
      }
    },
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authLoading,
      firebaseReady: isFirebaseConfigured,
      syncing,
      learningState,
      completionSummary,
      signInEmail,
      signUpEmail,
      signInGoogle,
      logout,
      markBasicsModuleDone,
      markConceptStageDone,
      saveTopicMcqProgress,
      saveElectroGroundProject,
      deleteElectroGroundProject,
    }),
    [
      user,
      authLoading,
      syncing,
      learningState,
      completionSummary,
      signInEmail,
      signUpEmail,
      signInGoogle,
      logout,
      markBasicsModuleDone,
      markConceptStageDone,
      saveTopicMcqProgress,
      saveElectroGroundProject,
      deleteElectroGroundProject,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
