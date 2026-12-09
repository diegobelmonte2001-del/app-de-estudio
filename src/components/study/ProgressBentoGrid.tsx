"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import {
  AlertTriangle,
  RefreshCw,
  TrendingUp,
  FileCheck2,
  X,
  Copy,
  CheckCircle2,
  ChevronRight,
  Calendar,
  Sparkles,
} from "lucide-react";

export interface KnowledgeGapView {
  id: string;
  topicId: string;
  topicTitle: string;
  concept: string;
  source?: string;
  resolved: boolean;
  createdAt?: string;
}

export interface ProgressBentoGridProps {
  planTitle: string;
  subject: string;
  gaps: KnowledgeGapView[];
  weakestTopicTitle: string | null;
  dueFlashcardsCount: number;
  projectedGrade: number;
  targetGrade: number;
  daysRemaining: number | null;
  mockExamCount: number;
  bestMockScore: number | null;
  hasMockExams: boolean;
  onResolveGap: (gapId: string) => void;
  onStartReview: () => void;
  onStartMockExam: () => void;
}

export function ProgressBentoGrid({
  planTitle,
  subject,
  gaps,
  weakestTopicTitle,
  dueFlashcardsCount,
  projectedGrade,
  targetGrade,
  daysRemaining,
  mockExamCount,
  bestMockScore,
  hasMockExams,
  onResolveGap,
  onStartReview,
  onStartMockExam,
}: ProgressBentoGridProps) {
  const [gapsDrawerOpen, setGapsDrawerOpen] = useState(false);

  const pendingGaps = gaps.filter((g) => !g.resolved);
  const resolvedGaps = gaps.filter((g) => g.resolved);
  const onTrack = projectedGrade >= targetGrade;
  const gradeProgressPct = Math.min(100, Math.max(0, (projectedGrade / 10) * 100));
  const targetMarkerPct = Math.min(100, Math.max(0, (targetGrade / 10) * 100));

  const copyGapsForAntigravity = async () => {
    const list =
      pendingGaps.length > 0
        ? pendingGaps
            .map(
              (g, i) =>
                `${i + 1}. [${g.topicTitle}] ${g.concept}${g.source ? ` (origen: ${g.source})` : ""}`
            )
            .join("\n")
        : "No hay lagunas pendientes actualmente.";

    const prompt = [
      `Actúa como tutor experto en ${subject} para el plan "${planTitle}".`,
      `He detectado las siguientes lagunas de conocimiento durante mi estudio:`,
      list,
      ``,
      `Por favor:`,
      `1. Explícame cada concepto de forma clara, intuitiva y con ejemplos prácticos.`,
      `2. Señala las trampas típicas de examen relacionadas con estos puntos.`,
      `3. Genera 5 flashcards de refuerzo y 3 preguntas tipo test con justificación para consolidarlos.`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(prompt);
      toast.success("Prompt de lagunas copiado para Antigravity");
    } catch {
      toast.error("No se pudo copiar al portapapeles");
    }
  };

  return (
    <section aria-labelledby="progress-bento-heading" className="mt-6">
      <div className="mb-3.5 flex items-center justify-between px-1">
        <h2
          id="progress-bento-heading"
          className="text-[17px] font-semibold tracking-[-0.02em] text-[#141416]"
        >
          Más sobre tu progreso
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* 1. Lagunas de conocimiento */}
        <button
          type="button"
          onClick={() => setGapsDrawerOpen(true)}
          className="apple-card group flex cursor-pointer flex-col justify-between p-5 text-left transition-all hover:-translate-y-0.5 hover:shadow-md"
        >
          <div className="flex w-full items-start justify-between gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <ChevronRight className="h-4 w-4 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#141416]" />
          </div>

          <div className="mt-4">
            <p className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
              Lagunas de conocimiento
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-bold tracking-[-0.03em] text-[#141416] tabular-nums">
                {pendingGaps.length}
              </span>
              <span className="text-xs font-medium text-zinc-500">
                {pendingGaps.length === 1 ? "pendiente" : "pendientes"}
              </span>
            </div>
            <p className="mt-2 line-clamp-1 text-xs text-zinc-500">
              {weakestTopicTitle
                ? `Punto débil: ${weakestTopicTitle}`
                : "Sin puntos débiles detectados"}
            </p>
          </div>
        </button>

        {/* 2. Repaso SM-2 */}
        <div className="apple-card flex flex-col justify-between p-5">
          <div className="flex items-start justify-between gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#2B4EFF]/10 text-[#2B4EFF]">
              <RefreshCw className="h-5 w-5" />
            </span>
            {dueFlashcardsCount > 0 && (
              <span className="rounded-full bg-[#2B4EFF]/10 px-2.5 py-1 text-[11px] font-semibold text-[#2B4EFF]">
                SM-2 activo
              </span>
            )}
          </div>

          <div className="mt-4">
            <p className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
              Repaso
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-bold tracking-[-0.03em] text-[#141416] tabular-nums">
                {dueFlashcardsCount}
              </span>
              <span className="text-xs font-medium text-zinc-500">
                {dueFlashcardsCount === 1 ? "tarjeta pendiente" : "tarjetas pendientes"}
              </span>
            </div>

            <div className="mt-3">
              <button
                type="button"
                onClick={onStartReview}
                disabled={dueFlashcardsCount === 0}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#141416] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {dueFlashcardsCount > 0 ? "Repasar ahora" : "Al día"}
              </button>
            </div>
          </div>
        </div>

        {/* 3. Previsión */}
        <div className="apple-card flex flex-col justify-between p-5">
          <div className="flex items-start justify-between gap-3">
            <span
              className={[
                "flex h-10 w-10 items-center justify-center rounded-2xl",
                onTrack
                  ? "bg-emerald-500/10 text-emerald-600"
                  : "bg-indigo-500/10 text-indigo-600",
              ].join(" ")}
            >
              <TrendingUp className="h-5 w-5" />
            </span>

            {daysRemaining !== null && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F5F7] px-2.5 py-1 text-[11px] font-semibold text-zinc-600 tabular-nums">
                <Calendar className="h-3 w-3" />
                {daysRemaining > 0
                  ? `${daysRemaining} d`
                  : daysRemaining === 0
                    ? "Hoy"
                    : "Pasado"}
              </span>
            )}
          </div>

          <div className="mt-4">
            <p className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
              Previsión
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-bold tracking-[-0.03em] text-[#141416] tabular-nums">
                {projectedGrade.toFixed(1)}
              </span>
              <span className="text-sm font-medium text-zinc-400">/ 10</span>
              <span className="ml-auto text-xs font-medium text-zinc-500 tabular-nums">
                Meta: {targetGrade.toFixed(1)}
              </span>
            </div>

            {/* Grade vs target bar */}
            <div className="relative mt-3 h-2 w-full overflow-hidden rounded-full bg-[#F1F1F4]">
              <div
                className={[
                  "h-full rounded-full transition-all duration-500",
                  onTrack ? "bg-emerald-500" : "bg-[#2B4EFF]",
                ].join(" ")}
                style={{ width: `${gradeProgressPct}%` }}
              />
              <span
                aria-hidden="true"
                title={`Objetivo ${targetGrade}/10`}
                className="absolute top-0 bottom-0 w-0.5 bg-[#141416]/60"
                style={{ left: `${targetMarkerPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* 4. Simulacros */}
        <div className="apple-card flex flex-col justify-between p-5">
          <div className="flex items-start justify-between gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-zinc-900/[0.06] text-[#141416]">
              <FileCheck2 className="h-5 w-5" />
            </span>
            {bestMockScore !== null && (
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 tabular-nums">
                Mejor: {bestMockScore.toFixed(1)}/10
              </span>
            )}
          </div>

          <div className="mt-4">
            <p className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
              Simulacros
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-bold tracking-[-0.03em] text-[#141416] tabular-nums">
                {mockExamCount}
              </span>
              <span className="text-xs font-medium text-zinc-500">
                {mockExamCount === 1 ? "realizado" : "realizados"}
              </span>
            </div>

            <div className="mt-3">
              <button
                type="button"
                onClick={onStartMockExam}
                disabled={!hasMockExams}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#2B4EFF] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2140E6] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500"
              >
                <FileCheck2 className="h-3.5 w-3.5" />
                {hasMockExams ? "Iniciar simulacro" : "Sin simulacros"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Knowledge Gaps Drawer */}
      <AnimatePresence>
        {gapsDrawerOpen && (
          <div
            className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-xs"
            onClick={() => setGapsDrawerOpen(false)}
          >
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 340, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-md flex-col bg-[#F5F5F7] shadow-2xl"
              aria-label="Lagunas de conocimiento"
            >
              <div className="flex items-center justify-between border-b border-black/[0.06] bg-white px-6 py-5">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.08em] text-amber-600 uppercase">
                    Diagnóstico activo
                  </p>
                  <h3 className="text-lg font-bold tracking-[-0.02em] text-[#141416]">
                    Lagunas de conocimiento
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setGapsDrawerOpen(false)}
                  aria-label="Cerrar panel de lagunas"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#F5F5F7] text-zinc-600 transition-colors hover:bg-zinc-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5">
                {pendingGaps.length > 0 && (
                  <button
                    type="button"
                    onClick={copyGapsForAntigravity}
                    className="mb-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#2B4EFF] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#2140E6]"
                  >
                    <Sparkles className="h-4 w-4" />
                    Copiar lagunas para Antigravity
                    <Copy className="h-3.5 w-3.5 opacity-80" />
                  </button>
                )}

                {pendingGaps.length === 0 ? (
                  <div className="apple-card flex flex-col items-center px-6 py-10 text-center">
                    <CheckCircle2 className="h-10 w-10 text-emerald-500" />
                    <p className="mt-3 text-sm font-semibold text-[#141416]">
                      Cero lagunas pendientes
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Las preguntas falladas en quizzes, textos inteligentes o simulacros aparecerán aquí automáticamente.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {pendingGaps.map((gap) => (
                      <div
                        key={gap.id}
                        className="apple-card flex flex-col gap-3 p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.06em] text-amber-700 uppercase">
                            {gap.topicTitle}
                          </span>
                          {gap.source && (
                            <span className="text-[11px] text-zinc-400">
                              {gap.source}
                            </span>
                          )}
                        </div>
                        <p className="text-sm leading-relaxed font-medium text-[#141416]">
                          {gap.concept}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            onResolveGap(gap.id);
                            toast.success("Laguna marcada como resuelta");
                          }}
                          className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.08] bg-[#F5F5F7] px-3 py-1.5 text-xs font-semibold text-[#141416] transition-colors hover:bg-emerald-500 hover:text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Marcar resuelta
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {resolvedGaps.length > 0 && (
                  <div className="mt-6">
                    <p className="mb-2.5 px-1 text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
                      Resueltas ({resolvedGaps.length})
                    </p>
                    <div className="flex flex-col gap-2">
                      {resolvedGaps.map((gap) => (
                        <div
                          key={gap.id}
                          className="rounded-2xl border border-black/[0.04] bg-white/70 px-4 py-3 opacity-75"
                        >
                          <p className="text-xs font-medium text-zinc-500 line-through">
                            {gap.concept}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
