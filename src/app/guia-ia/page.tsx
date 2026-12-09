"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  FileBadge2,
  Hammer,
  Loader2,
  Play,
  ScanLine,
  Shield,
  ShoppingBag,
  Sparkles,
  Wrench,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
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

const SAMPLE_GUIDE: DiyGuideData = {
  difficulty: "Fácil",
  estimatedMinutes: 45,
  summary:
    "Un mantenimiento perfecto para hacer en tu propio garaje. Con el motor templado, el aceite viejo sale limpio y te ahorras más de 100 € frente a taller.",
  safetyWarnings: [
    "Asegura siempre el vehículo con borriquetas sobre suelo plano antes de meterte debajo.",
    "Deja templar el aceite 10 minutos tras apagar el motor para no quemarte.",
  ],
  tools: [
    "Llave de filtro o vaso de 32 mm",
    "Llave dinamométrica (25-35 Nm)",
    "Bandeja recogedora de 6 L",
    "Embudo y guantes de nitrilo",
  ],
  parts: [
    {
      name: "Aceite sintético 0W-20 (5 L)",
      spec: "Homologación oficial del fabricante",
      searchQuery: "aceite motor 0W-20 5L",
      autodocUrl:
        "https://www.autodoc.es/search?keyword=aceite+0W-20+5L",
      amazonUrl: "https://www.amazon.es/s?k=aceite+motor+0W-20+5L",
    },
    {
      name: "Filtro de aceite + arandela de cárter",
      spec: "Junta nueva imprescindible en cada cambio",
      searchQuery: "filtro aceite bosch mann",
      autodocUrl: "https://www.autodoc.es/search?keyword=filtro+aceite",
      amazonUrl: "https://www.amazon.es/s?k=filtro+aceite+coche",
    },
  ],
  steps: [
    {
      stepNumber: 1,
      title: "Calentar motor 5 min y elevar con borriquetas",
      detail:
        "El aceite templado fluye mucho mejor. Calza las ruedas traseras y coloca borriquetas.",
      tip: "Nunca trabajes solo con el gato hidráulico.",
    },
    {
      stepNumber: 2,
      title: "Vaciar cárter y cambiar filtro (par ~30 Nm)",
      detail:
        "Abre el tapón de llenado arriba para que entre aire, desenrosca el cárter y sustituye el filtro.",
      tip: "Lubrica la junta de goma del filtro nuevo con una gota de aceite limpio.",
    },
    {
      stepNumber: 3,
      title: "Rellenar y comprobar nivel en varilla",
      detail:
        "Vierte la capacidad indicada, arranca 30 segundos, revisa que no haya goteo y ajusta el nivel.",
      tip: "Entrega el aceite usado gratis en tu punto limpio más cercano.",
    },
  ],
  youtubeQueries: [
    {
      label: "Cambio de aceite y filtro paso a paso",
      query: "cambio aceite y filtro paso a paso español",
      url: "https://www.youtube.com/results?search_query=cambio+aceite+y+filtro+paso+a+paso+espa%C3%B1ol",
    },
    {
      label: "Resetear aviso de revisión en cuadro",
      query: "resetear intervalo mantenimiento servicio",
      url: "https://www.youtube.com/results?search_query=resetear+intervalo+mantenimiento+servicio",
    },
  ],
};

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

  const activeGuide = guide ?? SAMPLE_GUIDE;
  const completedCount = activeGuide.steps.filter(
    (s) => checkedSteps[s.stepNumber]
  ).length;
  const progressPct = Math.round(
    (completedCount / Math.max(1, activeGuide.steps.length)) * 100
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
                Centro IA de {activeVehicle.brand} {activeVehicle.model}
              </h1>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Todas las herramientas inteligentes incluidas en tu cuenta, en un solo lugar.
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

              <Link
                href="/averias?tab=averias"
                className="card-organic card-interactive p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-warning/15 text-warning flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-on-surface truncate">
                      Diagnóstico de averías
                    </p>
                    <p className="text-xs text-on-surface-variant truncate">
                      Posibles causas y pasos DIY
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" />
              </Link>

              <Link
                href="/gastos?tab=gastos"
                className="card-organic card-interactive p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <ScanLine className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-on-surface truncate">
                      Escanear tickets y facturas
                    </p>
                    <p className="text-xs text-on-surface-variant truncate">
                      Lectura automática por foto
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" />
              </Link>

              <a
                href="#guia-diy"
                className="pro-surface-premium p-4 rounded-[24px] flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl pro-pill-glass flex items-center justify-center shrink-0">
                    <Hammer className="w-5 h-5 text-[#38BDF8]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">
                      Guía DIY paso a paso
                    </p>
                    <p className="text-xs text-white/75 truncate">
                      Recambios, par y YouTube
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-white/75 shrink-0" />
              </a>
            </div>
          </section>

          {/* Selector de tarea con Gemini */}
          <section id="guia-diy" className="card-organic p-5 flex flex-col gap-3 animate-reveal">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-secondary text-on-secondary text-xs font-bold inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> Guía DIY con IA
                </span>
                <span className="text-xs text-on-surface-variant">
                  {guide
                    ? `Guía personalizada para ${activeVehicle.brand} ${activeVehicle.model}`
                    : "Elige una tarea o escribe la tuya para generar la guía"}
                </span>
              </div>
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
              onSubmit={handleGenerate}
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
                placeholder="Nota opcional (ej. tengo borriquetas, aceite 0W-20)"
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
                <span>{loading ? "Generando..." : "Generar con Gemini"}</span>
              </button>
            </form>

            {error && (
              <p className="text-xs font-semibold text-error bg-error-container px-4 py-2 rounded-full">
                {error}
              </p>
            )}
          </section>

          {/* Layout 5 + 7 fiel a Diseño2.zip */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Columna izquierda (5 cols): Ilustración + Materiales */}
            <section className="lg:col-span-5 flex flex-col gap-5 animate-reveal delay-1">
              <article className="card-organic overflow-hidden photo-zoom-wrap">
                <img
                  src="/images/diy-oil-illustration.jpg"
                  alt="Ilustración de herramientas y mantenimiento DIY"
                  className="w-full h-56 object-cover"
                />
                <div className="p-5 grid grid-cols-3 gap-2 text-center border-t border-outline-variant">
                  <div>
                    <p className="text-[11px] font-semibold text-on-surface-variant">
                      Tiempo
                    </p>
                    <p className="font-mono text-lg font-bold text-on-surface tabular-nums">
                      {activeGuide.estimatedMinutes} min
                    </p>
                  </div>
                  <div className="border-x border-outline-variant">
                    <p className="text-[11px] font-semibold text-on-surface-variant">
                      Dificultad
                    </p>
                    <p className="text-base font-bold text-secondary">
                      {activeGuide.difficulty}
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
                <header className="flex items-center justify-between">
                  <h2 className="font-headline text-xl font-bold text-on-surface flex items-center gap-2">
                    <ShoppingBag className="w-5 h-5 text-secondary" />
                    <span>Material necesario</span>
                  </h2>
                </header>

                <ul className="flex flex-col gap-2.5">
                  {activeGuide.parts.map((part, idx) => (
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
                    {activeGuide.tools.map((tool) => (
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

            {/* Columna derecha (7 cols): Paso a paso guiado + YouTube */}
            <section className="lg:col-span-7 flex flex-col gap-5 animate-reveal delay-2">
              <article className="card-organic p-6 flex flex-col gap-4">
                <header className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="font-headline text-2xl font-bold text-on-surface">
                      Paso a paso guiado
                    </h1>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      {activeGuide.summary}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSaveModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-transform duration-150 hover:-translate-y-0.5 shrink-0"
                  >
                    <Hammer className="w-3.5 h-3.5" />
                    <span>Marcar hecho por mí</span>
                  </button>
                </header>

                {activeGuide.safetyWarnings.length > 0 && (
                  <div className="rounded-2xl bg-error-container/45 border border-outline-variant px-4 py-3 text-xs flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-error shrink-0 mt-0.5" />
                    <ul className="space-y-1 text-on-surface">
                      {activeGuide.safetyWarnings.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex flex-col gap-2.5">
                  {activeGuide.steps.map((step) => {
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

              {/* Tutoriales recomendados en YouTube */}
              <article className="card-organic p-6 flex flex-col gap-3.5">
                <h2 className="font-headline text-xl font-bold text-on-surface">
                  Tutoriales recomendados en YouTube
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeGuide.youtubeQueries.map((yt, idx) => (
                    <a
                      key={idx}
                      href={yt.url}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-2xl bg-surface-container-low hover:bg-surface-container p-4 flex items-center gap-3.5 transition-transform duration-150 hover:-translate-y-0.5"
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
        </div>
      )}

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
            timeSpentMinutes: activeGuide.estimatedMinutes || 45,
            partsUsed: activeGuide.parts.map((p) => p.name).join(", "),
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
