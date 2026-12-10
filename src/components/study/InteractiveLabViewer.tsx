"use client";

import { useState } from "react";
import {
  X,
  CheckCircle2,
  FlaskConical,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  Target,
  Compass,
} from "lucide-react";
import { toast } from "sonner";
import type { InteractiveLabStep } from "@/lib/study/schema";
import type { PlanProgress } from "@/lib/study/progress-schema";
import { useStudyStore } from "@/store/useStudyStore";

export interface InteractiveLabViewerProps {
  progress: PlanProgress;
  step: InteractiveLabStep;
  onClose: () => void;
}

const LAB_TYPE_LABELS: Record<InteractiveLabStep["content"]["labType"], string> = {
  simulator: "SIMULADOR INTERACTIVO",
  diagram_2d: "DIAGRAMA 2D INTERACTIVO",
  model_3d: "MODELO 3D INTERACTIVO",
  walkthrough: "LABORATORIO GUIADO",
  calculator: "CALCULADORA CLÍNICA / TÉCNICA",
};

export function InteractiveLabViewer({
  progress,
  step,
  onClose,
}: InteractiveLabViewerProps) {
  const dispatchProgressAction = useStudyStore(
    (state) => state.dispatchProgressAction,
  );
  const [guideOpen, setGuideOpen] = useState(
    step.content.instructions.length > 0 || step.content.learningGoals.length > 0,
  );
  const [isFullscreenFrame, setIsFullscreenFrame] = useState(false);

  const isCompleted = progress.completedStepIds.includes(step.id);

  const handleToggleComplete = async () => {
    await dispatchProgressAction({
      action: "complete_step",
      stepId: step.id,
      completed: !isCompleted,
    });
    toast.success(
      !isCompleted
        ? "Laboratorio completado y sumado a tu preparación"
        : "Laboratorio marcado como pendiente",
    );
  };

  return (
    <div className="flex h-full flex-col bg-[#F5F5F7]">
      {/* Top Bar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] bg-white px-5 py-3.5 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2B4EFF]/10 text-[#2B4EFF]">
            <FlaskConical className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] font-bold tracking-[0.08em] text-[#2B4EFF] uppercase">
              {LAB_TYPE_LABELS[step.content.labType]}
            </span>
            <h2 className="truncate text-base font-bold tracking-[-0.02em] text-[#141416] sm:text-lg">
              {step.content.title}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsFullscreenFrame((prev) => !prev)}
            className="hidden cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.08] bg-[#F5F5F7] px-3 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-200/70 sm:inline-flex"
          >
            {isFullscreenFrame ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                <span>Vista normal</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Ampliar</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleComplete}
            className={[
              "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all",
              isCompleted
                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                : "bg-[#2B4EFF] text-white hover:bg-[#1f3fe6]",
            ].join(" ")}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{isCompleted ? "Completado" : "Marcar completado"}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar laboratorio"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#F5F5F7] text-zinc-600 transition-colors hover:bg-zinc-200 hover:text-[#141416]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
      </header>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-8">
        <div
          className={[
            "mx-auto flex flex-col gap-4",
            isFullscreenFrame ? "max-w-[1400px]" : "max-w-[1100px]",
          ].join(" ")}
        >
          {/* Collapsible Learning Goals & Instructions */}
          {(step.content.learningGoals.length > 0 ||
            step.content.instructions.length > 0) && (
            <div className="rounded-[24px] border border-black/[0.05] bg-white px-5 py-3.5 shadow-xs">
              <button
                type="button"
                onClick={() => setGuideOpen((prev) => !prev)}
                className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
              >
                <div className="flex items-center gap-2">
                  <Compass className="h-4 w-4 text-[#2B4EFF]" />
                  <span className="text-xs font-bold tracking-[0.06em] text-[#141416] uppercase">
                    Guía de exploración y objetivos
                  </span>
                  {step.content.subtitle && (
                    <span className="hidden text-xs text-zinc-500 sm:inline">
                      · {step.content.subtitle}
                    </span>
                  )}
                </div>
                {guideOpen ? (
                  <ChevronUp className="h-4 w-4 text-zinc-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-zinc-400" />
                )}
              </button>

              {guideOpen && (
                <div className="mt-3.5 grid gap-4 border-t border-black/[0.05] pt-3.5 md:grid-cols-2">
                  {step.content.learningGoals.length > 0 && (
                    <div>
                      <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.06em] text-zinc-500 uppercase">
                        <Target className="h-3.5 w-3.5 text-emerald-600" />
                        Qué vas a dominar
                      </p>
                      <ul className="space-y-1 text-xs leading-relaxed text-zinc-700">
                        {step.content.learningGoals.map((goal, idx) => (
                          <li key={idx} className="flex gap-2">
                            <span className="text-emerald-600">•</span>
                            <span>{goal}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {step.content.instructions.length > 0 && (
                    <div>
                      <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.06em] text-zinc-500 uppercase">
                        <FlaskConical className="h-3.5 w-3.5 text-[#2B4EFF]" />
                        Prueba esto en el simulador
                      </p>
                      <ol className="space-y-1 text-xs leading-relaxed text-zinc-700">
                        {step.content.instructions.map((inst, idx) => (
                          <li key={idx} className="flex gap-2">
                            <span className="font-bold text-[#2B4EFF]">
                              {idx + 1}.
                            </span>
                            <span>{inst}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Sandboxed Interactive HTML Viewport */}
          <div className="overflow-hidden rounded-[28px] border border-black/[0.06] bg-white shadow-sm">
            <iframe
              src={step.content.labPath}
              title={step.content.title}
              sandbox="allow-scripts"
              className="w-full border-0 bg-white"
              style={{
                height: isFullscreenFrame
                  ? "calc(100vh - 180px)"
                  : `${step.content.heightPx}px`,
                minHeight: "420px",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
