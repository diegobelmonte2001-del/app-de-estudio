"use client";

import { create } from "zustand";
import type {
  PlanSummary,
  StudyPlan,
  UpdatePlanMeta,
} from "@/lib/study/schema";
import type { PlanProgress, ProgressAction } from "@/lib/study/progress-schema";
import { applyProgressAction } from "@/lib/study/algorithms";

export type StudyTab = "path" | "progress";

interface StudyStoreState {
  plans: PlanSummary[];
  activePlan: StudyPlan | null;
  progress: PlanProgress | null;
  activeTab: StudyTab;
  activeTopicId: string | null;
  activeStepId: string | null;
  isLoadingPlans: boolean;
  isLoadingPlan: boolean;
  isSaving: boolean;
  error: string | null;

  fetchPlans: () => Promise<void>;
  loadPlan: (slug: string) => Promise<void>;
  setActiveTab: (tab: StudyTab) => void;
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
      set({
        activePlan: data.plan,
        progress: data.progress,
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
      set({ progress: data.progress, isSaving: false });
    } catch (err) {
      set({
        progress: previousProgress,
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
