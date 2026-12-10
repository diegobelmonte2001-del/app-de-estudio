"use client";

import type { ComponentType } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  BookOpen,
  Layers,
  HelpCircle,
  FileCheck2,
  FlaskConical,
  Check,
  Zap,
  ChevronRight,
  Scale,
  Calculator,
  Landmark,
  Coins,
  BarChart3,
  Briefcase,
  ShieldCheck,
  FileSpreadsheet,
  Building2,
  TrendingUp,
  Percent,
  Award,
  Sparkles,
} from "lucide-react";

export type TopicStepKind =
  | "smart_text"
  | "flashcards"
  | "quiz"
  | "mock_exam"
  | "interactive_lab";

export interface TopicPuckStepItem {
  id: string;
  type: TopicStepKind;
  title: string;
  estimatedMinutes?: number;
  completed: boolean;
  isCurrent?: boolean;
}

export interface TopicPuckNodeProps {
  index: number;
  totalTopics: number;
  title: string;
  subtitle?: string;
  iconName?: string;
  status: "active" | "completed" | "pending";
  readinessPercent: number;
  steps: TopicPuckStepItem[];
  isExpanded: boolean;
  onToggleExpand: () => void;
  onSelectStep: (stepId: string) => void;
}

const ICON_MAP: Record<string, ComponentType<{ className?: string }>> = {
  "book-open": BookOpen,
  scale: Scale,
  calculator: Calculator,
  landmark: Landmark,
  coins: Coins,
  "bar-chart": BarChart3,
  "bar-chart-3": BarChart3,
  briefcase: Briefcase,
  "shield-check": ShieldCheck,
  "file-spreadsheet": FileSpreadsheet,
  building: Building2,
  "building-2": Building2,
  "trending-up": TrendingUp,
  percent: Percent,
  award: Award,
  layers: Layers,
  sparkles: Sparkles,
};

const STEP_META: Record<
  TopicStepKind,
  { label: string; Icon: ComponentType<{ className?: string }> }
> = {
  smart_text: { label: "Texto Inteligente", Icon: BookOpen },
  flashcards: { label: "Flashcards", Icon: Layers },
  quiz: { label: "Quiz", Icon: HelpCircle },
  mock_exam: { label: "Simulacro", Icon: FileCheck2 },
  interactive_lab: { label: "Laboratorio", Icon: FlaskConical },
};

function resolveTopicIcon(iconName?: string): ComponentType<{ className?: string }> {
  if (!iconName) return BookOpen;
  const normalized = iconName.toLowerCase().trim();
  return ICON_MAP[normalized] ?? BookOpen;
}

export function TopicPuckNode({
  index,
  totalTopics,
  title,
  subtitle,
  iconName,
  status,
  readinessPercent,
  steps,
  isExpanded,
  onToggleExpand,
  onSelectStep,
}: TopicPuckNodeProps) {
  const TopicIcon = resolveTopicIcon(iconName);
  const completedSteps = steps.filter((s) => s.completed).length;

  return (
    <div className="relative flex flex-col items-center">
      {/* Main clickable puck + label cluster */}
      <div className="flex flex-col items-center gap-3">
        <div className="relative flex items-center justify-center">
          {/* Soft cobalt outer halo ring for active node */}
          {status === "active" && (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-3 rounded-full border-2 border-[#2B4EFF]/25 bg-[#2B4EFF]/[0.07]"
              animate={{ scale: [1, 1.06, 1], opacity: [0.85, 0.45, 0.85] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
            />
          )}

          {/* Subtle static ring when expanded */}
          {isExpanded && status !== "active" && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-2 rounded-full border border-black/[0.08] bg-white/70"
            />
          )}

          <motion.button
            type="button"
            onClick={onToggleExpand}
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.96, y: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
            aria-expanded={isExpanded}
            aria-label={`Tema ${index + 1} de ${totalTopics}: ${title}`}
            className={[
              "relative z-10 flex h-[76px] w-[76px] cursor-pointer items-center justify-center rounded-full focus:outline-none focus-visible:ring-4 focus-visible:ring-[#2B4EFF]/30",
              status === "active"
                ? "puck-active text-white"
                : status === "completed"
                  ? "puck-completed text-white"
                  : "puck-pending border border-black/[0.06] text-zinc-600",
            ].join(" ")}
          >
            {status === "completed" ? (
              <Check className="h-8 w-8 stroke-[2.75]" />
            ) : (
              <TopicIcon className="h-7 w-7 stroke-[2]" />
            )}

            {/* Small progress badge on corner if partially done */}
            {status !== "completed" && completedSteps > 0 && (
              <span className="absolute -right-1 -bottom-1 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-[#F5F5F7] bg-[#141416] px-1.5 text-[10px] font-bold text-white tabular-nums">
                {completedSteps}/{steps.length}
              </span>
            )}
          </motion.button>
        </div>

        {/* Topic metadata label */}
        <button
          type="button"
          onClick={onToggleExpand}
          className="group flex max-w-[290px] cursor-pointer flex-col items-center text-center focus:outline-none"
        >
          <span
            className={[
              "inline-flex items-center gap-1 text-[11px] font-semibold tracking-[0.08em] uppercase",
              status === "active"
                ? "text-[#2B4EFF]"
                : status === "completed"
                  ? "text-emerald-600"
                  : "text-zinc-500",
            ].join(" ")}
          >
            <span>
              TEMA {index + 1} / {totalTopics}
            </span>
            {status === "active" && (
              <Zap className="h-3 w-3 fill-[#2B4EFF] text-[#2B4EFF]" />
            )}
            {status === "completed" && (
              <span className="text-emerald-600">· {readinessPercent}%</span>
            )}
          </span>

          <h3 className="mt-0.5 text-[15px] leading-snug font-semibold tracking-[-0.01em] text-[#141416] transition-colors group-hover:text-[#2B4EFF]">
            {title}
          </h3>

          {subtitle && (
            <p className="mt-0.5 line-clamp-1 text-xs text-zinc-500">{subtitle}</p>
          )}
        </button>
      </div>

      {/* Expandable step pills panel */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            key="steps-drawer"
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="apple-card mt-4 w-full max-w-[380px] p-3"
          >
            <div className="mb-2 flex items-center justify-between px-2 pt-0.5">
              <span className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
                Pasos del tema
              </span>
              <span className="text-[11px] font-semibold text-zinc-500 tabular-nums">
                {completedSteps} de {steps.length} completados
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              {steps.map((step) => {
                const meta = STEP_META[step.type];
                const StepIcon = meta.Icon;

                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => onSelectStep(step.id)}
                    className={[
                      "group/step flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-left transition-all",
                      step.isCurrent
                        ? "bg-[#2B4EFF]/[0.08] ring-1 ring-[#2B4EFF]/25 hover:bg-[#2B4EFF]/[0.12]"
                        : "bg-zinc-50/80 hover:bg-zinc-100/90",
                    ].join(" ")}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={[
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors",
                          step.completed
                            ? "bg-emerald-500/15 text-emerald-600"
                            : step.isCurrent
                              ? "bg-[#2B4EFF] text-white"
                              : "bg-white text-zinc-600 shadow-xs ring-1 ring-black/[0.05]",
                        ].join(" ")}
                      >
                        {step.completed ? (
                          <Check className="h-4 w-4 stroke-[2.5]" />
                        ) : (
                          <StepIcon className="h-4 w-4" />
                        )}
                      </span>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-semibold tracking-[0.06em] text-zinc-500 uppercase">
                            {meta.label}
                          </span>
                          {step.estimatedMinutes ? (
                            <span className="text-[10px] text-zinc-400 tabular-nums">
                              · {step.estimatedMinutes} min
                            </span>
                          ) : null}
                        </div>
                        <p className="truncate text-[13px] font-medium text-[#141416]">
                          {step.title}
                        </p>
                      </div>
                    </div>

                    <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400 transition-transform group-hover/step:translate-x-0.5 group-hover/step:text-[#141416]" />
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
