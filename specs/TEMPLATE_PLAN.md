# [PLAN-ID]: Plan de Arquitectura e Implementación Técnica

## 1. Diagrama de Flujo y Componentes
- **Componentes Afectados:** [Rutas exactas de archivos a crear o modificar]
- **Modelo de Datos / Schemas:**
  ```typescript
  // Interfaces y esquemas Zod o DDL SQL deterministas
  ```

## 2. Auditoría Anti-Overengineering
- ¿Se puede resolver con librerías ya instaladas? [Sí / No]
- ¿Se están introduciendo abstracciones antes de tiempo? [No]
- ¿Cuál es la ruta más simple y directa para cumplir el SPEC? [Explicación de 2 líneas]

## 3. Estrategia de Subagentes (Elefante-Goldfish)
- **Subagente Implementador:** [Prompt contextual acotado a la tarea atómica]
- **Subagente Revisor (`code-reviewer`):** [Revisión de diff con umbral de confianza >80%]
