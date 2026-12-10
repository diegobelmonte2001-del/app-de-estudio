import { NextResponse } from "next/server";
import {
  CreateDraftPlanSchema,
  StudyPlanSchema,
  type StudyPlan,
} from "@/lib/study/schema";
import { createEmptyProgress } from "@/lib/study/progress-schema";
import {
  buildPlanSummary,
  getProgress,
  InvalidSlugError,
  listPlans,
  savePlan,
  saveProgress,
  slugify,
} from "@/lib/study/storage";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  try {
    const plans = await listPlans();
    const summaries = await Promise.all(
      plans.map(async (plan) => {
        const progress = await getProgress(plan.slug, plan.id);
        return buildPlanSummary(plan, progress);
      }),
    );
    return NextResponse.json({ plans: summaries });
  } catch (error) {
    console.error("[GET /api/plans] error:", error);
    return NextResponse.json(
      { error: "No se pudieron listar los planes de estudio" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();

    // 1. Try full StudyPlan JSON import first
    const fullParse = StudyPlanSchema.safeParse(body);
    if (fullParse.success) {
      const savedPlan = await savePlan(fullParse.data);
      const existingProgress = await getProgress(savedPlan.slug, savedPlan.id);
      const savedProgress = await saveProgress(savedPlan.slug, existingProgress);
      return NextResponse.json(
        { plan: savedPlan, progress: savedProgress },
        { status: 201 },
      );
    }

    // 2. Otherwise try creating a draft plan
    const draftParse = CreateDraftPlanSchema.safeParse(body);
    if (draftParse.success) {
      const now = new Date().toISOString();
      const slug = draftParse.data.slug ?? slugify(draftParse.data.title);
      const draftPlan: StudyPlan = {
        id: `plan-${slug}`,
        slug,
        title: draftParse.data.title,
        subject: draftParse.data.subject,
        description:
          draftParse.data.description ??
          "Plan en borrador listo para enriquecer con tus apuntes mediante Antigravity.",
        language: "es",
        totalPages: draftParse.data.totalPages,
        targetGrade: draftParse.data.targetGrade,
        examDate: draftParse.data.examDate,
        createdAt: now,
        updatedAt: now,
        sources: [],
        topics: [
          {
            id: "topic-1",
            order: 1,
            title: "Introducción y mapa del temario",
            description:
              "Pega tus apuntes en Antigravity usando el prompt guiado para poblar las lecciones, flashcards y simulacros.",
            estimatedHours: 1,
            sourceIds: [],
            steps: [],
          },
        ],
        mockExams: [],
        curatedResources: [],
      };

      const savedPlan = await savePlan(draftPlan);
      const initialProgress = createEmptyProgress(savedPlan.id);
      const savedProgress = await saveProgress(savedPlan.slug, initialProgress);

      return NextResponse.json(
        { plan: savedPlan, progress: savedProgress },
        { status: 201 },
      );
    }

    return NextResponse.json(
      {
        error: "El JSON del plan no cumple el esquema requerido",
        issues: fullParse.error.issues,
      },
      { status: 400 },
    );
  } catch (error) {
    if (error instanceof InvalidSlugError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "El cuerpo de la petición no es un JSON válido" },
        { status: 400 },
      );
    }
    console.error("[POST /api/plans] error:", error);
    return NextResponse.json(
      { error: "No se pudo guardar el plan de estudio" },
      { status: 500 },
    );
  }
}
