import { z } from "zod";

export const SlugSchema = z
  .string()
  .min(2, "El slug debe tener al menos 2 caracteres")
  .max(100, "El slug no puede superar los 100 caracteres")
  .regex(
    /^[a-z0-9-]+$/,
    "El slug solo puede contener letras minúsculas, números y guiones",
  );

export const PriorityTierSchema = z.enum(["core_20", "deep_80"]);
export const SourcePrioritySchema = z.enum(["essential", "recommended", "skip"]);

export const StudySourceSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  type: z.enum(["pdf", "notes", "slides", "book", "web", "other"]).default("pdf"),
  pages: z.number().int().nonnegative().optional(),
  summary: z.string().optional(),
  priority: SourcePrioritySchema.optional(),
  chaptersToRead: z.array(z.string().min(1)).optional(),
  whyRead: z.string().optional(),
  url: z.string().url().optional(),
});

export const InlineCheckSchema = z
  .object({
    id: z.string().min(1),
    question: z.string().min(1),
    options: z.array(z.string().min(1)).min(2),
    correctIndex: z.number().int().nonnegative(),
    explanation: z.string().min(1),
  })
  .refine((data) => data.correctIndex < data.options.length, {
    message: "correctIndex debe estar dentro del rango de options",
    path: ["correctIndex"],
  });

export const SmartTextSectionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  estimatedMinutes: z.number().positive(),
  markdown: z.string().min(1),
  keyTakeaways: z.array(z.string().min(1)).default([]),
  inlineCheck: InlineCheckSchema.optional(),
  priority: PriorityTierSchema.optional(),
});

export const SmartTextContentSchema = z.object({
  title: z.string().min(1),
  subtitle: z.string().optional(),
  sourceIds: z.array(z.string().min(1)).default([]),
  readingTimeMinutes: z.number().positive(),
  sections: z.array(SmartTextSectionSchema).min(1),
});

export const FlashcardSchema = z.object({
  id: z.string().min(1),
  front: z.string().min(1),
  back: z.string().min(1),
  hint: z.string().optional(),
  conceptTag: z.string().min(1),
  priority: PriorityTierSchema.optional(),
});

export const FlashcardDeckContentSchema = z.object({
  description: z.string().optional(),
  cards: z.array(FlashcardSchema).min(1),
});

export const QuizQuestionSchema = z
  .object({
    id: z.string().min(1),
    type: z.enum(["mcq", "true_false"]),
    prompt: z.string().min(1),
    options: z.array(z.string().min(1)).min(2),
    correctIndex: z.number().int().nonnegative(),
    explanation: z.string().min(1),
    distractorNotes: z.array(z.string()).default([]),
    conceptTag: z.string().min(1),
    topicId: z.string().min(1).optional(),
    priority: PriorityTierSchema.optional(),
  })
  .refine((data) => data.correctIndex < data.options.length, {
    message: "correctIndex debe estar dentro del rango de options",
    path: ["correctIndex"],
  });

export const QuizContentSchema = z.object({
  description: z.string().optional(),
  passingScorePercent: z.number().min(0).max(100).default(70),
  questions: z.array(QuizQuestionSchema).min(1),
});

export const MockExamSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  durationMinutes: z.number().positive(),
  topicIds: z.array(z.string().min(1)).min(1),
  questions: z.array(QuizQuestionSchema).min(1),
});

const BaseStepFields = {
  id: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  estimatedMinutes: z.number().positive(),
  priority: PriorityTierSchema.optional(),
};

export const InteractiveLabContentSchema = z.object({
  title: z.string().min(1),
  subtitle: z.string().optional(),
  labType: z
    .enum(["simulator", "diagram_2d", "model_3d", "walkthrough", "calculator"])
    .default("simulator"),
  labPath: z
    .string()
    .regex(
      /^\/labs\/[a-z0-9-/]+\.html$/,
      "labPath debe ser una ruta local segura bajo /labs/<ruta>.html",
    ),
  instructions: z.array(z.string().min(1)).default([]),
  learningGoals: z.array(z.string().min(1)).default([]),
  heightPx: z.number().int().min(360).max(1200).default(620),
});

export const CuratedResourceSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  type: z.enum(["repo", "3d_model", "dataset", "video", "paper", "tool", "guide"]),
  url: z.string().url(),
  whyItMatters: z.string().min(1),
  topicId: z.string().min(1).optional(),
  verified: z.boolean().default(true),
});

export const SmartTextStepSchema = z.object({
  ...BaseStepFields,
  type: z.literal("smart_text"),
  content: SmartTextContentSchema,
});

export const FlashcardsStepSchema = z.object({
  ...BaseStepFields,
  type: z.literal("flashcards"),
  content: FlashcardDeckContentSchema,
});

export const QuizStepSchema = z.object({
  ...BaseStepFields,
  type: z.literal("quiz"),
  content: QuizContentSchema,
});

export const MockExamStepSchema = z.object({
  ...BaseStepFields,
  type: z.literal("mock_exam"),
  mockExamId: z.string().min(1),
  content: MockExamSchema.optional(),
});

export const InteractiveLabStepSchema = z.object({
  ...BaseStepFields,
  type: z.literal("interactive_lab"),
  content: InteractiveLabContentSchema,
});

export const StudyStepSchema = z.discriminatedUnion("type", [
  SmartTextStepSchema,
  FlashcardsStepSchema,
  QuizStepSchema,
  MockExamStepSchema,
  InteractiveLabStepSchema,
]);

export const StudyTopicSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().positive(),
  title: z.string().min(1),
  description: z.string().optional(),
  estimatedHours: z.number().nonnegative().optional(),
  sourceIds: z.array(z.string().min(1)).default([]),
  steps: z.array(StudyStepSchema).default([]),
});

export const StudyPlanSchema = z.object({
  id: z.string().min(1),
  slug: SlugSchema,
  title: z.string().min(1),
  subject: z.string().min(1),
  description: z.string().optional(),
  language: z.string().default("es"),
  totalPages: z.number().int().nonnegative().default(0),
  targetGrade: z.number().min(0).max(10).default(9),
  examDate: z.string().nullable().default(null),
  createdAt: z.string(),
  updatedAt: z.string(),
  sources: z.array(StudySourceSchema).default([]),
  topics: z.array(StudyTopicSchema).min(1),
  mockExams: z.array(MockExamSchema).default([]),
  curatedResources: z.array(CuratedResourceSchema).default([]),
});

export const UpdatePlanMetaSchema = z
  .object({
    title: z.string().min(1).max(200).optional(),
    examDate: z.string().nullable().optional(),
    targetGrade: z.number().min(0).max(10).optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.examDate !== undefined ||
      data.targetGrade !== undefined,
    { message: "Debes proporcionar al menos un campo para actualizar" },
  );

export const CreateDraftPlanSchema = z.object({
  title: z.string().min(2).max(200),
  subject: z.string().min(2).max(120),
  slug: SlugSchema.optional(),
  description: z.string().optional(),
  totalPages: z.number().int().nonnegative().default(0),
  targetGrade: z.number().min(0).max(10).default(9),
  examDate: z.string().nullable().default(null),
});

export type PriorityTier = z.infer<typeof PriorityTierSchema>;
export type SourcePriority = z.infer<typeof SourcePrioritySchema>;
export type StudySource = z.infer<typeof StudySourceSchema>;
export type InlineCheck = z.infer<typeof InlineCheckSchema>;
export type SmartTextSection = z.infer<typeof SmartTextSectionSchema>;
export type SmartTextContent = z.infer<typeof SmartTextContentSchema>;
export type Flashcard = z.infer<typeof FlashcardSchema>;
export type FlashcardDeckContent = z.infer<typeof FlashcardDeckContentSchema>;
export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;
export type QuizContent = z.infer<typeof QuizContentSchema>;
export type MockExam = z.infer<typeof MockExamSchema>;
export type InteractiveLabContent = z.infer<typeof InteractiveLabContentSchema>;
export type CuratedResource = z.infer<typeof CuratedResourceSchema>;
export type SmartTextStep = z.infer<typeof SmartTextStepSchema>;
export type FlashcardsStep = z.infer<typeof FlashcardsStepSchema>;
export type QuizStep = z.infer<typeof QuizStepSchema>;
export type MockExamStep = z.infer<typeof MockExamStepSchema>;
export type InteractiveLabStep = z.infer<typeof InteractiveLabStepSchema>;
export type StudyStep = z.infer<typeof StudyStepSchema>;
export type StudyTopic = z.infer<typeof StudyTopicSchema>;
export type StudyPlan = z.infer<typeof StudyPlanSchema>;
export type UpdatePlanMeta = z.infer<typeof UpdatePlanMetaSchema>;
export type CreateDraftPlan = z.infer<typeof CreateDraftPlanSchema>;

export interface PlanSummary {
  id: string;
  slug: string;
  title: string;
  subject: string;
  description?: string;
  totalPages: number;
  targetGrade: number;
  examDate: string | null;
  topicCount: number;
  stepCount: number;
  completedStepCount: number;
  readiness: number;
  projectedGrade: number | null;
  daysRemaining: number | null;
  unresolvedGapsCount: number;
  dueFlashcardsCount: number;
  updatedAt: string;
}
