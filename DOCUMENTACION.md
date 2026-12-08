# DOCUMENTACION.md — Especificación Viva de Arquitectura (App de estudio)

> **Proyecto**: App de estudio
> **Tipo**: FULLSTACK (Aplicación de Software SaaS Fullstack de alto rendimiento.)
> **Stack Principal**: Next.js 15 (App Router), React 19, TypeScript 5.6, Tailwind CSS v4, Supabase SSR, Zod v4, `@google/genai`, Zustand, Motion, Sonner, React Markdown (`remark-gfm`), Vitest & Playwright.
> **Fecha de Inicio**: 2026-12-08
> **Estado**: Activo / 100% Conforme (Verde)

---

## 🏛️ 1. Misión & Arquitectura
Aplicación de Software SaaS Fullstack de alto rendimiento.

- **Molde Maestro de Origen**: `REPO_MASTER_SOFTWARE_FULLSTACK`
- **Ruta de Trabajo**: `C:\Users\diego\Desktop\REPOSITORIO\PROYECTOS_EN_DESARROLLO\App de estudio`

---

## ⚡ 2. Sensores TVD de Verificación
Bucle cerrado mandatorio antes de cerrar cualquier turno:
```bash
npm test | npx tsc --noEmit | npm run build
```

---

## 🛡️ 3. Protocolos de Desarrollo
1. **Límite Estructural (< 50 KB)**: Mantener esta especificación concisa y viva (< 50 KB). Todo detalle histórico o notas extensas deben desacoplarse hacia `docs/` o ADRs.
2. **Integridad de Sensores**: 0 null bytes, UTF-8 limpio y validación con tipado estricto.
3. **Sensores TVD**: Verificación en bucle cerrado según `.agents/rules/closed_loop_tvd_sensors.md`.

---

## 📋 4. Roadmap & Estado de Implementación
- [x] Scaffolding inicial y arnesado multi-agente completado.
- [x] Repositorio Git local inicializado con commit limpio.
- [x] Ficha viva sincronizada con Obsidian Brain y Radar Graphify.
- [ ] Fase 1: Desarrollo de componentes nucleares y lógica de negocio.