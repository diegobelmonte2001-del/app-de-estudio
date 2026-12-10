"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import {
  X,
  Sparkles,
  Copy,
  Check,
  Upload,
  FileJson,
  AlertCircle,
  Loader2,
} from "lucide-react";

export interface BridgeTopicOption {
  id: string;
  order: number;
  title: string;
}

export interface BridgeGapOption {
  id: string;
  topicTitle: string;
  concept: string;
}

export interface AntigravityBridgeModalProps {
  open: boolean;
  planSlug?: string;
  planTitle: string;
  subject: string;
  topics: BridgeTopicOption[];
  pendingGaps: BridgeGapOption[];
  onClose: () => void;
}

type BridgeTab = "prompts" | "import";

export function AntigravityBridgeModal({
  open,
  planSlug,
  planTitle,
  subject,
  topics,
  pendingGaps,
  onClose,
}: AntigravityBridgeModalProps) {
  const router = useRouter();
  const [tab, setTab] = useState<BridgeTab>("prompts");
  const [selectedTopicId, setSelectedTopicId] = useState(topics[0]?.id ?? "");
  const [doubtText, setDoubtText] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [jsonInput, setJsonInput] = useState("");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const selectedTopic =
    topics.find((t) => t.id === selectedTopicId) ?? topics[0];

  const copyPrompt = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success("Prompt copiado para Antigravity");
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      toast.error("No se pudo copiar al portapapeles");
    }
  };

  const gapsPrompt = [
    `Actúa como tutor experto en ${subject} para mi plan "${planTitle}".`,
    pendingGaps.length > 0
      ? `Tengo estas ${pendingGaps.length} lagunas de conocimiento pendientes:\n${pendingGaps
          .map((g, idx) => `${idx + 1}. [${g.topicTitle}] ${g.concept}`)
          .join("\n")}`
      : `Aún no tengo lagunas registradas, pero quiero reforzar los conceptos más exigentes del temario.`,
    ``,
    `Prepárame una mini-sesión de refuerzo con:`,
    `- Explicación ultra clara y visual de cada punto.`,
    `- Errores frecuentes de examen y cómo evitarlos.`,
    `- 5 flashcards y 3 preguntas tipo test con justificación.`,
  ].join("\n");

  const topicDoubtPrompt = [
    `Estoy estudiando "${planTitle}" (${subject}), concretamente el Tema ${selectedTopic?.order ?? 1}: "${selectedTopic?.title ?? "General"}".`,
    doubtText.trim()
      ? `Mi duda concreta es: ${doubtText.trim()}`
      : `Explícame este tema desde cero con ejemplos prácticos, esquema mental y los 3 puntos que siempre caen en examen.`,
  ].join("\n\n");

  const newPlanPrompt = [
    `Genera un paquete JSON válido para importar en "Astra Local — App de Estudio" sobre la materia: [INDICA TU MATERIA].`,
    `Estructura requerida: slug, subject, title, examDate (YYYY-MM-DD), targetGrade (1-10), sources[], topics[] (con steps de tipo smart_text, flashcards, quiz e interactive_lab), mockExams[] y curatedResources[].`,
    `Marca con priority: "core_20" el 20% más rentable de cada tema y valida con npm run validate:plans.`,
  ].join("\n");

  const interactiveLabPrompt = [
    `Quiero añadir un Laboratorio Interactivo (interactive_lab) a mi plan "${planTitle}" (${subject}) para el Tema ${selectedTopic?.order ?? 1}: "${selectedTopic?.title ?? "General"}".`,
    doubtText.trim()
      ? `Idea / concepto a visualizar: ${doubtText.trim()}`
      : `Diseña un simulador o diagrama interactivo paso a paso en HTML autocontenido (public/labs/${planSlug ?? "<slug>"}/${selectedTopic?.id ?? "tema"}-lab.html) donde pueda manipular parámetros en vivo.`,
    `Enlázalo en study-plans/${planSlug ?? "<slug>"}.json y valida con npm run validate:plans.`,
  ].join("\n\n");

  const resourceHuntPrompt = [
    `Usa subagentes de investigación para hacer un Filtro Bibliográfico 80/20 (sources[] con priority y chaptersToRead) y una Caza de Recursos Open-Source Verificados (curatedResources[]: repos GitHub, modelos 3D, papers, vídeos o datasets) para "${planTitle}" (${subject}).`,
    `Verifica cada URL antes de añadirla a study-plans/${planSlug ?? "<slug>"}.json y ejecuta npm run validate:plans.`,
  ].join("\n\n");

  const handleImportJson = async () => {
    setImportError(null);
    const trimmed = jsonInput.trim();
    if (!trimmed) {
      setImportError("Pega un paquete JSON antes de importar.");
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      setImportError("El texto no es un JSON válido. Revisa comas y llaves.");
      return;
    }

    setImporting(true);
    try {
      const res = await fetch("/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const data = (await res.json()) as {
        slug?: string;
        plan?: { slug?: string };
        error?: string;
      };

      if (!res.ok) {
        setImportError(data.error ?? "El paquete JSON no cumple el esquema.");
        return;
      }

      const targetSlug = data.slug ?? data.plan?.slug;
      toast.success("Plan importado correctamente");
      onClose();
      if (targetSlug) {
        router.push(`/plan/${targetSlug}`);
        router.refresh();
      }
    } catch {
      setImportError("Error de red al guardar el plan.");
    } finally {
      setImporting(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setJsonInput(reader.result);
        setImportError(null);
      }
    };
    reader.readAsText(file);
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="apple-card flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-black/[0.06] px-6 py-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#2B4EFF]/10 text-[#2B4EFF]">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-base font-bold tracking-[-0.02em] text-[#141416]">
                    Puente con Antigravity
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Copia prompts contextuales o importa paquetes JSON en 1 clic
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar modal Antigravity"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#F5F5F7] text-zinc-600 hover:bg-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 border-b border-black/[0.05] bg-[#F5F5F7]/70 px-6 py-2.5">
              <button
                type="button"
                onClick={() => setTab("prompts")}
                className={[
                  "cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
                  tab === "prompts"
                    ? "bg-[#141416] text-white"
                    : "text-zinc-600 hover:bg-white",
                ].join(" ")}
              >
                Prompts listos
              </button>
              <button
                type="button"
                onClick={() => setTab("import")}
                className={[
                  "cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
                  tab === "import"
                    ? "bg-[#141416] text-white"
                    : "text-zinc-600 hover:bg-white",
                ].join(" ")}
              >
                Importar JSON rápido
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6">
              {tab === "prompts" ? (
                <div className="flex flex-col gap-4">
                  {/* Card 1: Knowledge Gaps Reinforcement */}
                  <div className="rounded-3xl border border-black/[0.06] bg-[#F5F5F7] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-semibold tracking-[0.08em] text-[#2B4EFF] uppercase">
                          Refuerzo inteligente
                        </p>
                        <h3 className="mt-0.5 text-sm font-bold text-[#141416]">
                          Reforzar lagunas ({pendingGaps.length})
                        </h3>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          Incluye tus conceptos fallados para generar explicaciones y práctica.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyPrompt("gaps", gapsPrompt)}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#2B4EFF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2140E6]"
                      >
                        {copiedKey === "gaps" ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedKey === "gaps" ? "Copiado" : "Copiar"}
                      </button>
                    </div>
                  </div>

                  {/* Card 2: Topic Doubt */}
                  <div className="rounded-3xl border border-black/[0.06] bg-[#F5F5F7] p-4">
                    <p className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
                      Tutor por tema
                    </p>
                    <h3 className="mt-0.5 text-sm font-bold text-[#141416]">
                      Consultar duda a Antigravity
                    </h3>

                    <div className="mt-3 flex flex-col gap-2.5">
                      <select
                        value={selectedTopic?.id ?? ""}
                        onChange={(e) => setSelectedTopicId(e.target.value)}
                        aria-label="Seleccionar tema"
                        className="w-full rounded-2xl border border-black/[0.08] bg-white px-3.5 py-2 text-xs font-medium text-[#141416] outline-none focus:border-[#2B4EFF]"
                      >
                        {topics.map((t) => (
                          <option key={t.id} value={t.id}>
                            Tema {t.order}: {t.title}
                          </option>
                        ))}
                      </select>

                      <textarea
                        rows={2}
                        value={doubtText}
                        onChange={(e) => setDoubtText(e.target.value)}
                        placeholder="Escribe tu duda específica (opcional)..."
                        className="w-full resize-none rounded-2xl border border-black/[0.08] bg-white px-3.5 py-2.5 text-xs text-[#141416] outline-none placeholder:text-zinc-400 focus:border-[#2B4EFF]"
                      />

                      <button
                        type="button"
                        onClick={() => copyPrompt("doubt", topicDoubtPrompt)}
                        className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-full bg-[#141416] px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
                      >
                        {copiedKey === "doubt" ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedKey === "doubt" ? "Copiado" : "Copiar prompt de duda"}
                      </button>
                    </div>
                  </div>

                  {/* Card 3: New Plan Prompt */}
                  <div className="rounded-3xl border border-black/[0.06] bg-[#F5F5F7] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
                          Generación
                        </p>
                        <h3 className="mt-0.5 text-sm font-bold text-[#141416]">
                          Crear un nuevo plan de estudio
                        </h3>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          Plantilla con el esquema JSON compatible con Astra Local.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyPrompt("new", newPlanPrompt)}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3.5 py-2 text-xs font-semibold text-[#141416] hover:bg-zinc-100"
                      >
                        {copiedKey === "new" ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedKey === "new" ? "Copiado" : "Copiar"}
                      </button>
                    </div>
                  </div>

                  {/* Card 4: Interactive Lab + Open-Source Resource Hunt */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-3xl border border-black/[0.06] bg-[#F5F5F7] p-4">
                      <p className="text-[10px] font-semibold tracking-[0.08em] text-[#2B4EFF] uppercase">
                        Visualizador 2D/3D
                      </p>
                      <h3 className="mt-0.5 text-xs font-bold text-[#141416]">
                        Crear Lab Interactivo
                      </h3>
                      <p className="mt-1 text-[11px] text-zinc-500">
                        Genera un simulador HTML para el tema seleccionado.
                      </p>
                      <button
                        type="button"
                        onClick={() => copyPrompt("lab", interactiveLabPrompt)}
                        className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-[#141416] shadow-2xs hover:bg-zinc-100"
                      >
                        {copiedKey === "lab" ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copiedKey === "lab" ? "Copiado" : "Copiar prompt Lab"}
                      </button>
                    </div>

                    <div className="rounded-3xl border border-black/[0.06] bg-[#F5F5F7] p-4">
                      <p className="text-[10px] font-semibold tracking-[0.08em] text-emerald-700 uppercase">
                        Subagentes 80/20
                      </p>
                      <h3 className="mt-0.5 text-xs font-bold text-[#141416]">
                        Cazar Recursos Open-Source
                      </h3>
                      <p className="mt-1 text-[11px] text-zinc-500">
                        Filtra libros y busca repos, STLs y papers verificados.
                      </p>
                      <button
                        type="button"
                        onClick={() => copyPrompt("hunt", resourceHuntPrompt)}
                        className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-[#141416] shadow-2xs hover:bg-zinc-100"
                      >
                        {copiedKey === "hunt" ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copiedKey === "hunt" ? "Copiado" : "Copiar prompt Caza"}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-black/15 bg-[#F5F5F7] px-4 py-4 text-xs font-semibold text-zinc-600 transition-colors hover:border-[#2B4EFF] hover:text-[#2B4EFF]">
                    <Upload className="h-4 w-4" />
                    Subir archivo .json
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>

                  <textarea
                    rows={8}
                    value={jsonInput}
                    onChange={(e) => {
                      setJsonInput(e.target.value);
                      setImportError(null);
                    }}
                    placeholder='Pega aquí el paquete JSON del plan (ej. { "slug": "...", "subject": "...", "topics": [...] })'
                    className="w-full rounded-2xl border border-black/[0.08] bg-[#F5F5F7] p-3.5 font-mono text-xs text-[#141416] outline-none placeholder:text-zinc-400 focus:border-[#2B4EFF] focus:bg-white"
                  />

                  {importError && (
                    <div className="flex items-start gap-2 rounded-2xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{importError}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleImportJson}
                    disabled={importing}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#2B4EFF] px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#2140E6] disabled:opacity-60"
                  >
                    {importing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <FileJson className="h-4 w-4" />
                    )}
                    {importing ? "Validando e importando..." : "Importar plan"}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
