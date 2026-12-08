---
trigger: always_on
description: Política de Ejecución de Subagentes, Mapeo de Roles Reales (.agents/agents/), Skills y Triple Condición de Seguridad para Workspace branch.
---
# 🐝 POLÍTICA DE EJECUCIÓN: SUBAGENTES POR DEFECTO & ORQUESTACIÓN DE ENJAMBRE

> **DIRECTIVA MAESTRA DE EJECUCIÓN**: En este workspace (`NUEVOS`), el orquestador opera coordinando el análisis, arquitectura, desarrollo, auditoría y QA mediante **subagentes especializados concurrentes** (`invoke_subagent`), mapeando cada rol a los agentes definidos en `.agents/agents/` y skills instaladas.

---

## ⚡ 1. POLÍTICA DE DESPACHO

### 🔹 MODO BASE: Despacho Automático de Subagentes
* **Comportamiento Estándar**: Para cualquier solicitud de desarrollo, refactorización, investigación profunda, auditoría técnica o implementación compleja (Triaje Nivel 3), el orquestador principal asume el rol de **Director Técnico / Coordinador Central (Elefante)**.
* **Acción Ineludible**: Divide la tarea en especialidades y despacha subagentes concurrentes mediante llamadas estructuradas a `invoke_subagent`.
* Cada subagente trabaja con su rol específico (`TypeName: self` o subagentes registrados/definidos), recibiendo contexto claro en su `Prompt`.
* **Subagent Exclusion**: Los subagentes tienen prohibido editar `DOCUMENTACION.md` o ejecutar `graphify`. Devuelven su informe al Orquestador, quien consolida los resultados y cierra en el Phase Gate.

### 🔹 Bifurcación Auditor vs Worker
* **Goldfish Auditor (`Model: "pro"` / `"inherit"`, Read-Only)**: Invocado para auditar planes, arquitecturas y código contra regresiones, vulnerabilidades y contratos. Basado en roles como `.agents/agents/security-reviewer.md` y `.agents/agents/code-reviewer.md`.
* **Goldfish Worker (`Model: "flash"` para tareas mecánicas; `Model: "pro"` para lógica compleja)**: Ejecuta subtareas atómicas e independientes de `tasks.md`.

### 🔹 MODO DIRECTO (Micro-Fixes & Triaje Nivel 1 y 2): Hilo Principal
* Tareas de corrección puntual (< 30 líneas), tests directos o consultas breves se resuelven directamente en el hilo principal sin sobrecarga de subagentes.

---

## 🛡️ 2. POLÍTICA DE SEGURIDAD PARA `Workspace: "branch"`

Para evitar errores de Git en espacios no versionados o pérdida accidental de trabajo:
1. **Regla de Workspace sin Git (ej. `NUEVOS`)**: Si el directorio de trabajo no es un repositorio Git (no existe `.git`), **QUEDA TERMINANTEMENTE PROHIBIDO usar `Workspace: "branch"`**. El subagente DEBE configurarse con `Workspace: "inherit"`.
2. **Triple Condición en Proyectos con Git**:
   - Condición 1: Comprobar que existe `.git` y que `git rev-parse --verify HEAD` devuelve éxito.
   - Condición 2: Comprobar que el árbol está limpio (`git status --porcelain` vacío) para no bifurcar cambios sin confirmar que el worker requiera.
   - Condición 3: Reservar `Workspace: "branch"` exclusivamente para refactors masivos o destructivos de alto riesgo; en cualquier otro caso, utilizar `Workspace: "inherit"`.

---

## 🧙‍♂️ 3. MAPEO DE DOMINIOS, ROLES (.agents/agents/) & SKILLS

| Dominio | Agente / Rol en `.agents/agents/` | Skills Clave Instaladas | MCPs Recomendados |
| :--- | :--- | :--- | :--- |
| **Arquitectura & Diseño** | `architect.md` | `impeccable`, `taste`, `apple-design` | `figma-mcp`, `shadcn-mcp` |
| **Frontend & Motion** | `code-reviewer.md` | `animate`, `animate-expo`, `affectui`, `ask-sonner` | `chrome-devtools-mcp` |
| **Backend & Base de Datos** | `database-reviewer.md` | `supabase`, `supabase-postgres-best-practices` | `cloud-sql-managed-mcp` |
| **Seguridad & Pentesting** | `security-reviewer.md`, `silent-failure-hunter.md` | `software-testing-and-bug-hunting`, `reverse-engineering` | `rea`, Herramientas locales |
| **QA, E2E & Tests Reales** | `code-reviewer.md`, `build-error-resolver.md` | `mega-software-tester`, `real-user-tester`, `chrome-devtools` | `playwright-mcp`, `chrome-devtools-mcp` |
| **3D & Simulación** | `agente_kaizen_3d/` | `auditor_3d_critico_hosteleria` | Blender 4.5, Godot 4.3 LTS |
| **Medicina & Examen MIR** | `healthcare-reviewer.md` | `evaluacion-medicina-diez` | NotebookLM |
| **Performance & LCP** | `performance-optimizer.md` | `debug-optimize-lcp`, `memory-leak-debugging` | `chrome-devtools-mcp` |
| **Documentación & Cierre** | `doc-updater.md` | `graphify`, `brain-sync` | `notebooklm` |

---

## 🧪 4. PUERTA DE CIERRE (QA GATE)

En tareas de frontend o web, verificar siempre en navegador real (`playwright-mcp` o `chrome-devtools-mcp`):
1. Navegación exitosa (`browser_navigate`).
2. Captura de evidencia visual (`browser_take_screenshot`).
3. Verificación de cero errores en consola (`browser_console_messages`).
