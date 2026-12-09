import { promises as fs } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

async function main(): Promise<void> {
  const schemaModuleUrl = pathToFileURL(
    path.resolve(process.cwd(), "src/lib/study/schema.ts"),
  ).href;
  const { StudyPlanSchema } = (await import(
    schemaModuleUrl
  )) as typeof import("../src/lib/study/schema");
  const plansDir = path.resolve(process.cwd(), "study-plans");

  let entries: { name: string; isFile: () => boolean }[];
  try {
    entries = await fs.readdir(plansDir, { withFileTypes: true });
  } catch (error) {
    console.error(`No se pudo leer el directorio ${plansDir}:`, error);
    process.exit(1);
  }

  const jsonFiles = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => entry.name)
    .sort();

  if (jsonFiles.length === 0) {
    console.log("No hay planes .json en study-plans/ para validar.");
    process.exit(0);
  }

  let hasErrors = false;

  for (const fileName of jsonFiles) {
    const filePath = path.join(plansDir, fileName);
    const expectedSlug = fileName.replace(/\.json$/i, "");

    try {
      const raw = await fs.readFile(filePath, "utf8");
      const parsed: unknown = JSON.parse(raw);
      const result = StudyPlanSchema.safeParse(parsed);

      if (!result.success) {
        hasErrors = true;
        console.error(`\n[ERROR] ${fileName}:`);
        for (const issue of result.error.issues) {
          console.error(`  - ${issue.path.join(".") || "(raíz)"}: ${issue.message}`);
        }
        continue;
      }

      const plan = result.data;
      if (plan.slug !== expectedSlug) {
        hasErrors = true;
        console.error(
          `\n[ERROR] ${fileName}: el slug "${plan.slug}" no coincide con el nombre del archivo "${expectedSlug}.json"`,
        );
        continue;
      }

      const mockIds = new Set(plan.mockExams.map((m) => m.id));
      for (const topic of plan.topics) {
        for (const step of topic.steps) {
          if (
            step.type === "mock_exam" &&
            !step.content &&
            !mockIds.has(step.mockExamId)
          ) {
            hasErrors = true;
            console.error(
              `\n[ERROR] ${fileName}: el paso "${step.id}" referencia mockExamId "${step.mockExamId}" que no existe en mockExams[]`,
            );
          }
        }
      }

      const stepCount = plan.topics.reduce((acc, t) => acc + t.steps.length, 0);
      console.log(
        `[OK] ${fileName} — "${plan.title}" (${plan.topics.length} temas, ${stepCount} pasos, ${plan.mockExams.length} simulacros)`,
      );
    } catch (error) {
      hasErrors = true;
      console.error(`\n[ERROR] ${fileName}: fallo al leer o parsear JSON:`, error);
    }
  }

  if (hasErrors) {
    console.error("\nValidación fallida. Corrige los errores anteriores.");
    process.exit(1);
  }

  console.log(`\nTodos los planes (${jsonFiles.length}) son válidos.`);
}

main();
