---
trigger: always_on
description: Patrón Arquitectónico Elephant-Goldfish, Compuerta de Triaje SDD en 3 niveles y bifurcación entre Goldfish Auditor (pro) y Goldfish Worker (flash/pro).
---
# PATRÓN ARQUITECTÓNICO ELEPHANT-GOLDFISH (SPEC-DRIVEN DEVELOPMENT)

Este protocolo rige la creación y evolución de cualquier software en el repositorio para erradicar las alucinaciones, el exceso de contexto y la autocomplacencia del modelo.

## 1. El Elefante (Planificador con Memoria Profunda)
- **Rol**: Diseñar la arquitectura, la especificación funcional y el desglose de tareas.
- **Acceso**: Tiene acceso completo al contexto del proyecto, historial de decisiones y base de código.
- **Artefactos Obligatorios antes de tocar código**:
  - `spec.md`: Requisitos funcionales, casos borde, contratos de interfaz y modelos de datos.
  - `plan.md`: Arquitectura técnica paso a paso y dependencias.
  - `tasks.md`: Lista de tareas atómicas e independientes en orden secuencial.
- **Phase Gate Final**: Es el único responsable de consolidar la documentación en `DOCUMENTACION.md` y disparar `graphify` al completar la tarea.

## 2. Bifurcación Formal de Roles Zero-Context (Peces de Colores)

Los subagentes se invocan siempre como agentes limpios (`invoke_subagent`), sin arrastrar la ventana previa de contexto. Se dividen en dos categorías estrictas:

### A. Goldfish Auditor (`Model: "pro"` / `"inherit"`, Read-Only)
- **Misión**: Revisar, criticar y validar especificaciones, planes y el `git diff` final con poder de veto.
- **Catálogo de Auditores**: Basados en `.agents/agents/` (`code-reviewer.md`, `security-reviewer.md`, `database-reviewer.md`, `healthcare-reviewer.md`, `performance-optimizer.md`, `silent-failure-hunter.md`).
- **Disciplina**: **NUNCA se degrada a `flash`**. No implementa código, solo audita de forma adversarial.
- **Rúbricas Estrictas de Auditoría**:
  1. *Completitud y Casos Borde*: ¿Cubre errores de red, permisos, tipos nulos y fallos silenciosos?
  2. *Seguridad y Privacidad*: ¿Respeta RLS, validación Zod, sanitización de inputs y cero filtración de secretos?
  3. *Regresiones*: ¿Rompe alguna API, esquema de base de datos o contrato existente?
  4. *Honestidad Técnica*: Si el plan promete 3D realista o simulaciones complejas, ¿usa las herramientas profesionales adecuadas (Blender, Godot) o intenta atajos cosméticos?
- **Veto Absoluto**: Si el auditor detecta una falla en la rúbrica, el Elefante debe corregir el documento antes de emitir una sola línea de código ejecutable.

### B. Goldfish Worker (`Model: "flash"` / `Model: "pro"`, Read-Write)
- **Misión**: Ejecutar subtareas atómicas e independientes descritas en `tasks.md`.
- **Selección de Modelo**:
  - `Model: "flash"`: Para tareas mecánicas (linter, creación de tests unitarios boilerplate, búsquedas de patrones, refactors sintácticos simples).
  - `Model: "pro"` / `"inherit"`: Para lógica de negocio compleja, algoritmos matemáticos, seguridad crítica o integración de APIs.
- **Aislamiento de Espacio de Trabajo**:
  - Si el proyecto cuenta con un repositorio `.git` limpio, puede emplear `Workspace: "branch"` para refactors destructivos o experimentales.
  - En cualquier otro caso (o en workspaces sin git como `NUEVOS`), debe emplear `Workspace: "inherit"`.
- **Prohibición de Documentación**: Los workers tienen prohibido editar `DOCUMENTACION.md` o ejecutar `graphify`. Devuelven su informe de cambios al Elefante.
