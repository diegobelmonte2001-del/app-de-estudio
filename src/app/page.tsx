"use client";

import { useEffect } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Plus,
  Calendar,
  Target,
  BookOpen,
  ArrowUpRight,
  Sparkles,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { useStudyStore } from "@/store/useStudyStore";

export default function HomeLibraryPage() {
  const plans = useStudyStore((s) => s.plans);
  const isLoadingPlans = useStudyStore((s) => s.isLoadingPlans);
  const error = useStudyStore((s) => s.error);
  const fetchPlans = useStudyStore((s) => s.fetchPlans);

  useEffect(() => {
    void fetchPlans();
  }, [fetchPlans]);

  return (
    <div className="min-h-screen bg-[#F5F5F7]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-20 border-b border-black/[0.05] bg-[#F5F5F7]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#2B4EFF] text-white shadow-sm shadow-[#2B4EFF]/30">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[15px] font-bold tracking-[-0.02em] text-[#141416]">
                Astra Local
              </p>
              <p className="text-[11px] font-medium text-zinc-500">
                Preparación de exámenes
              </p>
            </div>
          </div>

          <Link
            href="/nuevo"
            className="inline-flex items-center gap-2 rounded-full bg-[#2B4EFF] px-5 py-2.5 text-xs font-semibold text-white shadow-sm shadow-[#2B4EFF]/25 transition-all hover:bg-[#2140E6] active:scale-[0.98] sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            Nuevo plan de estudio
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
              Tu biblioteca
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-[-0.03em] text-[#141416] sm:text-4xl">
              Planes de estudio
            </h1>
          </div>
          <p className="max-w-md text-sm text-zinc-500">
            Elige una asignatura para continuar tu ruta paso a paso o crea un nuevo plan estructurado desde tus apuntes.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {isLoadingPlans && plans.length === 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="apple-card h-64 animate-pulse p-6"
              >
                <div className="h-3 w-24 rounded-full bg-zinc-200" />
                <div className="mt-3 h-6 w-3/4 rounded-full bg-zinc-200" />
                <div className="mt-8 h-2 w-full rounded-full bg-zinc-100" />
                <div className="mt-10 flex gap-2">
                  <div className="h-7 w-20 rounded-full bg-zinc-100" />
                  <div className="h-7 w-24 rounded-full bg-zinc-100" />
                </div>
              </div>
            ))}
          </div>
        ) : plans.length === 0 ? (
          <div className="apple-card flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-3xl bg-[#2B4EFF]/10 text-[#2B4EFF]">
              <BookOpen className="h-7 w-7" />
            </span>
            <h2 className="mt-5 text-xl font-bold tracking-[-0.02em] text-[#141416]">
              Aún no tienes planes de estudio
            </h2>
            <p className="mt-2 max-w-sm text-sm text-zinc-500">
              Crea tu primer plan con Antigravity o importa un paquete JSON para empezar a estudiar con textos inteligentes, flashcards y simulacros.
            </p>
            <Link
              href="/nuevo"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#141416] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-zinc-800"
            >
              <Plus className="h-4 w-4" />
              Crear mi primer plan
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {plans.map((plan, idx) => {
              const readiness = Math.round(Math.max(0, Math.min(100, plan.readiness)));

              return (
                <motion.div
                  key={plan.slug}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: idx * 0.04 }}
                >
                  <Link
                    href={`/plan/${plan.slug}`}
                    className="apple-card group flex h-full flex-col justify-between p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-[11px] font-semibold tracking-[0.08em] text-[#2B4EFF] uppercase">
                          {plan.subject}
                        </span>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F5F5F7] text-zinc-500 transition-colors group-hover:bg-[#2B4EFF] group-hover:text-white">
                          <ArrowUpRight className="h-4 w-4" />
                        </span>
                      </div>

                      <h2 className="mt-1.5 text-xl leading-snug font-bold tracking-[-0.02em] text-[#141416]">
                        {plan.title}
                      </h2>

                      {plan.description && (
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-500">
                          {plan.description}
                        </p>
                      )}

                      {/* Readiness bar */}
                      <div className="mt-5">
                        <div className="flex items-baseline justify-between">
                          <span className="text-2xl font-bold tracking-[-0.03em] text-[#141416] tabular-nums">
                            {readiness}%
                          </span>
                          <span className="text-[11px] font-semibold tracking-[0.06em] text-zinc-400 uppercase tabular-nums">
                            {plan.completedStepCount}/{plan.stepCount} pasos
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F1F1F4]">
                          <div
                            className="h-full rounded-full bg-[#2B4EFF] transition-all duration-500"
                            style={{ width: `${readiness}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Metadata chips */}
                    <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-black/[0.05] pt-4">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F5F7] px-2.5 py-1 text-[11px] font-semibold text-zinc-600 tabular-nums">
                        <Target className="h-3 w-3 text-zinc-400" />
                        Meta {plan.targetGrade.toFixed(1)}
                      </span>

                      {plan.daysRemaining !== null && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F5F7] px-2.5 py-1 text-[11px] font-semibold text-zinc-600 tabular-nums">
                          <Calendar className="h-3 w-3 text-zinc-400" />
                          {plan.daysRemaining > 0
                            ? `${plan.daysRemaining} d`
                            : plan.daysRemaining === 0
                              ? "Examen hoy"
                              : "Finalizado"}
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F5F7] px-2.5 py-1 text-[11px] font-semibold text-zinc-600 tabular-nums">
                        <BookOpen className="h-3 w-3 text-zinc-400" />
                        {plan.topicCount} temas
                      </span>

                      {plan.dueFlashcardsCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#2B4EFF]/10 px-2.5 py-1 text-[11px] font-semibold text-[#2B4EFF] tabular-nums">
                          <RefreshCw className="h-3 w-3" />
                          {plan.dueFlashcardsCount}
                        </span>
                      )}

                      {plan.unresolvedGapsCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-700 tabular-nums">
                          <AlertTriangle className="h-3 w-3" />
                          {plan.unresolvedGapsCount}
                        </span>
                      )}
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
