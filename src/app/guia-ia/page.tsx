"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Hammer,
  Loader2,
  PlayCircle,
  ShoppingBag,
  Sparkles,
  Wrench,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { LegalFooter } from "@/components/LegalFooter";
import { ProPaywallCard } from "@/components/pro/ProPaywallCard";
import { MaintenanceModal } from "@/components/maintenance/MaintenanceModal";
import { useGarage } from "@/lib/store";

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

  const { state, activeVehicle, upsertMaintenance } = useGarage();
  const [customTaskTitle, setCustomTaskTitle] = useState<string | null>(null);
  const taskTitle =
    customTaskTitle ?? (initialTaskFromUrl || "Cambio de aceite y filtro");
  const setTaskTitle = (val: string) => setCustomTaskTitle(val);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guide, setGuide] = useState<DiyGuideData | null>(null);
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [saveModalOpen, setSaveModalOpen] = useState(false);

  const pendingTasks = useMemo(
    () =>
      activeVehicle
        ? state.maintenances.filter(
            (m) => m.vehicleId === activeVehicle.id && m.status === "pendiente"
          )
        : [],
    [activeVehicle, state.maintenances]
  );

  const handleGenerate = async (e: React.FormEvent) => {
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
          proActive: state.pro.active,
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

  return (
    <AppShell title="Guía IA DIY · Hazlo tú mismo">
      {!activeVehicle ? (
        <div className="card-organic p-8 text-center">
          <p className="text-sm text-on-surface-variant">
            Añade primero un vehículo en el Garaje.
          </p>
        </div>
      ) : !state.pro.active ? (
        <ProPaywallCard
          featureTitle="Guía DIY con Gemini, recambios y videotutoriales"
          featureDescription={`Descubre exactamente cómo hacer "${taskTitle}" en tu ${activeVehicle.brand} ${activeVehicle.model}, qué herramientas necesitas, enlaces directos de piezas en Autodoc y Amazon y tutoriales en YouTube.`}
        />
      ) : (
        <>
          <section className="card-organic p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary text-on-secondary text-xs font-bold mb-1.5">
                  <Sparkles className="w-3 h-3" /> Módulo IA PRO
                </span>
                <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface">
                  Guía paso a paso para {activeVehicle.brand} {activeVehicle.model}
                </h1>
              </div>
              {guide && (
                <button
                  type="button"
                  onClick={() => setSaveModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold"
                >
                  <Hammer className="w-4 h-4" />
                  <span>Registrar como hecha por mí</span>
                </button>
              )}
            </div>

            {pendingTasks.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-on-surface-variant">
                  Tus tareas pendientes:
                </span>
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

            <form
              onSubmit={handleGenerate}
              className="grid grid-cols-1 md:grid-cols-12 gap-3"
            >
              <input
                type="text"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="¿Qué tarea quieres hacer? Ej. Cambiar bujías, pastillas, filtro polen..."
                className="md:col-span-5 rounded-full border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm text-on-surface"
                required
              />
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Detalle opcional (ej. tengo gato hidráulico, busco aceite 0W-20)"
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
                <span>{loading ? "Generando guía..." : "Generar guía IA"}</span>
              </button>
            </form>

            {error && (
              <p className="text-xs font-semibold text-error bg-error-container px-4 py-2 rounded-full">
                {error}
              </p>
            )}
          </section>

          {guide && (
            <div className="flex flex-col gap-5 animate-surface-enter">
              {/* Resumen y seguridad */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <article className="lg:col-span-2 card-organic p-6 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-surface-container text-xs font-semibold">
                      Dificultad: {guide.difficulty}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-surface-container font-mono text-xs font-semibold">
                      ~{guide.estimatedMinutes} min estimados
                    </span>
                  </div>
                  <p className="text-sm text-on-surface leading-relaxed">
                    {guide.summary}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {guide.tools.map((tool) => (
                      <span
                        key={tool}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant text-xs font-medium"
                      >
                        <Wrench className="w-3 h-3 text-on-surface-variant" />
                        <span>{tool}</span>
                      </span>
                    ))}
                  </div>
                </article>

                <article className="rounded-[24px] bg-error-container/50 border border-outline-variant p-5 flex flex-col gap-2">
                  <h2 className="font-headline text-base font-bold text-on-error-container flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Seguridad antes de empezar</span>
                  </h2>
                  <ul className="text-xs text-on-surface space-y-1.5 list-disc pl-4">
                    {guide.safetyWarnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </article>
              </div>

              {/* Material necesario (Autodoc / Amazon) y YouTube */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <article className="card-organic p-6 flex flex-col gap-3">
                  <h2 className="font-headline text-lg font-bold text-on-surface flex items-center gap-2">
                    <ShoppingBag className="w-5 h-5 text-secondary" />
                    <span>Material necesario y enlaces de compra</span>
                  </h2>
                  <div className="flex flex-col gap-2.5">
                    {guide.parts.map((part, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl bg-surface-container-low p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-on-surface">
                            {part.name}
                          </p>
                          <p className="text-xs text-on-surface-variant">
                            {part.spec}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <a
                            href={part.autodocUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-secondary text-on-secondary text-xs font-semibold"
                          >
                            <span>Autodoc</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                          <a
                            href={part.amazonUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface text-xs font-semibold"
                          >
                            <span>Amazon</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>

                <article className="card-organic p-6 flex flex-col gap-3">
                  <h2 className="font-headline text-lg font-bold text-on-surface flex items-center gap-2">
                    <PlayCircle className="w-5 h-5 text-primary" />
                    <span>Videotutoriales en YouTube</span>
                  </h2>
                  <div className="flex flex-col gap-2.5">
                    {guide.youtubeQueries.map((yt, idx) => (
                      <a
                        key={idx}
                        href={yt.url}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-2xl bg-surface-container-low hover:bg-surface-container p-3.5 flex items-center justify-between gap-3 transition-colors"
                      >
                        <div>
                          <p className="text-sm font-semibold text-on-surface">
                            {yt.label}
                          </p>
                          <p className="text-xs text-on-surface-variant">
                            Buscar: &ldquo;{yt.query}&rdquo;
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary text-on-primary text-xs font-semibold shrink-0">
                          <PlayCircle className="w-3.5 h-3.5" />
                          <span>Ver</span>
                        </span>
                      </a>
                    ))}
                  </div>
                </article>
              </div>

              {/* Paso a paso interactivo */}
              <article className="card-organic p-6 flex flex-col gap-4">
                <h2 className="font-headline text-xl font-bold text-on-surface">
                  Paso a paso guiado
                </h2>
                <div className="flex flex-col gap-3">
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
                        className={`text-left rounded-2xl border p-4 flex items-start gap-3 transition-colors ${
                          done
                            ? "border-success bg-success/10"
                            : "border-outline-variant bg-surface-container-low"
                        }`}
                      >
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                            done
                              ? "bg-success text-on-success"
                              : "bg-surface-container-lowest border border-outline-variant text-on-surface"
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            step.stepNumber
                          )}
                        </div>
                        <div>
                          <h3 className="font-semibold text-sm text-on-surface">
                            {step.title}
                          </h3>
                          <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                            {step.detail}
                          </p>
                          {step.tip && (
                            <p className="text-xs text-secondary font-medium mt-1.5">
                              Consejo: {step.tip}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </article>
            </div>
          )}
        </>
      )}

      <LegalFooter />

      {saveModalOpen && activeVehicle && (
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
            timeSpentMinutes: guide?.estimatedMinutes || 45,
            partsUsed: guide?.parts.map((p) => p.name).join(", "),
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
    <Suspense fallback={<AppShell title="Guía IA DIY"><div className="h-48 rounded-[24px] bg-surface-container animate-pulse" /></AppShell>}>
      <GuiaIaContent />
    </Suspense>
  );
}
