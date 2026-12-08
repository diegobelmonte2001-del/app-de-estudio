# 🚀 Iniciador Web Full-Stack (Next.js 15 + React 19 + Supabase SSR + Tailwind v4)

## 📌 ¿Cómo usar este iniciador?
1. Usa `..\scripts\nuevo-proyecto.ps1 -Nombre "TuNuevoProyecto" -Tipo FULLSTACK` desde `NUEVOS` (o abre tu proyecto en `PROYECTOS_EN_DESARROLLO\TuNuevoProyecto`).
2. Copia `.env.example` a `.env.local` usando credenciales de **Staging/Dev** (nunca apuntes desarrollo local directo a una BD de producción).
3. Ejecuta `npm install` y valida con `npm run type-check`, `npm test`, `npm run build` y `npm run test:e2e`.

## 🛠️ Stack Preconfigurado
- **Frontend**: Next.js 15 (App Router), React 19, TypeScript estricto.
- **Estilos**: Tailwind CSS v4 (`@tailwindcss/postcss` + `@import "tailwindcss"` + `@theme`).
- **Backend / DB**: `@supabase/ssr` (`client.ts`, `server.ts`, `middleware.ts`), validación `zod`, semilla idempotente `supabase/seed.sql`.
- **Testing & CI**: Vitest (`vitest.config.mts`), Playwright (`playwright.config.ts`) y pipeline GitHub Actions (`.github/workflows/ci.yml`).
- **Arquitectura de Agentes**: Flujo SDD (`sdd-plan` + `egm` + `goldfish-audit` + `tvd-qa` + `phase-close`).
