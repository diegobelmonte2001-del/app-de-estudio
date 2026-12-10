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
| **Motores de Estudio** | `SmartTextViewer.tsx`, `FlashcardPlayer.tsx`, `QuizRunner.tsx`, `MockExamRunner.tsx`, `InteractiveLabViewer.tsx`, `StudyStepModal.tsx` | Texto Inteligente (con Vista Relámpago **Modo 80/20**), Flashcards 3D SM-2, Quiz con distractores, Simulacros cronometrados y **Laboratorios Interactivos** (`public/labs/<slug>/*.html` en iframe `sandbox`). |
| **Contenido & Tooling** | `study-plans/pg2-primer-parcial.json`, `public/labs/pg2-primer-parcial/acido-base.html`, `study-plans/plan-general-contabilidad.json`, `scripts/validate-plans.ts`, `.agents/skills/generar-plan-estudio/` | Plan completo 1º Parcial PG2 (17 temas, 56 pasos incl. Simulador Ácido-Base, 165 flashcards, 169 quiz + 4 simulacros / 110 preg.), plan demo PGC, validador Zod CLI y skill universal v2.0 (OMNI-HUB, Filtro Bibliográfico 80/20 y Caza Open-Source). |

---

## ⚡ 2. Sensores TVD de Verificación
```bash
npm run validate:plans && npm test && npx tsc --noEmit && npm run build
```
- **Última verificación (2026-12-10)**: `npm run validate:plans` (2/2 OK), `npm test` (3 suites / 11 tests OK), `npx tsc --noEmit` (0 errores), `npm run build` (OK), QA Playwright v2.0 en navegador real (`Modo 80/20`, `Recursos` y `InteractiveLabViewer` en `http://localhost:3000/plan/pg2-primer-parcial` con 0 errores de consola y 0 errores HTTP).

---

## 📋 3. Roadmap & Estado de Implementación
- [x] Scaffolding inicial y arnesado multi-agente.
- [x] Fase 1–2: Contratos Zod v4, SM-2, Lagunas, Previsión, Storage local, API Routes, Store Zustand y tests unitarios.
- [x] Fase 3–4: Diseño Apple-clean, Biblioteca Home, Onboarding `/nuevo`, Sidebar, Ruta de estudio 3D y Puente Antigravity.
- [x] Fase 5–6: Motores interactivos (Texto Inteligente, Flashcards, Quiz, Simulacro) y Dashboard de Progreso (Rueda Radial SVG + Bento 2×2).
- [x] Fase 7–8: Plan demo PGC, Skill local `generar-plan-estudio` y verificación TVD completa en navegador real.
