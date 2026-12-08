# [SPEC-ID]: [Título de la Característica o Módulo]

## 1. Declaración del Problema y Objetivos
- **Contexto:** [Descripción concisa del problema que se resuelve]
- **Objetivo Primario:** [Resultado tangible medible tras la implementación]
- **Non-Goals (Lo que NO se va a hacer):**
  - [Exclusión explícita 1 para evitar sobre-ingeniería]
  - [Exclusión explícita 2]

## 2. Requisitos Funcionales (FR)
- **FR-01:** El sistema DEBE [comportamiento específico y verificable].
- **FR-02:** Si [condición anómala o borde], el sistema DEBE [respuesta determinista].
- **FR-03:** [Invariante de rendimiento o interfaz].

## 3. Criterios de Aceptación (Gherkin / Given-When-Then)
- **Escenario 1 (Camino Feliz):**
  - **Dado** [estado inicial válido]
  - **Cuando** [se ejecuta la acción]
  - **Entonces** [resultado esperado y aserción cuantificable]
- **Escenario 2 (Caso Límite / Error):**
  - **Dado** [entrada nula, timeout o carga extrema]
  - **Cuando** [se procesa la solicitud]
  - **Entonces** [degradación elegante, logging estructurado sin caída del sistema]

## 4. Invariantes de Seguridad y Calidad
- [ ] No exponer credenciales ni datos privados (AgentShield).
- [ ] Tipado estricto al 100% (cero uso de `any` injustificado).
- [ ] Puntuación de auditoría limpia en `code-reviewer.md`.
