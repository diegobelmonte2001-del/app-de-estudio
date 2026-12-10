"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { motion } from "motion/react";
import {
  X,
  Lightbulb,
  RotateCcw,
  CheckCircle2,
  Sparkles,
  Keyboard,
} from "lucide-react";
import { toast } from "sonner";
import type { Flashcard, FlashcardsStep } from "@/lib/study/schema";
import type { FlashcardQuality } from "@/lib/study/progress-schema";
import type { DueFlashcard } from "@/lib/study/algorithms";
import { useStudyStore } from "@/store/useStudyStore";

export interface FlashcardPlayerProps {
  step?: FlashcardsStep;
  reviewCards?: DueFlashcard[];
  onClose: () => void;
}

interface ActiveCardItem {
  card: Flashcard;
  topicTitle?: string;
}

interface RatingOption {
  quality: FlashcardQuality;
  label: string;
  shortcut: string;
  sublabel: string;
  className: string;
}

const RATING_OPTIONS: RatingOption[] = [
  {
    quality: 0,
    label: "Otra vez",
    shortcut: "1",
    sublabel: "10 min",
    className:
      "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
  },
  {
    quality: 1,
    label: "Difícil",
    shortcut: "2",
    sublabel: "1 día",
    className:
      "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100",
  },
  {
    quality: 2,
    label: "Bien",
    shortcut: "3",
    sublabel: "SM-2",
    className:
      "border-[#2B4EFF]/25 bg-[#2B4EFF]/10 text-[#2B4EFF] hover:bg-[#2B4EFF]/15",
  },
  {
    quality: 3,
    label: "Fácil",
    shortcut: "4",
    sublabel: "4+ días",
    className:
      "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
  },
];

export function FlashcardPlayer({
  step,
  reviewCards,
  onClose,
}: FlashcardPlayerProps) {
  const dispatchProgressAction = useStudyStore(
    (state) => state.dispatchProgressAction,
  );
  const sprintMode8020 = useStudyStore((state) => state.sprintMode8020);

  const isReviewMode = Boolean(reviewCards && reviewCards.length > 0 && !step);

  const items = useMemo<ActiveCardItem[]>(() => {
    if (step) {
      const allCards = step.content.cards;
      const coreCards = allCards.filter((c) => c.priority === "core_20");
      const selected =
        sprintMode8020 && coreCards.length > 0 ? coreCards : allCards;
      return selected.map((card) => ({ card }));
    }
    if (reviewCards) {
      return reviewCards.map((d) => ({
        card: d.card,
        topicTitle: d.topicTitle,
      }));
    }
    return [];
  }, [step, reviewCards, sprintMode8020]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [ratings, setRatings] = useState<Record<string, FlashcardQuality>>({});
  const [isComplete, setIsComplete] = useState(false);

  const currentItem = items[currentIndex];

  const handleRate = useCallback(
    async (quality: FlashcardQuality) => {
      if (!currentItem || !isFlipped) return;

      const cardId = currentItem.card.id;
      setRatings((prev) => ({ ...prev, [cardId]: quality }));

      await dispatchProgressAction({
        action: "rate_flashcard",
        cardId,
        quality,
      });

      if (currentIndex < items.length - 1) {
        setIsFlipped(false);
        setShowHint(false);
        setCurrentIndex((prev) => prev + 1);
      } else {
        if (step) {
          await dispatchProgressAction({
            action: "complete_step",
            stepId: step.id,
            completed: true,
          });
        }
        setIsComplete(true);
        toast.success(
          isReviewMode ? "Sesión de repaso completada" : "Mazo completado",
        );
      }
    },
    [currentItem, isFlipped, dispatchProgressAction, currentIndex, items.length, step, isReviewMode],
  );

  useEffect(() => {
    if (isComplete || items.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
        return;
      }

      if (!isFlipped) return;

      if (e.key === "1") {
        e.preventDefault();
        void handleRate(0);
      } else if (e.key === "2") {
        e.preventDefault();
        void handleRate(1);
      } else if (e.key === "3") {
        e.preventDefault();
        void handleRate(2);
      } else if (e.key === "4") {
        e.preventDefault();
        void handleRate(3);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isComplete, items.length, isFlipped, handleRate]);

  const handleRestart = () => {
    setCurrentIndex(0);
    setIsFlipped(false);
    setShowHint(false);
    setRatings({});
    setIsComplete(false);
  };

  if (items.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-[#F5F5F7] p-8 text-center">
        <CheckCircle2 className="h-12 w-12 text-emerald-500" />
        <h2 className="mt-4 text-xl font-bold text-zinc-950">
          ¡Todo al día!
        </h2>
        <p className="mt-1.5 max-w-sm text-sm text-zinc-500">
          No hay tarjetas pendientes de repaso en este momento.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 rounded-full bg-[#141416] px-6 py-3 text-sm font-semibold text-white hover:bg-zinc-800"
        >
          Cerrar
        </button>
      </div>
    );
  }

  if (isComplete) {
    const ratingValues = Object.values(ratings);
    const masteredCount = ratingValues.filter((q) => q >= 2).length;
    const againCount = ratingValues.filter((q) => q === 0).length;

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

        <div className="flex flex-1 flex-col items-center justify-center px-6 pb-10 text-center">
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex h-18 w-18 items-center justify-center rounded-full bg-[#2B4EFF]/12 text-[#2B4EFF]"
          >
            <Sparkles className="h-9 w-9" />
          </motion.div>

          <p className="mt-5 text-[11px] font-semibold tracking-[0.08em] text-[#2B4EFF] uppercase">
            {isReviewMode ? "Repaso SM-2 completado" : "Mazo de flashcards"}
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            {step ? step.title : "Sesión de repaso finalizada"}
          </h2>

          <div className="mt-6 grid w-full max-w-md grid-cols-3 gap-3">
            <div className="rounded-[22px] border border-black/[0.05] bg-white p-4">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-zinc-400 uppercase">
                Tarjetas
              </p>
              <p className="mt-1 text-2xl font-bold text-zinc-950">
                {items.length}
              </p>
            </div>
            <div className="rounded-[22px] border border-black/[0.05] bg-white p-4">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-emerald-600 uppercase">
                Dominadas
              </p>
              <p className="mt-1 text-2xl font-bold text-emerald-600">
                {masteredCount}
              </p>
            </div>
            <div className="rounded-[22px] border border-black/[0.05] bg-white p-4">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-rose-500 uppercase">
                Repetir
              </p>
              <p className="mt-1 text-2xl font-bold text-rose-600">
                {againCount}
              </p>
            </div>
          </div>

          <div className="mt-8 flex w-full max-w-sm flex-col gap-3">
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-full bg-[#141416] py-3.5 text-sm font-semibold text-white hover:bg-zinc-800"
            >
              Volver al plan
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-black/[0.07] bg-white py-3 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Repasar otra vez</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const progressPercent = Math.round(
    ((currentIndex + 1) / items.length) * 100,
  );

  return (
    <div className="flex h-full flex-col bg-[#F5F5F7]">
      {/* Header */}
      <div className="border-b border-black/[0.05] bg-white px-5 py-3.5">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.08em] text-[#2B4EFF] uppercase">
              {isReviewMode ? "Repaso espaciado SM-2" : "Flashcards"}
            </p>
            <h2 className="text-sm font-semibold text-zinc-900">
              {step ? step.title : currentItem?.topicTitle ?? "Repaso diario"}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-full bg-[#F5F5F7] px-3 py-1 text-xs font-semibold text-zinc-700">
              {currentIndex + 1} / {items.length}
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

      {/* 3D Flip Card Stage */}
      <div className="flex flex-1 flex-col items-center justify-center px-5 py-6">
        {currentItem && (
          <div className="w-full max-w-xl">
            <div className="mb-3 flex items-center justify-between px-1">
              <span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold tracking-[0.06em] text-zinc-500 uppercase shadow-2xs">
                {currentItem.card.conceptTag}
              </span>
              {currentItem.card.hint && !isFlipped && (
                <button
                  type="button"
                  onClick={() => setShowHint((prev) => !prev)}
                  className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium text-amber-700 shadow-2xs hover:bg-amber-50"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  <span>{showHint ? "Ocultar pista" : "Ver pista"}</span>
                </button>
              )}
            </div>

            {/* Perspective wrapper */}
            <div
              className="relative h-[320px] w-full cursor-pointer sm:h-[360px]"
              style={{ perspective: 1200 }}
              onClick={() => setIsFlipped((prev) => !prev)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setIsFlipped((prev) => !prev);
                }
              }}
              aria-label="Voltear tarjeta"
            >
              <motion.div
                className="relative h-full w-full"
                style={{ transformStyle: "preserve-3d" }}
                animate={{ rotateY: isFlipped ? 180 : 0 }}
                transition={{
                  type: "spring",
                  stiffness: 260,
                  damping: 24,
                }}
              >
                {/* Front Face */}
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center rounded-[30px] border border-black/[0.06] bg-white p-8 text-center shadow-sm"
                  style={{ backfaceVisibility: "hidden" }}
                >
                  <span className="text-[11px] font-semibold tracking-[0.08em] text-zinc-400 uppercase">
                    Pregunta
                  </span>
                  <p className="mt-4 text-xl leading-snug font-semibold tracking-tight text-zinc-950 sm:text-2xl">
                    {currentItem.card.front}
                  </p>
                  {showHint && currentItem.card.hint && (
                    <p className="mt-5 rounded-2xl bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
                      Pista: {currentItem.card.hint}
                    </p>
                  )}
                  <span className="mt-auto pt-6 text-xs text-zinc-400">
                    Toca la tarjeta o pulsa Espacio para ver la respuesta
                  </span>
                </div>

                {/* Back Face */}
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center rounded-[30px] border border-[#2B4EFF]/20 bg-white p-8 text-center shadow-md"
                  style={{
                    backfaceVisibility: "hidden",
                    transform: "rotateY(180deg)",
                  }}
                >
                  <span className="text-[11px] font-semibold tracking-[0.08em] text-[#2B4EFF] uppercase">
                    Respuesta
                  </span>
                  <p className="mt-4 text-lg leading-relaxed font-medium text-zinc-900 sm:text-xl">
                    {currentItem.card.back}
                  </p>
                  <span className="mt-auto pt-6 text-xs text-zinc-400">
                    Evalúa tu recuerdo abajo para programar el siguiente repaso
                  </span>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="border-t border-black/[0.05] bg-white px-5 py-4">
        <div className="mx-auto max-w-xl">
          {!isFlipped ? (
            <button
              type="button"
              onClick={() => setIsFlipped(true)}
              className="w-full rounded-full bg-[#141416] py-3.5 text-sm font-semibold text-white transition-transform hover:bg-zinc-800 active:scale-[0.99]"
            >
              Mostrar respuesta
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {RATING_OPTIONS.map((opt) => (
                <button
                  key={opt.quality}
                  type="button"
                  onClick={() => void handleRate(opt.quality)}
                  className={`flex flex-col items-center rounded-2xl border px-3 py-2.5 transition-transform active:scale-[0.98] ${opt.className}`}
                >
                  <span className="text-sm font-semibold">{opt.label}</span>
                  <span className="mt-0.5 text-[11px] opacity-75">
                    {opt.sublabel} · [{opt.shortcut}]
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="mt-2.5 hidden items-center justify-center gap-2 text-[11px] text-zinc-400 sm:flex">
            <Keyboard className="h-3.5 w-3.5" />
            <span>Espacio: voltear · Teclas 1-4: calificar</span>
          </div>
        </div>
      </div>
    </div>
  );
}
