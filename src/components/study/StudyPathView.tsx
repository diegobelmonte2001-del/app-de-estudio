"use client";

import { useState, useEffect } from "react";
import { Sparkles, ArrowRight, BookOpen, Layers, HelpCircle, FileCheck2, FlaskConical, Zap } from "lucide-react";
import {
  TopicPuckNode,
  type TopicPuckStepItem,
  type TopicStepKind,
} from "@/components/study/TopicPuckNode";

export interface StudyPathTopicItem {
  id: string;
  order: number;
  title: string;
  subtitle?: string;
  iconName?: string;
  status: "active" | "completed" | "pending";
  readinessPercent: number;
  steps: TopicPuckStepItem[];
}

export interface NextUpStepInfo {
  topicId: string;
  topicOrder: number;
  topicTitle: string;
  stepId: string;
  stepType: TopicStepKind;
  stepTitle: string;
  estimatedMinutes?: number;
}

export interface StudyPathViewProps {
  topics: StudyPathTopicItem[];
  nextUp: NextUpStepInfo | null;
  focusedTopicId?: string | null;
  sprintMode8020?: boolean;
  onSelectStep: (topicId: string, stepId: string) => void;
  onContinueNext: () => void;
  onOpenAntigravity: () => void;
}

const STEP_BADGE_MAP: Record<
  TopicStepKind,
  { label: string; Icon: typeof BookOpen }
> = {
  smart_text: { label: "TEXTO INTELIGENTE", Icon: BookOpen },
  flashcards: { label: "FLASHCARDS", Icon: Layers },
  quiz: { label: "QUIZ", Icon: HelpCircle },
  mock_exam: { label: "SIMULACRO", Icon: FileCheck2 },
  interactive_lab: { label: "LABORATORIO INTERACTIVO", Icon: FlaskConical },
};

const STAGGER_OFFSETS = [
  "md:translate-x-0",
  "md:translate-x-8",
  "md:translate-x-0",
  "md:-translate-x-8",
];

export function StudyPathView({
  topics,
  nextUp,
  focusedTopicId,
  sprintMode8020 = false,
  onSelectStep,
  onContinueNext,
  onOpenAntigravity,
}: StudyPathViewProps) {
  const defaultExpanded =
    focusedTopicId ??
    topics.find((t) => t.status === "active")?.id ??
    topics[0]?.id ??
    null;

  const [expandedTopicId, setExpandedTopicId] = useState<string | null>(
    defaultExpanded
  );

  useEffect(() => {
    if (focusedTopicId) {
      setExpandedTopicId(focusedTopicId);
      const el = document.getElementById(`topic-node-${focusedTopicId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }, [focusedTopicId]);

  const nextBadge = nextUp ? STEP_BADGE_MAP[nextUp.stepType] : null;
  const NextIcon = nextBadge?.Icon ?? BookOpen;

  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] flex-col pb-32">
      {/* Top Action Bar */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
            Tu ruta personalizada
          </span>
          <p className="mt-0.5 text-sm text-zinc-600">
            {topics.length} {topics.length === 1 ? "tema estructurado" : "temas estructurados"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {sprintMode8020 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-3 py-1.5 text-[11px] font-bold text-amber-800">
              <Zap className="h-3 w-3" />
              Modo 80/20 activo
            </span>
          )}
          <button
            type="button"
            onClick={onOpenAntigravity}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-black/[0.06] bg-white px-4 py-2 text-xs font-semibold text-[#141416] shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#2B4EFF]/30 hover:text-[#2B4EFF] hover:shadow-sm"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#2B4EFF]" />
            Antigravity
          </button>
        </div>
      </div>

      {/* Vertical Staggered Path of 3D Ceramic Pucks */}
      <div className="relative mx-auto flex w-full max-w-[460px] flex-col items-center gap-10 py-4">
        {/* Subtle vertical spine line */}
        {topics.length > 1 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-12 bottom-12 left-1/2 w-[2px] -translate-x-1/2 bg-gradient-to-b from-[#2B4EFF]/30 via-black/[0.07] to-black/[0.04]"
          />
        )}

        {topics.map((topic, idx) => {
          const offsetClass = STAGGER_OFFSETS[idx % STAGGER_OFFSETS.length];
          const isExpanded = expandedTopicId === topic.id;

          return (
            <div
              key={topic.id}
              id={`topic-node-${topic.id}`}
              className={`relative z-10 w-full transition-transform duration-300 ${
                isExpanded ? "md:translate-x-0" : offsetClass
              }`}
            >
              <TopicPuckNode
                index={idx}
                totalTopics={topics.length}
                title={topic.title}
                subtitle={topic.subtitle}
                iconName={topic.iconName}
                status={topic.status}
                readinessPercent={topic.readinessPercent}
                steps={topic.steps}
                isExpanded={isExpanded}
                onToggleExpand={() =>
                  setExpandedTopicId((prev) => (prev === topic.id ? null : topic.id))
                }
                onSelectStep={(stepId) => onSelectStep(topic.id, stepId)}
              />
            </div>
          );
        })}
      </div>

      {/* Sticky Floating Bottom "Next Up" Card */}
      {nextUp && (
        <div className="pointer-events-none fixed right-0 bottom-5 left-0 z-30 flex justify-center px-4 lg:left-[340px]">
          <div className="floating-dock pointer-events-auto flex w-full max-w-[540px] items-center justify-between gap-4 rounded-[26px] px-5 py-3.5">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold tracking-[0.1em] text-zinc-500 uppercase">
                  A CONTINUACIÓN
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#2B4EFF]/10 px-2 py-0.5 text-[10px] font-bold tracking-[0.06em] text-[#2B4EFF] uppercase">
                  <NextIcon className="h-3 w-3" />
                  {nextBadge?.label}
                </span>
              </div>
              <p className="mt-1 truncate text-[15px] font-semibold tracking-[-0.01em] text-[#141416]">
                {nextUp.stepTitle}
              </p>
              <p className="truncate text-xs text-zinc-500">
                Tema {nextUp.topicOrder} · {nextUp.topicTitle}
              </p>
            </div>

            <button
              type="button"
              onClick={onContinueNext}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#2B4EFF] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-[#2B4EFF]/25 transition-all hover:bg-[#2140E6] active:scale-[0.98]"
            >
              Continuar
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
