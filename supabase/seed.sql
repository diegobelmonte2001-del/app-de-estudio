-- supabase/seed.sql
-- Semilla idempotente obligatoria para Supabase Preview / Staging Branches.
-- Nota: Las ramas de Supabase nacen vacias (sin datos de produccion).
-- Usa siempre INSERT ... ON CONFLICT DO NOTHING y nunca sentencias destructivas (DROP/TRUNCATE).

-- Ejemplo:
-- INSERT INTO public.settings (key, value)
-- VALUES ('app_env', 'preview')
-- ON CONFLICT (key) DO NOTHING;
