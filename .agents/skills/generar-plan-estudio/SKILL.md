---
name: generar-plan-estudio
description: Extrae temarios completos desde OMNI-HUB (SQLite + visión multimodal automática para PDFs escaneados) o apuntes de Diego y construye un plan de estudio completo de nivel 10/MIR para App de Estudio (study-plans/<slug>.json) con Texto Inteligente, Flashcards SM-2, Quizzes con distractores y Simulacros, ensamblado y validado automáticamente con Zod v4.
---

# Skill: Generar Plan de Estudio desde OMNI-HUB / Apuntes (`generar-plan-estudio`)

Usa esta skill siempre que Diego pida crear o ampliar un plan de estudio en **App de Estudio** a partir de su **OMNI-HUB** (por ejemplo *"coge mi 1º parcial de PG2 de OMNI-HUB y hazme un plan completo"*) o a partir de PDFs/apuntes locales.

## Principios Inviolables
1. **Cero recorte de temario**: En parciales o asignaturas con ≥ 5 temas, **NUNCA** generes el JSON entero en una sola respuesta. Extrae por temas, divide en bloques paralelos (3–6 temas por subagente) y ensambla con `scripts/assemble_plan.py`.
2. **Cero ceguera en PDFs escaneados**: Si un documento tiene páginas sin texto OCR (`requires_vision: true` en el manifest del extractor), **DEBE** inspeccionarse visualmente leyendo sus JPGs (`uploads/slides/doc_{id}_page_{n}.jpg`) con `read_file`.
3. **Máxima fidelidad a OMNI-HUB**: Aprovecha siempre las 4 fuentes de oro de `omni_hub.db`: `document_pages.text_content`, `document_pages.ai_explanation` (dudas ya resueltas de Diego), `medical_pearls` y `exam_questions` (preguntas reales del profesor).
4. **Bucle cerrado TVD obligatorio**: Ningún plan se entrega sin pasar `assemble_plan.py --strict-quality` + `npm run validate:plans` en verde.

---

## Flujo Operativo en 5 Fases

### Fase 1 — Extracción o Caza de Fuentes (3 Modos de Entrada)

1. **Modo A — OMNI-HUB (Apuntes / PDFs / Banco del profesor)**:
   Ejecuta el extractor incluido en esta skill (`scripts/extract_omni_hub.py`):

```powershell
# 1. (Opcional) Listar asignaturas disponibles en OMNI-HUB
python ".agents/skills/generar-plan-estudio/scripts/extract_omni_hub.py" --list-subjects

# 2. Extraer un parcial o rango de temas a una carpeta temporal de trabajo
python ".agents/skills/generar-plan-estudio/scripts/extract_omni_hub.py" `
  --subject "Patología General 2" `
  --order-min 1 --order-max 17 --include-order-zero `
  --out-dir "<scratch_dir>/omni_extract"
```

Revisa `<scratch_dir>/omni_extract/manifest.json`:
- Verifica el listado exacto de temas, páginas, preguntas y perlas.
- Revisa `vision_required_topics`: cualquier tema listado ahí requiere lectura visual de sus `vision_slides[].slide_path` en la Fase 2.

2. **Modo B — Bibliografía Externa (Filtro 80/20)**:
   Cuando Diego aporte una lista de libros, papers o un temario sin apuntes cerrados, evalúa cada fuente en `sources[]` asignando:
   - `priority`: `"essential"` (el 20 % que aporta el 80 % del valor), `"recommended"` u `"skip"`.
   - `chaptersToRead[]`: capítulos o secciones exactas que merece la pena leer.
   - `whyRead`: justificación breve enfocada al objetivo/examen.

3. **Modo C — Autodidacta / Proyecto Técnico desde Cero (Caza Open-Source)**:
   Cuando Diego quiera aprender una disciplina práctica (robótica, 3D, IA, electrónica, software) o pida recursos externos, despacha subagentes de investigación web para poblar `curatedResources[]` (repositorios GitHub, modelos 3D `.stl`/`.glb`, datasets, vídeos técnicos o papers), **verificando que cada URL existe** antes de guardarla con `verified: true`.

### Fase 2 — Inspección Visual de Temas Escaneados (Si Aplica)
Para cada tema con `requires_vision: true`, abre sus `vision_slides[].slide_path` con `read_file` (en lotes paralelos de 4–8 imágenes) y transcribe sus esquemas, tablas y conceptos clave en un archivo `vision_notes_<topic_id>.md` dentro de `<scratch_dir>/omni_extract/` para que el generador del tema tenga el 100% de la información real.

### Fase 3 — Fábrica Paralela por Bloques Temáticos
Lee `references/quality_rubric.md` y despacha **subagentes en paralelo** (`invoke_subagent`, 1 subagente por bloque de 3–6 temas + 1 subagente para los `mockExams`):
- Cada subagente lee únicamente los dossieres `topic_XX_id_YY.json` de su bloque (y las `vision_notes` si aplican) y escribe sus archivos `topic_XX.json` en `<scratch_dir>/topics_out/` cumpliendo al 100% `references/quality_rubric.md` y `src/lib/study/schema.ts`.
- **Etiquetado 80/20 (`priority: "core_20"`)**: Marca las 1–2 secciones, 3–4 flashcards y 3–4 preguntas más rentables de cada tema con `"priority": "core_20"` para alimentar el **Modo 80/20 (Sprint)** sin perder el temario completo.
- **Laboratorios Interactivos (`interactive_lab`)**: En temas con conceptos visuales, fisiopatológicos, matemáticos o de diseño 3D/circuitos, genera un simulador HTML autocontenido en `public/labs/<slug>/<lab-id>.html` (cero dependencias externas frágiles, diseño Apple-clean `#F5F5F7`/`#FFFFFF`/`#2B4EFF`) y enlázalo como paso `type: "interactive_lab"` dentro del tema.
- **Simulacros (`mockExams.json`)**:
  - Parciales de ≥ 10 temas: 1 **Simulacro Global** (40–50 preguntas, 60 min) + **Mini-Simulacros por Bloque** (15–20 preguntas, 25 min, enlazados como paso `type: "mock_exam"` en el último tema de cada bloque).
  - Parciales cortos (< 10 temas): 1 **Simulacro Global** (20–30 preguntas, 35 min) enlazado en el último tema.

### Fase 4 — Ensamblado Determinista y Auditoría de Calidad
Crea `<scratch_dir>/plan_meta.json` con `slug`, `title`, `subject`, `description`, `totalPages`, `targetGrade`, `examDate` y `sources[]`, y ejecuta:

```powershell
python ".agents/skills/generar-plan-estudio/scripts/assemble_plan.py" `
  --meta "<scratch_dir>/plan_meta.json" `
  --topics-dir "<scratch_dir>/topics_out" `
  --mocks "<scratch_dir>/mock_exams.json" `
  --out "study-plans/<slug>.json" `
  --strict-quality
```

Este comando verifica:
- Unicidad global de todos los IDs (`topic`, `step`, `section`, `inlineCheck`, `flashcard`, `question`, `mockExam`).
- Umbrales pedagógicos estrictos (mínimo 3 secciones y ≥ 1.200 chars Markdown por tema, ≥ 6 flashcards, ≥ 5 preguntas con explicación, referencias válidas de `mockExamId` y `sourceIds`).
- Validación oficial con Zod v4 (`npm run validate:plans`).

### Fase 5 — Verificación en App Viva y Limpieza
1. Si `assemble_plan.py` reporta cualquier error, corrígelo y vuelve a ejecutarlo hasta ver `EXIT 0` y `[OK]` en `npm run validate:plans`.
2. Entrega a Diego un resumen ejecutivo con enlace clicable al archivo `study-plans/<slug>.json`, conteo real (temas, pasos, flashcards, preguntas de quiz, simulacros) e indícale que recargue la app para empezar a estudiar.
