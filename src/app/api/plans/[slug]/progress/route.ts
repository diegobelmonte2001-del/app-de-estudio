import { NextResponse } from "next/server";
import { ProgressActionSchema } from "@/lib/study/progress-schema";
import { applyProgressAction } from "@/lib/study/algorithms";
import {
  getPlan,
  getProgress,
  InvalidSlugError,
  saveProgress,
} from "@/lib/study/storage";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    const { slug } = await context.params;
    const plan = await getPlan(slug);
    if (!plan) {
      return NextResponse.json(
        { error: `Plan "${slug}" no encontrado` },
        { status: 404 },
      );
    }

    const body: unknown = await request.json();
    const parsedAction = ProgressActionSchema.safeParse(body);
    if (!parsedAction.success) {
      return NextResponse.json(
        {
          error: "Acción de progreso inválida",
          issues: parsedAction.error.issues,
        },
        { status: 400 },
      );
    }

    const currentProgress = await getProgress(plan.slug, plan.id);
    const nextProgress = applyProgressAction(
      plan,
      currentProgress,
      parsedAction.data,
    );
    const saved = await saveProgress(plan.slug, nextProgress);

    return NextResponse.json({ progress: saved });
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
    console.error("[PATCH /api/plans/[slug]/progress] error:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el progreso del plan" },
      { status: 500 },
    );
  }
}
