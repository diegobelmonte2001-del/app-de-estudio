"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { motion } from "motion/react";
import {
  X,
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Award,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import type { MockExam, StudyPlan } from "@/lib/study/schema";
import { useStudyStore } from "@/store/useStudyStore";

export interface MockExamRunnerProps {
  plan: StudyPlan;
  mockExam: MockExam;
  onClose: () => void;
}

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function MockExamRunner({
  plan,
  mockExam,
  onClose,
}: MockExamRunnerProps) {
  const dispatchProgressAction = useStudyStore(
    (state) => state.dispatchProgressAction,
  );

  const totalDurationSeconds = Math.round(mockExam.durationMinutes * 60);
  const questions = mockExam.questions;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);
  const [remainingSeconds, setRemainingSeconds] =
    useState<number>(totalDurationSeconds);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const submittedRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const handleSubmitExam = useCallback(
    async (isAutoSubmit = false) => {
      if (submittedRef.current) return;
      submittedRef.current = true;

      const usedSeconds = Math.max(
        1,
        totalDurationSeconds - remainingSeconds,
      );
      setElapsedSeconds(usedSeconds);
      setConfirmOpen(false);
      setSubmitted(true);

      await dispatchProgressAction({
        action: "submit_mock_exam",
        mockExamId: mockExam.id,
        answers: answersRef.current,
        durationSeconds: usedSeconds,
      });

      if (isAutoSubmit) {
        toast.info("Tiempo agotado — simulacro entregado automáticamente");
      } else {
        toast.success("Simulacro corregido y guardado");
      }
    },
    [dispatchProgressAction, mockExam.id, remainingSeconds, totalDurationSeconds],
  );

  useEffect(() => {
    if (submitted) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void handleSubmitExam(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [submitted, handleSubmitExam]);

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const unansweredCount = questions.length - answeredCount;
  const isFlagged = currentQuestion
    ? flaggedIds.includes(currentQuestion.id)
    : false;

  const toggleFlag = () => {
    if (!currentQuestion) return;
    setFlaggedIds((prev) =>
      prev.includes(currentQuestion.id)
        ? prev.filter((id) => id !== currentQuestion.id)
        : [...prev, currentQuestion.id],
    );
  };

  const handleSelectOption = (optionIdx: number) => {
    if (!currentQuestion || submitted) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionIdx }));
  };

  const results = useMemo(() => {
    let correctCount = 0;
    const topicStats = new Map<
      string,
      { topicId: string; title: string; correct: number; total: number }
    >();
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
      const isCorrect = sel !== undefined && sel === q.correctIndex;
      if (isCorrect) correctCount += 1;

      const tId = q.topicId ?? mockExam.topicIds[0] ?? plan.topics[0]?.id ?? "general";
      const topicObj = plan.topics.find((t) => t.id === tId);
      const existing = topicStats.get(tId) ?? {
        topicId: tId,
        title: topicObj?.title ?? "General",
        correct: 0,
        total: 0,
      };
      existing.total += 1;
      if (isCorrect) existing.correct += 1;
      topicStats.set(tId, existing);

      if (!isCorrect) {
        missed.push({
          id: q.id,
          prompt: q.prompt,
          conceptTag: q.conceptTag,
          userAnswer:
            sel !== undefined ? (q.options[sel] ?? "Sin responder") : "Sin responder",
          correctAnswer: q.options[q.correctIndex] ?? "",
          explanation: q.explanation,
        });
      }
    }

    const scoreOutOf10 =
      questions.length > 0
        ? Number(((correctCount / questions.length) * 10).toFixed(1))
        : 0;

    return {
      correctCount,
      totalCount: questions.length,
      scoreOutOf10,
      meetsTarget: scoreOutOf10 >= plan.targetGrade,
      passed: scoreOutOf10 >= 5,
      topicBreakdown: Array.from(topicStats.values()),
      missed,
    };
  }, [questions, answers, mockExam.topicIds, plan.topics, plan.targetGrade]);

  if (submitted) {
    return (
      <div className="flex h-full flex-col bg-[#F5F5F7]">
        <div className="flex items-center justify-between border-b border-black/[0.05] bg-white px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.08em] text-[#2B4EFF] uppercase">
              Resultados del Simulacro
            </p>
            <h2 className="text-sm font-semibold text-zinc-900">
              {mockExam.title}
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
            {/* Score Hero Card */}
            <div className="rounded-[28px] border border-black/[0.05] bg-white p-7 text-center shadow-xs">
              <div
                className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
                  results.meetsTarget
                    ? "bg-emerald-500/15 text-emerald-600"
                    : results.passed
                      ? "bg-[#2B4EFF]/12 text-[#2B4EFF]"
                      : "bg-rose-500/15 text-rose-600"
                }`}
              >
                <Award className="h-8 w-8" />
              </div>

              <div className="mt-4 flex items-baseline justify-center gap-1.5">
                <span className="text-5xl font-bold tracking-tight text-zinc-950">
                  {results.scoreOutOf10.toFixed(1)}
                </span>
                <span className="text-lg font-semibold text-zinc-400">
                  / 10
                </span>
              </div>

              <p className="mt-1.5 text-sm text-zinc-500">
                Nota objetivo:{" "}
                <span className="font-semibold text-zinc-900">
                  {plan.targetGrade.toFixed(1)} / 10
                </span>{" "}
                · {results.correctCount} de {results.totalCount} aciertos ·{" "}
                {formatTimer(elapsedSeconds)}
              </p>

              <span
                className={`mt-3.5 inline-flex items-center rounded-full px-4 py-1 text-xs font-semibold ${
                  results.meetsTarget
                    ? "bg-emerald-50 text-emerald-700"
                    : results.passed
                      ? "bg-[#2B4EFF]/10 text-[#2B4EFF]"
                      : "bg-rose-50 text-rose-700"
                }`}
              >
                {results.meetsTarget
                  ? "Objetivo superado"
                  : results.passed
                    ? "Aprobado — cerca de tu nota objetivo"
                    : "Suspenso — refuerza los temas débiles"}
              </span>
            </div>

            {/* Per-topic accuracy breakdown */}
            <div className="rounded-[26px] border border-black/[0.05] bg-white p-6 shadow-xs">
              <h3 className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
                Rendimiento por tema
              </h3>
              <div className="mt-4 space-y-3.5">
                {results.topicBreakdown.map((item) => {
                  const pct = Math.round((item.correct / item.total) * 100);
                  return (
                    <div key={item.topicId}>
                      <div className="flex items-center justify-between text-xs font-medium">
                        <span className="truncate pr-3 text-zinc-800">
                          {item.title}
                        </span>
                        <span className="shrink-0 font-semibold text-zinc-600">
                          {item.correct}/{item.total} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-zinc-100">
                        <div
                          className={`h-full rounded-full ${
                            pct >= 80
                              ? "bg-emerald-500"
                              : pct >= 50
                                ? "bg-[#2B4EFF]"
                                : "bg-rose-500"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Missed questions review */}
            {results.missed.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 px-1">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <h3 className="text-sm font-semibold text-zinc-900">
                    Preguntas falladas ({results.missed.length}) — añadidas a
                    Lagunas de conocimiento
                  </h3>
                </div>

                {results.missed.map((item) => (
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
                      <div className="flex items-start gap-2 rounded-xl bg-rose-50/70 p-2.5 text-rose-800">
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{item.userAnswer}</span>
                      </div>
                      <div className="flex items-start gap-2 rounded-xl bg-emerald-50/80 p-2.5 text-emerald-800">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{item.correctAnswer}</span>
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
          <div className="mx-auto flex max-w-2xl justify-end">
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

  const isLowTime = remainingSeconds <= 120;

  return (
    <div className="relative flex h-full flex-col bg-[#F5F5F7]">
      {/* Header with Timer */}
      <div className="border-b border-black/[0.05] bg-white px-5 py-3.5">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.08em] text-[#2B4EFF] uppercase">
              Simulacro Cronometrado
            </p>
            <h2 className="truncate text-sm font-semibold text-zinc-900">
              {mockExam.title}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <div
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-xs font-bold ${
                isLowTime
                  ? "bg-rose-50 text-rose-600"
                  : "bg-[#F5F5F7] text-zinc-800"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>{formatTimer(remainingSeconds)}</span>
            </div>

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="flex items-center gap-1.5 rounded-full bg-[#2B4EFF] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1e3fe6]"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Entregar</span>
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

        {/* Question number navigator strip */}
        <div className="mx-auto mt-3 flex max-w-3xl items-center gap-1.5 overflow-x-auto pb-1">
          {questions.map((q, idx) => {
            const isCurrent = idx === currentIndex;
            const isAnswered = answers[q.id] !== undefined;
            const isQFlagged = flaggedIds.includes(q.id);

            let pillStyle =
              "border-black/[0.07] bg-white text-zinc-600 hover:bg-zinc-50";
            if (isCurrent) {
              pillStyle = "border-[#141416] bg-[#141416] text-white";
            } else if (isAnswered) {
              pillStyle =
                "border-[#2B4EFF]/25 bg-[#2B4EFF]/10 text-[#2B4EFF]";
            }

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors ${pillStyle}`}
              >
                {idx + 1}
                {isQFlagged && (
                  <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-amber-500" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Question Body */}
      <div className="flex-1 overflow-y-auto px-5 py-7">
        {currentQuestion && (
          <motion.div
            key={currentQuestion.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
            className="mx-auto max-w-2xl rounded-[28px] border border-black/[0.05] bg-white p-6 shadow-xs sm:p-8"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-zinc-400">
                Pregunta {currentIndex + 1} de {questions.length}
              </span>

              <button
                type="button"
                onClick={toggleFlag}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  isFlagged
                    ? "border-amber-300 bg-amber-50 text-amber-800"
                    : "border-black/[0.07] bg-white text-zinc-600 hover:bg-zinc-50"
                }`}
              >
                <Flag
                  className="h-3.5 w-3.5"
                  fill={isFlagged ? "currentColor" : "none"}
                />
                <span>
                  {isFlagged ? "Marcada para revisar" : "Marcar para revisar"}
                </span>
              </button>
            </div>

            <h3 className="mt-4 text-xl leading-snug font-bold tracking-tight text-zinc-950">
              {currentQuestion.prompt}
            </h3>

            <div className="mt-6 space-y-2.5">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = answers[currentQuestion.id] === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectOption(idx)}
                    className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm font-medium transition-all ${
                      isSelected
                        ? "border-[#2B4EFF] bg-[#2B4EFF]/[0.07] text-zinc-950"
                        : "border-black/[0.07] bg-[#F5F5F7]/65 text-zinc-800 hover:bg-[#F5F5F7]"
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        isSelected
                          ? "bg-[#2B4EFF] text-white"
                          : "bg-white text-zinc-600"
                      }`}
                    >
                      {OPTION_LETTERS[idx] ?? idx + 1}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="border-t border-black/[0.05] bg-white px-5 py-4">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            className="flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-5 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Anterior</span>
          </button>

          <span className="text-xs font-medium text-zinc-500">
            {answeredCount}/{questions.length} respondidas
          </span>

          {currentIndex < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentIndex((prev) => prev + 1)}
              className="flex items-center gap-1.5 rounded-full bg-[#141416] px-6 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
            >
              <span>Siguiente</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="flex items-center gap-1.5 rounded-full bg-[#2B4EFF] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1e3fe6]"
            >
              <span>Finalizar simulacro</span>
            </button>
          )}
        </div>
      </div>

      {/* Submit Confirmation Overlay */}
      {confirmOpen && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/35 p-5 backdrop-blur-xs">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-md rounded-[28px] border border-black/[0.06] bg-white p-6 shadow-2xl"
          >
            <h3 className="text-lg font-bold tracking-tight text-zinc-950">
              ¿Entregar simulacro ahora?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              Has respondido{" "}
              <span className="font-semibold text-zinc-900">
                {answeredCount} de {questions.length}
              </span>{" "}
              preguntas.
              {unansweredCount > 0 && (
                <span className="text-amber-700">
                  {" "}
                  Quedan {unansweredCount} sin responder.
                </span>
              )}
              {flaggedIds.length > 0 && (
                <span className="text-amber-700">
                  {" "}
                  Tienes {flaggedIds.length} marcadas para revisar.
                </span>
              )}
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-full border border-black/[0.08] bg-white px-5 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                Seguir revisando
              </button>
              <button
                type="button"
                onClick={() => void handleSubmitExam(false)}
                className="rounded-full bg-[#2B4EFF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1e3fe6]"
              >
                Sí, entregar
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
