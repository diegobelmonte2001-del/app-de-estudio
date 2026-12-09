# DOCUMENTACION.md — Especificación Viva de Arquitectura (App de estudio)

> **Proyecto**: App de estudio (Astra Local — Clean-Room de Astra AI Exam Prep)
> **Tipo**: FULLSTACK Local-First / Antigravity-Powered
> **Stack Principal**: Next.js 15 (App Router), React 19, TypeScript 5.6 (estricto, 0 `any`), Tailwind CSS v4, Zod v4, Zustand v5, Motion (`motion/react`), Sonner, React Markdown (`remark-gfm`), Vitest & Playwright.
> **Fecha de Actualización**: 2026-12-08
> **Estado**: Activo / 100% Conforme (Verde)

---

## 🏛️ 1. Misión & Arquitectura (Zero-API / Antigravity-Powered)
Plataforma de estudio interactiva con estética Apple-clean inspirada en **Astra AI Exam Prep**, diseñada para operar **sin API keys externas en runtime**: toda generación de contenido con IA ocurre en **Antigravity** (mediante la skill local `.agents/skills/generar-plan-estudio/SKILL.md`), que produce paquetes JSON validados con Zod v4 en `study-plans/` y la aplicación los renderiza al instante guardando el progreso local del estudiante en `study-progress/`.

- **Ruta de Trabajo**: `C:\Users\diego\Desktop\REPOSITORIO\PROYECTOS_EN_DESARROLLO\App de estudio`

### Módulos Nucleares
| Capa | Archivos Clave | Responsabilidad |
| :--- | :--- | :--- |
| **Contratos & Algoritmos** | `src/lib/study/schema.ts`, `progress-schema.ts`, `algorithms.ts`, `prompt-builder.ts`, `storage.ts` | Esquemas Zod v4, `% de preparación`, SM-2 (repetición espaciada), detector de Lagunas de Conocimiento, Previsión de nota, constructor de prompts Antigravity y persistencia segura en disco (anti-path-traversal). |
| **API REST** | `src/app/api/plans/route.ts`, `[slug]/route.ts`, `[slug]/progress/route.ts` | Listado, importación/borrador, lectura, edición, borrado y mutaciones atómicas de progreso. |
| **Estado Cliente** | `src/store/useStudyStore.ts` | Store Zustand v5 con actualizaciones optimistas y sincronización API. |
| **Shell & Progreso** | `src/app/page.tsx`, `src/app/nuevo/page.tsx`, `src/app/plan/[slug]/page.tsx`, `PlanSidebar.tsx`, `StudyPathView.tsx`, `TopicPuckNode.tsx`, `ReadinessWheel.tsx`, `ProgressBentoGrid.tsx`, `AntigravityBridgeModal.tsx` | Biblioteca de planes, onboarding 4 preguntas + dropzone JSON, sidebar, ruta vertical de discos 3D cerámicos, rueda radial SVG interactiva con `<textPath>` y grid Bento 2×2. |
| **Motores de Estudio** | `SmartTextViewer.tsx`, `FlashcardPlayer.tsx`, `QuizRunner.tsx`, `MockExamRunner.tsx`, `StudyStepModal.tsx` | Texto Inteligente (portada con acordeones + lector paso a paso con micro-checks), Flashcards 3D SM-2, Quiz con justificación de distractores y Simulacros cronometrados. |
| **Contenido & Tooling** | `study-plans/pg2-primer-parcial.json`, `study-plans/plan-general-contabilidad.json`, `scripts/validate-plans.ts`, `.agents/skills/generar-plan-estudio/` (`SKILL.md`, `scripts/extract_omni_hub.py`, `scripts/assemble_plan.py`, `references/quality_rubric.md`) | Plan completo 1º Parcial PG2 (17 temas, 55 pasos, 165 flashcards, 169 quiz + 4 simulacros / 110 preg.), plan demo PGC, validador Zod CLI y skill industrial OMNI-HUB → StudyPlan. |

---

## ⚡ 2. Sensores TVD de Verificación
```bash
npm run validate:plans && npm test && npx tsc --noEmit && npm run build
```
- **Última verificación (2026-12-08)**: `npx tsc --noEmit` (0 errores), `npm test` (3 archivos / 10 tests OK), `npm run validate:plans` (1/1 OK), `npm run build` (OK), QA Playwright en navegador real (15/15 aserciones OK, 0 errores de consola).

---

## 📋 3. Roadmap & Estado de Implementación
- [x] Scaffolding inicial y arnesado multi-agente.
- [x] Fase 1–2: Contratos Zod v4, SM-2, Lagunas, Previsión, Storage local, API Routes, Store Zustand y tests unitarios.
- [x] Fase 3–4: Diseño Apple-clean, Biblioteca Home, Onboarding `/nuevo`, Sidebar, Ruta de estudio 3D y Puente Antigravity.
- [x] Fase 5–6: Motores interactivos (Texto Inteligente, Flashcards, Quiz, Simulacro) y Dashboard de Progreso (Rueda Radial SVG + Bento 2×2).
- [x] Fase 7–8: Plan demo PGC, Skill local `generar-plan-estudio` y verificación TVD completa en navegador real.
