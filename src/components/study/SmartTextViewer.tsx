"use client";

import { useState, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { motion, AnimatePresence } from "motion/react";
import {
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  X,
  Check,
  CheckCircle2,
  XCircle,
  Sparkles,
  FileText,
  BookOpen,
  Award,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import type {
  SmartTextStep,
  StudyPlan,
  StudySource,
} from "@/lib/study/schema";
import type { PlanProgress } from "@/lib/study/progress-schema";
import { useStudyStore } from "@/store/useStudyStore";

export interface SmartTextViewerProps {
  plan: StudyPlan;
  progress: PlanProgress;
  topicId: string;
  step: SmartTextStep;
  onClose: () => void;
}

type ViewMode = "cover" | "reader" | "complete";

function normalizeInlineMath(text: string): string {
  return text.replace(/\$([^$\n]{1,100})\$/g, (_match, expr: string) =>
    expr
      .replace(/\\rightarrow|\\to/g, "→")
      .replace(/\\approx/g, "≈")
      .replace(/\\times/g, "×")
      .replace(/\\Delta/g, "Δ")
      .replace(/\\Pi/g, "Π")
      .replace(/\\pm/g, "±")
      .replace(/\\le/g, "≤")
      .replace(/\\ge/g, "≥")
      .replace(/\^\{([^}]+)\}/g, "$1")
      .replace(/_\{([^}]+)\}/g, "$1")
      .replace(/[{}]/g, "")
      .trim(),
  );
}

function extractSprintSummaryMarkdown(markdown: string): string {
  const normalized = normalizeInlineMath(markdown);
  const blocks = normalized.split(/\n{2,}/);
  const kept: string[] = [];

  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) continue;
    const lines = trimmed.split("\n");
    const isTable =
      lines.length >= 2 &&
      lines[0].includes("|") &&
      /\|?\s*:?-{3,}:?\s*\|/.test(lines[1]);

    if (isTable || trimmed.startsWith("#")) {
      kept.push(trimmed);
      continue;
    }

    const bulletLines = lines.filter((l) => /^\s*[-*+]\s+/.test(l) || /^\s*\d+\.\s+/.test(l));
    if (bulletLines.length > 0) {
      kept.push(bulletLines.slice(0, 6).join("\n"));
    }
  }

  if (kept.length > 0) {
    return kept.join("\n\n");
  }
  return normalized;
}

function extractPreview(markdown: string): string {
  const cleaned = markdown
    .replace(/```[\s\S]*?```/g, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^[-*+]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length <= 180) return cleaned;
  return `${cleaned.slice(0, 177).trimEnd()}…`;
}

export function SmartTextViewer({
  plan,
  progress,
  topicId,
  step,
  onClose,
}: SmartTextViewerProps) {
  const dispatchProgressAction = useStudyStore(
    (state) => state.dispatchProgressAction,
  );
  const sprintMode8020 = useStudyStore((state) => state.sprintMode8020);
  const toggleSprintMode8020 = useStudyStore(
    (state) => state.toggleSprintMode8020,
  );

  const allSections = step.content.sections;
  const hasCoreTagged = allSections.some((s) => s.priority === "core_20");
  const sections = useMemo(
    () =>
      sprintMode8020 && hasCoreTagged
        ? allSections.filter((s) => s.priority === "core_20")
        : allSections,
    [allSections, hasCoreTagged, sprintMode8020],
  );
  const isBookmarked = progress.bookmarkedStepIds.includes(step.id);

  const firstUnfinishedIndex = useMemo(() => {
    const idx = sections.findIndex(
      (s) => !progress.completedSectionIds.includes(s.id),
    );
    return idx >= 0 ? idx : 0;
  }, [sections, progress.completedSectionIds]);

  const [mode, setMode] = useState<ViewMode>("cover");
  const [currentIndex, setCurrentIndex] = useState<number>(firstUnfinishedIndex);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [expandedSectionId, setExpandedSectionId] = useState<string | null>(
    sections[0]?.id ?? null,
  );
  const [inlineAnswers, setInlineAnswers] = useState<Record<string, number>>(
    {},
  );

  const relevantSources = useMemo<StudySource[]>(() => {
    if (step.content.sourceIds.length > 0) {
      const matched = plan.sources.filter((src) =>
        step.content.sourceIds.includes(src.id),
      );
      if (matched.length > 0) return matched;
    }
    const topic = plan.topics.find((t) => t.id === topicId);
    if (topic && topic.sourceIds.length > 0) {
      const matched = plan.sources.filter((src) =>
        topic.sourceIds.includes(src.id),
      );
      if (matched.length > 0) return matched;
    }
    return plan.sources;
  }, [plan.sources, plan.topics, step.content.sourceIds, topicId]);

  const completedCount = useMemo(
    () =>
      sections.filter((s) => progress.completedSectionIds.includes(s.id)).length,
    [sections, progress.completedSectionIds],
  );

  const currentSection = sections[currentIndex] ?? sections[0];

  const handleToggleBookmark = async () => {
    await dispatchProgressAction({
      action: "toggle_bookmark",
      stepId: step.id,
    });
    toast.success(
      isBookmarked ? "Quitado de marcadores" : "Guardado en marcadores",
    );
  };

  const handleStartReading = (startIdx?: number) => {
    setCurrentIndex(startIdx ?? firstUnfinishedIndex);
    setMode("reader");
  };

  const handleInlineCheckSelect = async (optionIdx: number) => {
    if (!currentSection?.inlineCheck) return;
    const check = currentSection.inlineCheck;
    if (inlineAnswers[check.id] !== undefined) return;

    setInlineAnswers((prev) => ({ ...prev, [check.id]: optionIdx }));
    const isCorrect = optionIdx === check.correctIndex;

    await dispatchProgressAction({
      action: "answer_quiz",
      questionId: check.id,
      selectedIndex: optionIdx,
      correct: isCorrect,
      topicId,
      conceptTag: currentSection.title,
      prompt: check.question,
      correctAnswer: check.options[check.correctIndex] ?? "",
      userAnswer: check.options[optionIdx] ?? "",
    });

    if (!isCorrect) {
      toast.info("Concepto añadido a tus lagunas de conocimiento");
    }
  };

  const handleNextSection = async () => {
    if (!currentSection) return;

    await dispatchProgressAction({
      action: "complete_section",
      sectionId: currentSection.id,
      stepId: step.id,
      completed: true,
    });

    if (currentIndex < sections.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      await dispatchProgressAction({
        action: "complete_step",
        stepId: step.id,
        completed: true,
      });
      setMode("complete");
      toast.success("Lección completada");
    }
  };

  const handlePrevSection = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    } else {
      setMode("cover");
    }
  };

  if (mode === "cover") {
    return (
      <div className="flex h-full flex-col bg-[#F5F5F7]">
        {/* Top bar */}
        <div className="relative flex items-center justify-between px-6 pt-5 pb-3">
          <button
            type="button"
            onClick={handleToggleBookmark}
            aria-label={isBookmarked ? "Quitar marcador" : "Guardar marcador"}
            className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
              isBookmarked
                ? "border-[#2B4EFF]/25 bg-[#2B4EFF]/10 text-[#2B4EFF]"
                : "border-black/[0.06] bg-white text-zinc-700 hover:bg-zinc-50"
            }`}
          >
            <Bookmark
              className="h-4 w-4"
              fill={isBookmarked ? "currentColor" : "none"}
            />
          </button>

          {/* Expandable sources pill */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setSourcesOpen((prev) => !prev)}
              className="flex items-center gap-1.5 rounded-full border border-black/[0.06] bg-white px-4 py-2 text-xs font-semibold text-zinc-700 shadow-xs transition-colors hover:bg-zinc-50"
            >
              <FileText className="h-3.5 w-3.5 text-zinc-500" />
              <span>
                {relevantSources.length}{" "}
                {relevantSources.length === 1 ? "fuente" : "fuentes"}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-zinc-400 transition-transform ${
                  sourcesOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            <AnimatePresence>
              {sourcesOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.16 }}
                  className="absolute left-1/2 z-30 mt-2 w-72 -translate-x-1/2 rounded-[22px] border border-black/[0.07] bg-white p-3 shadow-xl"
                >
                  <p className="px-2 pb-2 text-[11px] font-semibold tracking-[0.08em] text-zinc-400 uppercase">
                    Material de referencia
                  </p>
                  {relevantSources.length === 0 ? (
                    <p className="px-2 py-2 text-xs text-zinc-500">
                      Sin fuentes adjuntas en esta lección.
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {relevantSources.map((src) => (
                        <li
                          key={src.id}
                          className="flex items-start gap-2.5 rounded-2xl bg-[#F5F5F7] px-3 py-2"
                        >
                          <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2B4EFF]" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-medium text-zinc-900">
                              {src.title}
                            </p>
                            {src.pages !== undefined && (
                              <p className="text-[11px] text-zinc-500">
                                {src.pages} páginas · {src.type.toUpperCase()}
                              </p>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-black/[0.06] bg-white text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Cover Body */}
        <div className="flex-1 overflow-y-auto px-6 pb-8">
          <div className="mx-auto max-w-2xl pt-4">
            <p className="text-[11px] font-semibold tracking-[0.08em] text-[#2B4EFF] uppercase">
              Texto Inteligente
            </p>
            <h1 className="mt-2 text-3xl leading-tight font-bold tracking-tight text-zinc-950 sm:text-4xl">
              {step.content.title}
            </h1>
            {step.content.subtitle && (
              <p className="mt-2.5 text-sm leading-relaxed text-zinc-500">
                {step.content.subtitle}
              </p>
            )}

            {/* 2 side-by-side metric cards */}
            <div className="mt-6 grid grid-cols-2 gap-3.5">
              <div className="rounded-[24px] border border-black/[0.05] bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
                    SECCIONES
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F5F7] text-zinc-700">
                    <Layers className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-3xl font-bold tracking-tight text-zinc-950">
                    {sections.length}
                  </span>
                  {completedCount > 0 && (
                    <span className="text-xs font-medium text-emerald-600">
                      {completedCount} completadas
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-[24px] border border-black/[0.05] bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
                    TIEMPO DE LECTURA
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F5F7] text-zinc-700">
                    <Clock className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold tracking-tight text-zinc-950">
                    {step.content.readingTimeMinutes}
                  </span>
                  <span className="text-sm font-medium text-zinc-500">min</span>
                </div>
              </div>
            </div>

            {/* Lo que viene accordion */}
            <div className="mt-8">
              <h2 className="px-1 text-base font-semibold tracking-tight text-zinc-900">
                Lo que viene
              </h2>
              <div className="mt-3 divide-y divide-black/[0.05] overflow-hidden rounded-[26px] border border-black/[0.05] bg-white shadow-xs">
                {sections.map((section, idx) => {
                  const isExpanded = expandedSectionId === section.id;
                  const isDone = progress.completedSectionIds.includes(
                    section.id,
                  );
                  return (
                    <div key={section.id} className="transition-colors">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSectionId(isExpanded ? null : section.id)
                        }
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-zinc-50/70"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                              isDone
                                ? "bg-emerald-500/15 text-emerald-700"
                                : "bg-[#F5F5F7] text-zinc-600"
                            }`}
                          >
                            {isDone ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              idx + 1
                            )}
                          </span>
                          <span className="truncate text-sm font-semibold text-zinc-900">
                            {section.title}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-2.5">
                          <span className="text-xs font-medium text-zinc-400">
                            ~{section.estimatedMinutes} min
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 text-zinc-400 transition-transform ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                          />
                        </div>
                      </button>

                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.18 }}
                            className="overflow-hidden"
                          >
                            <div className="px-5 pt-0 pb-4 pl-[62px]">
                              <p className="text-xs leading-relaxed text-zinc-500">
                                {extractPreview(section.markdown)}
                              </p>
                              <button
                                type="button"
                                onClick={() => handleStartReading(idx)}
                                className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-[#2B4EFF] hover:underline"
                              >
                                Ir a esta sección
                                <ChevronRight className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Sticky bottom CTA */}
        <div className="border-t border-black/[0.05] bg-white/90 px-6 py-4 backdrop-blur-md">
          <div className="mx-auto max-w-2xl">
            <button
              type="button"
              onClick={() => handleStartReading()}
              className="w-full rounded-full bg-[#141416] py-3.5 text-sm font-semibold text-white shadow-sm transition-transform hover:bg-zinc-800 active:scale-[0.99]"
            >
              Continuar
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "complete") {
    return (
      <div className="flex h-full flex-col bg-[#F5F5F7]">
        <div className="flex justify-end px-6 pt-5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-black/[0.06] bg-white text-zinc-700 hover:bg-zinc-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center px-6 pb-12 text-center">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600"
          >
            <Award className="h-10 w-10" />
          </motion.div>

          <p className="mt-6 text-[11px] font-semibold tracking-[0.08em] text-emerald-600 uppercase">
            Lección completada
          </p>
          <h2 className="mt-2 max-w-md text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            {step.content.title}
          </h2>
          <p className="mt-2 max-w-md text-sm text-zinc-500">
            Has recorrido las {sections.length} secciones de este Texto
            Inteligente. Tu progreso y preparación se han actualizado.
          </p>

          <div className="mt-8 flex w-full max-w-sm flex-col gap-3">
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-full bg-[#2B4EFF] py-3.5 text-sm font-semibold text-white shadow-sm transition-transform hover:bg-[#1e3fe6] active:scale-[0.99]"
            >
              Volver a la ruta de estudio
            </button>
            <button
              type="button"
              onClick={() => {
                setCurrentIndex(0);
                setMode("cover");
              }}
              className="w-full rounded-full border border-black/[0.07] bg-white py-3 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              Revisar índice de la lección
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Reader mode
  const progressPercent = Math.round(
    ((currentIndex + 1) / Math.max(1, sections.length)) * 100,
  );
  const inlineCheck = currentSection?.inlineCheck;
  const selectedInlineIdx = inlineCheck
    ? inlineAnswers[inlineCheck.id]
    : undefined;
  const isInlineAnswered = selectedInlineIdx !== undefined;

  return (
    <div className="flex h-full flex-col bg-[#F5F5F7]">
      {/* Reader Header */}
      <div className="border-b border-black/[0.05] bg-white px-5 py-3.5">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setMode("cover")}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-zinc-600 transition-colors hover:bg-[#F5F5F7]"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Portada</span>
          </button>

          <div className="flex flex-1 flex-col items-center gap-1.5">
            <span className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
              Sección {currentIndex + 1} de {sections.length}
            </span>
            <div className="h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-zinc-200/80">
              <motion.div
                className="h-full rounded-full bg-[#2B4EFF]"
                initial={false}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.25 }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSprintMode8020}
              aria-pressed={sprintMode8020}
              title="Alternar Modo 80/20 (Solo lo esencial)"
              className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition-colors ${
                sprintMode8020
                  ? "border-amber-400/50 bg-amber-50 text-amber-800"
                  : "border-black/[0.06] bg-white text-zinc-600 hover:bg-zinc-50"
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">80/20</span>
            </button>
            <button
              type="button"
              onClick={handleToggleBookmark}
              aria-label="Marcador"
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                isBookmarked
                  ? "border-[#2B4EFF]/25 bg-[#2B4EFF]/10 text-[#2B4EFF]"
                  : "border-black/[0.06] bg-white text-zinc-600 hover:bg-zinc-50"
              }`}
            >
              <Bookmark
                className="h-4 w-4"
                fill={isBookmarked ? "currentColor" : "none"}
              />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.06] bg-white text-zinc-600 hover:bg-zinc-50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Reader Content */}
      <div className="flex-1 overflow-y-auto px-5 py-7">
        <AnimatePresence mode="wait">
          {currentSection && (
            <motion.article
              key={currentSection.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="mx-auto max-w-2xl space-y-6"
            >
              <div className="rounded-[28px] border border-black/[0.05] bg-white p-6 shadow-xs sm:p-8">
                <div className="mb-4 flex items-center gap-2 text-xs font-medium text-zinc-500">
                  <Clock className="h-3.5 w-3.5" />
                  <span>~{currentSection.estimatedMinutes} min de lectura</span>
                </div>

                <h2 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
                  {currentSection.title}
                </h2>

                {sprintMode8020 && (
                  <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl border border-amber-300/60 bg-amber-50/80 px-4 py-2.5 text-xs text-amber-950">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <Zap className="h-3.5 w-3.5 text-amber-600" />
                      Modo 80/20 · Vista Relámpago (tablas + perlas clave + micro-check)
                    </span>
                    <button
                      type="button"
                      onClick={toggleSprintMode8020}
                      className="cursor-pointer font-bold underline"
                    >
                      Ver texto completo
                    </button>
                  </div>
                )}

                <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-zinc-700">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      h1: ({ children }) => (
                        <h3 className="mt-6 mb-2 text-xl font-bold tracking-tight text-zinc-950">
                          {children}
                        </h3>
                      ),
                      h2: ({ children }) => (
                        <h4 className="mt-6 mb-2 text-lg font-semibold tracking-tight text-zinc-900">
                          {children}
                        </h4>
                      ),
                      h3: ({ children }) => (
                        <h5 className="mt-4 mb-1.5 text-base font-semibold text-zinc-900">
                          {children}
                        </h5>
                      ),
                      p: ({ children }) => (
                        <p className="leading-[1.7] text-zinc-700">{children}</p>
                      ),
                      ul: ({ children }) => (
                        <ul className="list-disc space-y-1.5 pl-5 text-zinc-700">
                          {children}
                        </ul>
                      ),
                      ol: ({ children }) => (
                        <ol className="list-decimal space-y-1.5 pl-5 text-zinc-700">
                          {children}
                        </ol>
                      ),
                      li: ({ children }) => (
                        <li className="leading-relaxed">{children}</li>
                      ),
                      strong: ({ children }) => (
                        <strong className="font-semibold text-zinc-950">
                          {children}
                        </strong>
                      ),
                      blockquote: ({ children }) => (
                        <blockquote className="rounded-r-2xl border-l-3 border-[#2B4EFF] bg-[#F5F5F7] py-3 pr-4 pl-4 text-sm text-zinc-700 italic">
                          {children}
                        </blockquote>
                      ),
                      code: ({ children }) => (
                        <code className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-xs text-zinc-900">
                          {children}
                        </code>
                      ),
                      table: ({ children }) => (
                        <div className="overflow-x-auto rounded-2xl border border-black/[0.06]">
                          <table className="w-full border-collapse text-left text-xs">
                            {children}
                          </table>
                        </div>
                      ),
                      thead: ({ children }) => (
                        <thead className="bg-[#F5F5F7] text-zinc-600">
                          {children}
                        </thead>
                      ),
                      th: ({ children }) => (
                        <th className="px-3.5 py-2.5 font-semibold">
                          {children}
                        </th>
                      ),
                      td: ({ children }) => (
                        <td className="border-t border-black/[0.05] px-3.5 py-2.5 text-zinc-700">
                          {children}
                        </td>
                      ),
                    }}
                  >
                    {sprintMode8020
                      ? extractSprintSummaryMarkdown(currentSection.markdown)
                      : normalizeInlineMath(currentSection.markdown)}
                  </ReactMarkdown>
                </div>
              </div>

              {/* Ideas clave callout */}
              {currentSection.keyTakeaways.length > 0 && (
                <div className="rounded-[26px] border border-[#2B4EFF]/15 bg-[#2B4EFF]/[0.04] p-6">
                  <div className="flex items-center gap-2 text-[#2B4EFF]">
                    <Sparkles className="h-4 w-4" />
                    <span className="text-[11px] font-semibold tracking-[0.08em] uppercase">
                      Ideas clave
                    </span>
                  </div>
                  <ul className="mt-3.5 space-y-2.5">
                    {currentSection.keyTakeaways.map((item, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-zinc-800"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2B4EFF]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Optional Inline Comprehension Check */}
              {inlineCheck && (
                <div className="rounded-[26px] border border-black/[0.06] bg-white p-6 shadow-xs">
                  <p className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
                    Comprobación rápida
                  </p>
                  <p className="mt-2 text-base font-semibold text-zinc-950">
                    {inlineCheck.question}
                  </p>

                  <div className="mt-4 space-y-2.5">
                    {inlineCheck.options.map((opt, optIdx) => {
                      const isSelected = selectedInlineIdx === optIdx;
                      const isCorrectOption =
                        optIdx === inlineCheck.correctIndex;

                      let buttonStyle =
                        "border-black/[0.07] bg-[#F5F5F7]/70 text-zinc-800 hover:bg-[#F5F5F7]";
                      if (isInlineAnswered) {
                        if (isCorrectOption) {
                          buttonStyle =
                            "border-emerald-500/40 bg-emerald-50 text-emerald-900";
                        } else if (isSelected) {
                          buttonStyle =
                            "border-rose-500/40 bg-rose-50 text-rose-900";
                        } else {
                          buttonStyle =
                            "border-black/[0.04] bg-white text-zinc-400";
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={isInlineAnswered}
                          onClick={() => handleInlineCheckSelect(optIdx)}
                          className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-all ${buttonStyle}`}
                        >
                          <span>{opt}</span>
                          {isInlineAnswered && isCorrectOption && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                          )}
                          {isInlineAnswered &&
                            isSelected &&
                            !isCorrectOption && (
                              <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                            )}
                        </button>
                      );
                    })}
                  </div>

                  {isInlineAnswered && (
                    <motion.div
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-4 rounded-2xl bg-[#F5F5F7] p-4 text-xs leading-relaxed text-zinc-700"
                    >
                      <span className="font-semibold text-zinc-900">
                        Explicación:{" "}
                      </span>
                      {inlineCheck.explanation}
                    </motion.div>
                  )}
                </div>
              )}
            </motion.article>
          )}
        </AnimatePresence>
      </div>

      {/* Reader Footer */}
      <div className="border-t border-black/[0.05] bg-white px-5 py-4">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={handlePrevSection}
            className="flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-5 py-2.5 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Anterior</span>
          </button>

          <button
            type="button"
            onClick={handleNextSection}
            className="flex items-center gap-1.5 rounded-full bg-[#141416] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-transform hover:bg-zinc-800 active:scale-[0.99]"
          >
            <span>
              {currentIndex < sections.length - 1
                ? "Siguiente sección"
                : "Completar lección"}
            </span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
