import { describe, expect, it } from "vitest";
import type { StudyPlan } from "./schema";
import { createEmptyProgress } from "./progress-schema";
import {
  applyProgressAction,
  calculateGradeForecast,
  calculatePlanReadiness,
  calculateTopicReadiness,
  getDueFlashcards,
  getNextRecommendedStep,
  getWeakestTopicSummary,
  sm2Review,
} from "./algorithms";

const FIXED_NOW = new Date("2026-12-08T12:00:00.000Z");

const SAMPLE_PLAN: StudyPlan = {
  id: "plan-sample",
  slug: "sample-plan",
  title: "Plan de Prueba",
  subject: "Contabilidad",
  language: "es",
  totalPages: 50,
  targetGrade: 9,
  examDate: "2026-12-15",
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  sources: [],
  curatedResources: [],
  topics: [
    {
      id: "t1",
      order: 1,
      title: "Tema 1",
      sourceIds: [],
      steps: [
        {
          id: "s1-text",
          type: "smart_text",
          title: "Lección 1",
          estimatedMinutes: 10,
          content: {
            title: "Lección 1",
            sourceIds: [],
            readingTimeMinutes: 10,
            sections: [
              {
                id: "sec-1",
                title: "Sec 1",
                estimatedMinutes: 5,
                markdown: "Contenido 1",
                keyTakeaways: [],
              },
              {
                id: "sec-2",
                title: "Sec 2",
                estimatedMinutes: 5,
                markdown: "Contenido 2",
                keyTakeaways: [],
              },
            ],
          },
        },
        {
          id: "s1-cards",
          type: "flashcards",
          title: "Flashcards 1",
          estimatedMinutes: 5,
          content: {
            cards: [
              { id: "c1", front: "F1", back: "B1", conceptTag: "Tag1" },
              { id: "c2", front: "F2", back: "B2", conceptTag: "Tag2" },
            ],
          },
        },
      ],
    },
    {
      id: "t2",
      order: 2,
      title: "Tema 2",
      sourceIds: [],
      steps: [
        {
          id: "s2-quiz",
          type: "quiz",
          title: "Quiz 2",
          estimatedMinutes: 5,
          content: {
            passingScorePercent: 70,
            questions: [
              {
                id: "q1",
                type: "mcq",
                prompt: "P1",
                options: ["A", "B"],
                correctIndex: 0,
                explanation: "Exp",
                distractorNotes: [],
                conceptTag: "Concepto A",
                topicId: "t2",
              },
              {
                id: "q2",
                type: "true_false",
                prompt: "P2",
                options: ["V", "F"],
                correctIndex: 1,
                explanation: "Exp",
                distractorNotes: [],
                conceptTag: "Concepto B",
                topicId: "t2",
              },
            ],
          },
        },
      ],
    },
  ],
  mockExams: [
    {
      id: "mock-1",
      title: "Simulacro 1",
      durationMinutes: 10,
      topicIds: ["t1", "t2"],
      questions: [
        {
          id: "mq-1",
          type: "mcq",
          prompt: "MP1",
          options: ["A", "B"],
          correctIndex: 0,
          explanation: "Exp",
          distractorNotes: [],
          conceptTag: "Tag1",
          topicId: "t1",
        },
        {
          id: "mq-2",
          type: "mcq",
          prompt: "MP2",
          options: ["A", "B"],
          correctIndex: 1,
          explanation: "Exp",
          distractorNotes: [],
          conceptTag: "Tag2",
          topicId: "t2",
        },
      ],
    },
  ],
};

describe("Study algorithms", () => {
  it("computes SM-2 intervals and clamps easeFactor >= 1.3", () => {
    const firstGood = sm2Review(undefined, 2, FIXED_NOW);
    expect(firstGood.interval).toBe(1);
    expect(firstGood.repetitions).toBe(1);
    expect(firstGood.easeFactor).toBe(2.5);

    const secondGood = sm2Review(firstGood, 2, FIXED_NOW);
    expect(secondGood.interval).toBe(6);
    expect(secondGood.repetitions).toBe(2);

    const easy = sm2Review(secondGood, 3, FIXED_NOW);
    expect(easy.interval).toBeGreaterThan(6);
    expect(easy.easeFactor).toBe(2.65);

    let failed = sm2Review(
      {
        interval: 10,
        easeFactor: 1.35,
        repetitions: 4,
        nextReviewAt: FIXED_NOW.toISOString(),
        lastQuality: 2,
      },
      0,
      FIXED_NOW,
    );
    expect(failed.repetitions).toBe(0);
    expect(failed.interval).toBe(0);
    expect(failed.easeFactor).toBe(1.3);

    failed = sm2Review(failed, 0, FIXED_NOW);
    expect(failed.easeFactor).toBe(1.3);
  });

  it("calculates topic and plan readiness accurately as sections and steps complete", () => {
    let progress = createEmptyProgress(SAMPLE_PLAN.id, FIXED_NOW);
    expect(calculateTopicReadiness(SAMPLE_PLAN.topics[0], progress)).toBe(0);
    expect(calculatePlanReadiness(SAMPLE_PLAN, progress)).toBe(0);

    // Complete 1 of 2 sections in smart_text => step 1 is 50%, step 2 is 0% => topic 1 is 25%
    progress = applyProgressAction(
      SAMPLE_PLAN,
      progress,
      { action: "complete_section", sectionId: "sec-1", stepId: "s1-text", completed: true },
      FIXED_NOW,
    );
    expect(calculateTopicReadiness(SAMPLE_PLAN.topics[0], progress)).toBe(25);

    // Complete 2nd section => smart_text step auto-completes (100%), topic 1 is 50%
    progress = applyProgressAction(
      SAMPLE_PLAN,
      progress,
      { action: "complete_section", sectionId: "sec-2", stepId: "s1-text", completed: true },
      FIXED_NOW,
    );
    expect(progress.completedStepIds).toContain("s1-text");
    expect(calculateTopicReadiness(SAMPLE_PLAN.topics[0], progress)).toBe(50);
  });

  it("tracks due flashcards based on nextReviewAt", () => {
    let progress = createEmptyProgress(SAMPLE_PLAN.id, FIXED_NOW);
    expect(getDueFlashcards(SAMPLE_PLAN, progress, FIXED_NOW)).toHaveLength(2);

    progress = applyProgressAction(
      SAMPLE_PLAN,
      progress,
      { action: "rate_flashcard", cardId: "c1", quality: 2 },
      FIXED_NOW,
    );
    expect(getDueFlashcards(SAMPLE_PLAN, progress, FIXED_NOW)).toHaveLength(1);

    const twoDaysLater = new Date(FIXED_NOW.getTime() + 2 * 24 * 60 * 60 * 1000);
    expect(getDueFlashcards(SAMPLE_PLAN, progress, twoDaysLater)).toHaveLength(2);
  });

  it("calculates grade forecast, weakest topic, and next recommended step", () => {
    let progress = createEmptyProgress(SAMPLE_PLAN.id, FIXED_NOW);

    const emptyForecast = calculateGradeForecast(SAMPLE_PLAN, progress, FIXED_NOW);
    expect(emptyForecast.projectedGrade).toBeNull();
    expect(emptyForecast.daysRemaining).toBe(7);

    const firstNext = getNextRecommendedStep(SAMPLE_PLAN, progress);
    expect(firstNext?.step.id).toBe("s1-text");

    // Submit a mock exam with 1/2 right (t1 right, t2 wrong)
    progress = applyProgressAction(
      SAMPLE_PLAN,
      progress,
      {
        action: "submit_mock_exam",
        mockExamId: "mock-1",
        answers: { "mq-1": 0, "mq-2": 0 },
        durationSeconds: 120,
      },
      FIXED_NOW,
    );

    expect(progress.mockAttempts).toHaveLength(1);
    expect(progress.mockAttempts[0].scoreOutOf10).toBe(5);
    expect(progress.mockAttempts[0].weakTopicIds).toEqual(["t2"]);
    expect(progress.knowledgeGaps.some((g) => g.topicId === "t2" && !g.resolved)).toBe(true);

    const forecast = calculateGradeForecast(SAMPLE_PLAN, progress, FIXED_NOW);
    expect(forecast.projectedGrade).not.toBeNull();
    expect(forecast.projectedGrade).toBeGreaterThanOrEqual(0);
    expect(forecast.projectedGrade).toBeLessThanOrEqual(10);

    const weakest = getWeakestTopicSummary(SAMPLE_PLAN, progress);
    expect(weakest?.topicId).toBe("t2");
    expect(weakest?.unresolvedGapsCount).toBe(1);
  });
});
