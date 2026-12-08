"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  FileBadge2,
  Loader2,
  Printer,
  Share2,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { LegalFooter } from "@/components/LegalFooter";
import { ProPaywallCard } from "@/components/pro/ProPaywallCard";
import { QrCodeSvg } from "@/components/passport/QrCodeSvg";
import { useGarage } from "@/lib/store";
import {
  calculateVehicleMetrics,
  formatEur,
  formatNumberEs,
  formatShortDate,
} from "@/lib/calculations";
import type {
  PassportSectionsSelection,
  SharedPassportData,
} from "@/types/garage";

interface ValuationData {
  privateSaleRange: { min: number; max: number; recommended: number };
  tradeInEstimate: number;
  marketNotes: string;
  alternatives: Array<{
    brand: string;
    model: string;
    yearRange: string;
    estimatedPrice: number;
    extraNeeded: number;
    whyItFits: string;
    links: {
      cochesNet: string;
      autoscout: string;
      wallapop: string;
    };
  }>;
}

export default function PasaportePage() {
  const { state, activeVehicle, authUser } = useGarage();

  const [sections, setSections] = useState<PassportSectionsSelection>({
    generalInfo: true,
    maintenanceHistory: true,
    itvAndTaxes: true,
    breakdowns: true,
    damages: true,
    costMetrics: false,
    hideOwnerPersonalData: true,
  });

  const [passportLoading, setPassportLoading] = useState(false);
  const [passportError, setPassportError] = useState<string | null>(null);
  const [sharedPassport, setSharedPassport] =
    useState<SharedPassportData | null>(null);
  const [shareUrl, setShareUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  // Tasación
  const [extraBudget, setExtraBudget] = useState("4000");
  const [preferences, setPreferences] = useState("");
  const [valuationLoading, setValuationLoading] = useState(false);
  const [valuationError, setValuationError] = useState<string | null>(null);
  const [valuation, setValuation] = useState<ValuationData | null>(null);

  const metrics = useMemo(
    () => (activeVehicle ? calculateVehicleMetrics(activeVehicle, state) : null),
    [activeVehicle, state]
  );

  const handleGeneratePassport = async () => {
    if (!activeVehicle || !metrics) return;
    setPassportError(null);
    setPassportLoading(true);
    try {
      const maintenances = state.maintenances
        .filter((m) => m.vehicleId === activeVehicle.id && m.status === "realizada")
        .map((m) => ({
          title: m.title,
          date: m.completedDate || m.lastDoneDate || "",
          km: m.completedKm,
          executor: m.executor,
          workshopName: m.workshopName,
          cost: m.cost,
        }));

      const itvs = state.itvs
        .filter((i) => i.vehicleId === activeVehicle.id)
        .map((i) => ({
          date: i.inspectionDate,
          nextDueDate: i.nextDueDate,
          result: i.result,
          kmAtItv: i.kmAtItv,
        }));

      const breakdowns = state.breakdowns
        .filter((b) => b.vehicleId === activeVehicle.id)
        .map((b) => ({
          title: b.title,
          date: b.date,
          status: b.status,
          cost: b.repairCost,
        }));

      const damages = state.damages
        .filter((d) => d.vehicleId === activeVehicle.id)
        .map((d) => ({
          title: d.title,
          zone: d.zone,
          severity: d.severity,
          repaired: d.repaired,
        }));

      const summaryPayload: Record<string, unknown> = {
        vehiculo: `${activeVehicle.brand} ${activeVehicle.model} ${activeVehicle.version} (${activeVehicle.year})`,
        km: activeVehicle.currentKm,
        combustible: activeVehicle.fuelType,
        etiquetaDGT: activeVehicle.dgtLabel,
        ...(sections.maintenanceHistory ? { revisiones: maintenances } : {}),
        ...(sections.itvAndTaxes ? { itvs } : {}),
        ...(sections.breakdowns ? { averias: breakdowns } : {}),
        ...(sections.damages ? { danos: damages } : {}),
        ...(sections.costMetrics
          ? {
              costePorKm: metrics.costPerKm,
              consumoMedioL100: metrics.avgConsumptionL100,
            }
          : {}),
      };

      const aiRes = await fetch("/api/ai/passport", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proActive: state.pro.active,
          vehicleTitle: `${activeVehicle.brand} ${activeVehicle.model}`,
          summaryPayload,
        }),
      });
      const aiJson = await aiRes.json();
      if (!aiRes.ok || !aiJson.report) {
        throw new Error(aiJson.error || "No se pudo generar el pasaporte.");
      }

      const token = `gb-${Math.random().toString(36).slice(2, 10)}`;
      const payload: SharedPassportData = {
        token,
        createdAt: new Date().toISOString(),
        vehicleSummary: {
          title: `${activeVehicle.brand} ${activeVehicle.model} ${activeVehicle.version}`.trim(),
          type: activeVehicle.type,
          year: activeVehicle.year,
          fuelType: activeVehicle.fuelType,
          dgtLabel: activeVehicle.dgtLabel,
          plate: sections.hideOwnerPersonalData
            ? `${activeVehicle.plate.slice(0, 4)} ***`
            : activeVehicle.plate,
          currentKm: activeVehicle.currentKm,
          purchaseDate: activeVehicle.purchaseDate,
          photoUrl: activeVehicle.photoUrl,
          ownerLabel: sections.hideOwnerPersonalData
            ? undefined
            : activeVehicle.ownerName,
        },
        aiReport: aiJson.report,
        sections,
        ...(sections.maintenanceHistory ? { maintenances } : {}),
        ...(sections.itvAndTaxes ? { itvs } : {}),
        ...(sections.breakdowns ? { breakdowns } : {}),
        ...(sections.damages ? { damages } : {}),
        ...(sections.costMetrics
          ? {
              metrics: {
                totalRunningCost: metrics.totalRunningCost,
                costPerKm: metrics.costPerKm,
                avgConsumptionL100: metrics.avgConsumptionL100,
              },
            }
          : {}),
      };

      const shareRes = await fetch("/api/passport/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          userId: authUser?.id,
          payload,
        }),
      });
      const shareJson = await shareRes.json();
      const origin = window.location.origin;
      const publicUrl = shareJson.storedInCloud
        ? `${origin}/p/${token}`
        : `${origin}/p/${token}?d=${encodeURIComponent(
            shareJson.fallbackParam || ""
          )}`;

      setSharedPassport(payload);
      setShareUrl(publicUrl);
    } catch (err) {
      setPassportError(
        err instanceof Error ? err.message : "Error generando pasaporte."
      );
    } finally {
      setPassportLoading(false);
    }
  };

  const handleValuation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVehicle) return;
    setValuationError(null);
    setValuationLoading(true);
    try {
      const res = await fetch("/api/ai/valuation", {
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
            dgtLabel: activeVehicle.dgtLabel,
          },
          extraBudgetEur: Math.max(0, Number(extraBudget) || 0),
          preferences: preferences.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.valuation) {
        throw new Error(json.error || "No se pudo tasar el vehículo.");
      }
      setValuation(json.valuation);
    } catch (err) {
      setValuationError(
        err instanceof Error ? err.message : "Error calculando tasación."
      );
    } finally {
      setValuationLoading(false);
    }
  };

  const handleShareLink = async () => {
    if (!shareUrl) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Pasaporte GarajeBox · ${sharedPassport?.vehicleSummary.title}`,
          text: "Consulta el historial verificable y mantenimiento de este vehículo:",
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback a copiar al portapapeles
      }
    }
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AppShell title="Pasaporte de venta y Tasación IA">
      {!activeVehicle ? (
        <div className="card-organic p-8 text-center">
          <p className="text-sm text-on-surface-variant">
            Añade primero un vehículo en el Garaje.
          </p>
        </div>
      ) : !state.pro.active ? (
        <ProPaywallCard
          featureTitle="Pasaporte verificable con QR + Tasación y Comparador IA"
          featureDescription="Crea un informe profesional con el historial que quieras compartir al vender tu coche o moto (con enlace y código QR) y descubre cuánto vale hoy y qué modelos puedes conseguir aportando una cantidad extra."
        />
      ) : (
        <div className="flex flex-col gap-6">
          {/* BLOQUE 1: PASAPORTE PARA COMPRADORES */}
          <section className="no-print card-organic overflow-hidden flex flex-col gap-5 animate-reveal">
            <div className="relative h-40 sm:h-48 overflow-hidden photo-zoom-wrap">
              <img
                src="/images/passport-editorial.jpg"
                alt="Vehículo en garaje arquitectónico para Pasaporte"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#121315] via-[#121315]/55 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary text-on-secondary text-xs font-bold mb-1.5">
                    <Sparkles className="w-3 h-3" /> Pasaporte IA PRO
                  </span>
                  <h1 className="font-headline text-2xl sm:text-3xl font-bold text-white">
                    Pasaporte del vehículo para venta
                  </h1>
                </div>
                <button
                  type="button"
                  disabled={passportLoading}
                  onClick={handleGeneratePassport}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary text-sm font-semibold disabled:opacity-60"
                >
                  {passportLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileBadge2 className="w-4 h-4" />
                  )}
                  <span>
                    {passportLoading
                      ? "Redactando pasaporte..."
                      : "Generar pasaporte con IA"}
                  </span>
                </button>
              </div>
            </div>
            <div className="px-6 pb-6 flex flex-col gap-4">
              <p className="text-sm text-on-surface-variant">
                Elige exactamente qué apartados quieres enseñar al comprador y
                comparte un enlace público o código QR.
              </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {[
                {
                  key: "maintenanceHistory" as const,
                  label: "Historial de revisiones y facturas",
                },
                {
                  key: "itvAndTaxes" as const,
                  label: "Inspecciones ITV registradas",
                },
                {
                  key: "breakdowns" as const,
                  label: "Histórico de averías reparadas",
                },
                {
                  key: "damages" as const,
                  label: "Daños y desperfectos declarados",
                },
                {
                  key: "costMetrics" as const,
                  label: "Métricas de consumo y coste/km",
                },
                {
                  key: "hideOwnerPersonalData" as const,
                  label: "Ocultar nombre del titular y matrícula final",
                },
              ].map((opt) => (
                <label
                  key={opt.key}
                  className="flex items-center gap-2.5 rounded-2xl bg-surface-container-low border border-outline-variant px-4 py-3 text-xs font-semibold text-on-surface cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={sections[opt.key]}
                    onChange={(e) =>
                      setSections((prev) => ({
                        ...prev,
                        [opt.key]: e.target.checked,
                      }))
                    }
                    className="rounded"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>

            {passportError && (
              <p className="text-xs font-semibold text-error bg-error-container px-4 py-2 rounded-full">
                {passportError}
              </p>
            )}
            </div>
          </section>

          {/* VISTA PREVIA DEL PASAPORTE GENERADO */}
          {sharedPassport && (
            <section className="card-organic p-6 lg:p-8 flex flex-col gap-6 print-full animate-surface-enter">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-outline-variant pb-5">
                <div className="flex items-center gap-4">
                  <img
                    src={sharedPassport.vehicleSummary.photoUrl}
                    alt={sharedPassport.vehicleSummary.title}
                    className="w-24 h-20 rounded-2xl object-cover border border-outline-variant"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-success text-on-success text-xs font-bold">
                        Índice de cuidado: {sharedPassport.aiReport.trustScore}/100
                      </span>
                      <span className="font-mono text-xs text-on-surface-variant">
                        {sharedPassport.vehicleSummary.plate}
                      </span>
                    </div>
                    <h2 className="font-headline text-2xl font-bold text-on-surface mt-1">
                      {sharedPassport.vehicleSummary.title}
                    </h2>
                    <p className="font-mono text-xs text-on-surface-variant">
                      {formatNumberEs(sharedPassport.vehicleSummary.currentKm)} km ·{" "}
                      {sharedPassport.vehicleSummary.year} ·{" "}
                      {sharedPassport.vehicleSummary.fuelType}
                    </p>
                  </div>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleShareLink}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-secondary text-on-secondary text-xs font-semibold"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Share2 className="w-3.5 h-3.5" />
                    )}
                    <span>{copied ? "Enlace copiado" : "Compartir enlace"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container text-on-surface text-xs font-semibold"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Imprimir / PDF</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-8 flex flex-col gap-4">
                  <div className="rounded-2xl bg-surface-container-low p-4">
                    <h3 className="font-headline text-lg font-bold text-on-surface">
                      {sharedPassport.aiReport.headline}
                    </h3>
                    <p className="text-sm text-on-surface-variant mt-1 leading-relaxed">
                      {sharedPassport.aiReport.executiveSummary}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="rounded-2xl border border-outline-variant p-4">
                      <p className="font-bold text-success mb-2">
                        Puntos destacados
                      </p>
                      <ul className="list-disc pl-4 space-y-1 text-on-surface">
                        {sharedPassport.aiReport.highlights.map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-2xl border border-outline-variant p-4">
                      <p className="font-bold text-secondary mb-2">
                        Checklist para el comprador
                      </p>
                      <ul className="list-disc pl-4 space-y-1 text-on-surface">
                        {sharedPassport.aiReport.buyerChecklist.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {sharedPassport.maintenances &&
                    sharedPassport.maintenances.length > 0 && (
                      <div className="rounded-2xl border border-outline-variant p-4">
                        <h4 className="font-semibold text-sm text-on-surface mb-2">
                          Revisiones registradas ({sharedPassport.maintenances.length})
                        </h4>
                        <div className="flex flex-col gap-1.5 text-xs">
                          {sharedPassport.maintenances.map((m, idx) => (
                            <div
                              key={idx}
                              className="flex justify-between gap-2 py-1 border-b border-outline-variant/50 last:border-none"
                            >
                              <span className="font-medium">{m.title}</span>
                              <span className="font-mono text-on-surface-variant">
                                {formatShortDate(m.date)} ·{" "}
                                {m.km ? `${formatNumberEs(m.km)} km` : ""}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                </div>

                {/* Código QR verificable */}
                <div className="lg:col-span-4 rounded-2xl bg-surface-container-low border border-outline-variant p-5 flex flex-col items-center text-center gap-3">
                  <QrCodeSvg value={shareUrl} size={172} />
                  <p className="text-xs font-semibold text-on-surface">
                    Código QR verificable para tu anuncio
                  </p>
                  <p className="text-[11px] text-on-surface-variant">
                    Pégalo en Wallapop, Coches.net o imprímelo para el cristal del
                    vehículo.
                  </p>
                  <div className="no-print flex items-center gap-2 w-full">
                    <a
                      href={shareUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-full bg-surface-container-lowest border border-outline-variant text-xs font-semibold"
                    >
                      <span>Abrir vista pública</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      onClick={handleShareLink}
                      className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center"
                      aria-label="Copiar enlace"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* BLOQUE 2: TASACIÓN IA Y COMPARADOR DE CAMBIO */}
          <section className="no-print card-organic p-6 flex flex-col gap-5">
            <div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary/15 text-secondary text-xs font-bold mb-1.5">
                <TrendingUp className="w-3.5 h-3.5" /> Tasación y comparador de
                cambio IA
              </span>
              <h2 className="font-headline text-2xl font-bold text-on-surface">
                ¿Cuánto vale tu {activeVehicle.brand} {activeVehicle.model} y por qué
                lo podrías cambiar?
              </h2>
              <p className="text-sm text-on-surface-variant mt-1">
                Calculamos su valor orientativo de mercado y buscamos 3 alternativas
                aportando tu vehículo más la cantidad de euros que elijas.
              </p>
            </div>

            <form
              onSubmit={handleValuation}
              className="grid grid-cols-1 md:grid-cols-12 gap-3"
            >
              <div className="md:col-span-4">
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Euros adicionales que aportarías (€)
                </label>
                <input
                  type="number"
                  step="500"
                  min="0"
                  value={extraBudget}
                  onChange={(e) => setExtraBudget(e.target.value)}
                  className="w-full rounded-full border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm font-mono"
                />
              </div>
              <div className="md:col-span-5">
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  ¿Qué buscas en el cambio? (opcional)
                </label>
                <input
                  type="text"
                  value={preferences}
                  onChange={(e) => setPreferences(e.target.value)}
                  placeholder="Ej. Híbrido etiqueta ECO, SUV familiar, moto trail..."
                  className="w-full rounded-full border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm"
                />
              </div>
              <div className="md:col-span-3 flex items-end">
                <button
                  type="submit"
                  disabled={valuationLoading}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-secondary text-on-secondary text-sm font-semibold"
                >
                  {valuationLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>
                    {valuationLoading ? "Tasando..." : "Tasar y comparar"}
                  </span>
                </button>
              </div>
            </form>

            {valuationError && (
              <p className="text-xs font-semibold text-error bg-error-container px-4 py-2 rounded-full">
                {valuationError}
              </p>
            )}

            {valuation && (
              <div className="flex flex-col gap-4 animate-surface-enter">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-surface-container-low p-4">
                    <p className="text-xs text-on-surface-variant">
                      Valor recomendado particular
                    </p>
                    <p className="font-mono text-2xl font-bold text-primary mt-1 tabular-nums">
                      {formatEur(valuation.privateSaleRange.recommended, 0)}
                    </p>
                    <p className="font-mono text-[11px] text-on-surface-variant">
                      Horquilla {formatEur(valuation.privateSaleRange.min, 0)} –{" "}
                      {formatEur(valuation.privateSaleRange.max, 0)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-surface-container-low p-4">
                    <p className="text-xs text-on-surface-variant">
                      Entrega en concesionario
                    </p>
                    <p className="font-mono text-2xl font-bold text-on-surface mt-1 tabular-nums">
                      {formatEur(valuation.tradeInEstimate, 0)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-surface-container-low p-4">
                    <p className="text-xs text-on-surface-variant">
                      Presupuesto total de cambio
                    </p>
                    <p className="font-mono text-2xl font-bold text-secondary mt-1 tabular-nums">
                      {formatEur(
                        valuation.privateSaleRange.recommended +
                          (Number(extraBudget) || 0),
                        0
                      )}
                    </p>
                    <p className="text-[11px] text-on-surface-variant">
                      Tu vehículo + {formatEur(Number(extraBudget) || 0, 0)}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-on-surface-variant">
                  {valuation.marketNotes}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {valuation.alternatives.map((alt, idx) => (
                    <article
                      key={idx}
                      className="rounded-2xl border border-outline-variant bg-surface-container-low p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface">
                          {alt.yearRange}
                        </span>
                        <h3 className="font-headline text-lg font-bold text-on-surface mt-2">
                          {alt.brand} {alt.model}
                        </h3>
                        <p className="font-mono text-sm font-bold text-secondary mt-0.5 tabular-nums">
                          ~{formatEur(alt.estimatedPrice, 0)} (aportas{" "}
                          {formatEur(Math.max(0, alt.extraNeeded), 0)})
                        </p>
                        <p className="text-xs text-on-surface-variant mt-2">
                          {alt.whyItFits}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-outline-variant">
                        <a
                          href={alt.links.cochesNet}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded-full bg-surface-container-lowest border border-outline-variant text-[11px] font-semibold"
                        >
                          Coches.net
                        </a>
                        <a
                          href={alt.links.autoscout}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded-full bg-surface-container-lowest border border-outline-variant text-[11px] font-semibold"
                        >
                          AutoScout24
                        </a>
                        <a
                          href={alt.links.wallapop}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded-full bg-surface-container-lowest border border-outline-variant text-[11px] font-semibold"
                        >
                          Wallapop
                        </a>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
      <LegalFooter />
    </AppShell>
  );
}
