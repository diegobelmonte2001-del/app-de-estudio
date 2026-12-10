import { promises as fs } from "node:fs";
import path from "node:path";
import {
  SlugSchema,
  StudyPlanSchema,
  type PlanSummary,
  type StudyPlan,
} from "./schema";
import {
  createEmptyProgress,
  PlanProgressSchema,
  type PlanProgress,
} from "./progress-schema";
import {
  calculateGradeForecast,
  calculatePlanReadiness,
  getDueFlashcards,
} from "./algorithms";

export class InvalidSlugError extends Error {
  constructor(slug: string) {
    super(`Slug inválido: "${slug}". Usa solo minúsculas, números y guiones.`);
    this.name = "InvalidSlugError";
  }
}

export function getPlansDir(rootDir: string = process.cwd()): string {
  return path.join(rootDir, "study-plans");
}

export function getProgressDir(rootDir: string = process.cwd()): string {
  return path.join(rootDir, "study-progress");
}

export function assertValidSlug(slug: string): string {
  const result = SlugSchema.safeParse(slug);
  if (!result.success) {
    throw new InvalidSlugError(slug);
  }
  return result.data;
}

export function slugify(input: string): string {
  const normalized = input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return normalized.length >= 2 ? normalized : `plan-${Date.now()}`;
}

function resolveSafeJsonPath(baseDir: string, slug: string): string {
  const safeSlug = assertValidSlug(slug);
  const resolvedBase = path.resolve(baseDir);
  const target = path.resolve(resolvedBase, `${safeSlug}.json`);
  const relative = path.relative(resolvedBase, target);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new InvalidSlugError(slug);
  }
  return target;
}

function isReadOnlyFsError(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return false;
  }
  const code = (error as { code?: string }).code;
  return code === "EROFS" || code === "EACCES" || code === "EPERM";
}

function isEnoent(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "ENOENT"
  );
}

async function ensureDir(dirPath: string): Promise<void> {
  await fs.mkdir(dirPath, { recursive: true });
}

export async function listPlans(
  rootDir: string = process.cwd(),
): Promise<StudyPlan[]> {
  const plansDir = getPlansDir(rootDir);
  await ensureDir(plansDir);
  const entries = await fs.readdir(plansDir, { withFileTypes: true });
  const jsonFiles = entries.filter(
    (entry) => entry.isFile() && entry.name.endsWith(".json"),
  );

  const plans: StudyPlan[] = [];
  for (const file of jsonFiles) {
    const filePath = path.join(plansDir, file.name);
    const raw = await fs.readFile(filePath, "utf8");
    const parsedJson: unknown = JSON.parse(raw);
    const validated = StudyPlanSchema.safeParse(parsedJson);
    if (validated.success) {
      plans.push(validated.data);
    }
  }

  plans.sort((a, b) => {
    const dateDiff =
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    if (!Number.isNaN(dateDiff) && dateDiff !== 0) {
      return dateDiff;
    }
    return a.slug.localeCompare(b.slug);
  });

  return plans;
}

export async function getPlan(
  slug: string,
  rootDir: string = process.cwd(),
): Promise<StudyPlan | null> {
  const filePath = resolveSafeJsonPath(getPlansDir(rootDir), slug);
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsedJson: unknown = JSON.parse(raw);
    return StudyPlanSchema.parse(parsedJson);
  } catch (error) {
    if (isEnoent(error)) {
      return null;
    }
    throw error;
  }
}

export async function savePlan(
  plan: StudyPlan,
  rootDir: string = process.cwd(),
): Promise<StudyPlan> {
  const validated = StudyPlanSchema.parse(plan);
  const plansDir = getPlansDir(rootDir);
  await ensureDir(plansDir);
  const filePath = resolveSafeJsonPath(plansDir, validated.slug);
  await fs.writeFile(filePath, `${JSON.stringify(validated, null, 2)}\n`, "utf8");
  return validated;
}

export async function deletePlan(
  slug: string,
  rootDir: string = process.cwd(),
): Promise<boolean> {
  const planPath = resolveSafeJsonPath(getPlansDir(rootDir), slug);
  const progressPath = resolveSafeJsonPath(getProgressDir(rootDir), slug);

  let existed = false;
  try {
    await fs.unlink(planPath);
    existed = true;
  } catch (error) {
    if (!isEnoent(error)) {
      throw error;
    }
  }

  try {
    await fs.unlink(progressPath);
  } catch (error) {
    if (!isEnoent(error)) {
      throw error;
    }
  }

  return existed;
}

export async function getProgress(
  slug: string,
  planId: string,
  rootDir: string = process.cwd(),
): Promise<PlanProgress> {
  const filePath = resolveSafeJsonPath(getProgressDir(rootDir), slug);
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsedJson: unknown = JSON.parse(raw);
    return PlanProgressSchema.parse(parsedJson);
  } catch (error) {
    if (isEnoent(error)) {
      return createEmptyProgress(planId);
    }
    throw error;
  }
}

export async function saveProgress(
  slug: string,
  progress: PlanProgress,
  rootDir: string = process.cwd(),
): Promise<PlanProgress> {
  const validated = PlanProgressSchema.parse(progress);
  try {
    const progressDir = getProgressDir(rootDir);
    await ensureDir(progressDir);
    const filePath = resolveSafeJsonPath(progressDir, slug);
    await fs.writeFile(
      filePath,
      `${JSON.stringify(validated, null, 2)}\n`,
      "utf8",
    );
  } catch (error) {
    // On serverless platforms (e.g. Vercel), the filesystem is read-only;
    // client-side localStorage persists each user's progress independently.
    if (!isReadOnlyFsError(error)) {
      throw error;
    }
  }
  return validated;
}

export function buildPlanSummary(
  plan: StudyPlan,
  progress: PlanProgress,
  now: Date = new Date(),
): PlanSummary {
  const allSteps = plan.topics.flatMap((t) => t.steps);
  const completedStepCount = allSteps.filter((step) =>
    progress.completedStepIds.includes(step.id),
  ).length;
  const readiness = calculatePlanReadiness(plan, progress);
  const forecast = calculateGradeForecast(plan, progress, now);
  const unresolvedGapsCount = progress.knowledgeGaps.filter(
    (gap) => !gap.resolved,
  ).length;
  const dueFlashcardsCount = getDueFlashcards(plan, progress, now).length;

  return {
    id: plan.id,
    slug: plan.slug,
    title: plan.title,
    subject: plan.subject,
    description: plan.description,
    totalPages: plan.totalPages,
    targetGrade: plan.targetGrade,
    examDate: plan.examDate,
    topicCount: plan.topics.length,
    stepCount: allSteps.length,
    completedStepCount,
    readiness,
    projectedGrade: forecast.projectedGrade,
    daysRemaining: forecast.daysRemaining,
    unresolvedGapsCount,
    dueFlashcardsCount,
    updatedAt: progress.updatedAt > plan.updatedAt ? progress.updatedAt : plan.updatedAt,
  };
}
