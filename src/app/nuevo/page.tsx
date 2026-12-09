"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Sparkles,
  Upload,
  Copy,
  Check,
  FileJson,
  Calendar,
  Target,
  BookOpen,
  Layers,
  AlertCircle,
  Loader2,
  BookmarkPlus,
} from "lucide-react";
import { StudyPlanSchema } from "@/lib/study/schema";
import { buildCreatePlanPrompt } from "@/lib/study/prompt-builder";

type OnboardingTab = "antigravity" | "import";

const GRADE_PRESETS = [6, 7, 8, 9, 10];

export default function NewPlanPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<OnboardingTab>("antigravity");

  // 4 Challenge Inputs
  const [subject, setSubject] = useState("");
  const [title, setTitle] = useState("");
  const [totalPages, setTotalPages] = useState("120");
  const [examDate, setExamDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 21);
    return d.toISOString().slice(0, 10);
  });
  const [targetGrade, setTargetGrade] = useState(9);
  const [sourceNotes, setSourceNotes] = useState("");

  // Prompt & Draft states
  const [copied, setCopied] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);

  // JSON Import states
  const [jsonText, setJsonText] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const generatedPrompt = useMemo(
    () =>
      buildCreatePlanPrompt({
        title: title.trim() || subject.trim() || undefined,
        subject: subject.trim() || undefined,
        examDate: examDate || null,
        targetGrade,
        sourceNotes: [
          totalPages ? `Extensión aproximada del temario: ${totalPages} páginas.` : "",
          sourceNotes.trim(),
        ]
          .filter(Boolean)
          .join("\n"),
      }),
    [title, subject, examDate, targetGrade, totalPages, sourceNotes]
  );

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopied(true);
      toast.success("Prompt copiado — pégalo en Antigravity");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("No se pudo copiar al portapapeles");
    }
  };

  const handleSaveDraft = async () => {
    const cleanSubject = subject.trim();
    const cleanTitle = title.trim() || cleanSubject;
    if (cleanSubject.length < 2 || cleanTitle.length < 2) {
      toast.error("Indica al menos la materia para guardar el borrador");
      return;
    }

    setSavingDraft(true);
    try {
      const response = await fetch("/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: cleanTitle,
          subject: cleanSubject,
          totalPages: Math.max(0, Number.parseInt(totalPages, 10) || 0),
          targetGrade,
          examDate: examDate || null,
        }),
      });
      const data = (await response.json()) as {
        plan?: { slug: string };
        error?: string;
      };
      if (!response.ok || !data.plan) {
        toast.error(data.error ?? "No se pudo guardar el borrador");
        return;
      }
      toast.success("Borrador guardado en tu biblioteca");
      router.push(`/plan/${data.plan.slug}`);
    } catch {
      toast.error("Error de red al guardar el borrador");
    } finally {
      setSavingDraft(false);
    }
  };

  const readJsonFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setJsonText(reader.result);
        setImportError(null);
      }
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      readJsonFile(file);
    }
  };

  const handleImportJson = async () => {
    setImportError(null);
    const trimmed = jsonText.trim();
    if (!trimmed) {
      setImportError("Arrastra un archivo .json o pega su contenido primero.");
      return;
    }

    let rawParsed: unknown;
    try {
      rawParsed = JSON.parse(trimmed);
    } catch {
      setImportError("El contenido no es un JSON válido. Revisa la sintaxis.");
      return;
    }

    const validated = StudyPlanSchema.safeParse(rawParsed);
    if (!validated.success) {
      const firstIssue = validated.error.issues[0];
      const pathStr = firstIssue?.path?.join(".") || "raíz";
      setImportError(
        `Error de esquema en "${pathStr}": ${firstIssue?.message ?? "Formato inválido"}`
      );
      return;
    }

    setImporting(true);
    try {
      const response = await fetch("/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated.data),
      });
      const data = (await response.json()) as {
        plan?: { slug: string };
        error?: string;
      };
      if (!response.ok || !data.plan) {
        setImportError(data.error ?? "No se pudo importar el plan");
        return;
      }
      toast.success("Plan importado y listo para estudiar");
      router.push(`/plan/${data.plan.slug}`);
    } catch {
      setImportError("Error de red al importar el paquete JSON.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F7] pb-16">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-black/[0.05] bg-[#F5F5F7]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4 sm:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-[#141416] shadow-2xs ring-1 ring-black/[0.05] transition-colors hover:bg-zinc-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Mis planes
          </Link>

          <span className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
            Nuevo plan de estudio
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 pt-8 sm:px-8">
        {/* Hero */}
        <div className="mb-8 text-center">
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#2B4EFF] uppercase">
            Configuración rápida
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-[-0.03em] text-[#141416] sm:text-4xl">
            Diseña tu reto de examen
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm text-zinc-500">
            Responde estas 4 preguntas para generar el prompt exacto para Antigravity o importa directamente un paquete JSON listo para estudiar.
          </p>
        </div>

        {/* 4 Challenge Inputs */}
        <section className="apple-card p-6 sm:p-7">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {/* 1. ¿Qué materia? */}
            <div>
              <label
                htmlFor="nuevo-subject"
                className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#2B4EFF]" />
                1. ¿Qué materia?
              </label>
              <input
                id="nuevo-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Ej. Contabilidad, Cardiología, Derecho Civil..."
                className="mt-2 w-full rounded-2xl border border-black/[0.08] bg-[#F5F5F7] px-4 py-3 text-sm font-medium text-[#141416] outline-none placeholder:text-zinc-400 focus:border-[#2B4EFF] focus:bg-white"
              />
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Título del examen (opcional, ej. Parcial 1 PGC)"
                aria-label="Título del examen"
                className="mt-2 w-full rounded-2xl border border-black/[0.06] bg-[#F5F5F7]/70 px-4 py-2.5 text-xs font-medium text-[#141416] outline-none placeholder:text-zinc-400 focus:border-[#2B4EFF] focus:bg-white"
              />
            </div>

            {/* 2. ¿Cuánto estudiar? */}
            <div>
              <label
                htmlFor="nuevo-pages"
                className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase"
              >
                <Layers className="h-3.5 w-3.5 text-[#2B4EFF]" />
                2. ¿Cuánto estudiar?
              </label>
              <div className="relative mt-2">
                <input
                  id="nuevo-pages"
                  type="number"
                  min="1"
                  max="5000"
                  value={totalPages}
                  onChange={(e) => setTotalPages(e.target.value)}
                  className="w-full rounded-2xl border border-black/[0.08] bg-[#F5F5F7] px-4 py-3 pr-20 text-sm font-semibold text-[#141416] tabular-nums outline-none focus:border-[#2B4EFF] focus:bg-white"
                />
                <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-xs font-semibold text-zinc-400">
                  páginas
                </span>
              </div>
              <input
                type="text"
                value={sourceNotes}
                onChange={(e) => setSourceNotes(e.target.value)}
                placeholder="Temas o archivos PDF que quieres incluir (opcional)"
                aria-label="Notas o fuentes"
                className="mt-2 w-full rounded-2xl border border-black/[0.06] bg-[#F5F5F7]/70 px-4 py-2.5 text-xs font-medium text-[#141416] outline-none placeholder:text-zinc-400 focus:border-[#2B4EFF] focus:bg-white"
              />
            </div>

            {/* 3. ¿Cuándo es el examen? */}
            <div>
              <label
                htmlFor="nuevo-date"
                className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase"
              >
                <Calendar className="h-3.5 w-3.5 text-[#2B4EFF]" />
                3. ¿Cuándo es el examen?
              </label>
              <input
                id="nuevo-date"
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-black/[0.08] bg-[#F5F5F7] px-4 py-3 text-sm font-semibold text-[#141416] outline-none focus:border-[#2B4EFF] focus:bg-white"
              />
            </div>

            {/* 4. ¿Qué nota quieres? */}
            <div>
              <span className="flex items-center justify-between text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
                <span className="flex items-center gap-1.5">
                  <Target className="h-3.5 w-3.5 text-[#2B4EFF]" />
                  4. ¿Qué nota quieres?
                </span>
                <span className="text-[#141416] tabular-nums">
                  {targetGrade.toFixed(1)} / 10
                </span>
              </span>

              <div className="mt-2 flex items-center gap-2">
                {GRADE_PRESETS.map((grade) => (
                  <button
                    key={grade}
                    type="button"
                    onClick={() => setTargetGrade(grade)}
                    className={[
                      "flex-1 cursor-pointer rounded-2xl py-3 text-sm font-bold tabular-nums transition-all",
                      targetGrade === grade
                        ? "bg-[#2B4EFF] text-white shadow-sm shadow-[#2B4EFF]/30"
                        : "bg-[#F5F5F7] text-zinc-700 hover:bg-zinc-200/80",
                    ].join(" ")}
                  >
                    {grade}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Segmented Mode Tabs */}
        <div className="mt-7 flex justify-center">
          <div
            role="tablist"
            aria-label="Modo de creación del plan"
            className="inline-flex rounded-full border border-black/[0.06] bg-white p-1.5 shadow-2xs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "antigravity"}
              onClick={() => setActiveTab("antigravity")}
              className={[
                "inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition-all sm:text-sm",
                activeTab === "antigravity"
                  ? "bg-[#141416] text-white shadow-xs"
                  : "text-zinc-600 hover:text-[#141416]",
              ].join(" ")}
            >
              <Sparkles className="h-4 w-4" />
              Generar con Antigravity
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "import"}
              onClick={() => setActiveTab("import")}
              className={[
                "inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition-all sm:text-sm",
                activeTab === "import"
                  ? "bg-[#141416] text-white shadow-xs"
                  : "text-zinc-600 hover:text-[#141416]",
              ].join(" ")}
            >
              <FileJson className="h-4 w-4" />
              Importar paquete .json
            </button>
          </div>
        </div>

        {/* Tab Content */}
        <section className="apple-card mt-5 p-6 sm:p-7">
          {activeTab === "antigravity" ? (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.08em] text-[#2B4EFF] uppercase">
                    Prompt estructurado en vivo
                  </p>
                  <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#141416]">
                    Copia y pega este prompt en Antigravity
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#2B4EFF] px-5 py-2.5 text-xs font-semibold text-white shadow-sm shadow-[#2B4EFF]/25 transition-colors hover:bg-[#2140E6]"
                >
                  {copied ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  {copied ? "Prompt copiado" : "Copiar prompt"}
                </button>
              </div>

              <pre className="mt-4 max-h-72 overflow-auto rounded-2xl border border-black/[0.06] bg-[#F5F5F7] p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-zinc-700">
                {generatedPrompt}
              </pre>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.05] pt-5">
                <p className="text-xs text-zinc-500">
                  ¿Prefieres reservar el hueco en tu biblioteca ahora y rellenarlo luego?
                </p>
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  disabled={savingDraft}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#141416] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 disabled:opacity-60"
                >
                  {savingDraft ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <BookmarkPlus className="h-4 w-4" />
                  )}
                  {savingDraft ? "Guardando borrador..." : "Guardar borrador"}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={[
                  "flex flex-col items-center justify-center rounded-3xl border-2 border-dashed px-6 py-8 text-center transition-colors",
                  isDragging
                    ? "border-[#2B4EFF] bg-[#2B4EFF]/[0.05]"
                    : "border-black/12 bg-[#F5F5F7]",
                ].join(" ")}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#2B4EFF] shadow-2xs">
                  <Upload className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-semibold text-[#141416]">
                  Arrastra aquí tu archivo <code className="font-mono">.json</code>
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Validación instantánea con StudyPlanSchema antes de guardar
                </p>
                <label className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#141416] shadow-2xs ring-1 ring-black/[0.06] hover:bg-zinc-50">
                  Seleccionar archivo
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) readJsonFile(file);
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Paste JSON textarea */}
              <div>
                <label
                  htmlFor="json-paste-input"
                  className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase"
                >
                  O pega el contenido JSON directamente
                </label>
                <textarea
                  id="json-paste-input"
                  rows={8}
                  value={jsonText}
                  onChange={(e) => {
                    setJsonText(e.target.value);
                    setImportError(null);
                  }}
                  placeholder='{ "id": "plan-...", "slug": "...", "title": "...", "subject": "...", "topics": [...] }'
                  className="mt-2 w-full rounded-2xl border border-black/[0.08] bg-[#F5F5F7] p-4 font-mono text-xs text-[#141416] outline-none placeholder:text-zinc-400 focus:border-[#2B4EFF] focus:bg-white"
                />
              </div>

              {importError && (
                <div className="flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{importError}</span>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleImportJson}
                  disabled={importing}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#2B4EFF] px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-[#2B4EFF]/25 transition-colors hover:bg-[#2140E6] disabled:opacity-60"
                >
                  {importing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileJson className="h-4 w-4" />
                  )}
                  {importing ? "Validando e importando..." : "Importar plan de estudio"}
                </button>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
