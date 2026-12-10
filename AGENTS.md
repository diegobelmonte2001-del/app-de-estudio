# AGENTS.md — Protocolo Universal de Agentes de Desarrollo (Linux Foundation Standard)

> **Proyecto**: App de estudio
> **Tipo**: FULLSTACK (Aplicación de Software SaaS Fullstack de alto rendimiento.)
> **Stack Principal**: Next.js / Vite / React, TypeScript estricto, Tailwind CSS, PostgreSQL / Supabase.
> **Director Técnico**: Diego & Antigravity (Google DeepMind Architecture)
> **Fecha de Actualización**: 2026-12-09
> **Estándar**: Agentic AI Foundation / Linux Foundation Open Harness Standard

---

## 🏛️ 1. Misión & Arquitectura
Aplicación de Software SaaS Fullstack de alto rendimiento.

### Reglas Específicas del Dominio:
- Tipado estricto en TypeScript sin 'any'.
- Validación Zod en endpoints.
- Determinismo en consultas paginadas con Supabase.

---

## ⚡ 2. Sensores TVD y Verificación en Bucle Cerrado (Obligatorio)
Antes de declarar completada cualquier tarea o entregar un diff, es obligatorio ejecutar los sensores:
```bash
npm test && npx tsc --noEmit && npm run build
```
- Ningún código se da por bueno sin ejecución y resultado verificado.
- Consulta las directivas completas en `.agents/rules/closed_loop_tvd_sensors.md`.

---

## 🛠️ 3. Herramientas Maestras del Entorno
- **Node / TypeScript**: `node -v` / `npx tsc --noEmit`
- **Sincronización de Harness**: `C:\Users\diego\Desktop\NUEVOS\scripts\sync_harness.ps1`
- **Phase Gate de Cierre**: `C:\Users\diego\Desktop\NUEVOS\scripts\phase_gate.ps1 -WorkspacePath . -Summary "<resumen>"`