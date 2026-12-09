import type { StudyPlan, StudyTopic } from "./schema";
import type { KnowledgeGap } from "./progress-schema";

export interface CreatePlanPromptOptions {
  title?: string;
  subject?: string;
  examDate?: string | null;
  targetGrade?: number;
  sourceNotes?: string;
}

export function buildCreatePlanPrompt(
  options: CreatePlanPromptOptions = {},
): string {
  const title = options.title?.trim() || "[Nombre de la asignatura o examen]";
  const subject = options.subject?.trim() || "[Materia]";
  const examDate = options.examDate || "YYYY-MM-DD";
  const targetGrade = options.targetGrade ?? 9;
  const notesBlock = options.sourceNotes?.trim()
    ? `\n### Apuntes / Fuentes proporcionadas\n${options.sourceNotes.trim()}\n`
    : "\n### Apuntes / Fuentes\n[Pega aquí tus apuntes, temario o indica la ruta de los PDFs en el ordenador]\n";

  return `Actúa como diseñador instruccional experto y usa la skill \`generar-plan-estudio\` para transformar mis apuntes en un archivo JSON válido para mi App de Estudio.

### Datos del plan
- **Título**: ${title}
- **Asignatura**: ${subject}
- **Fecha del examen**: ${examDate}
- **Nota objetivo**: ${targetGrade} / 10
${notesBlock}
### Instrucciones estrictas de formato
1. Guarda el resultado en \`study-plans/<slug>.json\` (slug solo minúsculas, números y guiones).
2. El JSON debe cumplir estrictamente el esquema \`StudyPlanSchema\` de \`src/lib/study/schema.ts\`:
   - Campos raíz: \`id\`, \`slug\`, \`title\`, \`subject\`, \`description\`, \`language: "es"\`, \`totalPages\`, \`targetGrade\`, \`examDate\`, \`createdAt\`, \`updatedAt\`, \`sources[]\`, \`topics[]\`, \`mockExams[]\`.
   - Cada \`topic\` incluye \`id\`, \`order\`, \`title\`, \`description\`, \`estimatedHours\`, \`sourceIds\`, \`steps[]\`.
   - Cada \`step\` usa la unión discriminada \`type\`:
     - \`smart_text\`: \`content: { title, subtitle?, sourceIds, readingTimeMinutes, sections: [{ id, title, estimatedMinutes, markdown, keyTakeaways[], inlineCheck?: { id, question, options[], correctIndex, explanation } }] }\`
     - \`flashcards\`: \`content: { description?, cards: [{ id, front, back, hint?, conceptTag }] }\` (mínimo 6 tarjetas por mazo)
     - \`quiz\`: \`content: { description?, passingScorePercent, questions: [{ id, type: "mcq" | "true_false", prompt, options[], correctIndex, explanation, distractorNotes[], conceptTag, topicId? }] }\` (mínimo 5 preguntas con justificación de cada distractor)
     - \`mock_exam\`: \`mockExamId\` referenciando un examen en \`mockExams[]\` con \`durationMinutes\`, \`topicIds[]\` y \`questions[]\`.
3. Redacta en español claro, preciso y enfocado a sacar un ${targetGrade}+ en el examen (ejemplos prácticos, tablas en Markdown, reglas mnemotécnicas y trampas típicas de examen).
4. Al terminar, ejecuta \`npm run validate:plans\` para verificar que el JSON pasa la validación Zod sin errores.`;
}

export function buildTopicDoubtPrompt(
  plan: StudyPlan,
  topic: StudyTopic,
  userQuestion?: string,
): string {
  const questionBlock = userQuestion?.trim()
    ? `**Mi duda concreta**: ${userQuestion.trim()}`
    : "**Mi duda concreta**: [Escribe aquí qué parte de este tema no entiendes o qué necesitas reforzar]";

  return `Estoy estudiando el plan **"${plan.title}"** (${plan.subject}, objetivo ${plan.targetGrade}/10) y necesito tu ayuda con el **Tema ${topic.order}: ${topic.title}**.

${questionBlock}

### Qué necesito que hagas
1. Explícamelo con máxima claridad, usando una analogía intuitiva y un ejemplo numérico o práctico paso a paso.
2. Señala las **3 trampas más típicas de examen** sobre este tema.
3. Si conviene añadir una lección de refuerzo o nuevas flashcards/preguntas tipo test, actualiza directamente \`study-plans/${plan.slug}.json\` en el tema \`${topic.id}\` y ejecuta \`npm run validate:plans\`.`;
}

export function buildKnowledgeGapsPrompt(
  plan: StudyPlan,
  gaps: KnowledgeGap[],
): string {
  const activeGaps = gaps.filter((gap) => !gap.resolved);
  const gapLines =
    activeGaps.length > 0
      ? activeGaps
          .map((gap, index) => {
            const topicTitle =
              plan.topics.find((t) => t.id === gap.topicId)?.title ?? gap.topicId;
            return `${index + 1}. **[${gap.conceptTag}]** (${topicTitle})
   - Pregunta: ${gap.prompt}
   - Mi respuesta: ${gap.userAnswer || "Sin responder"}
   - Respuesta correcta: ${gap.correctAnswer}`;
          })
          .join("\n")
      : "- (No hay lagunas activas registradas; repasa los conceptos clave del plan.)";

  return `Estoy preparando **"${plan.title}"** (${plan.subject}, meta ${plan.targetGrade}/10) y quiero cerrar mis **Lagunas de Conocimiento** activas antes del examen.

### Lagunas detectadas (${activeGaps.length})
${gapLines}

### Qué necesito que generes
1. Una **mini-lección de refuerzo** enfocada exclusivamente en corregir el malentendido raíz de cada laguna (comparando por qué mi respuesta era incorrecta frente a la correcta).
2. Un set de **flashcards de rescate** (1-2 por laguna) y **preguntas tipo test de verificación** nuevas (sin repetir exactamente las anteriores).
3. Añade esta mini-lección y el quiz de rescate a \`study-plans/${plan.slug}.json\` (o entrégamelo listo para importar) y valida el archivo con \`npm run validate:plans\`.`;
}
