"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, X } from "lucide-react";
import type { MockExam, StudyPlan, StudyStep } from "@/lib/study/schema";
import type { PlanProgress } from "@/lib/study/progress-schema";
import type { DueFlashcard } from "@/lib/study/algorithms";
import { SmartTextViewer } from "./SmartTextViewer";
import { FlashcardPlayer } from "./FlashcardPlayer";
import { QuizRunner } from "./QuizRunner";
import { MockExamRunner } from "./MockExamRunner";
import { InteractiveLabViewer } from "./InteractiveLabViewer";

export interface StudyStepModalProps {
  plan: StudyPlan;
  progress: PlanProgress;
  activeStep?: { topicId: string; step: StudyStep } | null;
  reviewCards?: DueFlashcard[] | null;
  activeMockExam?: MockExam | null;
  onClose: () => void;
}

export function StudyStepModal({
  plan,
  progress,
  activeStep = null,
  reviewCards = null,
  activeMockExam = null,
  onClose,
}: StudyStepModalProps) {
  const isOpen = Boolean(
    activeMockExam ||
      (reviewCards && reviewCards.length > 0) ||
      activeStep,
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const renderContent = () => {
    if (activeMockExam) {
      return (
        <MockExamRunner
          plan={plan}
          mockExam={activeMockExam}
          onClose={onClose}
        />
      );
    }

    if (reviewCards && reviewCards.length > 0 && !activeStep) {
      return <FlashcardPlayer reviewCards={reviewCards} onClose={onClose} />;
    }

    if (!activeStep) return null;

    const { topicId, step } = activeStep;

    switch (step.type) {
      case "smart_text":
        return (
          <SmartTextViewer
            plan={plan}
            progress={progress}
            topicId={topicId}
            step={step}
            onClose={onClose}
          />
        );
      case "flashcards":
        return <FlashcardPlayer step={step} onClose={onClose} />;
      case "quiz":
        return (
          <QuizRunner topicId={topicId} step={step} onClose={onClose} />
        );
      case "mock_exam": {
        const resolvedExam =
          step.content ??
          plan.mockExams.find((m) => m.id === step.mockExamId) ??
          null;
        if (!resolvedExam) {
          return (
            <div className="flex h-full flex-col items-center justify-center bg-[#F5F5F7] p-8 text-center">
              <AlertCircle className="h-10 w-10 text-zinc-400" />
              <p className="mt-3 text-base font-semibold text-zinc-900">
                Simulacro no disponible
              </p>
              <p className="mt-1 text-sm text-zinc-500">
                No se encontró el contenido del simulacro seleccionado.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 flex items-center gap-1.5 rounded-full bg-[#141416] px-5 py-2.5 text-sm font-semibold text-white"
              >
                <X className="h-4 w-4" />
                <span>Cerrar</span>
              </button>
            </div>
          );
        }
        return (
          <MockExamRunner
            plan={plan}
            mockExam={resolvedExam}
            onClose={onClose}
          />
        );
      }
      case "interactive_lab":
        return (
          <InteractiveLabViewer
            progress={progress}
            step={step}
            onClose={onClose}
          />
        );
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-xs sm:p-4 md:p-6"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.985 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="h-full w-full overflow-hidden bg-[#F5F5F7] shadow-2xl sm:h-[92vh] sm:max-w-4xl sm:rounded-[32px] sm:border sm:border-black/[0.08]"
          >
            {renderContent()}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
