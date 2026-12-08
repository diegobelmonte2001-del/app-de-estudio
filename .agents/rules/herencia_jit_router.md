---
trigger: model_decision
description: Enrutamiento JIT autónomo según la intención técnica de Diego hacia librerías externas SOTA, repositorios maestros y snippets de élite en disco.
---

# 🧭 ENRUTADOR JIT DE HERENCIA & ARSENAL LOCAL (AUTONOMOUS INTENT ROUTING)

> **PRINCIPIO FUNDAMENTAL**: Diego nunca debe especificar qué librería, regla o snippet usar. La IA clasifica la intención técnica en su primer pensamiento y carga de inmediato (`read_file`) el recurso exacto desde el arsenal local de la máquina de Diego.

---

## 🗺️ TABLA DE ENRUTAMIENTO POR INTENCIÓN TÉCNICA

| Intención de Diego | Recurso Local SOTA | Ruta Exacta en Disco | Qué Cargar / Aplicar |
| :--- | :--- | :--- | :--- |
| **Arquitectura Next.js 15, React 19, Supabase o TypeScript** | `awesome-cursorrules` | `C:\Users\diego\Desktop\REPOSITORIO\HERENCIA\LIBRERIA_EXTERNA\awesome-cursorrules\` | Reglas de framework, Server Actions seguras, determinismo en paginación. |
| **Auditoría de Código, Revisores Especialistas, Seguridad** | `everything-claude-code` | `C:\Users\diego\Desktop\REPOSITORIO\HERENCIA\LIBRERIA_EXTERNA\everything-claude-code\` | Agentes de revisión (`react-reviewer`, `typescript-reviewer`, `security-guidance`). |
| **Orquestación Multi-Agente, Spec-Driven Development** | `elephant-goldfish-model` | `C:\Users\diego\Desktop\REPOSITORIO\HERENCIA\LIBRERIA_EXTERNA\elephant-goldfish-model\` | Patrón Elefante-Goldfish, `design_critic`, `implementation_readiness`. |
| **TDD Riguroso, Depuración Sistemática, Verificación** | `superpowers` | `C:\Users\diego\Desktop\REPOSITORIO\HERENCIA\LIBRERIA_EXTERNA\superpowers\` | Metodología de testing antes de código, resolución de bugs paso a paso. |
| **Seguridad de Prompts LLM, Red-Teaming, Pentesting AI** | `promptfoo` | `C:\Users\diego\Desktop\REPOSITORIO\HERENCIA\LIBRERIA_EXTERNA\promptfoo\` | Evaluaciones de regresión de prompts, tests adversariales de inyección. |
| **Ingeniería Inversa, Binarios, Frida, Análisis Forense** | `awesome-reverse-engineering`<br>`awesome-frida` | `C:\Users\diego\Desktop\REPOSITORIO\HERENCIA\LIBRERIA_EXTERNA\awesome-reverse-engineering\`<br>`C:\Users\diego\Desktop\REPOSITORIO\HERENCIA\LIBRERIA_EXTERNA\awesome-frida\` | Scripts Frida, hooks de memoria, desensamblado Ghidra y herramientas REA. |
| **Shaders PBR, Game Loops Godot, Scripts Blender** | `awesome-godot`<br>`REPO_MASTER_3D_Y_SIMULACION` | `C:\Users\diego\Desktop\REPOSITORIO\HERENCIA\LIBRERIA_EXTERNA\awesome-godot\`<br>`C:\Users\diego\Desktop\NUEVOS\REPO_MASTER_3D_Y_SIMULACION\` | Pipelines 3D reales, chiaroscuro HDR, scripts Python Blender 4.5. |
| **Componentes UI de Alto Impacto, Micro-interacciones** | `ELITE_SNIPPETS`<br>`MEGA_APP`<br>`taste-skill` | `C:\Users\diego\Desktop\REPOSITORIO\HERENCIA\ELITE_SNIPPETS\`<br>`C:\Users\diego\Desktop\REPOSITORIO\PROYECTOS_EN_DESARROLLO\MEGA_APP\` | 71 componentes élite probados (`#ui-magnetic-button`, `#ui-glow-card`, etc.). |
| **Video Programático, Motion Graphics, Subtitulado** | `remotion-skills`<br>`REPO_MASTER_VIDEO_Y_MOTION` | `C:\Users\diego\Desktop\REPOSITORIO\HERENCIA\LIBRERIA_EXTERNA\remotion-skills\`<br>`C:\Users\diego\Desktop\NUEVOS\REPO_MASTER_VIDEO_Y_MOTION\` | Composición de vídeo por código, cortes FFmpeg y animación 60fps. |
| **Biomedicina, Preguntas MIR, Rigor Clínico** | `pubmedqa`<br>`REPO_MASTER_MEDICINA_MIR` | `C:\Users\diego\Desktop\REPOSITORIO\HERENCIA\LIBRERIA_EXTERNA\pubmedqa\`<br>`C:\Users\diego\Desktop\NUEVOS\REPO_MASTER_MEDICINA_MIR\` | Casos de alta dificultad, justificación de distractores, rigor biomédico. |

---

## ⚡ REGLA OPERATIVA INVIOLABLE
1. **Paso 0 - Detección**: Antes de escribir una sola línea de código, la IA identifica la intención y lee con `read_file` el archivo de directivas correspondiente.
2. **Cero Vibe Coding**: Nunca improvisar implementaciones si ya existe un patrón validado en el arsenal local.
3. **Reutilización Transparente**: Indicar a Diego en la respuesta ejecutiva qué componente o patrón del arsenal se ha integrado, con enlace markdown clicable `file:///`.
