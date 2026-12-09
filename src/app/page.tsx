"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Car,
  CheckCircle2,
  ChevronRight,
  Crown,
  Edit3,
  FileBadge2,
  Hammer,
  Play,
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
    loadDemoData,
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
  const [kmQuickEdit, setKmQuickEdit] = useState(false);
  const [kmValue, setKmValue] = useState("");
  const [newVehicleBanner, setNewVehicleBanner] = useState<string | null>(null);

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

  const recentCompleted = useMemo(() => {
    if (!activeVehicle) return [];
    return state.maintenances
      .filter((m) => m.vehicleId === activeVehicle.id && m.status === "realizada")
      .sort((a, b) =>
        (b.completedDate || "").localeCompare(a.completedDate || "")
      )
      .slice(0, 3);
  }, [activeVehicle, state.maintenances]);

  const nextItvDate = useMemo(() => {
    if (!activeVehicle) return "";
    const latestItv = state.itvs
      .filter((i) => i.vehicleId === activeVehicle.id)
      .sort((a, b) => b.inspectionDate.localeCompare(a.inspectionDate))[0];
    return latestItv?.nextDueDate || calculateSuggestedNextItv(activeVehicle);
  }, [activeVehicle, state.itvs]);

  if (!hydrated) {
    return (
      <AppShell>
        <div className="h-72 rounded-[24px] bg-surface-container animate-pulse" />
      </AppShell>
    );
  }

  const featuredTask = pendingMaintenances[0] || null;

  const computeTaskProgress = (task: MaintenanceTask): number => {
    if (!activeVehicle) return 0.5;
    if (
      typeof task.nextDueKm === "number" &&
      typeof task.intervalKm === "number" &&
      task.intervalKm > 0
    ) {
      const remaining = task.nextDueKm - activeVehicle.currentKm;
      return Math.min(1, Math.max(0.12, 1 - remaining / task.intervalKm));
    }
    const d = daysUntil(task.nextDueDate);
    if (d !== null) {
      return Math.min(1, Math.max(0.15, 1 - d / 365));
    }
    return 0.65;
  };

  return (
    <AppShell
      onAddVehicle={() => setVehicleModal({ open: true, editing: null })}
    >
      {!activeVehicle || !metrics ? (
        /* === BIENVENIDA LIMPIA CUANDO EL GARAJE ESTÁ VACÍO === */
        <div className="flex flex-col gap-6 animate-reveal">
          <section className="relative rounded-[32px] overflow-hidden bg-[#121318] text-white min-h-[420px] flex flex-col justify-end p-6 sm:p-10 photo-zoom-wrap">
            <img
              src="/images/login-hero.jpg"
              alt="Tu coche y tu moto en GarajeBox"
              className="absolute inset-0 w-full h-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C10] via-[#0B0C10]/65 to-transparent" />

            <div className="relative z-10 max-w-xl flex flex-col gap-4">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-semibold w-fit">
                <Car className="w-3.5 h-3.5" />
                <span>Coches, motos y furgonetas</span>
              </span>

              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1]">
                Tu garaje, limpio y sin papeles.
              </h1>

              <p className="text-sm sm:text-base text-white/80 leading-relaxed">
                Empieza añadiendo tu primer vehículo para controlar revisiones,
                facturas, seguros, ITV y el coste real por kilómetro.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setVehicleModal({ open: true, editing: null })
                  }
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-primary text-on-primary text-sm font-bold shadow-lg hover:bg-primary-container transition-transform active:scale-95"
                >
                  <Plus className="w-4 h-4" />
                  <span>Añadir mi primer vehículo</span>
                </button>

                <button
                  type="button"
                  onClick={loadDemoData}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-sm font-semibold hover:bg-white/25 transition-colors"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Ver demo interactiva</span>
                </button>
              </div>
            </div>
          </section>

          {/* Tarjeta PRO Obsidian en portada vacía */}
          <section className="pro-surface-premium rounded-[28px] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl pro-pill-glass flex items-center justify-center shrink-0">
                <Crown className="w-5 h-5 text-[#38BDF8]" />
              </div>
              <div>
                <p className="font-display text-lg font-bold text-white">
                  GarajeBox PRO con IA · 3 meses gratis
                </p>
                <p className="text-xs text-white/70 mt-0.5">
                  Guías DIY paso a paso, lectura de pólizas, pasaporte QR y
                  tasación inteligente.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href="/login"
                className="px-4 py-2.5 rounded-full pro-pill-glass text-xs font-semibold"
              >
                Iniciar sesión
              </Link>
              <Link
                href="/cuenta#pro"
                className="pro-btn-premium px-5 py-2.5 rounded-full text-xs"
              >
                Descubrir PRO
              </Link>
            </div>
          </section>
        </div>
      ) : (
        /* === VISTA PRINCIPAL AIREADA CON VEHÍCULO ACTIVO === */
        <div className="flex flex-col gap-5">
          {newVehicleBanner && (
            <div className="rounded-[24px] pro-surface-premium p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl pro-pill-glass flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5 text-[#38BDF8]" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">
                    ¿Generamos el plan de mantenimiento de tu {newVehicleBanner}?
                  </p>
                  <p className="text-xs text-white/75">
                    Calculado automáticamente según marca, modelo, motor y kilómetros actuales.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href="/mantenimiento?plan=1"
                  className="pro-btn-premium px-4 py-2 rounded-full text-xs"
                >
                  Generar plan ahora
                </Link>
                <button
                  type="button"
                  onClick={() => setNewVehicleBanner(null)}
                  className="px-3 py-2 rounded-full pro-pill-glass text-xs font-semibold"
                >
                  Más tarde
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* COLUMNA IZQUIERDA (5 cols): Ficha visual limpia */}
          <section className="lg:col-span-5 flex flex-col gap-4 animate-reveal">
            <article className="relative rounded-[28px] overflow-hidden bg-[#121318] text-white photo-zoom-wrap shadow-sm">
              <img
                src={activeVehicle.photoUrl || "/images/car-hero.jpg"}
                alt={`${activeVehicle.brand} ${activeVehicle.model}`}
                className="w-full h-64 sm:h-72 object-cover opacity-95"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C10] via-[#0B0C10]/55 to-transparent" />

              <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                <span className="font-mono text-xs px-3 py-1 rounded-full bg-white/95 text-[#1D1D1F] font-semibold tabular-nums">
                  {activeVehicle.plate}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setVehicleModal({ open: true, editing: activeVehicle })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/50 backdrop-blur-md text-white text-xs font-semibold hover:bg-black/70"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Editar</span>
                </button>
              </div>

              <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold text-white leading-tight">
                    {activeVehicle.brand} {activeVehicle.model}
                  </h1>
                  <p className="text-xs text-white/75 mt-0.5">
                    {[
                      activeVehicle.engine,
                      activeVehicle.version || activeVehicle.year,
                      activeVehicle.ownerName,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="font-mono text-xl font-bold text-white tabular-nums mt-2">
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
                      className="w-24 px-2.5 py-1 text-xs font-mono text-[#1D1D1F] rounded-full focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="px-3 py-1 rounded-full bg-primary text-on-primary text-xs font-bold"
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
                    className="px-4 py-2 rounded-full bg-white text-[#1D1D1F] text-xs font-bold shrink-0 hover:bg-white/90"
                  >
                    Editar km
                  </button>
                )}
              </div>
            </article>

            {/* 3 Cifras esenciales */}
            <div className="card-organic p-4 grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-[11px] font-medium text-on-surface-variant">
                  Coste / km
                </p>
                <p className="font-mono text-sm font-bold text-primary tabular-nums mt-0.5">
                  {formatNumberEs(metrics.costPerKm, 2)} €
                </p>
              </div>
              <div className="border-x border-outline-variant">
                <p className="text-[11px] font-medium text-on-surface-variant">
                  Consumo
                </p>
                <p className="font-mono text-sm font-bold text-secondary tabular-nums mt-0.5">
                  {metrics.avgConsumptionL100 !== null
                    ? `${formatNumberEs(metrics.avgConsumptionL100, 1)} L`
                    : "—"}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-on-surface-variant">
                  Próxima ITV
                </p>
                <p className="font-mono text-sm font-bold text-on-surface tabular-nums mt-0.5">
                  {formatShortDate(nextItvDate)}
                </p>
              </div>
            </div>

            {/* Submenús limpios (sin densidad de texto) */}
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/mantenimiento"
                className="card-organic card-interactive p-4 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-bold text-on-surface">
                    Mantenimiento
                  </p>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Plan e historial
                  </p>
                </div>
                <Wrench className="w-5 h-5 text-primary shrink-0" />
              </Link>

              <Link
                href="/gastos?tab=seguros"
                className="card-organic card-interactive p-4 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-bold text-on-surface">
                    Seguros e ITV
                  </p>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Póliza y guantera
                  </p>
                </div>
                <Shield className="w-5 h-5 text-secondary shrink-0" />
              </Link>

              <Link
                href="/gastos"
                className="card-organic card-interactive p-4 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-bold text-on-surface">Gastos</p>
                  <p className="font-mono text-xs font-semibold text-primary mt-0.5">
                    {formatEur(metrics.totalRunningCost, 0)}
                  </p>
                </div>
                <ReceiptText className="w-5 h-5 text-primary shrink-0" />
              </Link>

              <Link
                href="/averias"
                className="card-organic card-interactive p-4 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-bold text-on-surface">
                    Daños y averías
                  </p>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Fotos y fallos
                  </p>
                </div>
                <AlertTriangle className="w-5 h-5 text-warning shrink-0" />
              </Link>
            </div>
          </section>

          {/* COLUMNA DERECHA (7 cols): Próximo mantenimiento + Histórico reciente + PRO Obsidian */}
          <section className="lg:col-span-7 flex flex-col gap-5">
            {/* Próximo mantenimiento */}
            <article className="card-organic p-6 flex flex-col gap-4 animate-reveal delay-1">
              {featuredTask ? (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-bold mb-2 ${
                          typeof featuredTask.nextDueKm === "number" &&
                          featuredTask.nextDueKm - activeVehicle.currentKm <= 0
                            ? "bg-primary text-on-primary"
                            : "bg-warning/15 text-warning"
                        }`}
                      >
                        {typeof featuredTask.nextDueKm === "number"
                          ? featuredTask.nextDueKm - activeVehicle.currentKm <= 0
                            ? "Revisión vencida"
                            : `En ${formatNumberEs(
                                featuredTask.nextDueKm - activeVehicle.currentKm
                              )} km`
                          : formatShortDate(featuredTask.nextDueDate)}
                      </span>
                      <h2 className="font-display text-2xl font-bold text-on-surface">
                        {featuredTask.title}
                      </h2>
                    </div>
                    <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Wrench className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary animate-progress-bar"
                      style={{
                        width: `${Math.round(
                          computeTaskProgress(featuredTask) * 100
                        )}%`,
                      }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setMaintModal({
                          open: true,
                          task: featuredTask,
                          defaultStatus: "realizada",
                        })
                      }
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Marcar realizada</span>
                    </button>

                    <Link
                      href={`/guia-ia?tarea=${encodeURIComponent(
                        featuredTask.title
                      )}`}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111827] text-white text-xs font-bold hover:opacity-90"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>Cómo hacerlo (IA)</span>
                    </Link>
                  </div>
                </>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-on-surface">
                      Revisiones al día
                    </h2>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      Sin tareas pendientes. Genera el plan recomendado por marca
                      y motor o añade una revisión manual.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <Link
                      href="/mantenimiento?plan=1"
                      className="pro-btn-premium inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Generar plan</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        setMaintModal({
                          open: true,
                          task: null,
                          defaultStatus: "pendiente",
                        })
                      }
                      className="px-4 py-2.5 rounded-full bg-primary text-on-primary text-xs font-bold shrink-0"
                    >
                      + Programar
                    </button>
                  </div>
                </div>
              )}
            </article>

            {/* Histórico reciente limpio (máx 3) */}
            <article className="card-organic p-6 flex flex-col gap-3.5 animate-reveal delay-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-on-surface">
                  Histórico reciente
                </h2>
                <Link
                  href="/mantenimiento"
                  className="inline-flex items-center gap-1 text-xs font-bold text-secondary hover:underline"
                >
                  <span>Ver todo</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {recentCompleted.length === 0 ? (
                <p className="text-xs text-on-surface-variant py-2">
                  Todavía no has guardado ninguna revisión. Pulsa &ldquo;+
                  Añadir&rdquo; arriba para registrar la primera.
                </p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {recentCompleted.map((item) => {
                    const isDiy = item.executor === "diy";
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => setDetailTask(item)}
                          className="w-full text-left rounded-2xl bg-surface-container-low hover:bg-surface-container px-4 py-3 flex items-center justify-between gap-3 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                                isDiy
                                  ? "bg-secondary/15 text-secondary"
                                  : "bg-primary/10 text-primary"
                              }`}
                            >
                              {isDiy ? (
                                <Hammer className="w-4 h-4" />
                              ) : (
                                <Wrench className="w-4 h-4" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-sm text-on-surface truncate">
                                {item.title}
                              </p>
                              <p className="font-mono text-xs text-on-surface-variant">
                                {formatShortDate(item.completedDate)} ·{" "}
                                {isDiy ? "Hecho por mí" : item.workshopName || "Taller"}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="font-mono text-sm font-bold text-on-surface">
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

            {/* Tarjeta Obsidian Titanium para Módulos PRO */}
            <article className="pro-surface-premium rounded-[28px] p-6 flex flex-col gap-4 animate-reveal delay-3">
              <div className="flex items-center justify-between gap-3">
                <span className="pro-pill-glass px-3 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>{state.pro.active ? "PRO ACTIVO" : "GARAJEBOX PRO"}</span>
                </span>
                <span className="text-xs text-white/65">Gemini IA</span>
              </div>

              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Herramientas inteligentes para tu vehículo
                </h2>
                <p className="text-xs text-white/75 mt-1">
                  Guías DIY con piezas y vídeos, pasaporte QR para vender y
                  tasación de mercado.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Link
                  href="/guia-ia"
                  className="pro-btn-premium inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Guía IA DIY</span>
                </Link>
                <Link
                  href="/pasaporte"
                  className="pro-pill-glass inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold hover:bg-white/20 transition-colors"
                >
                  <FileBadge2 className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>Pasaporte y Tasación</span>
                </Link>
              </div>
            </article>
          </section>
          </div>
        </div>
      )}

      <LegalFooter />

      {vehicleModal.open && (
        <VehicleFormModal
          initial={vehicleModal.editing}
          defaultOwnerName={state.userName}
          onSave={(v) => {
            const isNew = !vehicleModal.editing;
            upsertVehicle(v);
            setVehicleModal({ open: false, editing: null });
            if (isNew) {
              setNewVehicleBanner(`${v.brand} ${v.model}`);
            }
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
