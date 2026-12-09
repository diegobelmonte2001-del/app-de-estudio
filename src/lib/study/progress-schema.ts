import { z } from "zod";

export const FlashcardQualitySchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
]);

export const FlashcardStateSchema = z.object({
  interval: z.number().nonnegative(),
  easeFactor: z.number().min(1.3),
  repetitions: z.number().int().nonnegative(),
  nextReviewAt: z.string(),
  lastQuality: FlashcardQualitySchema,
});

export const QuizAnswerRecordSchema = z.object({
  selectedIndex: z.number().int().nonnegative(),
  correct: z.boolean(),
  answeredAt: z.string(),
});

export const KnowledgeGapSchema = z.object({
  id: z.string().min(1),
  topicId: z.string().min(1),
  conceptTag: z.string().min(1),
  prompt: z.string().min(1),
  correctAnswer: z.string().min(1),
  userAnswer: z.string().min(1),
  resolved: z.boolean(),
  createdAt: z.string(),
});

export const MockAttemptSchema = z.object({
  id: z.string().min(1),
  mockExamId: z.string().min(1),
  scoreOutOf10: z.number().min(0).max(10),
  correctCount: z.number().int().nonnegative(),
  totalCount: z.number().int().positive(),
  durationSeconds: z.number().nonnegative(),
  completedAt: z.string(),
  weakTopicIds: z.array(z.string()),
});

export const PlanProgressSchema = z.object({
  planId: z.string().min(1),
  completedStepIds: z.array(z.string()).default([]),
  completedSectionIds: z.array(z.string()).default([]),
  flashcardStates: z.record(z.string(), FlashcardStateSchema).default({}),
  quizAnswers: z.record(z.string(), QuizAnswerRecordSchema).default({}),
  knowledgeGaps: z.array(KnowledgeGapSchema).default([]),
  mockAttempts: z.array(MockAttemptSchema).default([]),
  bookmarkedStepIds: z.array(z.string()).default([]),
  updatedAt: z.string(),
});

export const ProgressActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("complete_section"),
    sectionId: z.string().min(1),
    stepId: z.string().min(1).optional(),
    completed: z.boolean().default(true),
  }),
  z.object({
    action: z.literal("complete_step"),
    stepId: z.string().min(1),
    completed: z.boolean().default(true),
  }),
  z.object({
    action: z.literal("answer_quiz"),
    questionId: z.string().min(1),
    selectedIndex: z.number().int().nonnegative(),
    correct: z.boolean(),
    topicId: z.string().min(1).optional(),
    conceptTag: z.string().min(1).optional(),
    prompt: z.string().min(1).optional(),
    correctAnswer: z.string().min(1).optional(),
    userAnswer: z.string().min(1).optional(),
  }),
  z.object({
    action: z.literal("rate_flashcard"),
    cardId: z.string().min(1),
    quality: FlashcardQualitySchema,
  }),
  z.object({
    action: z.literal("submit_mock_exam"),
    mockExamId: z.string().min(1),
    answers: z.record(z.string(), z.number().int().nonnegative()),
    durationSeconds: z.number().nonnegative(),
  }),
  z.object({
    action: z.literal("resolve_gap"),
    gapId: z.string().min(1),
    resolved: z.boolean().default(true),
  }),
  z.object({
    action: z.literal("toggle_bookmark"),
    stepId: z.string().min(1),
  }),
]);

export type FlashcardQuality = z.infer<typeof FlashcardQualitySchema>;
export type FlashcardState = z.infer<typeof FlashcardStateSchema>;
export type QuizAnswerRecord = z.infer<typeof QuizAnswerRecordSchema>;
export type KnowledgeGap = z.infer<typeof KnowledgeGapSchema>;
export type MockAttempt = z.infer<typeof MockAttemptSchema>;
export type PlanProgress = z.infer<typeof PlanProgressSchema>;
export type ProgressAction = z.infer<typeof ProgressActionSchema>;

export function createEmptyProgress(
  planId: string,
  now: Date = new Date(),
): PlanProgress {
  return {
    planId,
    completedStepIds: [],
    completedSectionIds: [],
    flashcardStates: {},
    quizAnswers: {},
    knowledgeGaps: [],
    mockAttempts: [],
    bookmarkedStepIds: [],
    updatedAt: now.toISOString(),
  };
}
