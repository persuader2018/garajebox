"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarPlus,
  Car,
  CheckCircle2,
  Edit3,
  FileBadge2,
  Fuel,
  Gauge,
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
import { useGarage } from "@/lib/store";
import {
  buildVehicleAlerts,
  calculateSuggestedNextItv,
  calculateVehicleMetrics,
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
    updateVehicleKm,
  } = useGarage();

  const [vehicleModal, setVehicleModal] = useState<{
    open: boolean;
    editing: Vehicle | null;
  }>({ open: false, editing: null });

  const [maintModal, setMaintModal] = useState<{
    open: boolean;
    task: MaintenanceTask | null;
  }>({ open: false, task: null });

  const [kmQuickEdit, setKmQuickEdit] = useState(false);
  const [kmValue, setKmValue] = useState("");
  const [activeTab, setActiveTab] = useState<
    "taller" | "seguros" | "averias" | "gastos"
  >("taller");

  const metrics = useMemo(() => {
    if (!activeVehicle) return null;
    return calculateVehicleMetrics(activeVehicle, state);
  }, [activeVehicle, state]);

  const alerts = useMemo(() => {
    if (!activeVehicle) return [];
    return buildVehicleAlerts(activeVehicle, state);
  }, [activeVehicle, state]);

  const pendingMaintenances = useMemo(
    () =>
      activeVehicle
        ? state.maintenances.filter(
            (m) => m.vehicleId === activeVehicle.id && m.status === "pendiente"
          )
        : [],
    [activeVehicle, state.maintenances]
  );

  const vehiclePolicies = useMemo(
    () =>
      activeVehicle
        ? state.insurances.filter((i) => i.vehicleId === activeVehicle.id)
        : [],
    [activeVehicle, state.insurances]
  );

  const vehicleTaxes = useMemo(
    () =>
      activeVehicle
        ? state.taxes.filter((t) => t.vehicleId === activeVehicle.id)
        : [],
    [activeVehicle, state.taxes]
  );

  const vehicleDamages = useMemo(
    () =>
      activeVehicle
        ? state.damages.filter((d) => d.vehicleId === activeVehicle.id)
        : [],
    [activeVehicle, state.damages]
  );

  const vehicleBreakdowns = useMemo(
    () =>
      activeVehicle
        ? state.breakdowns.filter((b) => b.vehicleId === activeVehicle.id)
        : [],
    [activeVehicle, state.breakdowns]
  );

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
        <div className="h-64 rounded-[24px] bg-surface-container animate-pulse" />
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Resumen de tu garaje"
      onAddVehicle={() => setVehicleModal({ open: true, editing: null })}
    >
      {!activeVehicle || !metrics ? (
        <section className="card-organic p-10 text-center flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center">
            <Car className="w-7 h-7" />
          </div>
          <h1 className="font-headline text-2xl font-bold text-on-surface">
            Añade tu primer coche o moto
          </h1>
          <p className="text-sm text-on-surface-variant max-w-md">
            Empieza registrando un vehículo para llevar sus revisiones, seguros,
            impuestos, averías, daños, consumo real y pasaporte de venta.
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
        <>
          {/* Hero del vehículo activo */}
          <article className="relative rounded-[24px] overflow-hidden bg-inverse-surface text-inverse-on-surface photo-zoom-wrap animate-surface-enter">
            <img
              src={activeVehicle.photoUrl || "/images/car-hero.jpg"}
              alt={`${activeVehicle.brand} ${activeVehicle.model}`}
              className="w-full h-64 sm:h-72 object-cover opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#121315] via-[#121315]/60 to-transparent" />

            <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full bg-black/55 backdrop-blur-md text-white font-mono text-xs uppercase tracking-wider">
                {activeVehicle.type} · {activeVehicle.fuelType} · DGT{" "}
                {activeVehicle.dgtLabel || "N/D"}
              </span>
              <button
                type="button"
                onClick={() =>
                  setVehicleModal({ open: true, editing: activeVehicle })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/95 text-[#1A1C1D] text-xs font-semibold hover:bg-white transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Editar ficha</span>
              </button>
            </div>

            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="font-mono text-xs px-3 py-1 rounded-full bg-white text-[#1A1C1D] font-semibold tabular-nums">
                    {activeVehicle.plate}
                  </span>
                  <span className="text-xs text-white/90 bg-black/45 px-3 py-1 rounded-full backdrop-blur-sm">
                    Adq. {formatShortDate(activeVehicle.purchaseDate)} · Titular:{" "}
                    {activeVehicle.ownerName}
                  </span>
                </div>
                <h1 className="font-headline text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                  {activeVehicle.brand} {activeVehicle.model}{" "}
                  {activeVehicle.version}
                </h1>
              </div>

              <div className="flex items-center gap-2 shrink-0">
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
                    className="flex items-center gap-1.5 bg-white rounded-full p-1"
                  >
                    <input
                      type="number"
                      value={kmValue}
                      onChange={(e) => setKmValue(e.target.value)}
                      className="w-28 px-3 py-1 text-sm font-mono text-[#1A1C1D] rounded-full focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="px-3 py-1 rounded-full bg-primary text-on-primary text-xs font-semibold"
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
                    className="px-4 py-2.5 rounded-full bg-white text-[#1A1C1D] text-xs font-semibold hover:bg-white/90 transition-colors"
                  >
                    Actualizar km
                  </button>
                )}
              </div>
            </div>
          </article>

          {/* 4 KPIs principales */}
          <section
            aria-label="Indicadores del vehículo"
            className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4"
          >
            <article className="card-organic card-interactive p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between text-on-surface-variant">
                <span className="text-xs font-semibold">Kilometraje</span>
                <Gauge className="w-4 h-4" />
              </div>
              <p className="font-mono text-xl sm:text-2xl font-medium text-on-surface tabular-nums">
                {formatNumberEs(activeVehicle.currentKm)} km
              </p>
              <p className="text-[11px] text-on-surface-variant">
                +{formatNumberEs(metrics.kmDriven)} km contigo
              </p>
            </article>

            <article className="card-organic card-interactive p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between text-on-surface-variant">
                <span className="text-xs font-semibold">Coste real por km</span>
                <ReceiptText className="w-4 h-4 text-primary" />
              </div>
              <p className="font-mono text-xl sm:text-2xl font-medium text-primary tabular-nums">
                {formatNumberEs(metrics.costPerKm, 2)} €/km
              </p>
              <p className="text-[11px] text-on-surface-variant">
                Total uso: {formatEur(metrics.totalRunningCost, 0)}
              </p>
            </article>

            <article className="card-organic card-interactive p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between text-on-surface-variant">
                <span className="text-xs font-semibold">Consumo real</span>
                <Fuel className="w-4 h-4 text-secondary" />
              </div>
              <p className="font-mono text-xl sm:text-2xl font-medium text-secondary tabular-nums">
                {metrics.avgConsumptionL100 !== null
                  ? `${formatNumberEs(metrics.avgConsumptionL100, 1)} L/100`
                  : "Sin datos"}
              </p>
              <p className="text-[11px] text-on-surface-variant">
                {formatEur(metrics.fuelCost, 0)} en repostajes
              </p>
            </article>

            <article className="card-organic card-interactive p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between text-on-surface-variant">
                <span className="text-xs font-semibold">Próxima ITV</span>
                <Shield className="w-4 h-4 text-success" />
              </div>
              <p className="font-mono text-lg sm:text-xl font-medium text-on-surface tabular-nums">
                {formatShortDate(nextItvDate)}
              </p>
              <Link
                href="/gastos?tab=impuestos"
                className="text-[11px] font-semibold text-secondary hover:underline"
              >
                Ver guantera e IVTM →
              </Link>
            </article>
          </section>

          {/* Alertas inmediatas del vehículo */}
          {alerts.length > 0 && (
            <section className="rounded-[24px] bg-surface-container-low border border-outline-variant p-4 sm:p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-base font-bold text-on-surface flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-warning" />
                  <span>Avisos pendientes para este vehículo</span>
                </h2>
                <span className="text-xs font-semibold text-on-surface-variant">
                  {alerts.length} {alerts.length === 1 ? "aviso" : "avisos"}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {alerts.slice(0, 4).map((al) => (
                  <div
                    key={al.id}
                    className="rounded-2xl bg-surface-container-lowest border border-outline-variant p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold mb-1 ${
                          al.severity === "urgent"
                            ? "bg-primary text-on-primary"
                            : "bg-warning text-on-warning"
                        }`}
                      >
                        {al.severity === "urgent" ? "Urgente" : "Próximo"}
                      </span>
                      <p className="text-sm font-semibold text-on-surface truncate">
                        {al.title}
                      </p>
                      <p className="text-xs text-on-surface-variant truncate">
                        {al.detail}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {al.dueDate && (
                        <button
                          type="button"
                          title="Guardar en calendario"
                          onClick={() =>
                            downloadIcsReminder({
                              title: `${al.vehicleTitle}: ${al.title}`,
                              description: al.detail,
                              dateIso: al.dueDate!,
                            })
                          }
                          className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-secondary"
                        >
                          <CalendarPlus className="w-4 h-4" />
                        </button>
                      )}
                      <Link
                        href={al.href}
                        className="px-3 py-1.5 rounded-full bg-surface-container text-xs font-semibold text-on-surface hover:bg-surface-container-high"
                      >
                        Ir
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Pestañas anidadas del vehículo (fiel a Stitch) */}
          <section className="flex flex-col gap-4">
            <div
              role="tablist"
              aria-label="Módulos del vehículo"
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-surface-container w-fit"
            >
              {[
                { id: "taller" as const, label: "Mantenimiento & Guía IA", icon: Wrench },
                { id: "seguros" as const, label: "Seguros & Impuestos", icon: Shield },
                { id: "averias" as const, label: "Daños & Averías", icon: AlertTriangle },
                { id: "gastos" as const, label: "Gastos totales", icon: ReceiptText },
              ].map((tab) => {
                const Icon = tab.icon;
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors ${
                      selected
                        ? "bg-surface-container-lowest text-on-surface"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {activeTab === "taller" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <article className="card-organic p-6 flex flex-col justify-between gap-4">
                  {pendingMaintenances[0] ? (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-warning text-on-warning text-xs font-semibold mb-2">
                            {typeof pendingMaintenances[0].nextDueKm === "number"
                              ? `Toca en ${formatNumberEs(
                                  pendingMaintenances[0].nextDueKm -
                                    activeVehicle.currentKm
                                )} km`
                              : formatShortDate(
                                  pendingMaintenances[0].nextDueDate
                                )}
                          </span>
                          <h3 className="font-headline text-xl font-bold text-on-surface">
                            {pendingMaintenances[0].title}
                          </h3>
                        </div>
                        <Wrench className="w-5 h-5 text-primary shrink-0" />
                      </div>
                      <p className="text-sm text-on-surface-variant">
                        Márcala como hecha en taller (con factura/foto) o hecha por
                        ti mismo con piezas y tiempo invertido.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setMaintModal({
                              open: true,
                              task: {
                                ...pendingMaintenances[0],
                                status: "realizada",
                              },
                            })
                          }
                          className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold"
                        >
                          Marcar realizada
                        </button>
                        <Link
                          href="/mantenimiento"
                          className="px-4 py-2 rounded-full bg-surface-container text-on-surface text-xs font-semibold"
                        >
                          Ver todas ({pendingMaintenances.length})
                        </Link>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 text-success">
                        <CheckCircle2 className="w-5 h-5" />
                        <h3 className="font-headline text-lg font-bold text-on-surface">
                          Sin revisiones pendientes
                        </h3>
                      </div>
                      <p className="text-sm text-on-surface-variant">
                        Programa la próxima revisión por kilómetros o fecha para no
                        despistarte.
                      </p>
                      <button
                        type="button"
                        onClick={() => setMaintModal({ open: true, task: null })}
                        className="w-fit px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold"
                      >
                        Programar revisión
                      </button>
                    </>
                  )}
                </article>

                <article className="rounded-[24px] bg-surface-container-low border border-outline-variant p-6 flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary text-on-secondary text-xs font-bold mb-2">
                        <Sparkles className="w-3 h-3" /> Guía IA DIY
                      </span>
                      <h3 className="font-headline text-xl font-bold text-on-surface">
                        Hazlo tú mismo con Gemini
                      </h3>
                    </div>
                  </div>
                  <p className="text-sm text-on-surface-variant">
                    Pasos claros para tu {activeVehicle.brand} {activeVehicle.model},
                    material exacto con enlaces a Autodoc y Amazon y videotutoriales
                    en YouTube.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href="/guia-ia"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-secondary text-on-secondary text-xs font-semibold"
                    >
                      <span>Abrir Guía IA DIY</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </article>
              </div>
            )}

            {activeTab === "seguros" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <article className="card-organic p-6 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-headline text-lg font-bold text-on-surface">
                      {vehiclePolicies[0]
                        ? `${vehiclePolicies[0].company} (${vehiclePolicies[0].coverageType.replace(/_/g, " ")})`
                        : "Sin seguro registrado"}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-secondary/15 text-secondary text-xs font-semibold">
                      Póliza IA
                    </span>
                  </div>
                  <p className="text-sm text-on-surface-variant">
                    {vehiclePolicies[0]
                      ? `Vence el ${formatShortDate(
                          vehiclePolicies[0].endDate
                        )} · ${formatEur(vehiclePolicies[0].annualCost)}/año`
                      : "Añade tu póliza para recibir alertas y analizar qué te cubre con IA."}
                  </p>
                  <Link
                    href="/gastos?tab=seguros"
                    className="w-fit px-4 py-2 rounded-full bg-surface-container text-xs font-semibold text-on-surface"
                  >
                    Gestionar seguro y comparadores
                  </Link>
                </article>

                <article className="card-organic p-6 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-headline text-lg font-bold text-on-surface">
                      Impuesto IVTM e ITV
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-success text-on-success text-xs font-semibold">
                      {vehicleTaxes.every((t) => t.paid) ? "Al día" : "Pendiente"}
                    </span>
                  </div>
                  <p className="text-sm text-on-surface-variant">
                    Próxima ITV estimada: {formatShortDate(nextItvDate)} ·{" "}
                    {vehicleTaxes.length} recibos IVTM registrados.
                  </p>
                  <Link
                    href="/gastos?tab=impuestos"
                    className="w-fit px-4 py-2 rounded-full bg-surface-container text-xs font-semibold text-on-surface"
                  >
                    Abrir impuestos y guantera
                  </Link>
                </article>
              </div>
            )}

            {activeTab === "averias" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <article className="card-organic p-6 flex flex-col justify-between gap-3">
                  <h3 className="font-headline text-lg font-bold text-on-surface">
                    Daños y desperfectos ({vehicleDamages.length})
                  </h3>
                  <p className="text-sm text-on-surface-variant">
                    Lleva un inventario fotográfico de arañazos, golpes o lunas
                    picadas para el seguro o la venta.
                  </p>
                  <Link
                    href="/averias"
                    className="w-fit px-4 py-2 rounded-full bg-surface-container text-xs font-semibold text-on-surface"
                  >
                    Ver galería de daños
                  </Link>
                </article>

                <article className="card-organic p-6 flex flex-col justify-between gap-3">
                  <h3 className="font-headline text-lg font-bold text-on-surface">
                    Histórico de averías ({vehicleBreakdowns.length})
                  </h3>
                  <p className="text-sm text-on-surface-variant">
                    Registra incidencias y usa el módulo de troubleshooting guiado
                    con IA para localizar el fallo.
                  </p>
                  <Link
                    href="/averias#troubleshooting"
                    className="w-fit px-4 py-2 rounded-full bg-secondary text-on-secondary text-xs font-semibold"
                  >
                    Abrir diagnóstico IA
                  </Link>
                </article>
              </div>
            )}

            {activeTab === "gastos" && (
              <article className="card-organic p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-headline text-xl font-bold text-on-surface">
                    Gasto acumulado: {formatEur(metrics.totalRunningCost)}
                  </h3>
                  <p className="text-sm text-on-surface-variant mt-1">
                    Incluyendo adquisición ({formatEur(activeVehicle.purchasePrice, 0)}
                    ): {formatEur(metrics.totalWithPurchaseCost)} ·{" "}
                    {formatNumberEs(metrics.costPerKmWithPurchase, 2)} €/km totales.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href="/gastos"
                    className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold"
                  >
                    Ver desglose y añadir gasto
                  </Link>
                  <Link
                    href="/pasaporte"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-secondary text-on-secondary text-xs font-semibold"
                  >
                    <FileBadge2 className="w-4 h-4" />
                    <span>Pasaporte y Tasación</span>
                  </Link>
                </div>
              </article>
            )}
          </section>
        </>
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
          onSave={(task, nextTask) => {
            upsertMaintenance(task);
            if (nextTask) upsertMaintenance(nextTask);
            setMaintModal({ open: false, task: null });
          }}
          onClose={() => setMaintModal({ open: false, task: null })}
        />
      )}
    </AppShell>
  );
}
