import { NextResponse } from "next/server";
import { UpdatePlanMetaSchema } from "@/lib/study/schema";
import {
  deletePlan,
  getPlan,
  getProgress,
  InvalidSlugError,
  savePlan,
} from "@/lib/study/storage";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(
  _request: Request,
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
    const progress = await getProgress(plan.slug, plan.id);
    return NextResponse.json({ plan, progress });
  } catch (error) {
    if (error instanceof InvalidSlugError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("[GET /api/plans/[slug]] error:", error);
    return NextResponse.json(
      { error: "No se pudo cargar el plan de estudio" },
      { status: 500 },
    );
  }
}

export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    const { slug } = await context.params;
    const existing = await getPlan(slug);
    if (!existing) {
      return NextResponse.json(
        { error: `Plan "${slug}" no encontrado` },
        { status: 404 },
      );
    }

    const body: unknown = await request.json();
    const parsed = UpdatePlanMetaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Datos de actualización inválidos",
          issues: parsed.error.issues,
        },
        { status: 400 },
      );
    }

    const updated = await savePlan({
      ...existing,
      ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
      ...(parsed.data.examDate !== undefined
        ? { examDate: parsed.data.examDate }
        : {}),
      ...(parsed.data.targetGrade !== undefined
        ? { targetGrade: parsed.data.targetGrade }
        : {}),
      updatedAt: new Date().toISOString(),
    });

    return NextResponse.json({ plan: updated });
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
    console.error("[PATCH /api/plans/[slug]] error:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el plan de estudio" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    const { slug } = await context.params;
    const deleted = await deletePlan(slug);
    if (!deleted) {
      return NextResponse.json(
        { error: `Plan "${slug}" no encontrado` },
        { status: 404 },
      );
    }
    return NextResponse.json({ deleted: true, slug });
  } catch (error) {
    if (error instanceof InvalidSlugError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("[DELETE /api/plans/[slug]] error:", error);
    return NextResponse.json(
      { error: "No se pudo eliminar el plan de estudio" },
      { status: 500 },
    );
  }
}
