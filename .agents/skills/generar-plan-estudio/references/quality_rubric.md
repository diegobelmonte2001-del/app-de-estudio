# Rúbrica Pedagógica y Estándar de Calidad (Nivel 10 / MIR)

Esta rúbrica rige la generación de cada `topic_XX.json` y `mockExams` para **App de Estudio**.

## 1. Principio de Fidelidad Total a las Fuentes (Zero Hallucination)
- **Prioridad absoluta**: Las diapositivas del profesor (`document_pages.text_content`), las dudas resueltas (`ai_explanation`), las perlas (`medical_pearls`) y las preguntas reales (`exam_questions`) mandan sobre cualquier conocimiento genérico.
- **PDFs escaneados / bajo texto**: Si `requires_vision: true` en el dossier del tema, el agente **DEBE** leer con `read_file` todas las imágenes `vision_slides[].slide_path` antes de escribir una sola línea del tema. Prohibido adivinar el contenido de diapositivas sin texto.
- **No omitir conceptos examinables**: Cada mecanismo fisiopatológico, clasificación, tríada, fórmula, valor umbral o diagnóstico diferencial que aparezca en las diapositivas o en `exam_questions` debe quedar cubierto en el `smart_text` y/o en las `flashcards`.

## 2. Estándar por Tipo de Paso (Cada Tema)

### A. `smart_text` (Texto Inteligente)
- **3 a 5 secciones** lógicas (`estimatedMinutes` realista: 3–7 min por sección; `readingTimeMinutes` = suma de secciones).
- **Profundidad**: mínimo **1.200 caracteres** de Markdown denso y claro por tema (ideal: 2.500–5.000 caracteres).
- **Formato Markdown rico**:
  - Subtítulos claros (`###`), negritas para términos clave, listas estructuradas y **al menos 1 tabla comparativa** por tema cuando haya diagnósticos diferenciales o clasificaciones.
  - Fórmulas y valores de corte exactos (ej. Anión Gap, Osmolaridad, criterios KDIGO, HbA1c, calcio corregido).
- **`keyTakeaways[]`**: 3–5 perlas de oro por sección (incorporando `medical_pearls` y las `ai_explanation` de OMNI-HUB si existen en ese tema).
- **`inlineCheck`**: Obligatorio en al menos 2 secciones por tema (ideal: en todas). Pregunta corta de alto rendimiento o trampa típica de examen con 3–4 opciones, `correctIndex` válido y `explanation` directa.

### B. `flashcards` (Recuerdo Activo SM-2)
- **8 a 12 tarjetas** por tema (`front`, `back`, `hint`, `conceptTag`).
- Regla atómica: una idea evaluable por tarjeta (mecanismo, criterio diagnóstico, diferencia clave, valor límite, causa más frecuente).
- `front` formulado como pregunta clínica o disparador activo (nunca *"¿Qué es X?"* vago).
- `back` conciso, memorizable y exacto.

### C. `quiz` (Test de Comprobación de Examen)
- **8 a 10 preguntas** por tema (`type: "mcq"` con 4 opciones, o `"true_false"` con 2 opciones `["Verdadero", "Falso"]`).
- **Aprovechar `exam_questions` de OMNI-HUB**: Selecciona las preguntas más representativas, clínicas y discriminativas del banco del profesor para ese tema (limpiando erratas tipográficas si las hubiera, sin cambiar el sentido médico).
- **`explanation`**: Explicación clínica completa de por qué la correcta es cierta.
- **`distractorNotes[]`**: Array de notas breves explicando por qué cada opción incorrecta es falsa o a qué otra patología corresponde.
- **`conceptTag`**: Etiqueta limpia (ej. `"IRA prerrenal vs NTA"`, `"Cetoacidosis diabética"`) para que la app agrupe las **Lagunas de conocimiento** con precisión.

### D. `interactive_lab` (Visualizador / Simulador Interactivo)
- Archivo HTML autocontenido en `public/labs/<slug>/<lab-id>.html` (sin CDN externos frágiles, diseño `#F5F5F7` / `#FFFFFF` / `#2B4EFF`).
- Enlazado mediante `labPath: "/labs/<slug>/<lab-id>.html"`, con `labType` (`simulator` | `diagram_2d` | `model_3d` | `walkthrough` | `calculator`), `learningGoals[]` e `instructions[]` accionables.

### E. `mock_exam` (Simulacros)
- **Simulacro Global del Parcial**: 40–50 preguntas (`durationMinutes: 60`) cubriendo el 100% de los `topicIds` del plan, con `topicId` asignado en cada pregunta para que el desglose por tema funcione con exactitud.
- **Mini-Simulacros por Bloque** (en parciales de ≥ 10 temas): 15–20 preguntas (`durationMinutes: 25`) al final de cada bloque temático (enlazado mediante un paso `type: "mock_exam"` en el último tema de cada bloque).
- Las preguntas de los simulacros deben tener IDs únicos distintos a los de los quizzes de tema (`mock-global-q01`, `mock-b1-q01`, etc.) y no repetir literalmente las mismas preguntas si hay suficientes en `exam_questions`.

## 3. Plantilla JSON Exacta de un Archivo `topic_XX.json`
```json
{
  "id": "pg2-t01",
  "order": 1,
  "title": "Tema 1.1 - Semiología Renal",
  "description": "Síndromes renales fundamentales, alteraciones del volumen urinario y sedimento.",
  "estimatedHours": 1.5,
  "sourceIds": ["src-doc-5", "src-doc-21"],
  "steps": [
    {
      "id": "pg2-t01-st",
      "type": "smart_text",
      "title": "Semiología Renal: Síndromes y Sedimento",
      "subtitle": "Bases clínicas y fisiopatológicas",
      "estimatedMinutes": 16,
      "content": {
        "title": "Semiología Renal: Síndromes y Sedimento",
        "subtitle": "Cómo interpretar el volumen urinario, el sedimento y los grandes síndromes",
        "sourceIds": ["src-doc-5", "src-doc-21"],
        "readingTimeMinutes": 16,
        "sections": [
          {
            "id": "pg2-t01-s1",
            "title": "Alteraciones del volumen urinario",
            "estimatedMinutes": 4,
            "markdown": "### Definiciones clave\n...",
            "keyTakeaways": ["Oliguria < 400 mL/24h", "Anuria < 100 mL/24h"],
            "inlineCheck": {
              "id": "pg2-t01-ic1",
              "question": "¿Cuál es el umbral clásico de oliguria en adultos?",
              "options": ["< 100 mL/24h", "< 400 mL/24h", "< 800 mL/24h", "< 1000 mL/24h"],
              "correctIndex": 1,
              "explanation": "Oliguria se define por diuresis < 400 mL/24h (anuria < 100 mL/24h)."
            }
          }
        ]
      }
    },
    {
      "id": "pg2-t01-fc",
      "type": "flashcards",
      "title": "Flashcards · Semiología Renal",
      "estimatedMinutes": 8,
      "content": {
        "description": "Recuerdo activo SM-2 sobre semiología y sedimento urinario",
        "cards": [
          {
            "id": "pg2-t01-c01",
            "front": "¿Qué sugiere la presencia de cilindros hemáticos en el sedimento urinario?",
            "back": "Hematuria de origen glomerular (síndrome nefrítico / glomerulonefritis).",
            "hint": "Origen parenquimatoso alto",
            "conceptTag": "Sedimento urinario"
          }
        ]
      }
    },
    {
      "id": "pg2-t01-qz",
      "type": "quiz",
      "title": "Quiz · Semiología Renal",
      "estimatedMinutes": 10,
      "content": {
        "description": "Comprobación rápida nivel examen",
        "passingScorePercent": 70,
        "questions": [
          {
            "id": "pg2-t01-q01",
            "type": "mcq",
            "prompt": "...",
            "options": ["A", "B", "C", "D"],
            "correctIndex": 0,
            "explanation": "...",
            "distractorNotes": ["B es falsa porque...", "C corresponde a..."],
            "conceptTag": "Síndrome nefrótico",
            "topicId": "pg2-t01"
          }
        ]
      }
    }
  ]
}
```
