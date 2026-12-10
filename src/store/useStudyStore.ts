"use client";

import { create } from "zustand";
import type {
  PlanSummary,
  StudyPlan,
  UpdatePlanMeta,
} from "@/lib/study/schema";
import {
  PlanProgressSchema,
  type PlanProgress,
  type ProgressAction,
} from "@/lib/study/progress-schema";
import { applyProgressAction } from "@/lib/study/algorithms";

const LOCAL_PROGRESS_PREFIX = "astra-local-progress:";

function readLocalProgress(slug: string): PlanProgress | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${LOCAL_PROGRESS_PREFIX}${slug}`);
    if (!raw) return null;
    const parsed = PlanProgressSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function writeLocalProgress(slug: string, progress: PlanProgress): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${LOCAL_PROGRESS_PREFIX}${slug}`,
      JSON.stringify(progress),
    );
  } catch {
    // Ignore storage quota / private-browsing errors
  }
}

export type StudyTab = "path" | "progress";

interface StudyStoreState {
  plans: PlanSummary[];
  activePlan: StudyPlan | null;
  progress: PlanProgress | null;
  activeTab: StudyTab;
  sprintMode8020: boolean;
  activeTopicId: string | null;
  activeStepId: string | null;
  isLoadingPlans: boolean;
  isLoadingPlan: boolean;
  isSaving: boolean;
  error: string | null;

  fetchPlans: () => Promise<void>;
  loadPlan: (slug: string) => Promise<void>;
  setActiveTab: (tab: StudyTab) => void;
  toggleSprintMode8020: () => void;
  openStep: (topicId: string, stepId: string) => void;
  closeStep: () => void;
  dispatchProgressAction: (action: ProgressAction) => Promise<void>;
  updatePlanMeta: (slug: string, patch: UpdatePlanMeta) => Promise<void>;
  importPlan: (plan: StudyPlan) => Promise<StudyPlan>;
  deletePlan: (slug: string) => Promise<void>;
  clearError: () => void;
}

export const useStudyStore = create<StudyStoreState>((set, get) => ({
  plans: [],
  activePlan: null,
  progress: null,
  activeTab: "path",
  sprintMode8020: false,
  activeTopicId: null,
  activeStepId: null,
  isLoadingPlans: false,
  isLoadingPlan: false,
  isSaving: false,
  error: null,

  fetchPlans: async () => {
    set({ isLoadingPlans: true, error: null });
    try {
      const response = await fetch("/api/plans", { cache: "no-store" });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error ?? "No se pudieron cargar los planes");
      }
      const data = (await response.json()) as { plans: PlanSummary[] };
      set({ plans: data.plans, isLoadingPlans: false });
    } catch (err) {
      set({
        isLoadingPlans: false,
        error: err instanceof Error ? err.message : "Error al cargar planes",
      });
    }
  },

  loadPlan: async (slug: string) => {
    set({ isLoadingPlan: true, error: null });
    try {
      const response = await fetch(`/api/plans/${encodeURIComponent(slug)}`, {
        cache: "no-store",
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error ?? "No se pudo cargar el plan de estudio");
      }
      const data = (await response.json()) as {
        plan: StudyPlan;
        progress: PlanProgress;
      };
      const localProgress = readLocalProgress(slug);
      const effectiveProgress =
        localProgress && localProgress.updatedAt >= data.progress.updatedAt
          ? localProgress
          : data.progress;
      set({
        activePlan: data.plan,
        progress: effectiveProgress,
        activeTopicId: null,
        activeStepId: null,
        isLoadingPlan: false,
      });
    } catch (err) {
      set({
        isLoadingPlan: false,
        error: err instanceof Error ? err.message : "Error al cargar el plan",
      });
    }
  },

  setActiveTab: (tab: StudyTab) => {
    set({ activeTab: tab });
  },

  toggleSprintMode8020: () => {
    set((state) => ({ sprintMode8020: !state.sprintMode8020 }));
  },

  openStep: (topicId: string, stepId: string) => {
    set({ activeTopicId: topicId, activeStepId: stepId });
  },

  closeStep: () => {
    set({ activeTopicId: null, activeStepId: null });
  },

  dispatchProgressAction: async (action: ProgressAction) => {
    const { activePlan, progress } = get();
    if (!activePlan || !progress) return;

    const previousProgress = progress;
    const optimisticProgress = applyProgressAction(activePlan, progress, action);
    writeLocalProgress(activePlan.slug, optimisticProgress);
    set({ progress: optimisticProgress, isSaving: true, error: null });

    try {
      const response = await fetch(
        `/api/plans/${encodeURIComponent(activePlan.slug)}/progress`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(action),
        },
      );
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error ?? "No se pudo guardar el progreso");
      }
      const data = (await response.json()) as { progress: PlanProgress };
      writeLocalProgress(activePlan.slug, data.progress);
      set({ progress: data.progress, isSaving: false });
    } catch (err) {
      // Keep localStorage progress intact even if remote persistence fails
      set({
        progress: readLocalProgress(activePlan.slug) ?? previousProgress,
        isSaving: false,
        error:
          err instanceof Error ? err.message : "Error al guardar el progreso",
      });
    }
  },

  updatePlanMeta: async (slug: string, patch: UpdatePlanMeta) => {
    set({ isSaving: true, error: null });
    try {
      const response = await fetch(`/api/plans/${encodeURIComponent(slug)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error ?? "No se pudo actualizar el plan");
      }
      const data = (await response.json()) as { plan: StudyPlan };
      set((state) => ({
        activePlan:
          state.activePlan?.slug === slug ? data.plan : state.activePlan,
        isSaving: false,
      }));
      await get().fetchPlans();
    } catch (err) {
      set({
        isSaving: false,
        error:
          err instanceof Error ? err.message : "Error al actualizar el plan",
      });
    }
  },

  importPlan: async (plan: StudyPlan) => {
    set({ isSaving: true, error: null });
    try {
      const response = await fetch("/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(plan),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error ?? "No se pudo importar el plan");
      }
      const data = (await response.json()) as {
        plan: StudyPlan;
        progress: PlanProgress;
      };
      set({
        activePlan: data.plan,
        progress: data.progress,
        isSaving: false,
      });
      await get().fetchPlans();
      return data.plan;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Error al importar el plan";
      set({ isSaving: false, error: message });
      throw new Error(message);
    }
  },

  deletePlan: async (slug: string) => {
    set({ isSaving: true, error: null });
    try {
      const response = await fetch(`/api/plans/${encodeURIComponent(slug)}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error ?? "No se pudo eliminar el plan");
      }
      set((state) => ({
        plans: state.plans.filter((p) => p.slug !== slug),
        activePlan: state.activePlan?.slug === slug ? null : state.activePlan,
        progress: state.activePlan?.slug === slug ? null : state.progress,
        isSaving: false,
      }));
    } catch (err) {
      set({
        isSaving: false,
        error: err instanceof Error ? err.message : "Error al eliminar el plan",
      });
    }
  },

  clearError: () => set({ error: null }),
}));
