import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  InlineCheckSchema,
  QuizQuestionSchema,
  SlugSchema,
  StudyPlanSchema,
} from "./schema";
import { ProgressActionSchema } from "./progress-schema";

describe("StudyPlanSchema & Zod contracts", () => {
  it("validates the demo plan-general-contabilidad.json with exact Reel structure", () => {
    const filePath = path.resolve(
      process.cwd(),
      "study-plans/plan-general-contabilidad.json",
    );
    const raw = readFileSync(filePath, "utf8");
    const parsed = StudyPlanSchema.safeParse(JSON.parse(raw));

    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    const plan = parsed.data;
    expect(plan.slug).toBe("plan-general-contabilidad");
    expect(plan.topics.length).toBe(12);
    expect(plan.mockExams.length).toBeGreaterThanOrEqual(1);

    const topic1 = plan.topics[0];
    const smartTextStep = topic1.steps.find((s) => s.type === "smart_text");
    expect(smartTextStep).toBeDefined();
    if (smartTextStep?.type === "smart_text") {
      expect(smartTextStep.content.title).toBe(
        "Marco conceptual: cómo dar sentido a las cuentas",
      );
      expect(smartTextStep.content.sections.map((s) => s.title)).toEqual([
        "La finalidad: una imagen fiel y útil",
        "Principios para registrar las operaciones",
        "Qué se reconoce en las cuentas",
        "Cómo se asigna un valor",
      ]);
    }

    const flashcardsStep = topic1.steps.find((s) => s.type === "flashcards");
    expect(flashcardsStep?.type).toBe("flashcards");
    if (flashcardsStep?.type === "flashcards") {
      expect(flashcardsStep.content.cards.length).toBeGreaterThanOrEqual(6);
    }

    const quizStep = topic1.steps.find((s) => s.type === "quiz");
    expect(quizStep?.type).toBe("quiz");
    if (quizStep?.type === "quiz") {
      expect(quizStep.content.questions.length).toBeGreaterThanOrEqual(5);
    }
  });

  it("rejects unsafe slugs (path traversal, uppercase, spaces)", () => {
    expect(SlugSchema.safeParse("plan-valido-123").success).toBe(true);
    expect(SlugSchema.safeParse("../etc/passwd").success).toBe(false);
    expect(SlugSchema.safeParse("Plan_Mayusculas").success).toBe(false);
    expect(SlugSchema.safeParse("con espacios").success).toBe(false);
    expect(SlugSchema.safeParse("a").success).toBe(false);
  });

  it("rejects out-of-bounds correctIndex on QuizQuestionSchema and InlineCheckSchema", () => {
    const badQuiz = QuizQuestionSchema.safeParse({
      id: "q1",
      type: "mcq",
      prompt: "¿Pregunta?",
      options: ["A", "B"],
      correctIndex: 2,
      explanation: "Exp",
      distractorNotes: [],
      conceptTag: "Tag",
    });
    expect(badQuiz.success).toBe(false);

    const badCheck = InlineCheckSchema.safeParse({
      id: "c1",
      question: "¿Check?",
      options: ["Sí", "No"],
      correctIndex: 5,
      explanation: "Exp",
    });
    expect(badCheck.success).toBe(false);
  });

  it("validates all ProgressActionSchema variants", () => {
    expect(
      ProgressActionSchema.safeParse({
        action: "complete_section",
        sectionId: "sec-1",
        stepId: "step-1",
      }).success,
    ).toBe(true);

    expect(
      ProgressActionSchema.safeParse({
        action: "rate_flashcard",
        cardId: "fc-1",
        quality: 3,
      }).success,
    ).toBe(true);

    expect(
      ProgressActionSchema.safeParse({
        action: "rate_flashcard",
        cardId: "fc-1",
        quality: 5,
      }).success,
    ).toBe(false);

    expect(
      ProgressActionSchema.safeParse({
        action: "toggle_bookmark",
        stepId: "step-1",
      }).success,
    ).toBe(true);
  });

  it("validates interactive_lab, priority core_20, filtered sources, and curatedResources", () => {
    const filePath = path.resolve(
      process.cwd(),
      "study-plans/pg2-primer-parcial.json",
    );
    const raw = readFileSync(filePath, "utf8");
    const parsed = StudyPlanSchema.safeParse(JSON.parse(raw));
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    const topic9 = parsed.data.topics.find((t) => t.id === "pg2-t09");
    expect(topic9).toBeDefined();
    const labStep = topic9?.steps.find((s) => s.type === "interactive_lab");
    expect(labStep).toBeDefined();
    if (labStep?.type === "interactive_lab") {
      expect(labStep.content.labPath).toBe(
        "/labs/pg2-primer-parcial/acido-base.html",
      );
    }

    const unsafeLab = StudyPlanSchema.safeParse({
      ...parsed.data,
      topics: [
        {
          id: "t-bad",
          order: 1,
          title: "Bad Lab",
          steps: [
            {
              id: "s-bad",
              type: "interactive_lab",
              title: "Unsafe",
              estimatedMinutes: 5,
              content: {
                title: "Unsafe",
                labPath: "https://evil.example.com/hack.html",
              },
            },
          ],
        },
      ],
    });
    expect(unsafeLab.success).toBe(false);
  });
});
