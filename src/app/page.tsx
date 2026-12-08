"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarPlus,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Edit3,
  FileBadge2,
  Fuel,
  Hammer,
  Paperclip,
  Plus,
  ReceiptText,
  Shield,
  Sparkles,
  Wrench,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { LegalFooter } from "@/components/LegalFooter";
import { VehicleFormModal } from "@/components/garage/VehicleFormModal";
import { MaintenanceModal } from "@/components/maintenance/MaintenanceModal";
import { HistoryDetailDrawer } from "@/components/maintenance/HistoryDetailDrawer";
import { useGarage } from "@/lib/store";
import {
  calculateSuggestedNextItv,
  calculateVehicleMetrics,
  daysUntil,
  formatEur,
  formatNumberEs,
  formatShortDate,
} from "@/lib/calculations";
import { downloadIcsReminder } from "@/lib/calendar";
import type { MaintenanceTask, Vehicle } from "@/types/garage";

export default function HomePage() {
  const {
    state,
    hydrated,
    activeVehicle,
    upsertVehicle,
    deleteVehicle,
    upsertMaintenance,
    deleteMaintenance,
    updateVehicleKm,
  } = useGarage();

  const [vehicleModal, setVehicleModal] = useState<{
    open: boolean;
    editing: Vehicle | null;
  }>({ open: false, editing: null });

  const [maintModal, setMaintModal] = useState<{
    open: boolean;
    task: MaintenanceTask | null;
    defaultStatus?: "pendiente" | "realizada";
  }>({ open: false, task: null });

  const [detailTask, setDetailTask] = useState<MaintenanceTask | null>(null);
  const [historyFilter, setHistoryFilter] = useState<"todo" | "taller" | "diy">(
    "todo"
  );
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);

  const [kmQuickEdit, setKmQuickEdit] = useState(false);
  const [kmValue, setKmValue] = useState("");

  const metrics = useMemo(() => {
    if (!activeVehicle) return null;
    return calculateVehicleMetrics(activeVehicle, state);
  }, [activeVehicle, state]);

  const pendingMaintenances = useMemo(() => {
    if (!activeVehicle) return [];
    return state.maintenances
      .filter((m) => m.vehicleId === activeVehicle.id && m.status === "pendiente")
      .sort((a, b) => {
        const aKm =
          typeof a.nextDueKm === "number"
            ? a.nextDueKm - activeVehicle.currentKm
            : 999999;
        const bKm =
          typeof b.nextDueKm === "number"
            ? b.nextDueKm - activeVehicle.currentKm
            : 999999;
        return aKm - bKm;
      });
  }, [activeVehicle, state.maintenances]);

  const completedMaintenances = useMemo(() => {
    if (!activeVehicle) return [];
    return state.maintenances
      .filter((m) => m.vehicleId === activeVehicle.id && m.status === "realizada")
      .filter((m) =>
        historyFilter === "todo" ? true : m.executor === historyFilter
      )
      .sort((a, b) =>
        (b.completedDate || "").localeCompare(a.completedDate || "")
      );
  }, [activeVehicle, state.maintenances, historyFilter]);

  const vehiclePolicy = useMemo(
    () =>
      activeVehicle
        ? state.insurances.find((i) => i.vehicleId === activeVehicle.id) || null
        : null,
    [activeVehicle, state.insurances]
  );

  const nextItvDate = useMemo(() => {
    if (!activeVehicle) return "";
    const latestItv = state.itvs
      .filter((i) => i.vehicleId === activeVehicle.id)
      .sort((a, b) => b.inspectionDate.localeCompare(a.inspectionDate))[0];
    return latestItv?.nextDueDate || calculateSuggestedNextItv(activeVehicle);
  }, [activeVehicle, state.itvs]);

  const vehicleDamagesCount = useMemo(
    () =>
      activeVehicle
        ? state.damages.filter(
            (d) => d.vehicleId === activeVehicle.id && !d.repaired
          ).length
        : 0,
    [activeVehicle, state.damages]
  );

  const vehicleBreakdownsOpen = useMemo(
    () =>
      activeVehicle
        ? state.breakdowns.filter(
            (b) => b.vehicleId === activeVehicle.id && b.status === "abierta"
          ).length
        : 0,
    [activeVehicle, state.breakdowns]
  );

  if (!hydrated) {
    return (
      <AppShell>
        <div className="h-72 rounded-[24px] bg-surface-container animate-pulse" />
      </AppShell>
    );
  }

  const featuredTask = pendingMaintenances[0] || null;
  const remainingUpcoming = pendingMaintenances.slice(1);

  const computeTaskProgress = (task: MaintenanceTask): number => {
    if (!activeVehicle) return 0.5;
    if (
      typeof task.nextDueKm === "number" &&
      typeof task.intervalKm === "number" &&
      task.intervalKm > 0
    ) {
      const remaining = task.nextDueKm - activeVehicle.currentKm;
      const ratio = 1 - remaining / task.intervalKm;
      return Math.min(1, Math.max(0.12, ratio));
    }
    const d = daysUntil(task.nextDueDate);
    if (d !== null) {
      return Math.min(1, Math.max(0.15, 1 - d / 365));
    }
    return 0.65;
  };

  return (
    <AppShell
      title="Mantenimiento e histórico del vehículo"
      onAddVehicle={() => setVehicleModal({ open: true, editing: null })}
    >
      {!activeVehicle || !metrics ? (
        <section className="card-organic p-10 text-center flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center">
            <Car className="w-8 h-8" />
          </div>
          <h1 className="font-headline text-2xl font-bold text-on-surface">
            Añade tu primer coche o moto
          </h1>
          <p className="text-sm text-on-surface-variant max-w-md">
            Lleva al día cada revisión, guarda tus facturas de taller o DIY y
            calcula al instante cuánto te cuesta cada kilómetro.
          </p>
          <button
            type="button"
            onClick={() => setVehicleModal({ open: true, editing: null })}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary font-semibold text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Añadir vehículo</span>
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* COLUMNA IZQUIERDA (5 cols): Ficha visual del vehículo + accesos a subpantallas */}
          <section
            aria-label="Vehículo activo"
            className="lg:col-span-5 flex flex-col gap-4 animate-reveal"
          >
            <article className="group relative rounded-[28px] overflow-hidden bg-[#1A1C1D] text-white photo-zoom-wrap">
              <img
                src={activeVehicle.photoUrl || "/images/car-hero.jpg"}
                alt={`${activeVehicle.brand} ${activeVehicle.model}`}
                className="w-full h-72 object-cover opacity-95"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#121315] via-[#121315]/60 to-transparent" />

              {/* Píldoras superiores */}
              <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs px-3 py-1 rounded-full bg-white text-[#1A1C1D] font-semibold tabular-nums">
                    {activeVehicle.plate}
                  </span>
                  <span className="font-mono text-xs px-3 py-1 rounded-full bg-primary text-on-primary font-semibold tabular-nums">
                    {formatNumberEs(metrics.costPerKm, 2)} €/km
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setVehicleModal({ open: true, editing: activeVehicle })
                  }
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-black/50 backdrop-blur-md text-white text-xs font-semibold hover:bg-black/70 transition-colors"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Ficha</span>
                </button>
              </div>

              {/* Pie de foto */}
              <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-white/90 bg-black/45 backdrop-blur-sm px-2.5 py-1 rounded-full w-fit mb-1.5 truncate">
                    Adq. {formatShortDate(activeVehicle.purchaseDate)} ·{" "}
                    {activeVehicle.ownerName}
                  </p>
                  <h1 className="font-headline text-2xl sm:text-[26px] font-bold text-white leading-tight">
                    {activeVehicle.brand} {activeVehicle.model}{" "}
                    <span className="font-normal text-white/80 text-lg">
                      {activeVehicle.version}
                    </span>
                  </h1>
                  <p className="font-mono text-lg text-white/95 tabular-nums mt-1">
                    {formatNumberEs(activeVehicle.currentKm)} km
                  </p>
                </div>

                {kmQuickEdit ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const n = Number(kmValue);
                      if (!Number.isNaN(n) && n >= 0) {
                        updateVehicleKm(activeVehicle.id, n);
                      }
                      setKmQuickEdit(false);
                    }}
                    className="flex items-center gap-1 bg-white rounded-full p-1 shrink-0"
                  >
                    <input
                      type="number"
                      value={kmValue}
                      onChange={(e) => setKmValue(e.target.value)}
                      className="w-24 px-2.5 py-1 text-xs font-mono text-[#1A1C1D] rounded-full focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1 rounded-full bg-primary text-on-primary text-xs font-semibold"
                    >
                      OK
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setKmValue(String(activeVehicle.currentKm));
                      setKmQuickEdit(true);
                    }}
                    className="px-3.5 py-2 rounded-full bg-white text-[#1A1C1D] text-xs font-semibold shrink-0 hover:bg-white/90 transition-colors"
                  >
                    Editar km
                  </button>
                )}
              </div>
            </article>

            {/* Resumen de salud en 3 mini cifras */}
            <div className="card-organic p-4 grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-[11px] font-semibold text-on-surface-variant">
                  Consumo real
                </p>
                <p className="font-mono text-sm font-bold text-secondary tabular-nums mt-0.5 flex items-center justify-center gap-1">
                  <Fuel className="w-3.5 h-3.5" />
                  <span>
                    {metrics.avgConsumptionL100 !== null
                      ? `${formatNumberEs(metrics.avgConsumptionL100, 1)} L`
                      : "—"}
                  </span>
                </p>
              </div>
              <div className="border-x border-outline-variant">
                <p className="text-[11px] font-semibold text-on-surface-variant">
                  Próxima ITV
                </p>
                <p className="font-mono text-sm font-bold text-on-surface tabular-nums mt-0.5">
                  {formatShortDate(nextItvDate)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-on-surface-variant">
                  Etiqueta
                </p>
                <p className="font-mono text-sm font-bold text-success mt-0.5">
                  DGT {activeVehicle.dgtLabel || "N/D"}
                </p>
              </div>
            </div>

            {/* 4 accesos rápidos a subpantallas (idénticos a Diseño de Mantenimiento) */}
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/gastos?tab=seguros"
                className="card-organic card-interactive p-4 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface">
                    Seguros &amp; IVTM
                  </p>
                  <p className="text-xs text-on-surface-variant truncate mt-0.5">
                    {vehiclePolicy
                      ? `${vehiclePolicy.company} · ${formatShortDate(
                          vehiclePolicy.endDate
                        )}`
                      : "Añadir póliza"}
                  </p>
                </div>
                <Shield className="w-5 h-5 text-secondary shrink-0" />
              </Link>

              <Link
                href="/gastos"
                className="card-organic card-interactive p-4 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface">
                    Gastos totales
                  </p>
                  <p className="font-mono text-xs font-bold text-primary tabular-nums mt-0.5">
                    {formatEur(metrics.totalRunningCost, 0)}
                  </p>
                </div>
                <ReceiptText className="w-5 h-5 text-primary shrink-0" />
              </Link>

              <Link
                href="/averias"
                className="card-organic card-interactive p-4 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface">
                    Daños y averías
                  </p>
                  <p className="text-xs text-on-surface-variant truncate mt-0.5">
                    {vehicleDamagesCount} daños · {vehicleBreakdownsOpen} averías
                  </p>
                </div>
                <AlertTriangle className="w-5 h-5 text-warning shrink-0" />
              </Link>

              <Link
                href="/pasaporte"
                className="rounded-[24px] bg-inverse-surface text-inverse-on-surface p-4 flex items-center justify-between gap-2 card-interactive"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold">Pasaporte &amp; Tasar</p>
                  <p className="font-mono text-xs text-inverse-primary tabular-nums mt-0.5">
                    QR + Tasación IA
                  </p>
                </div>
                <FileBadge2 className="w-5 h-5 text-inverse-primary shrink-0" />
              </Link>
            </div>
          </section>

          {/* COLUMNA DERECHA (7 cols): MANTENIMIENTO E HISTÓRICO COMO PROTAGONISTAS */}
          <section
            aria-label="Mantenimiento e histórico"
            className="lg:col-span-7 flex flex-col gap-5"
          >
            {/* 1. Próximo mantenimiento destacado */}
            <article className="rounded-[28px] border border-outline-variant bg-gradient-to-br from-surface-container-lowest via-surface-container-lowest to-surface-variant/35 p-6 flex flex-col gap-4 animate-reveal delay-1">
              {featuredTask ? (
                <>
                  <header className="flex items-start justify-between gap-3">
                    <div>
                      <span
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold mb-2 ${
                          typeof featuredTask.nextDueKm === "number" &&
                          featuredTask.nextDueKm - activeVehicle.currentKm <= 0
                            ? "bg-primary text-on-primary"
                            : "bg-warning text-on-warning"
                        }`}
                      >
                        {typeof featuredTask.nextDueKm === "number"
                          ? featuredTask.nextDueKm - activeVehicle.currentKm <= 0
                            ? `Revisión vencida (${formatNumberEs(
                                Math.abs(
                                  featuredTask.nextDueKm -
                                    activeVehicle.currentKm
                                )
                              )} km)`
                            : `Próxima revisión · En ${formatNumberEs(
                                featuredTask.nextDueKm - activeVehicle.currentKm
                              )} km`
                          : `Próxima revisión · ${formatShortDate(
                              featuredTask.nextDueDate
                            )}`}
                      </span>
                      <h2 className="font-headline text-2xl sm:text-[28px] font-bold text-on-surface leading-tight">
                        {featuredTask.title}
                      </h2>
                    </div>
                    <div className="w-12 h-12 rounded-full bg-surface-variant text-primary flex items-center justify-center shrink-0">
                      <Wrench className="w-6 h-6" />
                    </div>
                  </header>

                  {/* Barra de vida útil animada */}
                  <div className="flex flex-col gap-1.5">
                    <div className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary animate-progress-bar"
                        style={{
                          width: `${Math.round(
                            computeTaskProgress(featuredTask) * 100
                          )}%`,
                        }}
                      />
                    </div>
                    <div className="flex justify-between font-mono text-[11px] text-on-surface-variant tabular-nums">
                      <span>
                        Última:{" "}
                        {featuredTask.lastDoneKm
                          ? `${formatNumberEs(featuredTask.lastDoneKm)} km`
                          : "Inicial"}
                      </span>
                      <span>
                        Objetivo:{" "}
                        {featuredTask.nextDueKm
                          ? `${formatNumberEs(featuredTask.nextDueKm)} km`
                          : formatShortDate(featuredTask.nextDueDate)}
                      </span>
                    </div>
                  </div>

                  <p className="text-sm text-on-surface-variant">
                    Márcala como hecha en taller (adjuntando factura) o por tu
                    cuenta con nuestra guía IA, piezas y tutoriales.
                  </p>

                  <footer className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setMaintModal({
                          open: true,
                          task: featuredTask,
                          defaultStatus: "realizada",
                        })
                      }
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-transform duration-150 hover:-translate-y-0.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Marcar realizada</span>
                    </button>

                    <Link
                      href={`/guia-ia?tarea=${encodeURIComponent(
                        featuredTask.title
                      )}`}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-secondary text-on-secondary text-sm font-semibold hover:opacity-95 transition-transform duration-150 hover:-translate-y-0.5"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Guía IA DIY (Autodoc · YouTube)</span>
                    </Link>

                    {featuredTask.nextDueDate && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadIcsReminder({
                            title: `${activeVehicle.brand} ${activeVehicle.model}: ${featuredTask.title}`,
                            description:
                              featuredTask.notes || "Mantenimiento programado",
                            dateIso: featuredTask.nextDueDate!,
                          })
                        }
                        className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-secondary hover:bg-surface-container-high"
                        title="Añadir al calendario"
                      >
                        <CalendarPlus className="w-4 h-4" />
                      </button>
                    )}
                  </footer>
                </>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-success/15 text-success flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="font-headline text-xl font-bold text-on-surface">
                        Revisiones al día
                      </h2>
                      <p className="text-sm text-on-surface-variant">
                        No tienes mantenimientos pendientes ahora mismo.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setMaintModal({
                        open: true,
                        task: null,
                        defaultStatus: "pendiente",
                      })
                    }
                    className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold shrink-0"
                  >
                    + Programar revisión
                  </button>
                </div>
              )}

              {/* Otras revisiones programadas desplegables */}
              {remainingUpcoming.length > 0 && (
                <div className="pt-3 border-t border-outline-variant/60">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setShowAllUpcoming((v) => !v)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant hover:text-on-surface"
                    >
                      {showAllUpcoming ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                      <span>
                        Otras {remainingUpcoming.length} revisiones programadas
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setMaintModal({
                          open: true,
                          task: null,
                          defaultStatus: "pendiente",
                        })
                      }
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      + Programar otra
                    </button>
                  </div>

                  {showAllUpcoming && (
                    <div className="mt-3 flex flex-col gap-2">
                      {remainingUpcoming.map((t) => (
                        <div
                          key={t.id}
                          className="rounded-2xl bg-surface-container-low px-4 py-3 flex items-center justify-between gap-3"
                        >
                          <div>
                            <p className="text-sm font-semibold text-on-surface">
                              {t.title}
                            </p>
                            <p className="font-mono text-xs text-on-surface-variant">
                              {typeof t.nextDueKm === "number"
                                ? `En ${formatNumberEs(
                                    t.nextDueKm - activeVehicle.currentKm
                                  )} km`
                                : formatShortDate(t.nextDueDate)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/guia-ia?tarea=${encodeURIComponent(t.title)}`}
                              className="px-3 py-1.5 rounded-full bg-secondary/15 text-secondary text-xs font-semibold"
                            >
                              Guía IA
                            </Link>
                            <button
                              type="button"
                              onClick={() =>
                                setMaintModal({
                                  open: true,
                                  task: t,
                                  defaultStatus: "realizada",
                                })
                              }
                              className="px-3 py-1.5 rounded-full bg-primary text-on-primary text-xs font-semibold"
                            >
                              Hecho
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </article>

            {/* 2. Histórico de mantenimiento (Línea de tiempo visual y clicable) */}
            <article className="card-organic p-6 flex flex-col gap-4 animate-reveal delay-2">
              <header className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-headline text-xl font-bold text-on-surface">
                    Histórico de mantenimiento
                  </h2>
                  <p className="text-xs text-on-surface-variant">
                    Toca cualquier registro para ver factura, piezas o editarlo
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href="/mantenimiento"
                    className="px-3.5 py-2 rounded-full bg-surface-container-low border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container"
                  >
                    Ver todo
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      setMaintModal({
                        open: true,
                        task: null,
                        defaultStatus: "realizada",
                      })
                    }
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Añadir al histórico</span>
                  </button>
                </div>
              </header>

              {/* Filtros rápidos del histórico */}
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-surface-container w-fit">
                {[
                  { id: "todo" as const, label: "Todo" },
                  { id: "taller" as const, label: "En taller" },
                  { id: "diy" as const, label: "Hecho por mí (DIY)" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setHistoryFilter(f.id)}
                    className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                      historyFilter === f.id
                        ? "bg-surface-container-lowest text-on-surface"
                        : "text-on-surface-variant"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {completedMaintenances.length === 0 ? (
                <div className="rounded-2xl bg-surface-container-low p-6 text-center text-xs text-on-surface-variant">
                  Aún no hay registros en este filtro. Pulsa &ldquo;Añadir al
                  histórico&rdquo; para guardar una factura de taller o una
                  revisión DIY.
                </div>
              ) : (
                <ul className="flex flex-col gap-2.5">
                  {completedMaintenances.map((item) => {
                    const isDiy = item.executor === "diy";
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => setDetailTask(item)}
                          className="w-full text-left rounded-[18px] bg-surface-container-low hover:bg-surface-container p-4 flex items-center justify-between gap-3 transition-all duration-150 hover:-translate-y-0.5"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                                isDiy
                                  ? "bg-secondary text-on-secondary"
                                  : "bg-primary/15 text-primary"
                              }`}
                            >
                              {isDiy ? (
                                <Hammer className="w-4 h-4" />
                              ) : (
                                <Wrench className="w-4 h-4" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-semibold text-sm text-on-surface truncate">
                                  {item.title}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                                    isDiy
                                      ? "bg-surface-container-lowest border-outline-variant text-secondary"
                                      : "bg-surface-container-lowest border-outline-variant text-primary"
                                  }`}
                                >
                                  {isDiy
                                    ? "Hecho por mí"
                                    : item.workshopName || "Taller"}
                                </span>
                                {item.attachments.length > 0 && (
                                  <Paperclip className="w-3.5 h-3.5 text-secondary shrink-0" />
                                )}
                              </div>
                              <p className="font-mono text-xs text-on-surface-variant tabular-nums mt-0.5">
                                {formatShortDate(item.completedDate)}
                                {item.completedKm
                                  ? ` · ${formatNumberEs(item.completedKm)} km`
                                  : ""}
                                {isDiy && item.timeSpentMinutes
                                  ? ` · ${item.timeSpentMinutes} min`
                                  : ""}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono text-sm font-bold text-on-surface tabular-nums">
                              {formatEur(item.cost || 0)}
                            </span>
                            <ChevronRight className="w-4 h-4 text-on-surface-variant" />
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </article>
          </section>
        </div>
      )}

      <LegalFooter />

      {vehicleModal.open && (
        <VehicleFormModal
          initial={vehicleModal.editing}
          defaultOwnerName={state.userName}
          onSave={(v) => {
            upsertVehicle(v);
            setVehicleModal({ open: false, editing: null });
          }}
          onDelete={(id) => {
            deleteVehicle(id);
            setVehicleModal({ open: false, editing: null });
          }}
          onClose={() => setVehicleModal({ open: false, editing: null })}
        />
      )}

      {maintModal.open && activeVehicle && (
        <MaintenanceModal
          vehicle={activeVehicle}
          initial={maintModal.task}
          defaultStatus={maintModal.defaultStatus}
          onSave={(task, nextTask) => {
            upsertMaintenance(task);
            if (nextTask) upsertMaintenance(nextTask);
            setMaintModal({ open: false, task: null });
          }}
          onClose={() => setMaintModal({ open: false, task: null })}
        />
      )}

      {activeVehicle && (
        <HistoryDetailDrawer
          task={detailTask}
          vehicleLabel={`${activeVehicle.brand} ${activeVehicle.model} · ${activeVehicle.plate}`}
          onClose={() => setDetailTask(null)}
          onEdit={(t) =>
            setMaintModal({ open: true, task: t, defaultStatus: "realizada" })
          }
          onDelete={(id) => deleteMaintenance(id)}
        />
      )}
    </AppShell>
  );
}
