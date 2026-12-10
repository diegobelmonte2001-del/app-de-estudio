"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  CheckCircle2,
  XCircle,
  ChevronRight,
  RotateCcw,
  AlertTriangle,
  Award,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import type { QuizStep } from "@/lib/study/schema";
import { useStudyStore } from "@/store/useStudyStore";

export interface QuizRunnerProps {
  topicId: string;
  step: QuizStep;
  onClose: () => void;
}

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

export function QuizRunner({ topicId, step, onClose }: QuizRunnerProps) {
  const dispatchProgressAction = useStudyStore(
    (state) => state.dispatchProgressAction,
  );
  const sprintMode8020 = useStudyStore((state) => state.sprintMode8020);

  const questions = useMemo(() => {
    const all = step.content.questions;
    const core = all.filter((q) => q.priority === "core_20");
    return sprintMode8020 && core.length > 0 ? core : all;
  }, [step.content.questions, sprintMode8020]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [isFinished, setIsFinished] = useState(false);

  const currentQuestion = questions[currentIndex];
  const selectedIndex = currentQuestion
    ? answers[currentQuestion.id]
    : undefined;
  const hasAnswered = selectedIndex !== undefined;

  const summary = useMemo(() => {
    let correct = 0;
    const missed: Array<{
      id: string;
      prompt: string;
      conceptTag: string;
      userAnswer: string;
      correctAnswer: string;
      explanation: string;
    }> = [];

    for (const q of questions) {
      const sel = answers[q.id];
      if (sel === q.correctIndex) {
        correct += 1;
      } else {
        missed.push({
          id: q.id,
          prompt: q.prompt,
          conceptTag: q.conceptTag,
          userAnswer: sel !== undefined ? (q.options[sel] ?? "—") : "Sin responder",
          correctAnswer: q.options[q.correctIndex] ?? "",
          explanation: q.explanation,
        });
      }
    }

    const percent =
      questions.length > 0 ? Math.round((correct / questions.length) * 100) : 0;
    return { correct, total: questions.length, percent, missed };
  }, [questions, answers]);

  const handleSelectOption = async (optionIdx: number) => {
    if (!currentQuestion || hasAnswered) return;

    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionIdx }));
    const isCorrect = optionIdx === currentQuestion.correctIndex;

    await dispatchProgressAction({
      action: "answer_quiz",
      questionId: currentQuestion.id,
      selectedIndex: optionIdx,
      correct: isCorrect,
      topicId: currentQuestion.topicId ?? topicId,
      conceptTag: currentQuestion.conceptTag,
      prompt: currentQuestion.prompt,
      correctAnswer:
        currentQuestion.options[currentQuestion.correctIndex] ?? "",
      userAnswer: currentQuestion.options[optionIdx] ?? "",
    });

    if (!isCorrect) {
      toast.info("Añadido a Lagunas de conocimiento para reforzar");
    }
  };

  const handleNext = async () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      await dispatchProgressAction({
        action: "complete_step",
        stepId: step.id,
        completed: true,
      });
      setIsFinished(true);
    }
  };

  const handleRetry = () => {
    setCurrentIndex(0);
    setAnswers({});
    setIsFinished(false);
  };

  if (isFinished) {
    const passed = summary.percent >= step.content.passingScorePercent;

    return (
      <div className="flex h-full flex-col bg-[#F5F5F7]">
        <div className="flex items-center justify-between border-b border-black/[0.05] bg-white px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.08em] text-[#2B4EFF] uppercase">
              Resultados del Quiz
            </p>
            <h2 className="text-sm font-semibold text-zinc-900">
              {step.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.06] bg-white text-zinc-600 hover:bg-zinc-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-7">
          <div className="mx-auto max-w-2xl space-y-6">
            <div className="rounded-[28px] border border-black/[0.05] bg-white p-7 text-center shadow-xs">
              <div
                className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
                  passed
                    ? "bg-emerald-500/15 text-emerald-600"
                    : "bg-amber-500/15 text-amber-600"
                }`}
              >
                <Award className="h-8 w-8" />
              </div>

              <p className="mt-4 text-4xl font-bold tracking-tight text-zinc-950">
                {summary.percent}%
              </p>
              <p className="mt-1 text-sm font-medium text-zinc-500">
                {summary.correct} de {summary.total} respuestas correctas
              </p>
              <span
                className={`mt-3 inline-flex items-center rounded-full px-3.5 py-1 text-xs font-semibold ${
                  passed
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {passed
                  ? `Superado (mínimo ${step.content.passingScorePercent}%)`
                  : `Refuerzo recomendado (mínimo ${step.content.passingScorePercent}%)`}
              </span>
            </div>

            {summary.missed.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 px-1">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <h3 className="text-sm font-semibold text-zinc-900">
                    Conceptos fallados ({summary.missed.length}) — registrados
                    en tus lagunas
                  </h3>
                </div>

                {summary.missed.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[24px] border border-black/[0.05] bg-white p-5 shadow-xs"
                  >
                    <span className="inline-block rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                      {item.conceptTag}
                    </span>
                    <p className="mt-2 text-sm font-semibold text-zinc-950">
                      {item.prompt}
                    </p>
                    <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                      <div className="rounded-xl bg-rose-50/70 p-2.5 text-rose-800">
                        <span className="font-semibold">Tu respuesta: </span>
                        {item.userAnswer}
                      </div>
                      <div className="rounded-xl bg-emerald-50/80 p-2.5 text-emerald-800">
                        <span className="font-semibold">Correcta: </span>
                        {item.correctAnswer}
                      </div>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-zinc-600">
                      {item.explanation}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-black/[0.05] bg-white px-5 py-4">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleRetry}
              className="flex items-center gap-2 rounded-full border border-black/[0.08] bg-white px-5 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reintentar</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-[#141416] px-6 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
            >
              Volver al plan
            </button>
          </div>
        </div>
      </div>
    );
  }

  const progressPercent = Math.round(
    ((currentIndex + 1) / Math.max(1, questions.length)) * 100,
  );

  return (
    <div className="flex h-full flex-col bg-[#F5F5F7]">
      {/* Header */}
      <div className="border-b border-black/[0.05] bg-white px-5 py-3.5">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.08em] text-[#2B4EFF] uppercase">
              Quiz interactivo
            </p>
            <h2 className="text-sm font-semibold text-zinc-900">
              {step.title}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-full bg-[#F5F5F7] px-3 py-1 text-xs font-semibold text-zinc-700">
              {currentIndex + 1} / {questions.length}
            </span>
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
        <div className="mx-auto mt-3 h-1.5 max-w-2xl overflow-hidden rounded-full bg-zinc-200/70">
          <motion.div
            className="h-full rounded-full bg-[#2B4EFF]"
            initial={false}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.25 }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div className="flex-1 overflow-y-auto px-5 py-7">
        <AnimatePresence mode="wait">
          {currentQuestion && (
            <motion.div
              key={currentQuestion.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="mx-auto max-w-2xl space-y-5"
            >
              <div className="rounded-[28px] border border-black/[0.05] bg-white p-6 shadow-xs sm:p-8">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#F5F5F7] px-3 py-1 text-[11px] font-semibold tracking-[0.06em] text-zinc-600 uppercase">
                    {currentQuestion.conceptTag}
                  </span>
                  <span className="text-xs font-medium text-zinc-400">
                    {currentQuestion.type === "true_false"
                      ? "Verdadero / Falso"
                      : "Opción múltiple"}
                  </span>
                </div>

                <h3 className="mt-4 text-xl leading-snug font-bold tracking-tight text-zinc-950">
                  {currentQuestion.prompt}
                </h3>

                <div className="mt-6 space-y-2.5">
                  {currentQuestion.options.map((option, idx) => {
                    const isSelected = selectedIndex === idx;
                    const isCorrectOption = idx === currentQuestion.correctIndex;

                    let cardClasses =
                      "border-black/[0.07] bg-[#F5F5F7]/65 text-zinc-800 hover:bg-[#F5F5F7]";
                    let badgeClasses = "bg-white text-zinc-600";

                    if (hasAnswered) {
                      if (isCorrectOption) {
                        cardClasses =
                          "border-emerald-500/40 bg-emerald-50 text-emerald-950";
                        badgeClasses = "bg-emerald-500 text-white";
                      } else if (isSelected) {
                        cardClasses =
                          "border-rose-500/40 bg-rose-50 text-rose-950";
                        badgeClasses = "bg-rose-500 text-white";
                      } else {
                        cardClasses =
                          "border-black/[0.04] bg-white text-zinc-400";
                        badgeClasses = "bg-zinc-100 text-zinc-400";
                      }
                    }

                    const distractorNote = currentQuestion.distractorNotes[idx];

                    return (
                      <div key={idx} className="space-y-1.5">
                        <button
                          type="button"
                          disabled={hasAnswered}
                          onClick={() => void handleSelectOption(idx)}
                          className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm font-medium transition-all ${cardClasses}`}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${badgeClasses}`}
                            >
                              {OPTION_LETTERS[idx] ?? idx + 1}
                            </span>
                            <span>{option}</span>
                          </div>
                          {hasAnswered && isCorrectOption && (
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                          )}
                          {hasAnswered && isSelected && !isCorrectOption && (
                            <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                          )}
                        </button>

                        {hasAnswered &&
                          distractorNote &&
                          (isSelected || isCorrectOption) && (
                            <p className="px-4 text-xs leading-relaxed text-zinc-500">
                              {distractorNote}
                            </p>
                          )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Explanation box */}
              {hasAnswered && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-[24px] border border-[#2B4EFF]/15 bg-white p-5 shadow-xs"
                >
                  <div className="flex items-center gap-2 text-[#2B4EFF]">
                    <Info className="h-4 w-4" />
                    <span className="text-[11px] font-semibold tracking-[0.08em] uppercase">
                      Explicación detallada
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-700">
                    {currentQuestion.explanation}
                  </p>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer */}
      <div className="border-t border-black/[0.05] bg-white px-5 py-4">
        <div className="mx-auto flex max-w-2xl items-center justify-end">
          <button
            type="button"
            disabled={!hasAnswered}
            onClick={() => void handleNext()}
            className="flex items-center gap-1.5 rounded-full bg-[#141416] px-6 py-2.5 text-sm font-semibold text-white transition-all hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <span>
              {currentIndex < questions.length - 1
                ? "Siguiente pregunta"
                : "Ver resultados"}
            </span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
