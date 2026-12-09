"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  FileBadge2,
  Hammer,
  Loader2,
  Play,
  Shield,
  ShoppingBag,
  Sparkles,
  Wrench,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { MaintenanceModal } from "@/components/maintenance/MaintenanceModal";
import { useGarage } from "@/lib/store";
import { readFileAsAttached } from "@/lib/files";
import type { BreakdownAiDiagnosis } from "@/types/garage";

interface DiyGuideData {
  difficulty: string;
  estimatedMinutes: number;
  summary: string;
  safetyWarnings: string[];
  tools: string[];
  parts: Array<{
    name: string;
    spec: string;
    searchQuery: string;
    autodocUrl: string;
    amazonUrl: string;
  }>;
  steps: Array<{
    stepNumber: number;
    title: string;
    detail: string;
    tip: string;
  }>;
  youtubeQueries: Array<{
    label: string;
    query: string;
    url: string;
  }>;
}

function GuiaIaContent() {
  const searchParams = useSearchParams();
  const initialTaskFromUrl = searchParams.get("tarea") || "";
  const initialModeFromUrl =
    searchParams.get("mode") === "diagnostico" ? "diagnostico" : "diy";

  const { state, activeVehicle, upsertMaintenance } = useGarage();

  const [mode, setMode] = useState<"diy" | "diagnostico">(initialModeFromUrl);

  // Estado Guía DIY
  const [customTaskTitle, setCustomTaskTitle] = useState<string | null>(null);
  const taskTitle = customTaskTitle ?? initialTaskFromUrl;
  const setTaskTitle = (val: string) => setCustomTaskTitle(val);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guide, setGuide] = useState<DiyGuideData | null>(null);
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [saveModalOpen, setSaveModalOpen] = useState(false);

  // Estado Diagnóstico guiado de averías
  const [diagTitle, setDiagTitle] = useState("");
  const [diagSymptoms, setDiagSymptoms] = useState("");
  const [diagPhotoUrl, setDiagPhotoUrl] = useState<string | undefined>(
    undefined
  );
  const [diagPhotoName, setDiagPhotoName] = useState<string>("");
  const [diagLoading, setDiagLoading] = useState(false);
  const [diagError, setDiagError] = useState<string | null>(null);
  const [diagnosis, setDiagnosis] = useState<BreakdownAiDiagnosis | null>(null);
  const [diagChecked, setDiagChecked] = useState<Record<number, boolean>>({});

  const pendingTasks = useMemo(
    () =>
      activeVehicle
        ? state.maintenances.filter(
            (m) => m.vehicleId === activeVehicle.id && m.status === "pendiente"
          )
        : [],
    [activeVehicle, state.maintenances]
  );

  const completedCount = guide
    ? guide.steps.filter((s) => checkedSteps[s.stepNumber]).length
    : 0;
  const progressPct = guide
    ? Math.round((completedCount / Math.max(1, guide.steps.length)) * 100)
    : 0;

  const handleGenerateGuide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVehicle || !taskTitle.trim()) return;
    setError(null);
    setLoading(true);
    setCheckedSteps({});
    try {
      const res = await fetch("/api/ai/diy-guide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proActive: true,
          vehicle: {
            type: activeVehicle.type,
            brand: activeVehicle.brand,
            model: activeVehicle.model,
            version: activeVehicle.version,
            year: activeVehicle.year,
            fuelType: activeVehicle.fuelType,
            currentKm: activeVehicle.currentKm,
          },
          taskTitle: taskTitle.trim(),
          notes: notes.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.guide) {
        throw new Error(json.error || "No se pudo generar la guía DIY.");
      }
      setGuide(json.guide);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error conectando con Gemini."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRunDiagnosis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVehicle || !diagTitle.trim() || !diagSymptoms.trim()) return;
    setDiagError(null);
    setDiagLoading(true);
    setDiagChecked({});
    try {
      const res = await fetch("/api/ai/troubleshoot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proActive: true,
          vehicle: {
            type: activeVehicle.type,
            brand: activeVehicle.brand,
            model: activeVehicle.model,
            version: activeVehicle.engine || activeVehicle.version,
            year: activeVehicle.year,
            fuelType: activeVehicle.fuelType,
            currentKm: activeVehicle.currentKm,
          },
          title: diagTitle.trim(),
          symptoms: diagSymptoms.trim(),
          photoDataUrl: diagPhotoUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.diagnosis) {
        throw new Error(
          json.error || "No se pudo realizar el diagnóstico de avería."
        );
      }
      setDiagnosis(json.diagnosis);
    } catch (err) {
      setDiagError(
        err instanceof Error ? err.message : "Error diagnosticando la avería."
      );
    } finally {
      setDiagLoading(false);
    }
  };

  return (
    <AppShell title="IA">
      {!activeVehicle ? (
        <div className="card-organic p-8 text-center">
          <p className="text-sm text-on-surface-variant">
            Añade primero un vehículo en el Garaje para usar las herramientas con IA.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {/* === CENTRO IA UNIFICADO === */}
          <section className="flex flex-col gap-3 animate-reveal">
            <div>
              <h1 className="font-display text-2xl font-bold text-on-surface">
                Centro IA · {activeVehicle.brand} {activeVehicle.model}
              </h1>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Todas las herramientas inteligentes para mantener, diagnosticar y valorar tu vehículo.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <Link
                href="/mantenimiento?plan=1"
                className="card-organic card-interactive p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-on-surface truncate">
                      Plan de mantenimiento IA
                    </p>
                    <p className="text-xs text-on-surface-variant truncate">
                      Según marca, motor y km
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" />
              </Link>

              <Link
                href="/pasaporte"
                className="card-organic card-interactive p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-secondary/10 text-secondary flex items-center justify-center shrink-0">
                    <FileBadge2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-on-surface truncate">
                      Pasaporte QR y Tasación
                    </p>
                    <p className="text-xs text-on-surface-variant truncate">
                      Informe de venta y valor
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" />
              </Link>

              <Link
                href="/gastos?tab=seguros"
                className="card-organic card-interactive p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-secondary/10 text-secondary flex items-center justify-center shrink-0">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-on-surface truncate">
                      Analizar póliza de seguro
                    </p>
                    <p className="text-xs text-on-surface-variant truncate">
                      Coberturas, franquicia y grúa
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" />
              </Link>
            </div>
          </section>

          {/* Selector limpio entre Guía DIY y Diagnóstico guiado de averías */}
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-surface-container w-fit">
            <button
              type="button"
              onClick={() => setMode("diy")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                mode === "diy"
                  ? "bg-surface-container-lowest text-on-surface shadow-xs"
                  : "text-on-surface-variant"
              }`}
            >
              <Hammer className="w-3.5 h-3.5" />
              <span>Guía DIY paso a paso</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("diagnostico")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                mode === "diagnostico"
                  ? "bg-surface-container-lowest text-on-surface shadow-xs"
                  : "text-on-surface-variant"
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Diagnóstico de averías</span>
            </button>
          </div>

          {mode === "diy" ? (
            <>
              <section className="card-organic p-5 flex flex-col gap-3 animate-reveal">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-secondary text-on-secondary text-xs font-bold inline-flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> Guía DIY con IA
                  </span>
                  {pendingTasks.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {pendingTasks.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setTaskTitle(t.title)}
                          className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                            taskTitle === t.title
                              ? "bg-secondary text-on-secondary border-secondary"
                              : "bg-surface-container-low text-on-surface border-outline-variant"
                          }`}
                        >
                          {t.title}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <form
                  onSubmit={handleGenerateGuide}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2.5"
                >
                  <input
                    type="text"
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="¿Qué mantenimiento o reparación quieres hacer?"
                    className="md:col-span-5 rounded-full border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm text-on-surface"
                    required
                  />
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Nota opcional (ej. herramienta disponible)"
                    className="md:col-span-4 rounded-full border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm text-on-surface"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="md:col-span-3 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-secondary text-on-secondary text-sm font-semibold disabled:opacity-60"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    <span>{loading ? "Generando..." : "Generar guía"}</span>
                  </button>
                </form>

                {error && (
                  <p className="text-xs font-semibold text-error bg-error/10 px-4 py-2 rounded-full">
                    {error}
                  </p>
                )}
              </section>

              {!guide ? (
                <div className="card-organic p-8 text-center flex flex-col items-center gap-2">
                  <Hammer className="w-8 h-8 text-secondary" />
                  <p className="font-display text-base font-bold text-on-surface">
                    Pide tu guía personalizada paso a paso
                  </p>
                  <p className="text-xs text-on-surface-variant max-w-md">
                    Escribe arriba el mantenimiento que quieres hacer o pulsa
                    una tarea pendiente para ver herramientas, enlaces a
                    Autodoc/Amazon y vídeos de YouTube.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <section className="lg:col-span-5 flex flex-col gap-5">
                    <article className="card-organic overflow-hidden">
                      <img
                        src="/images/diy-oil-illustration.jpg"
                        alt="Ilustración de herramientas y mantenimiento DIY"
                        className="w-full h-48 object-cover"
                      />
                      <div className="p-5 grid grid-cols-3 gap-2 text-center border-t border-outline-variant">
                        <div>
                          <p className="text-[11px] font-semibold text-on-surface-variant">
                            Tiempo
                          </p>
                          <p className="font-mono text-lg font-bold text-on-surface tabular-nums">
                            {guide.estimatedMinutes} min
                          </p>
                        </div>
                        <div className="border-x border-outline-variant">
                          <p className="text-[11px] font-semibold text-on-surface-variant">
                            Dificultad
                          </p>
                          <p className="text-base font-bold text-secondary">
                            {guide.difficulty}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold text-on-surface-variant">
                            Pasos listos
                          </p>
                          <p className="font-mono text-lg font-bold text-success tabular-nums">
                            {progressPct}%
                          </p>
                        </div>
                      </div>
                    </article>

                    <article className="card-organic p-5 flex flex-col gap-3.5">
                      <h2 className="font-headline text-lg font-bold text-on-surface flex items-center gap-2">
                        <ShoppingBag className="w-5 h-5 text-secondary" />
                        <span>Material necesario</span>
                      </h2>

                      <ul className="flex flex-col gap-2.5">
                        {guide.parts.map((part, idx) => (
                          <li
                            key={idx}
                            className="rounded-2xl bg-surface-container-low p-3.5 flex flex-col gap-2.5"
                          >
                            <div>
                              <p className="text-sm font-semibold text-on-surface">
                                {part.name}
                              </p>
                              <p className="text-xs text-on-surface-variant">
                                {part.spec}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <a
                                href={part.autodocUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-secondary text-on-secondary text-xs font-semibold"
                              >
                                <ShoppingBag className="w-3 h-3" />
                                <span>Autodoc</span>
                              </a>
                              <a
                                href={part.amazonUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface text-xs font-semibold"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>Amazon</span>
                              </a>
                            </div>
                          </li>
                        ))}
                      </ul>

                      <div className="pt-2 border-t border-outline-variant">
                        <p className="text-xs font-bold text-on-surface-variant mb-2">
                          Herramientas recomendadas
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {guide.tools.map((tool) => (
                            <span
                              key={tool}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low text-[11px] font-medium"
                            >
                              <Wrench className="w-3 h-3 text-on-surface-variant" />
                              <span>{tool}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    </article>
                  </section>

                  <section className="lg:col-span-7 flex flex-col gap-5">
                    <article className="card-organic p-6 flex flex-col gap-4">
                      <header className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h2 className="font-headline text-2xl font-bold text-on-surface">
                            Paso a paso guiado
                          </h2>
                          <p className="text-xs text-on-surface-variant mt-0.5">
                            {guide.summary}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSaveModalOpen(true)}
                          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold shrink-0"
                        >
                          <Hammer className="w-3.5 h-3.5" />
                          <span>Marcar hecho por mí</span>
                        </button>
                      </header>

                      {guide.safetyWarnings.length > 0 && (
                        <div className="rounded-2xl bg-error/10 border border-error/20 px-4 py-3 text-xs flex items-start gap-2.5">
                          <AlertTriangle className="w-4 h-4 text-error shrink-0 mt-0.5" />
                          <ul className="space-y-1 text-on-surface">
                            {guide.safetyWarnings.map((w, i) => (
                              <li key={i}>{w}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="flex flex-col gap-2.5">
                        {guide.steps.map((step) => {
                          const done = Boolean(checkedSteps[step.stepNumber]);
                          return (
                            <button
                              key={step.stepNumber}
                              type="button"
                              onClick={() =>
                                setCheckedSteps((prev) => ({
                                  ...prev,
                                  [step.stepNumber]: !prev[step.stepNumber],
                                }))
                              }
                              className={`text-left rounded-2xl p-4 flex items-start gap-3 transition-colors ${
                                done
                                  ? "bg-success/10 border border-success/40"
                                  : "bg-surface-container-low hover:bg-surface-container border border-transparent"
                              }`}
                            >
                              <div
                                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                                  done
                                    ? "bg-success text-on-success"
                                    : "bg-surface-container-lowest border border-outline text-on-surface"
                                }`}
                              >
                                {done ? (
                                  <CheckCircle2 className="w-4 h-4" />
                                ) : (
                                  step.stepNumber
                                )}
                              </div>
                              <div>
                                <p
                                  className={`font-semibold text-sm ${
                                    done
                                      ? "line-through text-on-surface-variant"
                                      : "text-on-surface"
                                  }`}
                                >
                                  {step.stepNumber}. {step.title}
                                </p>
                                <p className="text-xs text-on-surface-variant mt-1">
                                  {step.detail}
                                </p>
                                {step.tip && (
                                  <p className="text-xs text-secondary font-medium mt-1">
                                    Consejo: {step.tip}
                                  </p>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </article>

                    <article className="card-organic p-6 flex flex-col gap-3.5">
                      <h2 className="font-headline text-xl font-bold text-on-surface">
                        Tutoriales recomendados en YouTube
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {guide.youtubeQueries.map((yt, idx) => (
                          <a
                            key={idx}
                            href={yt.url}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-2xl bg-surface-container-low hover:bg-surface-container p-4 flex items-center gap-3.5"
                          >
                            <div className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0">
                              <Play className="w-5 h-5 fill-current" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-sm text-on-surface truncate">
                                {yt.label}
                              </p>
                              <p className="font-mono text-[11px] text-on-surface-variant truncate mt-0.5">
                                YouTube · {yt.query}
                              </p>
                            </div>
                          </a>
                        ))}
                      </div>
                    </article>
                  </section>
                </div>
              )}
            </>
          ) : (
            /* === DIAGNÓSTICO GUIADO DE AVERÍAS CON IA === */
            <div className="flex flex-col gap-5 animate-reveal">
              <section className="card-organic p-6 flex flex-col gap-4">
                <div>
                  <span className="px-3 py-1 rounded-full bg-warning/15 text-warning text-xs font-bold inline-flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> Diagnóstico guiado por IA
                  </span>
                  <h2 className="font-display text-xl font-bold text-on-surface mt-2">
                    Cuéntale los síntomas a la IA
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Describe qué notas en tu {activeVehicle.brand}{" "}
                    {activeVehicle.model} y, si quieres, adjunta una foto del
                    testigo o pieza afectada para guiarte paso a paso.
                  </p>
                </div>

                <form
                  onSubmit={handleRunDiagnosis}
                  className="flex flex-col gap-3"
                >
                  <input
                    type="text"
                    value={diagTitle}
                    onChange={(e) => setDiagTitle(e.target.value)}
                    placeholder="Resumen breve del problema"
                    className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm"
                    required
                  />

                  <textarea
                    value={diagSymptoms}
                    onChange={(e) => setDiagSymptoms(e.target.value)}
                    rows={3}
                    placeholder="Describe cuándo ocurre, ruidos, olores, pérdida de potencia o avisos en el cuadro..."
                    className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm"
                    required
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-surface-container text-xs font-semibold text-on-surface">
                      <Camera className="w-4 h-4 text-secondary" />
                      <span>
                        {diagPhotoName
                          ? `Foto: ${diagPhotoName}`
                          : "Adjuntar foto (opcional)"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const att = await readFileAsAttached(f);
                          setDiagPhotoUrl(att.url);
                          setDiagPhotoName(att.name);
                        }}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="submit"
                      disabled={diagLoading}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold disabled:opacity-60"
                    >
                      {diagLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Sparkles className="w-4 h-4" />
                      )}
                      <span>
                        {diagLoading
                          ? "Analizando síntomas..."
                          : "Diagnosticar avería"}
                      </span>
                    </button>
                  </div>
                </form>

                {diagError && (
                  <p className="text-xs font-semibold text-error bg-error/10 px-4 py-2.5 rounded-2xl">
                    {diagError}
                  </p>
                )}
              </section>

              {diagnosis && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <article className="lg:col-span-5 card-organic p-5 flex flex-col gap-3">
                    <h3 className="font-headline text-lg font-bold text-on-surface">
                      Causas probables
                    </h3>
                    <div className="flex flex-col gap-2.5">
                      {diagnosis.possibleCauses.map((c, idx) => (
                        <div
                          key={idx}
                          className="rounded-2xl bg-surface-container-low border border-outline-variant p-3.5"
                        >
                          <span className="inline-block px-2 py-0.5 rounded-full bg-secondary/15 text-secondary font-bold uppercase text-[10px] mb-1">
                            Probabilidad {c.probability}
                          </span>
                          <p className="text-sm font-bold text-on-surface">
                            {c.cause}
                          </p>
                          <p className="text-xs text-on-surface-variant mt-1">
                            {c.explanation}
                          </p>
                        </div>
                      ))}
                    </div>

                    {diagnosis.toolsNeeded.length > 0 && (
                      <div className="pt-2 border-t border-outline-variant">
                        <p className="text-xs font-bold text-on-surface-variant mb-2">
                          Herramientas útiles
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {diagnosis.toolsNeeded.map((tool) => (
                            <span
                              key={tool}
                              className="px-2.5 py-1 rounded-full bg-surface-container text-[11px] font-medium"
                            >
                              {tool}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </article>

                  <article className="lg:col-span-7 card-organic p-6 flex flex-col gap-4">
                    <h3 className="font-headline text-lg font-bold text-on-surface">
                      Comprobaciones guiadas paso a paso
                    </h3>

                    <div className="flex flex-col gap-2">
                      {diagnosis.diySteps.map((step, idx) => {
                        const checked = Boolean(diagChecked[idx]);
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              setDiagChecked((prev) => ({
                                ...prev,
                                [idx]: !prev[idx],
                              }))
                            }
                            className={`text-left rounded-2xl p-3.5 flex items-start gap-3 transition-colors ${
                              checked
                                ? "bg-success/10 border border-success/40"
                                : "bg-surface-container-low border border-transparent hover:bg-surface-container"
                            }`}
                          >
                            <div
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                                checked
                                  ? "bg-success text-on-success"
                                  : "bg-surface-container-lowest border border-outline text-on-surface"
                              }`}
                            >
                              {checked ? (
                                <CheckCircle2 className="w-4 h-4" />
                              ) : (
                                idx + 1
                              )}
                            </div>
                            <span
                              className={`text-sm ${
                                checked
                                  ? "line-through text-on-surface-variant"
                                  : "text-on-surface"
                              }`}
                            >
                              {step}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="rounded-2xl bg-warning/10 border border-warning/25 p-4 text-xs flex flex-col gap-1.5">
                      <p className="font-bold text-warning">
                        Cuándo acudir al taller sin esperar
                      </p>
                      <p className="text-on-surface">
                        {diagnosis.whenToVisitWorkshop}
                      </p>
                      <p className="font-mono text-on-surface-variant pt-1">
                        Coste orientativo: {diagnosis.estimatedCostRange}
                      </p>
                    </div>
                  </article>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {saveModalOpen && activeVehicle && guide && (
        <MaintenanceModal
          vehicle={activeVehicle}
          defaultStatus="realizada"
          initial={{
            id: `m-diy-${activeVehicle.id}`,
            vehicleId: activeVehicle.id,
            title: taskTitle,
            category: "otro",
            status: "realizada",
            executor: "diy",
            timeSpentMinutes: guide.estimatedMinutes || 45,
            partsUsed: guide.parts.map((p) => p.name).join(", "),
            attachments: [],
          }}
          onSave={(saved) => {
            upsertMaintenance({ ...saved, id: `m-diy-${Date.now()}` });
            setSaveModalOpen(false);
          }}
          onClose={() => setSaveModalOpen(false)}
        />
      )}
    </AppShell>
  );
}

export default function GuiaIaPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="IA">
          <div className="h-48 rounded-[24px] bg-surface-container animate-pulse" />
        </AppShell>
      }
    >
      <GuiaIaContent />
    </Suspense>
  );
}
