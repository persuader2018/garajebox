"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarPlus,
  CheckCircle2,
  Hammer,
  Paperclip,
  Plus,
  Sparkles,
  Trash2,
  Wrench,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { LegalFooter } from "@/components/LegalFooter";
import { MaintenanceModal } from "@/components/maintenance/MaintenanceModal";
import { useGarage } from "@/lib/store";
import {
  daysUntil,
  formatEur,
  formatNumberEs,
  formatShortDate,
} from "@/lib/calculations";
import { downloadIcsReminder } from "@/lib/calendar";
import type { MaintenanceTask } from "@/types/garage";

export default function MantenimientoPage() {
  const { state, activeVehicle, upsertMaintenance, deleteMaintenance } =
    useGarage();
  const [filter, setFilter] = useState<"todas" | "pendiente" | "realizada">(
    "todas"
  );
  const [modal, setModal] = useState<{
    open: boolean;
    task: MaintenanceTask | null;
    defaultStatus?: "pendiente" | "realizada";
  }>({ open: false, task: null });

  const tasks = useMemo(() => {
    if (!activeVehicle) return [];
    return state.maintenances
      .filter((m) => m.vehicleId === activeVehicle.id)
      .filter((m) => (filter === "todas" ? true : m.status === filter));
  }, [activeVehicle, state.maintenances, filter]);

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
          <section className="relative rounded-[28px] overflow-hidden bg-[#1A1C1D] text-white photo-zoom-wrap animate-reveal">
            <img
              src="/images/workshop-editorial.jpg"
              alt="Banco de taller privado GarajeBox"
              className="w-full h-44 sm:h-52 object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#121315]/95 via-[#121315]/75 to-transparent" />
            <div className="absolute inset-0 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#FFB2B7]">
                  {activeVehicle.brand} {activeVehicle.model} ·{" "}
                  {formatNumberEs(activeVehicle.currentKm)} km
                </span>
                <h1 className="font-headline text-2xl sm:text-3xl font-bold text-white mt-1">
                  Plan e histórico de mantenimiento
                </h1>
                <p className="text-xs sm:text-sm text-white/85 mt-1 max-w-xl">
                  Programa revisiones por km o fecha y guarda cada intervención
                  en taller o hecha por ti (DIY) con sus facturas y fotos.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <Link
                  href="/guia-ia"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-secondary text-on-secondary text-xs font-semibold"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Guía IA DIY</span>
                </Link>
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

          {tasks.length === 0 ? (
            <div className="card-organic p-8 text-center flex flex-col items-center gap-3">
              <Wrench className="w-8 h-8 text-on-surface-variant" />
              <p className="text-sm text-on-surface-variant">
                No hay tareas de mantenimiento en este filtro.
              </p>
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
                        <p className="font-mono text-xs text-on-surface-variant tabular-nums">
                          Objetivo:{" "}
                          {task.nextDueKm
                            ? `${formatNumberEs(task.nextDueKm)} km`
                            : "— km"}{" "}
                          ·{" "}
                          {task.nextDueDate
                            ? formatShortDate(task.nextDueDate)
                            : "Sin fecha"}
                        </p>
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
                          <Link
                            href={`/guia-ia?tarea=${encodeURIComponent(task.title)}`}
                            className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-secondary/15 text-secondary text-xs font-semibold"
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
    </AppShell>
  );
}
