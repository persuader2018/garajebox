"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Check,
  Crown,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { formatNumberEs, formatShortDate } from "@/lib/calculations";
import {
  buildStandardMaintenancePlan,
  getTodayIso,
  proposedItemsToTasks,
  rawSeedToProposed,
  recalculateProposedItem,
  type ProposedMaintenanceItem,
} from "@/lib/maintenancePlan";
import type { MaintenanceTask, Vehicle } from "@/types/garage";

interface MaintenancePlanModalProps {
  vehicle: Vehicle;
  proActive: boolean;
  onApply: (
    tasks: MaintenanceTask[],
    mode: "replace_pending" | "append"
  ) => void;
  onClose: () => void;
}

export function MaintenancePlanModal({
  vehicle,
  proActive,
  onApply,
  onClose,
}: MaintenancePlanModalProps) {
  const [step, setStep] = useState<"choose" | "review">("choose");
  const [source, setSource] = useState<"ai" | "template">("ai");
  const [loadingAi, setLoadingAi] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiSummary, setAiSummary] = useState<string>("");
  const [aiSourceNote, setAiSourceNote] = useState<string>("");
  const [items, setItems] = useState<ProposedMaintenanceItem[]>([]);

  // Recalcular opcional desde última revisión conocida
  const [refLastKm, setRefLastKm] = useState<string>("");
  const [refLastDate, setRefLastDate] = useState<string>("");
  const [applyMode, setApplyMode] = useState<"replace_pending" | "append">(
    "replace_pending"
  );

  const handleUseStandardTemplate = () => {
    setError(null);
    setSource("template");
    setAiSummary(
      "Plan base calculado automáticamente según el tipo de vehículo, combustible y kilometraje actual."
    );
    setAiSourceNote("Plantilla estándar GarajeBox");
    setItems(buildStandardMaintenancePlan(vehicle));
    setStep("review");
  };

  const handleGenerateAiPlan = async () => {
    setError(null);
    setLoadingAi(true);
    try {
      const res = await fetch("/api/ai/maintenance-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proActive,
          vehicle: {
            type: vehicle.type,
            brand: vehicle.brand,
            model: vehicle.model,
            version: vehicle.version,
            engine: vehicle.engine,
            year: vehicle.year,
            fuelType: vehicle.fuelType,
            currentKm: vehicle.currentKm,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(
          json.error ||
            "No se pudo generar el plan con IA. Puedes usar el plan estándar gratuito."
        );
        return;
      }

      const rawTasks = Array.isArray(json.tasks) ? json.tasks : [];
      const mapped: ProposedMaintenanceItem[] = rawTasks.map(
        (
          t: {
            title: string;
            category: MaintenanceTask["category"];
            intervalKm?: number;
            intervalMonths?: number;
            notes?: string;
          },
          idx: number
        ) =>
          rawSeedToProposed(
            {
              title: t.title,
              category: t.category || "revision_general",
              intervalKm:
                t.intervalKm && t.intervalKm > 0 ? t.intervalKm : undefined,
              intervalMonths:
                t.intervalMonths && t.intervalMonths > 0
                  ? t.intervalMonths
                  : undefined,
              notes: t.notes,
            },
            idx,
            vehicle
          )
      );

      setSource("ai");
      setAiSummary(json.summary || "");
      setAiSourceNote(json.sourceNote || "Plan oficial estimado con Gemini IA");
      setItems(mapped);
      setStep("review");
    } catch {
      setError("Error de conexión al consultar la IA. Puedes usar el plan estándar.");
    } finally {
      setLoadingAi(false);
    }
  };

  const handleRecalculateFromLastService = () => {
    const kmNum =
      refLastKm.trim() !== "" && !Number.isNaN(Number(refLastKm))
        ? Math.max(0, Number(refLastKm))
        : undefined;
    const dateVal = refLastDate.trim() || undefined;
    setItems((prev) =>
      prev.map((item) =>
        recalculateProposedItem(item, vehicle, kmNum, dateVal)
      )
    );
  };

  const updateItem = (
    id: string,
    patch: Partial<ProposedMaintenanceItem>
  ) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next = { ...item, ...patch };
        if (
          "intervalKm" in patch ||
          "intervalMonths" in patch
        ) {
          const kmNum =
            refLastKm.trim() !== "" && !Number.isNaN(Number(refLastKm))
              ? Math.max(0, Number(refLastKm))
              : undefined;
          const dateVal = refLastDate.trim() || undefined;
          return recalculateProposedItem(next, vehicle, kmNum, dateVal);
        }
        return next;
      })
    );
  };

  const handleAddCustomRow = () => {
    const created = rawSeedToProposed(
      {
        title: "Nueva revisión personalizada",
        category: "otro",
        intervalKm: 15000,
        intervalMonths: 12,
      },
      items.length + 1,
      vehicle
    );
    setItems((prev) => [created, ...prev]);
  };

  const handleSavePlan = () => {
    const tasks = proposedItemsToTasks(items, vehicle.id, source);
    if (tasks.length === 0) {
      setError("Activa o añade al menos una tarea para guardar el plan.");
      return;
    }
    onApply(tasks, applyMode);
  };

  const motorDisplay =
    vehicle.engine || vehicle.version || `${vehicle.fuelType} · ${vehicle.year}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-3xl rounded-[28px] bg-surface-container-lowest border border-outline-variant p-6 my-6 animate-surface-enter max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-outline-variant">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
              {vehicle.brand} {vehicle.model} · {motorDisplay} ·{" "}
              {formatNumberEs(vehicle.currentKm)} km
            </span>
            <h2 className="font-display text-2xl font-bold text-on-surface mt-0.5">
              Plan de mantenimiento inteligente
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface shrink-0"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-2xl bg-error/10 border border-error/25 px-4 py-3 text-xs font-medium text-error">
            {error}
          </div>
        )}

        {step === "choose" ? (
          <div className="mt-5 flex flex-col gap-4">
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Calculamos automáticamente cuándo toca cada operación según los{" "}
              <strong className="text-on-surface">
                {formatNumberEs(vehicle.currentKm)} km
              </strong>{" "}
              actuales del vehículo y la fecha de matriculación o última revisión
              (por ejemplo, a 190.000 km con cambios cada 20.000 km presuponemos
              el último a los 180.000 km y te avisamos para los 200.000 km).
            </p>

            {/* Tarjeta PRO IA */}
            <div className="pro-surface-premium rounded-[24px] p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <span className="pro-pill-glass inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold">
                  <Crown className="w-3.5 h-3.5 text-[#FBBF24]" />
                  <span>GarajeBox PRO · Recomendado</span>
                </span>
                <span className="text-[11px] text-white/65">
                  Basado en marca, modelo y motor
                </span>
              </div>

              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  Plan oficial por IA para {vehicle.brand} {vehicle.model}
                </h3>
                <p className="text-xs text-white/75 mt-1">
                  Adapta las tareas e intervalos al motor exacto ({motorDisplay}
                  ): distribución, aceite específico, filtros, líquido de
                  frenos y elementos clave.
                </p>
              </div>

              {proActive ? (
                <button
                  type="button"
                  onClick={handleGenerateAiPlan}
                  disabled={loadingAi}
                  className="pro-btn-premium inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-xs w-fit disabled:opacity-60"
                >
                  {loadingAi ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Consultando plan del fabricante...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Generar plan con IA ahora</span>
                    </>
                  )}
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2.5">
                  <Link
                    href="/cuenta#pro"
                    className="pro-btn-premium inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs"
                  >
                    <Crown className="w-4 h-4" />
                    <span>Probar PRO 3 meses gratis</span>
                  </Link>
                  <span className="text-[11px] text-white/65">
                    Luego 2,99 €/mes · Cancela cuando quieras
                  </span>
                </div>
              )}
            </div>

            {/* Opción gratuita */}
            <div className="rounded-[24px] bg-surface-container-low border border-outline-variant p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-headline text-base font-bold text-on-surface">
                  Plan estándar gratuito ({vehicle.type} · {vehicle.fuelType})
                </h3>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Plantilla editable lista para usar sin necesidad de PRO,
                  calculada con tus kilómetros actuales.
                </p>
              </div>
              <button
                type="button"
                onClick={handleUseStandardTemplate}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high shrink-0"
              >
                <Wrench className="w-4 h-4" />
                <span>Usar plantilla gratuita</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 flex flex-col gap-4">
            {(aiSummary || aiSourceNote) && (
              <div className="rounded-2xl bg-surface-container-low border border-outline-variant p-3.5 text-xs text-on-surface-variant">
                {aiSourceNote && (
                  <p className="font-semibold text-on-surface">{aiSourceNote}</p>
                )}
                {aiSummary && <p className="mt-0.5">{aiSummary}</p>}
              </div>
            )}

            {/* Barra de ajuste por última revisión real */}
            <div className="rounded-2xl bg-surface-container-low border border-outline-variant p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-xs font-semibold text-on-surface">
                  ¿Recuerdas cuándo fue la última revisión general? (Opcional)
                </p>
                <button
                  type="button"
                  onClick={handleRecalculateFromLastService}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-secondary text-on-secondary text-xs font-semibold"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Recalcular vencimientos</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-on-surface-variant mb-1">
                    Km de esa revisión (deja vacío para cálculo automático)
                  </label>
                  <input
                    type="number"
                    value={refLastKm}
                    onChange={(e) => setRefLastKm(e.target.value)}
                    placeholder={`Ej. ${Math.max(0, vehicle.currentKm - 10000)}`}
                    className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-on-surface-variant mb-1">
                    Fecha de esa revisión (opcional)
                  </label>
                  <input
                    type="date"
                    value={refLastDate}
                    onChange={(e) => setRefLastDate(e.target.value)}
                    max={getTodayIso()}
                    className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-on-surface">
                {items.filter((i) => i.enabled).length} tareas seleccionadas
                (puedes editar cualquier intervalo o fecha)
              </p>
              <button
                type="button"
                onClick={handleAddCustomRow}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface-container text-on-surface text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Añadir tarea</span>
              </button>
            </div>

            <div className="flex flex-col gap-2.5 max-h-[340px] overflow-y-auto pr-1">
              {items.map((item) => {
                const kmRemaining =
                  typeof item.nextDueKm === "number"
                    ? item.nextDueKm - vehicle.currentKm
                    : null;

                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border p-3.5 transition-colors ${
                      item.enabled
                        ? "bg-surface-container-lowest border-outline-variant"
                        : "bg-surface-container-low border-outline-variant/50 opacity-60"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateItem(item.id, { enabled: !item.enabled })
                        }
                        className={`mt-1 w-5 h-5 rounded-md flex items-center justify-center border shrink-0 ${
                          item.enabled
                            ? "bg-primary border-primary text-on-primary"
                            : "bg-surface-container-low border-outline-variant"
                        }`}
                        aria-label="Incluir tarea"
                      >
                        {item.enabled && <Check className="w-3.5 h-3.5" />}
                      </button>

                      <div className="flex-1 min-w-0 flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) =>
                              updateItem(item.id, { title: e.target.value })
                            }
                            className="flex-1 rounded-xl border border-outline-variant bg-surface-container-low px-3 py-1.5 text-xs font-semibold text-on-surface"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setItems((prev) =>
                                prev.filter((x) => x.id !== item.id)
                              )
                            }
                            className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-error shrink-0"
                            title="Quitar tarea"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          <div>
                            <label className="block text-[10px] text-on-surface-variant mb-0.5">
                              Cada (km)
                            </label>
                            <input
                              type="number"
                              value={item.intervalKm ?? ""}
                              onChange={(e) =>
                                updateItem(item.id, {
                                  intervalKm: e.target.value
                                    ? Number(e.target.value)
                                    : undefined,
                                })
                              }
                              className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-1 text-xs font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-on-surface-variant mb-0.5">
                              Cada (meses)
                            </label>
                            <input
                              type="number"
                              value={item.intervalMonths ?? ""}
                              onChange={(e) =>
                                updateItem(item.id, {
                                  intervalMonths: e.target.value
                                    ? Number(e.target.value)
                                    : undefined,
                                })
                              }
                              className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-1 text-xs font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-on-surface-variant mb-0.5">
                              Próximo (km)
                            </label>
                            <input
                              type="number"
                              value={item.nextDueKm ?? ""}
                              onChange={(e) =>
                                updateItem(item.id, {
                                  nextDueKm: e.target.value
                                    ? Number(e.target.value)
                                    : undefined,
                                })
                              }
                              className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-1 text-xs font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-on-surface-variant mb-0.5">
                              Próxima fecha
                            </label>
                            <input
                              type="date"
                              value={item.nextDueDate ?? ""}
                              onChange={(e) =>
                                updateItem(item.id, {
                                  nextDueDate: e.target.value || undefined,
                                })
                              }
                              className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-1 text-xs font-mono"
                            />
                          </div>
                        </div>

                        <p className="text-[11px] text-on-surface-variant">
                          {typeof item.assumedLastKm === "number"
                            ? `Último estimado: ${formatNumberEs(item.assumedLastKm)} km`
                            : ""}
                          {kmRemaining !== null
                            ? `${
                                typeof item.assumedLastKm === "number" ? " · " : ""
                              }${
                                kmRemaining >= 0
                                  ? `Faltan ${formatNumberEs(kmRemaining)} km`
                                  : `Vencido por ${formatNumberEs(Math.abs(kmRemaining))} km`
                              }`
                            : ""}
                          {item.assumedLastDate
                            ? ` · Última fecha est.: ${formatShortDate(item.assumedLastDate)}`
                            : ""}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-2xl bg-surface-container-low border border-outline-variant p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-on-surface">
                Al guardar este plan:
              </span>
              <div className="flex flex-wrap gap-3">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="applyMode"
                    checked={applyMode === "replace_pending"}
                    onChange={() => setApplyMode("replace_pending")}
                  />
                  <span>Reemplazar pendientes (mantiene historial)</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="applyMode"
                    checked={applyMode === "append"}
                    onChange={() => setApplyMode("append")}
                  />
                  <span>Añadir a las actuales</span>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-outline-variant">
              <button
                type="button"
                onClick={() => setStep("choose")}
                className="px-4 py-2.5 rounded-full bg-surface-container text-on-surface text-xs font-semibold"
              >
                Volver
              </button>
              <button
                type="button"
                onClick={handleSavePlan}
                className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold"
              >
                Guardar plan en mi vehículo
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
