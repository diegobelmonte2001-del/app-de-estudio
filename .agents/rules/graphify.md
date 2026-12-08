---
trigger: always_on
description: Consult and maintain the graphify knowledge graph at graphify-out/ for codebase and architecture questions.
---

## graphify

This project has a graphify knowledge graph at `graphify-out/`.

Rules:
- For codebase or architecture questions, when `graphify-out/graph.json` exists, first run `graphify query "<question>"` (CLI) or `query_graph` (MCP). Use `graphify path "<A>" "<B>"` / `shortest_path` for relationships, `graphify explain "<concept>"` / `get_node` for focused concepts, and `graphify affected "<node>" --depth 2` before refactoring shared functions/classes to check blast radius.
- If `graphify-out/wiki/index.md` exists, navigate it instead of reading raw files blindly.
- Read `graphify-out/GRAPH_REPORT.md` only for broad architecture review (God Nodes and Surprising Connections).

## Phase Gate Único de Extracción (Solo Orquestador Principal)
- **Subagent Exclusion**: Los subagentes tienen prohibido ejecutar `graphify` o editar `DOCUMENTACION.md` durante sus turnos intermedios.
- **Phase Gate de Cierre**: Una vez completada la tarea o feature completa y verificada mediante tests, el **Agente Orquestador Principal (Elefante)** ejecuta `phase_gate.ps1` (o directamente):
  1. **Actualización de `DOCUMENTACION.md`**: Reflejar los cambios arquitectónicos, nuevos módulos o APIs en el documento vivo (`< 50 KB`, `0 null bytes`).
  2. **Fast Local Graphify Extraction + Wiki + Obsidian Radar Sync**:
     ```powershell
     powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\diego\.gemini\config\scripts\phase_gate.ps1" -WorkspacePath "." -Summary "Resumen ejecutivo del cierre"
     ```
     *(Internamente ejecuta `GRAPHIFY_NO_BACKUP=1`, `graphify extract . --code-only --global`, `graphify cluster-only .`, `graphify export wiki` y `sync_brain.ps1 -Action Write`).*
