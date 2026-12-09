"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CalendarPlus,
  CheckCheck,
  CheckCircle2,
  Edit3,
  Hammer,
  Paperclip,
  Plus,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { LegalFooter } from "@/components/LegalFooter";
import { MaintenanceModal } from "@/components/maintenance/MaintenanceModal";
import { MaintenancePlanModal } from "@/components/maintenance/MaintenancePlanModal";
import { useGarage } from "@/lib/store";
import {
  daysUntil,
  formatEur,
  formatNumberEs,
  formatShortDate,
} from "@/lib/calculations";
import { downloadIcsReminder } from "@/lib/calendar";
import type { MaintenanceTask } from "@/types/garage";

function MantenimientoContent() {
  const searchParams = useSearchParams();
  const {
    state,
    activeVehicle,
    upsertMaintenance,
    deleteMaintenance,
    applyMaintenancePlan,
    markAllMaintenanceUpToDate,
  } = useGarage();

  const [filter, setFilter] = useState<"todas" | "pendiente" | "realizada">(
    "todas"
  );
  const [modal, setModal] = useState<{
    open: boolean;
    task: MaintenanceTask | null;
    defaultStatus?: "pendiente" | "realizada";
  }>({ open: false, task: null });

  const [planOpen, setPlanOpen] = useState<boolean>(
    () => searchParams.get("plan") === "1"
  );

  const [upToDateModal, setUpToDateModal] = useState(false);
  const [refDate, setRefDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [refKm, setRefKm] = useState("");
  const [saveMilestone, setSaveMilestone] = useState(true);
  const [banner, setBanner] = useState<string | null>(null);

  const tasks = useMemo(() => {
    if (!activeVehicle) return [];
    return state.maintenances
      .filter((m) => m.vehicleId === activeVehicle.id)
      .filter((m) => (filter === "todas" ? true : m.status === filter));
  }, [activeVehicle, state.maintenances, filter]);

  const pendingCount = useMemo(() => {
    if (!activeVehicle) return 0;
    return state.maintenances.filter(
      (m) => m.vehicleId === activeVehicle.id && m.status === "pendiente"
    ).length;
  }, [activeVehicle, state.maintenances]);

  const openUpToDateDialog = () => {
    if (!activeVehicle) return;
    setRefDate(new Date().toISOString().slice(0, 10));
    setRefKm(String(activeVehicle.currentKm));
    setUpToDateModal(true);
  };

  const handleConfirmUpToDate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVehicle) return;
    const kmNum = Math.max(0, Number(refKm) || activeVehicle.currentKm);
    markAllMaintenanceUpToDate(
      activeVehicle.id,
      refDate,
      kmNum,
      saveMilestone
    );
    setUpToDateModal(false);
    setBanner(
      `Plan puesto al día a fecha ${formatShortDate(refDate)} (${formatNumberEs(kmNum)} km).`
    );
  };

  return (
    <AppShell title="Mantenimiento programado e historial">
      {!activeVehicle ? (
        <div className="card-organic p-8 text-center">
          <p className="text-sm text-on-surface-variant">
            Añade primero un vehículo en el Garaje para gestionar sus revisiones.
          </p>
        </div>
      ) : (
        <>
          {banner && (
            <div className="rounded-full bg-success text-on-success px-5 py-3 text-xs sm:text-sm font-semibold flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{banner}</span>
              </div>
              <button
                type="button"
                onClick={() => setBanner(null)}
                aria-label="Cerrar aviso"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <section className="relative rounded-[28px] overflow-hidden bg-[#1A1C1D] text-white photo-zoom-wrap animate-reveal">
            <img
              src="/images/workshop-editorial.jpg"
              alt="Banco de taller privado GarajeBox"
              className="w-full h-48 sm:h-52 object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#121315]/95 via-[#121315]/80 to-transparent" />
            <div className="absolute inset-0 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#FFB2B7]">
                  {activeVehicle.brand} {activeVehicle.model}
                  {activeVehicle.engine ? ` (${activeVehicle.engine})` : ""} ·{" "}
                  {formatNumberEs(activeVehicle.currentKm)} km
                </span>
                <h1 className="font-headline text-2xl sm:text-3xl font-bold text-white mt-1">
                  Plan e histórico de mantenimiento
                </h1>
                <p className="text-xs sm:text-sm text-white/85 mt-1 max-w-xl">
                  Genera el plan oficial por marca y motor, ajústalo a tu ritmo
                  y guarda cada intervención hecha en taller o por ti mismo.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setPlanOpen(true)}
                  className="pro-btn-premium inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Plan inteligente IA</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModal({ open: true, task: null })}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nueva revisión</span>
                </button>
              </div>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-surface-container w-fit">
              {[
                { id: "todas" as const, label: "Todas" },
                { id: "pendiente" as const, label: "Pendientes" },
                { id: "realizada" as const, label: "Realizadas" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    filter === f.id
                      ? "bg-surface-container-lowest text-on-surface"
                      : "text-on-surface-variant"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {pendingCount > 0 && (
              <button
                type="button"
                onClick={openUpToDateDialog}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface text-xs font-semibold hover:bg-surface-container transition-colors"
              >
                <CheckCheck className="w-4 h-4 text-secondary" />
                <span>Marcar todo al día hasta hoy</span>
              </button>
            )}
          </div>

          {tasks.length === 0 ? (
            <div className="card-organic p-8 text-center flex flex-col items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-surface-container flex items-center justify-center text-secondary">
                <Wrench className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-on-surface">
                  Sin revisiones en este filtro
                </h2>
                <p className="text-xs text-on-surface-variant mt-1 max-w-md">
                  Puedes generar automáticamente el plan recomendado para tu{" "}
                  {activeVehicle.brand} {activeVehicle.model} o añadir una
                  revisión puntual.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setPlanOpen(true)}
                  className="pro-btn-premium inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Generar plan por marca y motor</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModal({ open: true, task: null })}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-surface-container text-on-surface text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  <span>Añadir tarea manual</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {tasks.map((task) => {
                const kmLeft =
                  typeof task.nextDueKm === "number"
                    ? task.nextDueKm - activeVehicle.currentKm
                    : null;
                const daysLeft = daysUntil(task.nextDueDate);
                const isOverdue =
                  task.status === "pendiente" &&
                  ((kmLeft !== null && kmLeft <= 0) ||
                    (daysLeft !== null && daysLeft <= 0));

                return (
                  <article
                    key={task.id}
                    className="card-organic p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        {task.status === "pendiente" ? (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                isOverdue
                                  ? "bg-primary text-on-primary"
                                  : "bg-warning text-on-warning"
                              }`}
                            >
                              {isOverdue
                                ? "Vencida"
                                : kmLeft !== null
                                ? `En ${formatNumberEs(kmLeft)} km`
                                : formatShortDate(task.nextDueDate)}
                            </span>
                            {task.planSource && task.planSource !== "manual" && (
                              <span className="px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant text-[10px] font-semibold">
                                {task.planSource === "ai"
                                  ? "Plan IA"
                                  : "Plantilla"}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success text-on-success text-[11px] font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>
                              {task.executor === "diy"
                                ? "Hecha por ti (DIY)"
                                : `Taller${
                                    task.workshopName
                                      ? ` · ${task.workshopName}`
                                      : ""
                                  }`}
                            </span>
                          </span>
                        )}

                        <div className="flex items-center gap-1">
                          {task.nextDueDate && task.status === "pendiente" && (
                            <button
                              type="button"
                              onClick={() =>
                                downloadIcsReminder({
                                  title: `${activeVehicle.brand} ${activeVehicle.model}: ${task.title}`,
                                  description:
                                    task.notes || "Revisión programada",
                                  dateIso: task.nextDueDate!,
                                })
                              }
                              title="Añadir al calendario"
                              className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-secondary"
                            >
                              <CalendarPlus className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteMaintenance(task.id)}
                            title="Eliminar"
                            className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-error"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <h2 className="font-headline text-lg font-bold text-on-surface">
                        {task.title}
                      </h2>

                      {task.status === "pendiente" ? (
                        <div className="flex flex-col gap-0.5">
                          <p className="font-mono text-xs text-on-surface-variant tabular-nums">
                            Próxima:{" "}
                            {task.nextDueKm
                              ? `${formatNumberEs(task.nextDueKm)} km`
                              : "— km"}{" "}
                            ·{" "}
                            {task.nextDueDate
                              ? formatShortDate(task.nextDueDate)
                              : "Sin fecha"}
                          </p>
                          {(task.intervalKm ||
                            task.intervalMonths ||
                            typeof task.lastDoneKm === "number") && (
                            <p className="text-[11px] text-on-surface-variant">
                              {task.intervalKm
                                ? `Cada ${formatNumberEs(task.intervalKm)} km`
                                : ""}
                              {task.intervalKm && task.intervalMonths
                                ? " / "
                                : ""}
                              {task.intervalMonths
                                ? `${task.intervalMonths} meses`
                                : ""}
                              {typeof task.lastDoneKm === "number"
                                ? ` · Últ. est.: ${formatNumberEs(task.lastDoneKm)} km`
                                : ""}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="font-mono text-xs text-on-surface-variant tabular-nums">
                          {formatShortDate(task.completedDate)} ·{" "}
                          {task.completedKm
                            ? `${formatNumberEs(task.completedKm)} km`
                            : ""}{" "}
                          · {formatEur(task.cost || 0)}
                          {task.executor === "diy" && task.timeSpentMinutes
                            ? ` · ${task.timeSpentMinutes} min`
                            : ""}
                        </p>
                      )}

                      {task.partsUsed && (
                        <p className="text-xs text-on-surface bg-surface-container-low rounded-xl px-3 py-2">
                          <strong>Piezas:</strong> {task.partsUsed}
                        </p>
                      )}

                      {task.notes && (
                        <p className="text-xs text-on-surface-variant">
                          {task.notes}
                        </p>
                      )}

                      {task.attachments.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {task.attachments.map((att) => (
                            <a
                              key={att.id}
                              href={att.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container text-[11px] font-semibold text-secondary"
                            >
                              <Paperclip className="w-3 h-3" />
                              <span className="truncate max-w-[140px]">
                                {att.name}
                              </span>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-outline-variant">
                      {task.status === "pendiente" ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setModal({
                                open: true,
                                task,
                                defaultStatus: "realizada",
                              })
                            }
                            className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold"
                          >
                            Marcar realizada
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setModal({
                                open: true,
                                task,
                                defaultStatus: "pendiente",
                              })
                            }
                            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-surface-container text-on-surface text-xs font-semibold"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Editar</span>
                          </button>
                          <Link
                            href={`/guia-ia?tarea=${encodeURIComponent(task.title)}`}
                            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-secondary/15 text-secondary text-xs font-semibold"
                          >
                            <Hammer className="w-3.5 h-3.5" />
                            <span>Cómo hacerlo (IA)</span>
                          </Link>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setModal({ open: true, task })}
                          className="px-4 py-2 rounded-full bg-surface-container text-on-surface text-xs font-semibold"
                        >
                          Editar detalle / factura
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      <LegalFooter />

      {modal.open && activeVehicle && (
        <MaintenanceModal
          vehicle={activeVehicle}
          initial={modal.task}
          defaultStatus={modal.defaultStatus}
          onSave={(saved, nextRecurring) => {
            upsertMaintenance(saved);
            if (nextRecurring) upsertMaintenance(nextRecurring);
            setModal({ open: false, task: null });
          }}
          onClose={() => setModal({ open: false, task: null })}
        />
      )}

      {planOpen && activeVehicle && (
        <MaintenancePlanModal
          vehicle={activeVehicle}
          proActive={state.pro.active}
          onApply={(plannedTasks, mode) => {
            applyMaintenancePlan(activeVehicle.id, plannedTasks, mode);
            setPlanOpen(false);
            setBanner(
              `Plan guardado con ${plannedTasks.length} revisiones programadas.`
            );
          }}
          onClose={() => setPlanOpen(false)}
        />
      )}

      {upToDateModal && activeVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-[24px] bg-surface-container-lowest border border-outline-variant p-6 animate-surface-enter">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant">
              <h3 className="font-display text-lg font-bold text-on-surface">
                Marcar todo al día
              </h3>
              <button
                type="button"
                onClick={() => setUpToDateModal(false)}
                className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={handleConfirmUpToDate}
              className="mt-4 flex flex-col gap-3.5"
            >
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Todas las tareas pendientes de{" "}
                <strong className="text-on-surface">
                  {activeVehicle.brand} {activeVehicle.model}
                </strong>{" "}
                se recalcularán para su próximo ciclo partiendo de estos datos.
              </p>

              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Fecha de puesta al día
                </label>
                <input
                  type="date"
                  value={refDate}
                  onChange={(e) => setRefDate(e.target.value)}
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Kilometraje en esa fecha
                </label>
                <input
                  type="number"
                  value={refKm}
                  onChange={(e) => setRefKm(e.target.value)}
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2 text-sm font-mono"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-on-surface cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveMilestone}
                  onChange={(e) => setSaveMilestone(e.target.checked)}
                />
                <span>
                  Añadir también un registro resumen en el historial
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUpToDateModal(false)}
                  className="px-4 py-2 rounded-full bg-surface-container text-on-surface text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold"
                >
                  Confirmar puesta al día
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function MantenimientoPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Mantenimiento">
          <div className="h-72 rounded-[24px] bg-surface-container animate-pulse" />
        </AppShell>
      }
    >
      <MantenimientoContent />
    </Suspense>
  );
}
