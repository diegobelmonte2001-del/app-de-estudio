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
} from "lucide-react";

export type PlanViewMode = "path" | "progress";

export interface PlanSourceItem {
  id?: string;
  name: string;
  pages?: number;
  type?: string;
}

export interface PlanSidebarProps {
  subject: string;
  title: string;
  readinessPercent: number;
  examDate: string;
  targetGrade: number;
  activeView: PlanViewMode;
  sources: PlanSourceItem[];
  onChangeView: (view: PlanViewMode) => void;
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
  sources,
  onChangeView,
  onExportJson,
  onUpdateMeta,
}: PlanSidebarProps) {
  const [sourcesOpen, setSourcesOpen] = useState(false);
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

        {/* 4 Circular Quick Actions */}
        <div className="mt-6 border-t border-black/[0.05] pt-5">
          <div className="grid grid-cols-4 gap-2">
            <Link
              href="/nuevo"
              className="group flex flex-col items-center gap-1.5 text-center"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-black/[0.05] bg-[#F5F5F7] text-[#141416] transition-all group-hover:scale-105 group-hover:bg-[#141416] group-hover:text-white">
                <Plus className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-medium text-zinc-600">Añadir</span>
            </Link>

            <button
              type="button"
              onClick={() => setSourcesOpen(true)}
              className="group flex cursor-pointer flex-col items-center gap-1.5 text-center"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-black/[0.05] bg-[#F5F5F7] text-[#141416] transition-all group-hover:scale-105 group-hover:bg-[#141416] group-hover:text-white">
                <FileText className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-medium text-zinc-600">Fuentes</span>
            </button>

            <button
              type="button"
              onClick={onExportJson}
              className="group flex cursor-pointer flex-col items-center gap-1.5 text-center"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-black/[0.05] bg-[#F5F5F7] text-[#141416] transition-all group-hover:scale-105 group-hover:bg-[#141416] group-hover:text-white">
                <Download className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-medium text-zinc-600">Exportar</span>
            </button>

            <button
              type="button"
              onClick={openEditModal}
              className="group flex cursor-pointer flex-col items-center gap-1.5 text-center"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-black/[0.05] bg-[#F5F5F7] text-[#141416] transition-all group-hover:scale-105 group-hover:bg-[#141416] group-hover:text-white">
                <Pencil className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-medium text-zinc-600">Editar</span>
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

              <div className="mt-4 flex max-h-72 flex-col gap-2 overflow-y-auto">
                {sources.length === 0 ? (
                  <p className="rounded-2xl bg-[#F5F5F7] px-4 py-6 text-center text-xs text-zinc-500">
                    Este plan no tiene documentos fuente adjuntos todavía.
                  </p>
                ) : (
                  sources.map((src, idx) => (
                    <div
                      key={src.id ?? `${src.name}-${idx}`}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-[#F5F5F7] px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <FileText className="h-4 w-4 shrink-0 text-[#2B4EFF]" />
                        <span className="truncate text-sm font-medium text-[#141416]">
                          {src.name}
                        </span>
                      </div>
                      {src.pages ? (
                        <span className="shrink-0 text-xs font-medium text-zinc-500 tabular-nums">
                          {src.pages} págs.
                        </span>
                      ) : null}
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
