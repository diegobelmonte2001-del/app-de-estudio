import type {
  Flashcard,
  StudyPlan,
  StudyStep,
  StudyTopic,
} from "./schema";
import type {
  FlashcardQuality,
  FlashcardState,
  KnowledgeGap,
  MockAttempt,
  PlanProgress,
  ProgressAction,
} from "./progress-schema";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MS_PER_MINUTE = 60 * 1000;

export interface DueFlashcard {
  card: Flashcard;
  topicId: string;
  topicTitle: string;
  stepId: string;
  state: FlashcardState | null;
}

export interface GradeForecast {
  projectedGrade: number | null;
  statusText: string;
  daysRemaining: number | null;
}

export interface WeakestTopicSummary {
  topicId: string;
  topicTitle: string;
  readiness: number;
  unresolvedGapsCount: number;
  reason: string;
}

export interface RecommendedStep {
  topicId: string;
  topicTitle: string;
  step: StudyStep;
  completedSections: number;
  totalSections: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function calculateStepReadiness(
  step: StudyStep,
  progress: PlanProgress,
): number {
  if (progress.completedStepIds.includes(step.id)) {
    return 100;
  }

  switch (step.type) {
    case "smart_text": {
      const total = step.content.sections.length;
      if (total === 0) return 0;
      const done = step.content.sections.filter((section) =>
        progress.completedSectionIds.includes(section.id),
      ).length;
      return Math.round((done / total) * 100);
    }
    case "flashcards": {
      const total = step.content.cards.length;
      if (total === 0) return 0;
      const mastered = step.content.cards.filter((card) => {
        const state = progress.flashcardStates[card.id];
        return state !== undefined && state.lastQuality >= 2;
      }).length;
      const reviewed = step.content.cards.filter(
        (card) => progress.flashcardStates[card.id] !== undefined,
      ).length;
      const score = (mastered * 1 + (reviewed - mastered) * 0.4) / total;
      return Math.round(clamp(score, 0, 1) * 100);
    }
    case "quiz": {
      const total = step.content.questions.length;
      if (total === 0) return 0;
      const correct = step.content.questions.filter(
        (q) => progress.quizAnswers[q.id]?.correct === true,
      ).length;
      return Math.round((correct / total) * 100);
    }
    case "mock_exam": {
      const attempts = progress.mockAttempts.filter(
        (attempt) => attempt.mockExamId === step.mockExamId,
      );
      if (attempts.length === 0) return 0;
      const best = Math.max(...attempts.map((a) => a.scoreOutOf10));
      return Math.round(clamp(best * 10, 0, 100));
    }
    case "interactive_lab": {
      return progress.completedStepIds.includes(step.id) ? 100 : 0;
    }
  }
}

export function calculateTopicReadiness(
  topic: StudyTopic,
  progress: PlanProgress,
): number {
  if (topic.steps.length === 0) {
    return 0;
  }
  const sum = topic.steps.reduce(
    (acc, step) => acc + calculateStepReadiness(step, progress),
    0,
  );
  return Math.round(sum / topic.steps.length);
}

export function calculatePlanReadiness(
  plan: StudyPlan,
  progress: PlanProgress,
): number {
  const topicsWithSteps = plan.topics.filter((topic) => topic.steps.length > 0);
  if (topicsWithSteps.length === 0) {
    return 0;
  }
  const sum = topicsWithSteps.reduce(
    (acc, topic) => acc + calculateTopicReadiness(topic, progress),
    0,
  );
  return Math.round(sum / topicsWithSteps.length);
}

export function sm2Review(
  state: FlashcardState | undefined,
  quality: FlashcardQuality,
  now: Date = new Date(),
): FlashcardState {
  const prevEase = state?.easeFactor ?? 2.5;
  const prevInterval = state?.interval ?? 0;
  const prevReps = state?.repetitions ?? 0;

  let interval: number;
  let repetitions: number;
  let easeFactor: number;
  let nextReviewAt: string;

  if (quality === 0) {
    repetitions = 0;
    interval = 0;
    easeFactor = Math.max(1.3, Number((prevEase - 0.2).toFixed(2)));
    nextReviewAt = new Date(now.getTime() + 10 * MS_PER_MINUTE).toISOString();
  } else if (quality === 1) {
    repetitions = prevReps === 0 ? 1 : prevReps + 1;
    interval = prevReps === 0 ? 1 : Math.max(1, Math.round(prevInterval * 1.2));
    easeFactor = Math.max(1.3, Number((prevEase - 0.15).toFixed(2)));
    nextReviewAt = new Date(now.getTime() + interval * MS_PER_DAY).toISOString();
  } else if (quality === 2) {
    repetitions = prevReps + 1;
    if (prevReps === 0) {
      interval = 1;
    } else if (prevReps === 1) {
      interval = 6;
    } else {
      interval = Math.max(1, Math.round(prevInterval * prevEase));
    }
    easeFactor = Math.max(1.3, Number(prevEase.toFixed(2)));
    nextReviewAt = new Date(now.getTime() + interval * MS_PER_DAY).toISOString();
  } else {
    repetitions = prevReps + 1;
    if (prevReps === 0) {
      interval = 4;
    } else if (prevReps === 1) {
      interval = 10;
    } else {
      interval = Math.max(2, Math.round(prevInterval * prevEase * 1.3));
    }
    easeFactor = Math.max(1.3, Number((prevEase + 0.15).toFixed(2)));
    nextReviewAt = new Date(now.getTime() + interval * MS_PER_DAY).toISOString();
  }

  return {
    interval,
    easeFactor,
    repetitions,
    nextReviewAt,
    lastQuality: quality,
  };
}

export function getDueFlashcards(
  plan: StudyPlan,
  progress: PlanProgress,
  now: Date = new Date(),
): DueFlashcard[] {
  const nowMs = now.getTime();
  const due: DueFlashcard[] = [];

  for (const topic of plan.topics) {
    for (const step of topic.steps) {
      if (step.type !== "flashcards") continue;
      for (const card of step.content.cards) {
        const state = progress.flashcardStates[card.id] ?? null;
        if (state === null || new Date(state.nextReviewAt).getTime() <= nowMs) {
          due.push({
            card,
            topicId: topic.id,
            topicTitle: topic.title,
            stepId: step.id,
            state,
          });
        }
      }
    }
  }

  return due;
}

export function calculateDaysRemaining(
  examDate: string | null,
  now: Date = new Date(),
): number | null {
  if (!examDate) return null;
  const parsed = new Date(examDate);
  if (Number.isNaN(parsed.getTime())) return null;

  const startOfToday = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  const targetDay = Date.UTC(
    parsed.getUTCFullYear(),
    parsed.getUTCMonth(),
    parsed.getUTCDate(),
  );
  return Math.ceil((targetDay - startOfToday) / MS_PER_DAY);
}

export function calculateGradeForecast(
  plan: StudyPlan,
  progress: PlanProgress,
  now: Date = new Date(),
): GradeForecast {
  const daysRemaining = calculateDaysRemaining(plan.examDate, now);
  const readiness = calculatePlanReadiness(plan, progress);
  const quizEntries = Object.values(progress.quizAnswers);
  const mockAttempts = progress.mockAttempts;

  const hasActivity =
    readiness > 0 ||
    quizEntries.length > 0 ||
    mockAttempts.length > 0 ||
    progress.completedSectionIds.length > 0 ||
    Object.keys(progress.flashcardStates).length > 0;

  if (!hasActivity) {
    return {
      projectedGrade: null,
      statusText: "Completa tu primera lección para calcular tu nota estimada",
      daysRemaining,
    };
  }

  let weightedSum = 0;
  let totalWeight = 0;

  // Readiness contributes up to 40%
  weightedSum += (readiness / 10) * 0.4;
  totalWeight += 0.4;

  // Quiz accuracy contributes 30% when quizzes have been answered
  if (quizEntries.length > 0) {
    const correctQuizzes = quizEntries.filter((a) => a.correct).length;
    const quizGrade = (correctQuizzes / quizEntries.length) * 10;
    weightedSum += quizGrade * 0.3;
    totalWeight += 0.3;
  }

  // Mock exams contribute 30% when at least one mock has been completed
  if (mockAttempts.length > 0) {
    const recentMocks = mockAttempts.slice(-3);
    const avgMock =
      recentMocks.reduce((acc, m) => acc + m.scoreOutOf10, 0) /
      recentMocks.length;
    weightedSum += avgMock * 0.3;
    totalWeight += 0.3;
  }

  const rawGrade = totalWeight > 0 ? weightedSum / totalWeight : 0;
  const projectedGrade = Number(clamp(rawGrade, 0, 10).toFixed(1));

  let statusText: string;
  if (projectedGrade >= plan.targetGrade) {
    statusText = `En objetivo para sacar un ${plan.targetGrade.toFixed(1)}`;
  } else if (projectedGrade >= plan.targetGrade - 1.5) {
    statusText = "Buen ritmo — refuerza tus lagunas para alcanzar el objetivo";
  } else if (projectedGrade >= 5) {
    statusText = "Base sólida en progreso — practica quizzes y simulacros";
  } else {
    statusText = "Fase inicial — sigue el camino recomendado paso a paso";
  }

  return {
    projectedGrade,
    statusText,
    daysRemaining,
  };
}

export function getWeakestTopicSummary(
  plan: StudyPlan,
  progress: PlanProgress,
): WeakestTopicSummary | null {
  const candidates = plan.topics.filter((t) => t.steps.length > 0);
  if (candidates.length === 0) return null;

  const scored = candidates.map((topic) => {
    const readiness = calculateTopicReadiness(topic, progress);
    const unresolvedGapsCount = progress.knowledgeGaps.filter(
      (g) => g.topicId === topic.id && !g.resolved,
    ).length;
    // Lower score = weaker topic
    const priorityScore = readiness - unresolvedGapsCount * 15;
    return { topic, readiness, unresolvedGapsCount, priorityScore };
  });

  scored.sort((a, b) => {
    if (a.priorityScore !== b.priorityScore) {
      return a.priorityScore - b.priorityScore;
    }
    return a.topic.order - b.topic.order;
  });

  const weakest = scored[0];
  let reason: string;
  if (weakest.unresolvedGapsCount > 0) {
    reason = `${weakest.unresolvedGapsCount} laguna${weakest.unresolvedGapsCount === 1 ? "" : "s"} activa${weakest.unresolvedGapsCount === 1 ? "" : "s"} y ${weakest.readiness}% de dominio`;
  } else if (weakest.readiness === 0) {
    reason = "Tema aún sin iniciar";
  } else {
    reason = `Dominio actual del ${weakest.readiness}%`;
  }

  return {
    topicId: weakest.topic.id,
    topicTitle: weakest.topic.title,
    readiness: weakest.readiness,
    unresolvedGapsCount: weakest.unresolvedGapsCount,
    reason,
  };
}

export function getNextRecommendedStep(
  plan: StudyPlan,
  progress: PlanProgress,
): RecommendedStep | null {
  const orderedTopics = [...plan.topics].sort((a, b) => a.order - b.order);

  for (const topic of orderedTopics) {
    for (const step of topic.steps) {
      if (!progress.completedStepIds.includes(step.id)) {
        const totalSections =
          step.type === "smart_text" ? step.content.sections.length : 1;
        const completedSections =
          step.type === "smart_text"
            ? step.content.sections.filter((s) =>
                progress.completedSectionIds.includes(s.id),
              ).length
            : 0;
        return {
          topicId: topic.id,
          topicTitle: topic.title,
          step,
          completedSections,
          totalSections,
        };
      }
    }
  }

  return null;
}

function addUnique(items: string[], value: string): string[] {
  return items.includes(value) ? items : [...items, value];
}

function removeItem(items: string[], value: string): string[] {
  return items.filter((item) => item !== value);
}

export function applyProgressAction(
  plan: StudyPlan,
  progress: PlanProgress,
  action: ProgressAction,
  now: Date = new Date(),
): PlanProgress {
  const timestamp = now.toISOString();

  switch (action.action) {
    case "complete_section": {
      const completedSectionIds = action.completed
        ? addUnique(progress.completedSectionIds, action.sectionId)
        : removeItem(progress.completedSectionIds, action.sectionId);

      let completedStepIds = progress.completedStepIds;
      if (action.stepId) {
        const matchingStep = plan.topics
          .flatMap((t) => t.steps)
          .find((s) => s.id === action.stepId);
        if (matchingStep && matchingStep.type === "smart_text") {
          const allDone = matchingStep.content.sections.every((sec) =>
            completedSectionIds.includes(sec.id),
          );
          if (allDone) {
            completedStepIds = addUnique(completedStepIds, action.stepId);
          }
        }
      }

      return {
        ...progress,
        completedSectionIds,
        completedStepIds,
        updatedAt: timestamp,
      };
    }

    case "complete_step": {
      const completedStepIds = action.completed
        ? addUnique(progress.completedStepIds, action.stepId)
        : removeItem(progress.completedStepIds, action.stepId);
      return {
        ...progress,
        completedStepIds,
        updatedAt: timestamp,
      };
    }

    case "answer_quiz": {
      const quizAnswers = {
        ...progress.quizAnswers,
        [action.questionId]: {
          selectedIndex: action.selectedIndex,
          correct: action.correct,
          answeredAt: timestamp,
        },
      };

      let knowledgeGaps = [...progress.knowledgeGaps];
      const gapId = `gap-${action.questionId}`;

      if (!action.correct) {
        const existingIndex = knowledgeGaps.findIndex((g) => g.id === gapId);
        const newGap: KnowledgeGap = {
          id: gapId,
          topicId: action.topicId ?? plan.topics[0]?.id ?? "general",
          conceptTag: action.conceptTag ?? "Concepto clave",
          prompt: action.prompt ?? "Pregunta fallada en quiz",
          correctAnswer: action.correctAnswer ?? "",
          userAnswer: action.userAnswer ?? "",
          resolved: false,
          createdAt: timestamp,
        };
        if (existingIndex >= 0) {
          knowledgeGaps[existingIndex] = newGap;
        } else {
          knowledgeGaps.push(newGap);
        }
      } else {
        knowledgeGaps = knowledgeGaps.map((g) =>
          g.id === gapId ? { ...g, resolved: true } : g,
        );
      }

      return {
        ...progress,
        quizAnswers,
        knowledgeGaps,
        updatedAt: timestamp,
      };
    }

    case "rate_flashcard": {
      const updatedCardState = sm2Review(
        progress.flashcardStates[action.cardId],
        action.quality,
        now,
      );
      return {
        ...progress,
        flashcardStates: {
          ...progress.flashcardStates,
          [action.cardId]: updatedCardState,
        },
        updatedAt: timestamp,
      };
    }

    case "submit_mock_exam": {
      const mockExam =
        plan.mockExams.find((m) => m.id === action.mockExamId) ??
        plan.topics
          .flatMap((t) => t.steps)
          .find(
            (s): s is Extract<StudyStep, { type: "mock_exam" }> =>
              s.type === "mock_exam" && s.mockExamId === action.mockExamId,
          )?.content;

      if (!mockExam || mockExam.questions.length === 0) {
        return { ...progress, updatedAt: timestamp };
      }

      let correctCount = 0;
      const weakTopicSet = new Set<string>();
      const updatedQuizAnswers = { ...progress.quizAnswers };
      const knowledgeGaps = [...progress.knowledgeGaps];

      for (const question of mockExam.questions) {
        const selectedIndex = action.answers[question.id];
        const isCorrect =
          selectedIndex !== undefined &&
          selectedIndex === question.correctIndex;

        if (selectedIndex !== undefined) {
          updatedQuizAnswers[question.id] = {
            selectedIndex,
            correct: isCorrect,
            answeredAt: timestamp,
          };
        }

        if (isCorrect) {
          correctCount += 1;
          const gapId = `gap-${question.id}`;
          const existingIdx = knowledgeGaps.findIndex((g) => g.id === gapId);
          if (existingIdx >= 0) {
            knowledgeGaps[existingIdx] = {
              ...knowledgeGaps[existingIdx],
              resolved: true,
            };
          }
        } else {
          const fallbackTopicId =
            question.topicId ?? mockExam.topicIds[0] ?? plan.topics[0]?.id ?? "general";
          weakTopicSet.add(fallbackTopicId);
          const gapId = `gap-${question.id}`;
          const newGap: KnowledgeGap = {
            id: gapId,
            topicId: fallbackTopicId,
            conceptTag: question.conceptTag,
            prompt: question.prompt,
            correctAnswer: question.options[question.correctIndex] ?? "",
            userAnswer:
              selectedIndex !== undefined
                ? (question.options[selectedIndex] ?? "Sin responder")
                : "Sin responder",
            resolved: false,
            createdAt: timestamp,
          };
          const existingIdx = knowledgeGaps.findIndex((g) => g.id === gapId);
          if (existingIdx >= 0) {
            knowledgeGaps[existingIdx] = newGap;
          } else {
            knowledgeGaps.push(newGap);
          }
        }
      }

      const totalCount = mockExam.questions.length;
      const scoreOutOf10 = Number(((correctCount / totalCount) * 10).toFixed(1));
      const attempt: MockAttempt = {
        id: `attempt-${mockExam.id}-${now.getTime()}`,
        mockExamId: mockExam.id,
        scoreOutOf10,
        correctCount,
        totalCount,
        durationSeconds: action.durationSeconds,
        completedAt: timestamp,
        weakTopicIds: Array.from(weakTopicSet),
      };

      const matchingMockStep = plan.topics
        .flatMap((t) => t.steps)
        .find(
          (s) => s.type === "mock_exam" && s.mockExamId === action.mockExamId,
        );
      const completedStepIds = matchingMockStep
        ? addUnique(progress.completedStepIds, matchingMockStep.id)
        : progress.completedStepIds;

      return {
        ...progress,
        quizAnswers: updatedQuizAnswers,
        knowledgeGaps,
        mockAttempts: [...progress.mockAttempts, attempt],
        completedStepIds,
        updatedAt: timestamp,
      };
    }

    case "resolve_gap": {
      const knowledgeGaps = progress.knowledgeGaps.map((gap) =>
        gap.id === action.gapId ? { ...gap, resolved: action.resolved } : gap,
      );
      return {
        ...progress,
        knowledgeGaps,
        updatedAt: timestamp,
      };
    }

    case "toggle_bookmark": {
      const exists = progress.bookmarkedStepIds.includes(action.stepId);
      const bookmarkedStepIds = exists
        ? removeItem(progress.bookmarkedStepIds, action.stepId)
        : [...progress.bookmarkedStepIds, action.stepId];
      return {
        ...progress,
        bookmarkedStepIds,
        updatedAt: timestamp,
      };
    }
  }
}
