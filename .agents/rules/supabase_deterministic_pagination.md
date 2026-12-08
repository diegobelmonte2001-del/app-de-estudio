---
trigger: model_decision
description: Activar al escribir o revisar consultas paginadas, scroll infinito o queries .order()/.range() en Supabase y PostgreSQL para evitar claves duplicadas y ordenación no determinista.
---
# SUPABASE & POSTGRESQL DETERMINISTIC PAGINATION PROTOCOL

Esta regla previene advertencias de claves duplicadas (`duplicate key warning`) en React y pérdida de registros en interfaces paginadas o con scroll infinito sobre Supabase / PostgreSQL.

## 1. Problema de Ordenación No Determinista
- Al consultar tablas con ordenaciones basadas en columnas que contienen valores duplicados (por ejemplo, `price`, `created_at` en lotes, `brand`), PostgreSQL no garantiza un orden idéntico entre páginas de consulta independientes (`range(from, to)`).
- Como consecuencia:
  1. Artículos con precios idénticos aparecen duplicados en los límites de página (p. ej. en la página 1 y en la página 2).
  2. React emite advertencias `Encountered two children with the same key` en el DOM.
  3. Ciertos productos quedan omitidos silenciosamente.

## 2. Directiva de Implementación Obligatoria
1. **Desempate Único en la Query**:
   - Siempre que se ordene por una columna no única (`price`), debe agregarse un segundo `.order()` sobre una clave primaria única (`id`):
   ```typescript
   query = query
     .order('price', { ascending: false })
     .order('id', { ascending: true })
     .range(from, to);
   ```
2. **Deduplicación en Memoria**:
   - En la capa API o en el hook cliente de recepción de datos, pasar la lista consolidada por un `Map` por `id`:
   ```typescript
   const uniqueProducts = Array.from(new Map(mappedProducts.map(p => [p.id, p])).values());
   ```
   Esto garantiza 100% que ningún identificador se renderiza por duplicado en listas virtuales o en el estado de React.
