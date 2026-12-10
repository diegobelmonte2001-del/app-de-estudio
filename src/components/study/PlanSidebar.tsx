"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import {
  ArrowLeft,
  Route,
  PieChart,
  Plus,
  FileText,
  Download,
  Pencil,
  X,
  Calendar,
  Target,
  BookMarked,
  Zap,
  Compass,
  ExternalLink,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import type { CuratedResource, SourcePriority } from "@/lib/study/schema";

export type PlanViewMode = "path" | "progress";

export interface PlanSourceItem {
  id?: string;
  name: string;
  pages?: number;
  type?: string;
  priority?: SourcePriority;
  chaptersToRead?: string[];
  whyRead?: string;
  url?: string;
}

export interface PlanSidebarProps {
  subject: string;
  title: string;
  readinessPercent: number;
  examDate: string;
  targetGrade: number;
  activeView: PlanViewMode;
  sprintMode8020: boolean;
  sources: PlanSourceItem[];
  curatedResources: CuratedResource[];
  onChangeView: (view: PlanViewMode) => void;
  onToggleSprintMode8020: () => void;
  onOpenResourceHunt: () => void;
  onExportJson: () => void;
  onUpdateMeta: (updates: {
    title: string;
    examDate: string;
    targetGrade: number;
  }) => void;
}

function getReadinessStatusLabel(readiness: number): string {
  if (readiness <= 0) return "Empieza tu primera lección";
  if (readiness < 30) return "Calentando motores";
  if (readiness < 60) return "Construyendo base sólida";
  if (readiness < 85) return "Buen ritmo hacia el examen";
  return "Preparado para brillar";
}

export function PlanSidebar({
  subject,
  title,
  readinessPercent,
  examDate,
  targetGrade,
  activeView,
  sprintMode8020,
  sources,
  curatedResources,
  onChangeView,
  onToggleSprintMode8020,
  onOpenResourceHunt,
  onExportJson,
  onUpdateMeta,
}: PlanSidebarProps) {
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [resourceFilter, setResourceFilter] = useState<string>("all");
  const [editOpen, setEditOpen] = useState(false);

  const [draftTitle, setDraftTitle] = useState(title);
  const [draftExamDate, setDraftExamDate] = useState(examDate);
  const [draftTargetGrade, setDraftTargetGrade] = useState(String(targetGrade));

  const openEditModal = () => {
    setDraftTitle(title);
    setDraftExamDate(examDate);
    setDraftTargetGrade(String(targetGrade));
    setEditOpen(true);
  };

  const handleSaveMeta = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = draftTitle.trim();
    const parsedGrade = Number(draftTargetGrade);
    if (!trimmedTitle) {
      toast.error("El título del plan no puede estar vacío");
      return;
    }
    if (Number.isNaN(parsedGrade) || parsedGrade < 1 || parsedGrade > 10) {
      toast.error("La nota objetivo debe estar entre 1 y 10");
      return;
    }

    onUpdateMeta({
      title: trimmedTitle,
      examDate: draftExamDate,
      targetGrade: Math.round(parsedGrade * 10) / 10,
    });
    toast.success("Plan actualizado");
    setEditOpen(false);
  };

  const roundedReadiness = Math.round(Math.max(0, Math.min(100, readinessPercent)));

  return (
    <>
      <aside className="apple-card flex flex-col p-6 lg:sticky lg:top-6">
        {/* Back link */}
        <Link
          href="/"
          className="mb-4 inline-flex w-fit items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-[#141416]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Mis planes
        </Link>

        {/* Subject + Title */}
        <span className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
          {subject}
        </span>
        <h1 className="mt-1 text-[22px] leading-[1.2] font-bold tracking-[-0.025em] text-[#141416]">
          {title}
        </h1>

        {/* Readiness readout */}
        <div className="mt-5 rounded-2xl bg-[#F5F5F7] p-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-3xl font-bold tracking-[-0.03em] text-[#141416] tabular-nums">
              {roundedReadiness}%
            </span>
            <span className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
              de preparación
            </span>
          </div>
          <p className="mt-1 text-xs font-medium text-zinc-500">
            {getReadinessStatusLabel(roundedReadiness)}
          </p>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.06]">
            <motion.div
              className="h-full rounded-full bg-[#2B4EFF]"
              initial={false}
              animate={{ width: `${roundedReadiness}%` }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </div>

        {/* Modo 80/20 Sprint Toggle */}
        <button
          type="button"
          onClick={onToggleSprintMode8020}
          aria-pressed={sprintMode8020}
          className={[
            "mt-3 flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-all",
            sprintMode8020
              ? "border-amber-400/50 bg-amber-50/90 text-amber-950 shadow-2xs"
              : "border-black/[0.05] bg-[#F5F5F7] text-zinc-700 hover:bg-zinc-200/60",
          ].join(" ")}
        >
          <div className="flex items-center gap-2.5">
            <span
              className={[
                "flex h-7 w-7 items-center justify-center rounded-xl transition-colors",
                sprintMode8020
                  ? "bg-amber-500 text-white"
                  : "bg-white text-zinc-600 shadow-2xs",
              ].join(" ")}
            >
              <Zap className="h-3.5 w-3.5" />
            </span>
            <div>
              <span className="block text-xs font-bold leading-tight">
                Modo 80/20 (Sprint)
              </span>
              <span className="block text-[10px] text-zinc-500">
                Solo el 20 % esencial
              </span>
            </div>
          </div>
          <span
            className={[
              "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
              sprintMode8020
                ? "bg-amber-500 text-white"
                : "bg-black/[0.06] text-zinc-500",
            ].join(" ")}
          >
            {sprintMode8020 ? "ON" : "OFF"}
          </span>
        </button>

        {/* 2 Big View-Switcher Tiles */}
        <div className="mt-5 grid grid-cols-2 gap-2.5" role="tablist" aria-label="Vista del plan">
          <button
            type="button"
            role="tab"
            aria-selected={activeView === "path"}
            onClick={() => onChangeView("path")}
            className={[
              "flex cursor-pointer flex-col items-start gap-2.5 rounded-[20px] p-3.5 text-left transition-all",
              activeView === "path"
                ? "bg-[#141416] text-white shadow-sm"
                : "bg-[#F5F5F7] text-zinc-700 hover:bg-zinc-200/70",
            ].join(" ")}
          >
            <span
              className={[
                "flex h-8 w-8 items-center justify-center rounded-xl",
                activeView === "path"
                  ? "bg-white/15 text-white"
                  : "bg-white text-zinc-700 shadow-2xs",
              ].join(" ")}
            >
              <Route className="h-4 w-4" />
            </span>
            <span className="text-[13px] leading-tight font-semibold">
              Ruta de estudio
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeView === "progress"}
            onClick={() => onChangeView("progress")}
            className={[
              "flex cursor-pointer flex-col items-start gap-2.5 rounded-[20px] p-3.5 text-left transition-all",
              activeView === "progress"
                ? "bg-[#141416] text-white shadow-sm"
                : "bg-[#F5F5F7] text-zinc-700 hover:bg-zinc-200/70",
            ].join(" ")}
          >
            <span
              className={[
                "flex h-8 w-8 items-center justify-center rounded-xl",
                activeView === "progress"
                  ? "bg-white/15 text-white"
                  : "bg-white text-zinc-700 shadow-2xs",
              ].join(" ")}
            >
              <PieChart className="h-4 w-4" />
            </span>
            <span className="text-[13px] leading-tight font-semibold">
              Progreso
            </span>
          </button>
        </div>

        {/* 5 Circular Quick Actions */}
        <div className="mt-6 border-t border-black/[0.05] pt-5">
          <div className="grid grid-cols-5 gap-1.5">
            <Link
              href="/nuevo"
              className="group flex flex-col items-center gap-1.5 text-center"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-black/[0.05] bg-[#F5F5F7] text-[#141416] transition-all group-hover:scale-105 group-hover:bg-[#141416] group-hover:text-white">
                <Plus className="h-4 w-4" />
              </span>
              <span className="text-[10px] font-medium text-zinc-600">Añadir</span>
            </Link>

            <button
              type="button"
              onClick={() => setSourcesOpen(true)}
              className="group flex cursor-pointer flex-col items-center gap-1.5 text-center"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-black/[0.05] bg-[#F5F5F7] text-[#141416] transition-all group-hover:scale-105 group-hover:bg-[#141416] group-hover:text-white">
                <FileText className="h-4 w-4" />
              </span>
              <span className="text-[10px] font-medium text-zinc-600">Fuentes</span>
            </button>

            <button
              type="button"
              onClick={() => setResourcesOpen(true)}
              className="group relative flex cursor-pointer flex-col items-center gap-1.5 text-center"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-black/[0.05] bg-[#F5F5F7] text-[#141416] transition-all group-hover:scale-105 group-hover:bg-[#2B4EFF] group-hover:text-white">
                <Compass className="h-4 w-4" />
              </span>
              {curatedResources.length > 0 && (
                <span className="absolute -top-0.5 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2B4EFF] px-1 text-[9px] font-bold text-white">
                  {curatedResources.length}
                </span>
              )}
              <span className="text-[10px] font-medium text-zinc-600">Recursos</span>
            </button>

            <button
              type="button"
              onClick={onExportJson}
              className="group flex cursor-pointer flex-col items-center gap-1.5 text-center"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-black/[0.05] bg-[#F5F5F7] text-[#141416] transition-all group-hover:scale-105 group-hover:bg-[#141416] group-hover:text-white">
                <Download className="h-4 w-4" />
              </span>
              <span className="text-[10px] font-medium text-zinc-600">Exportar</span>
            </button>

            <button
              type="button"
              onClick={openEditModal}
              className="group flex cursor-pointer flex-col items-center gap-1.5 text-center"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-black/[0.05] bg-[#F5F5F7] text-[#141416] transition-all group-hover:scale-105 group-hover:bg-[#141416] group-hover:text-white">
                <Pencil className="h-4 w-4" />
              </span>
              <span className="text-[10px] font-medium text-zinc-600">Editar</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Sources Modal */}
      <AnimatePresence>
        {sourcesOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-xs"
            onClick={() => setSourcesOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="apple-card w-full max-w-md p-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2B4EFF]/10 text-[#2B4EFF]">
                    <BookMarked className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-[#141416]">
                      Fuentes del plan
                    </h3>
                    <p className="text-xs text-zinc-500">
                      {sources.length}{" "}
                      {sources.length === 1 ? "documento vinculado" : "documentos vinculados"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSourcesOpen(false)}
                  aria-label="Cerrar fuentes"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#F5F5F7] text-zinc-600 hover:bg-zinc-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 flex max-h-80 flex-col gap-2.5 overflow-y-auto">
                {sources.length === 0 ? (
                  <p className="rounded-2xl bg-[#F5F5F7] px-4 py-6 text-center text-xs text-zinc-500">
                    Este plan no tiene documentos fuente adjuntos todavía.
                  </p>
                ) : (
                  sources.map((src, idx) => {
                    const priorityBadge =
                      src.priority === "essential"
                        ? { label: "Esencial 80/20", cls: "bg-emerald-500/15 text-emerald-800" }
                        : src.priority === "recommended"
                          ? { label: "Recomendado", cls: "bg-[#2B4EFF]/10 text-[#2B4EFF]" }
                          : src.priority === "skip"
                            ? { label: "Omitir", cls: "bg-zinc-200 text-zinc-600" }
                            : null;
                    return (
                      <div
                        key={src.id ?? `${src.name}-${idx}`}
                        className="rounded-2xl bg-[#F5F5F7] px-4 py-3"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <FileText className="h-4 w-4 shrink-0 text-[#2B4EFF]" />
                            <span className="truncate text-sm font-semibold text-[#141416]">
                              {src.name}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            {priorityBadge && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${priorityBadge.cls}`}
                              >
                                {priorityBadge.label}
                              </span>
                            )}
                            {src.pages ? (
                              <span className="text-xs font-medium text-zinc-500 tabular-nums">
                                {src.pages} págs.
                              </span>
                            ) : null}
                          </div>
                        </div>

                        {src.whyRead && (
                          <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                            {src.whyRead}
                          </p>
                        )}

                        {src.chaptersToRead && src.chaptersToRead.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {src.chaptersToRead.map((ch, cIdx) => (
                              <span
                                key={cIdx}
                                className="rounded-lg bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-700 shadow-2xs"
                              >
                                {ch}
                              </span>
                            ))}
                          </div>
                        )}

                        {src.url && (
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#2B4EFF] hover:underline"
                          >
                            Abrir fuente <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Curated Open-Source Resources Modal */}
      <AnimatePresence>
        {resourcesOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-xs"
            onClick={() => setResourcesOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="apple-card w-full max-w-lg p-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2B4EFF]/10 text-[#2B4EFF]">
                    <Compass className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-[#141416]">
                      Recursos Open-Source Curados
                    </h3>
                    <p className="text-xs text-zinc-500">
                      Repos, modelos 3D, papers y herramientas verificadas
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setResourcesOpen(false)}
                  aria-label="Cerrar recursos"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#F5F5F7] text-zinc-600 hover:bg-zinc-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {curatedResources.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {["all", "repo", "3d_model", "paper", "video", "tool", "dataset", "guide"].map(
                    (kind) => {
                      const count =
                        kind === "all"
                          ? curatedResources.length
                          : curatedResources.filter((r) => r.type === kind).length;
                      if (kind !== "all" && count === 0) return null;
                      return (
                        <button
                          key={kind}
                          type="button"
                          onClick={() => setResourceFilter(kind)}
                          className={[
                            "cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors",
                            resourceFilter === kind
                              ? "bg-[#141416] text-white"
                              : "bg-[#F5F5F7] text-zinc-600 hover:bg-zinc-200",
                          ].join(" ")}
                        >
                          {kind === "all" ? `Todos (${count})` : `${kind} (${count})`}
                        </button>
                      );
                    },
                  )}
                </div>
              )}

              <div className="mt-4 flex max-h-80 flex-col gap-2.5 overflow-y-auto">
                {curatedResources.length === 0 ? (
                  <div className="rounded-2xl bg-[#F5F5F7] px-5 py-6 text-center">
                    <p className="text-xs leading-relaxed text-zinc-600">
                      Este plan aún no tiene recursos open-source externos curados.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setResourcesOpen(false);
                        onOpenResourceHunt();
                      }}
                      className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#2B4EFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1f3fe6]"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Pedir caza de recursos a Antigravity
                    </button>
                  </div>
                ) : (
                  curatedResources
                    .filter(
                      (r) => resourceFilter === "all" || r.type === resourceFilter,
                    )
                    .map((res) => (
                      <div
                        key={res.id}
                        className="rounded-2xl bg-[#F5F5F7] px-4 py-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold tracking-wider text-zinc-600 uppercase shadow-2xs">
                                {res.type}
                              </span>
                              {res.verified && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Verificado
                                </span>
                              )}
                            </div>
                            <h4 className="mt-1.5 text-sm font-semibold text-[#141416]">
                              {res.title}
                            </h4>
                            <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                              {res.whyItMatters}
                            </p>
                          </div>
                          <a
                            href={res.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-[#2B4EFF] shadow-2xs hover:bg-[#2B4EFF] hover:text-white"
                          >
                            Abrir
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Metadata Modal */}
      <AnimatePresence>
        {editOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-xs"
            onClick={() => setEditOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="apple-card w-full max-w-md p-6"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#141416]">
                  Editar detalles del plan
                </h3>
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  aria-label="Cerrar edición"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#F5F5F7] text-zinc-600 hover:bg-zinc-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveMeta} className="mt-4 flex flex-col gap-4">
                <div>
                  <label
                    htmlFor="edit-plan-title"
                    className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase"
                  >
                    Título del plan
                  </label>
                  <input
                    id="edit-plan-title"
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-black/[0.08] bg-[#F5F5F7] px-4 py-2.5 text-sm font-medium text-[#141416] outline-none focus:border-[#2B4EFF] focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="edit-plan-date"
                      className="flex items-center gap-1 text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase"
                    >
                      <Calendar className="h-3 w-3" />
                      Fecha examen
                    </label>
                    <input
                      id="edit-plan-date"
                      type="date"
                      value={draftExamDate}
                      onChange={(e) => setDraftExamDate(e.target.value)}
                      className="mt-1.5 w-full rounded-2xl border border-black/[0.08] bg-[#F5F5F7] px-3.5 py-2.5 text-sm font-medium text-[#141416] outline-none focus:border-[#2B4EFF] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-plan-grade"
                      className="flex items-center gap-1 text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase"
                    >
                      <Target className="h-3 w-3" />
                      Nota objetivo
                    </label>
                    <input
                      id="edit-plan-grade"
                      type="number"
                      min="1"
                      max="10"
                      step="0.5"
                      value={draftTargetGrade}
                      onChange={(e) => setDraftTargetGrade(e.target.value)}
                      className="mt-1.5 w-full rounded-2xl border border-black/[0.08] bg-[#F5F5F7] px-3.5 py-2.5 text-sm font-medium text-[#141416] tabular-nums outline-none focus:border-[#2B4EFF] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditOpen(false)}
                    className="cursor-pointer rounded-full px-4 py-2 text-xs font-semibold text-zinc-600 hover:bg-[#F5F5F7]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="cursor-pointer rounded-full bg-[#141416] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-zinc-800"
                  >
                    Guardar cambios
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
