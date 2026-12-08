"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CalendarPlus,
  ExternalLink,
  FileText,
  FolderLock,
  Fuel,
  Loader2,
  Paperclip,
  Receipt,
  Shield,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { LegalFooter } from "@/components/LegalFooter";
import { ExpenseCharts } from "@/components/expenses/ExpenseCharts";
import {
  ReceiptScannerButton,
  type ScannedReceiptPayload,
} from "@/components/expenses/ReceiptScannerButton";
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
import { readFileAsAttached } from "@/lib/files";
import type {
  AttachedFile,
  ExpenseCategory,
  GloveboxDoc,
  InsurancePolicy,
} from "@/types/garage";

type GastosTab = "resumen" | "seguros" | "impuestos" | "otros";

function GastosContent() {
  const searchParams = useSearchParams();
  const {
    state,
    activeVehicle,
    upsertVehicle,
    upsertFuelLog,
    deleteFuelLog,
    upsertInsurance,
    deleteInsurance,
    upsertTax,
    deleteTax,
    upsertItv,
    deleteItv,
    upsertExpense,
    deleteExpense,
  } = useGarage();

  const urlTab = searchParams.get("tab") as GastosTab | null;
  const [selectedTab, setSelectedTab] = useState<GastosTab | null>(null);
  const tab: GastosTab =
    selectedTab ??
    (urlTab && ["resumen", "seguros", "impuestos", "otros"].includes(urlTab)
      ? urlTab
      : "resumen");
  const setTab = (next: GastosTab) => {
    setSelectedTab(next);
    setShowAddForm(false);
  };
  const [showAddForm, setShowAddForm] = useState(false);

  // Estado formulario Repostaje
  const [fuelDate, setFuelDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [fuelKm, setFuelKm] = useState("");
  const [fuelLiters, setFuelLiters] = useState("");
  const [fuelCost, setFuelCost] = useState("");
  const [fuelStation, setFuelStation] = useState("");

  // Estado formulario Seguro
  const [insCompany, setInsCompany] = useState("");
  const [insNumber, setInsNumber] = useState("");
  const [insType, setInsType] = useState<InsurancePolicy["coverageType"]>(
    "todo_riesgo_franquicia"
  );
  const [insStart, setInsStart] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [insEnd, setInsEnd] = useState(() =>
    new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10)
  );
  const [insCost, setInsCost] = useState("");
  const [insAlertDays, setInsAlertDays] = useState("45");
  const [insNotes, setInsNotes] = useState("");
  const [insFile, setInsFile] = useState<AttachedFile | undefined>(undefined);
  const [analyzingPolicyId, setAnalyzingPolicyId] = useState<string | null>(
    null
  );
  const [policyExtraText, setPolicyExtraText] = useState("");
  const [policyError, setPolicyError] = useState<string | null>(null);

  // Estado formulario IVTM
  const [taxName, setTaxName] = useState("IVTM Ayuntamiento");
  const [taxYear, setTaxYear] = useState(String(new Date().getFullYear()));
  const [taxDue, setTaxDue] = useState(
    `${new Date().getFullYear()}-05-20`
  );
  const [taxAmount, setTaxAmount] = useState("");
  const [taxPaid, setTaxPaid] = useState(false);

  // Estado formulario ITV
  const [itvDate, setItvDate] = useState(new Date().toISOString().slice(0, 10));
  const [itvNext, setItvNext] = useState("");
  const [itvStation, setItvStation] = useState("");
  const [itvResult, setItvResult] = useState<
    "favorable" | "desfavorable" | "negativa"
  >("favorable");
  const [itvCost, setItvCost] = useState("42");

  // Estado formulario Gastos varios
  const [expCategory, setExpCategory] =
    useState<ExpenseCategory>("neumaticos");
  const [expTitle, setExpTitle] = useState("");
  const [expDate, setExpDate] = useState(new Date().toISOString().slice(0, 10));
  const [expAmount, setExpAmount] = useState("");
  const [expProvider, setExpProvider] = useState("");
  const [expAttachment, setExpAttachment] = useState<AttachedFile | undefined>(
    undefined
  );

  // Estado Guantera
  const [docCategory, setDocCategory] =
    useState<GloveboxDoc["category"]>("ficha_tecnica");
  const [docTitle, setDocTitle] = useState("");
  const [docFile, setDocFile] = useState<AttachedFile | undefined>(undefined);

  const metrics = useMemo(
    () => (activeVehicle ? calculateVehicleMetrics(activeVehicle, state) : null),
    [activeVehicle, state]
  );

  const vehicleFuelLogs = useMemo(
    () =>
      activeVehicle
        ? state.fuelLogs
            .filter((f) => f.vehicleId === activeVehicle.id)
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [activeVehicle, state.fuelLogs]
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

  const vehicleItvs = useMemo(
    () =>
      activeVehicle
        ? state.itvs
            .filter((i) => i.vehicleId === activeVehicle.id)
            .sort((a, b) => b.inspectionDate.localeCompare(a.inspectionDate))
        : [],
    [activeVehicle, state.itvs]
  );

  const vehicleExpenses = useMemo(
    () =>
      activeVehicle
        ? state.expenses
            .filter((e) => e.vehicleId === activeVehicle.id)
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [activeVehicle, state.expenses]
  );

  const suggestedItv = useMemo(() => {
    if (!activeVehicle) return "";
    return (
      vehicleItvs[0]?.nextDueDate || calculateSuggestedNextItv(activeVehicle)
    );
  }, [activeVehicle, vehicleItvs]);

  const handleScannedReceipt = (data: ScannedReceiptPayload) => {
    const attached: AttachedFile = {
      id: `scan-${Date.now()}`,
      name: data.fileName,
      mimeType: "image/jpeg",
      url: data.fileDataUrl,
      uploadedAt: new Date().toISOString(),
    };

    if (data.kind === "combustible") {
      setTab("resumen");
      setShowAddForm(true);
      setFuelDate(data.date);
      setFuelCost(String(data.amount || ""));
      if (data.liters) setFuelLiters(String(data.liters));
      if (data.km) setFuelKm(String(data.km));
      setFuelStation(data.provider || "");
      return;
    }

    if (data.kind === "impuesto") {
      setTab("impuestos");
      setShowAddForm(true);
      setTaxName(data.title || "IVTM Ayuntamiento");
      setTaxAmount(String(data.amount || ""));
      setTaxDue(data.date);
      return;
    }

    if (data.kind === "seguro") {
      setTab("seguros");
      setShowAddForm(true);
      setInsCompany(data.provider || "");
      setInsCost(String(data.amount || ""));
      setInsFile(attached);
      return;
    }

    setTab("otros");
    setShowAddForm(true);
    setExpTitle(data.title || "");
    setExpDate(data.date);
    setExpAmount(String(data.amount || ""));
    setExpProvider(data.provider || "");
    setExpAttachment(attached);
  };

  const handleAnalyzePolicy = async (pol: InsurancePolicy) => {
    if (!activeVehicle) return;
    setPolicyError(null);
    setAnalyzingPolicyId(pol.id);
    try {
      const res = await fetch("/api/ai/analyze-policy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proActive: state.pro.active,
          vehicleTitle: `${activeVehicle.brand} ${activeVehicle.model} (${activeVehicle.year})`,
          company: pol.company,
          coverageType: pol.coverageType,
          annualCost: pol.annualCost,
          policyText: [pol.notes, policyExtraText].filter(Boolean).join("\n"),
          fileDataUrl: pol.policyFile?.url,
          fileMimeType: pol.policyFile?.mimeType,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.analysis) {
        throw new Error(json.error || "No se pudo analizar la póliza.");
      }
      upsertInsurance({ ...pol, aiAnalysis: json.analysis });
    } catch (err) {
      setPolicyError(
        err instanceof Error ? err.message : "Error analizando póliza."
      );
    } finally {
      setAnalyzingPolicyId(null);
    }
  };

  return (
    <AppShell title="Seguros, Impuestos, ITV y Gastos">
      {!activeVehicle || !metrics ? (
        <div className="card-organic p-8 text-center">
          <p className="text-sm text-on-surface-variant">
            Añade primero un vehículo para gestionar sus seguros y gastos.
          </p>
        </div>
      ) : (
        <>
          {/* Cabecera resumen económico con fotografía editorial */}
          <section className="relative rounded-[28px] overflow-hidden border border-outline-variant bg-surface-container-lowest photo-zoom-wrap animate-reveal">
            <div className="grid grid-cols-1 md:grid-cols-12 items-center">
              <div className="md:col-span-8 p-6 flex flex-col gap-3">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                    {activeVehicle.brand} {activeVehicle.model} ·{" "}
                    {activeVehicle.plate}
                  </span>
                  <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface mt-1">
                    Coste real:{" "}
                    <span className="font-mono text-primary tabular-nums">
                      {formatNumberEs(metrics.costPerKm, 2)} €/km
                    </span>
                  </h1>
                  <p className="text-sm text-on-surface-variant mt-1">
                    Uso acumulado: {formatEur(metrics.totalRunningCost)} · Con
                    compra ({formatEur(activeVehicle.purchasePrice, 0)}):{" "}
                    {formatEur(metrics.totalWithPurchaseCost)} (
                    {formatNumberEs(metrics.costPerKmWithPurchase, 2)} €/km)
                  </p>
                </div>
                <ReceiptScannerButton onScanned={handleScannedReceipt} />
              </div>
              <div className="md:col-span-4 h-40 md:h-full min-h-[160px] overflow-hidden">
                <img
                  src="/images/keys-editorial.jpg"
                  alt="Documentos, llaves y gastos de tu vehículo"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </section>

          {/* Navegación interna + botón desplegar formulario */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-surface-container w-fit">
              {[
                { id: "resumen" as const, label: "Coste/km" },
                { id: "seguros" as const, label: "Seguros" },
                { id: "impuestos" as const, label: "IVTM e ITV" },
                { id: "otros" as const, label: "Otros gastos" },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                    tab === item.id
                      ? "bg-surface-container-lowest text-on-surface shadow-xs"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-bold"
            >
              {showAddForm ? "Ocultar formulario" : "+ Añadir en esta sección"}
            </button>
          </div>

          {/* TAB 1: RESUMEN Y COMBUSTIBLE */}
          {tab === "resumen" && (
            <div className="flex flex-col gap-5">
              <ExpenseCharts metrics={metrics} fuelLogs={vehicleFuelLogs} />

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {showAddForm && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const liters = Number(fuelLiters);
                    const total = Number(fuelCost);
                    const km = Number(fuelKm) || activeVehicle.currentKm;
                    if (!liters || !total) return;
                    upsertFuelLog({
                      id: `fuel-${Date.now()}`,
                      vehicleId: activeVehicle.id,
                      date: fuelDate,
                      km,
                      liters,
                      totalCost: total,
                      fullTank: true,
                      station: fuelStation.trim() || undefined,
                    });
                    setFuelLiters("");
                    setFuelCost("");
                    setFuelKm("");
                    setFuelStation("");
                  }}
                  className="lg:col-span-5 card-organic p-5 flex flex-col gap-3 h-fit"
                >
                  <h2 className="font-headline text-lg font-bold text-on-surface flex items-center gap-2">
                    <Fuel className="w-5 h-5 text-secondary" />
                    <span>Registrar repostaje</span>
                  </h2>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                        Fecha
                      </label>
                      <input
                        type="date"
                        value={fuelDate}
                        onChange={(e) => setFuelDate(e.target.value)}
                        className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                        Km actuales
                      </label>
                      <input
                        type="number"
                        value={fuelKm}
                        onChange={(e) => setFuelKm(e.target.value)}
                        placeholder={String(activeVehicle.currentKm)}
                        className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm font-mono"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                        Litros / kWh
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={fuelLiters}
                        onChange={(e) => setFuelLiters(e.target.value)}
                        placeholder="44.5"
                        className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm font-mono"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                        Importe (€)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={fuelCost}
                        onChange={(e) => setFuelCost(e.target.value)}
                        placeholder="70.20"
                        className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm font-mono"
                        required
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    value={fuelStation}
                    onChange={(e) => setFuelStation(e.target.value)}
                    placeholder="Estación (opcional, ej. Repsol M-40)"
                    className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold"
                  >
                    Añadir repostaje
                  </button>
                </form>
                )}

                <div className={`${showAddForm ? "lg:col-span-7" : "lg:col-span-12"} card-organic p-5 flex flex-col gap-3`}>
                  <h2 className="font-headline text-lg font-bold text-on-surface">
                    Historial de repostajes ({vehicleFuelLogs.length})
                  </h2>
                  {vehicleFuelLogs.length === 0 ? (
                    <p className="text-sm text-on-surface-variant">
                      Aún no has anotado repostajes para este vehículo.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {vehicleFuelLogs.map((log) => (
                        <div
                          key={log.id}
                          className="rounded-2xl bg-surface-container-low px-4 py-3 flex items-center justify-between gap-3"
                        >
                          <div>
                            <p className="text-sm font-semibold text-on-surface">
                              {formatShortDate(log.date)}{" "}
                              {log.station ? `· ${log.station}` : ""}
                            </p>
                            <p className="font-mono text-xs text-on-surface-variant tabular-nums">
                              {formatNumberEs(log.km)} km ·{" "}
                              {formatNumberEs(log.liters, 2)} L
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-bold text-on-surface tabular-nums">
                              {formatEur(log.totalCost)}
                            </span>
                            <button
                              type="button"
                              onClick={() => deleteFuelLog(log.id)}
                              className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-error"
                              aria-label="Eliminar repostaje"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SEGUROS Y PÓLIZA IA */}
          {tab === "seguros" && (
            <div className="flex flex-col gap-5">
              {/* Banner comparadores */}
              <div className="rounded-[24px] bg-surface-container-low border border-outline-variant p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-headline text-lg font-bold text-on-surface">
                    ¿Se acerca la renovación? Compara antes de pagar
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Te avisaremos con la antelación que elijas para que puedas
                    revisar precios en comparadores españoles.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <a
                    href="https://www.rastreator.com/seguros-de-coche"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-on-surface"
                  >
                    <span>Rastreator</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href="https://www.acierto.com/seguros-coche/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-on-surface"
                  >
                    <span>Acierto</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href="https://www.kelisto.es/seguros-coche"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-on-surface"
                  >
                    <span>Kelisto</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {showAddForm && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!insCompany.trim()) return;
                    upsertInsurance({
                      id: `ins-${Date.now()}`,
                      vehicleId: activeVehicle.id,
                      company: insCompany.trim(),
                      policyNumber: insNumber.trim() || "Sin nº",
                      coverageType: insType,
                      startDate: insStart,
                      endDate: insEnd,
                      annualCost: Number(insCost) || 0,
                      alertDaysBefore: Number(insAlertDays) || 45,
                      notes: insNotes.trim() || undefined,
                      policyFile: insFile,
                    });
                    setInsCompany("");
                    setInsNumber("");
                    setInsCost("");
                    setInsNotes("");
                    setInsFile(undefined);
                  }}
                  className="lg:col-span-5 card-organic p-5 flex flex-col gap-3 h-fit"
                >
                  <h2 className="font-headline text-lg font-bold text-on-surface flex items-center gap-2">
                    <Shield className="w-5 h-5 text-primary" />
                    <span>Añadir póliza de seguro</span>
                  </h2>
                  <input
                    type="text"
                    value={insCompany}
                    onChange={(e) => setInsCompany(e.target.value)}
                    placeholder="Compañía (ej. Mapfre, Mutua, Línea Directa)"
                    className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2 text-sm"
                    required
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={insNumber}
                      onChange={(e) => setInsNumber(e.target.value)}
                      placeholder="Nº de póliza"
                      className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2 text-sm font-mono"
                    />
                    <select
                      value={insType}
                      onChange={(e) =>
                        setInsType(
                          e.target.value as InsurancePolicy["coverageType"]
                        )
                      }
                      className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                    >
                      <option value="todo_riesgo">Todo riesgo</option>
                      <option value="todo_riesgo_franquicia">
                        Todo riesgo franquicia
                      </option>
                      <option value="terceros_ampliado">
                        Terceros ampliado
                      </option>
                      <option value="terceros">Terceros básico</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                        Inicio
                      </label>
                      <input
                        type="date"
                        value={insStart}
                        onChange={(e) => setInsStart(e.target.value)}
                        className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                        Vencimiento
                      </label>
                      <input
                        type="date"
                        value={insEnd}
                        onChange={(e) => setInsEnd(e.target.value)}
                        className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                        Coste anual (€)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={insCost}
                        onChange={(e) => setInsCost(e.target.value)}
                        placeholder="540"
                        className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                        Avisar días antes
                      </label>
                      <input
                        type="number"
                        value={insAlertDays}
                        onChange={(e) => setInsAlertDays(e.target.value)}
                        className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm font-mono"
                      />
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={insNotes}
                    onChange={(e) => setInsNotes(e.target.value)}
                    placeholder="Condiciones, franquicia, asistencia..."
                    className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2 text-sm"
                  />
                  <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-container text-xs font-semibold w-fit">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {insFile
                        ? `Adjuntada: ${insFile.name}`
                        : "Adjuntar póliza (PDF o foto)"}
                    </span>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) setInsFile(await readFileAsAttached(f));
                      }}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold"
                  >
                    Guardar póliza
                  </button>
                </form>
                )}

                <div className={`${showAddForm ? "lg:col-span-7" : "lg:col-span-12"} flex flex-col gap-4`}>
                  {policyError && (
                    <p className="text-xs font-semibold text-error bg-error-container px-4 py-2 rounded-full">
                      {policyError}
                    </p>
                  )}
                  {vehiclePolicies.map((pol) => {
                    const daysLeft = daysUntil(pol.endDate);
                    return (
                      <article
                        key={pol.id}
                        className="card-organic p-5 flex flex-col gap-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="font-headline text-xl font-bold text-on-surface">
                              {pol.company}
                            </h3>
                            <p className="font-mono text-xs text-on-surface-variant tabular-nums">
                              Póliza {pol.policyNumber} · Vence{" "}
                              {formatShortDate(pol.endDate)} (
                              {daysLeft !== null ? `${daysLeft} días` : "—"}) ·{" "}
                              {formatEur(pol.annualCost)}/año
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                downloadIcsReminder({
                                  title: `Renovación seguro ${activeVehicle.brand} ${activeVehicle.model}`,
                                  description: `${pol.company} (${pol.policyNumber}). Comparar antes de renovar.`,
                                  dateIso: pol.endDate,
                                })
                              }
                              className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-secondary"
                              title="Añadir vencimiento al calendario"
                            >
                              <CalendarPlus className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteInsurance(pol.id)}
                              className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-error"
                              title="Eliminar póliza"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {pol.policyFile && (
                          <a
                            href={pol.policyFile.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-low text-xs font-semibold text-secondary w-fit"
                          >
                            <Paperclip className="w-3.5 h-3.5" />
                            <span>Ver documento: {pol.policyFile.name}</span>
                          </a>
                        )}

                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                          <input
                            type="text"
                            value={policyExtraText}
                            onChange={(e) => setPolicyExtraText(e.target.value)}
                            placeholder="Opcional: pega aquí texto o dudas de tu póliza"
                            className="flex-1 rounded-full border border-outline-variant bg-surface-container-low px-3.5 py-2 text-xs"
                          />
                          {state.pro.active ? (
                            <button
                              type="button"
                              disabled={analyzingPolicyId === pol.id}
                              onClick={() => handleAnalyzePolicy(pol)}
                              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-secondary text-on-secondary text-xs font-semibold shrink-0"
                            >
                              {analyzingPolicyId === pol.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Sparkles className="w-3.5 h-3.5" />
                              )}
                              <span>Analizar coberturas con IA</span>
                            </button>
                          ) : (
                            <Link
                              href="/cuenta#pro"
                              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-secondary/15 text-secondary text-xs font-semibold shrink-0"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Desbloquear análisis IA (PRO)</span>
                            </Link>
                          )}
                        </div>

                        {pol.aiAnalysis && (
                          <div className="rounded-2xl bg-surface-container-low border border-secondary/30 p-4 flex flex-col gap-3 text-xs">
                            <p className="font-semibold text-on-surface">
                              {pol.aiAnalysis.summary}
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <p className="font-bold text-success mb-1">
                                  Qué te cubre:
                                </p>
                                <ul className="list-disc pl-4 space-y-0.5 text-on-surface">
                                  {pol.aiAnalysis.covered.map((c, i) => (
                                    <li key={i}>{c}</li>
                                  ))}
                                </ul>
                              </div>
                              <div>
                                <p className="font-bold text-warning mb-1">
                                  Ojo / No cubre:
                                </p>
                                <ul className="list-disc pl-4 space-y-0.5 text-on-surface">
                                  {pol.aiAnalysis.notCovered.map((c, i) => (
                                    <li key={i}>{c}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                            <p className="text-on-surface-variant">
                              <strong>Franquicia:</strong>{" "}
                              {pol.aiAnalysis.deductible} ·{" "}
                              <strong>Asistencia:</strong>{" "}
                              {pol.aiAnalysis.roadsideAssistance}
                            </p>
                            <p className="text-secondary font-medium">
                              <strong>Consejo renovación:</strong>{" "}
                              {pol.aiAnalysis.renewalAdvice}
                            </p>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: IVTM, ITV Y GUANTERA DIGITAL */}
          {tab === "impuestos" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* IVTM e Impuestos */}
              <article className="card-organic p-5 flex flex-col gap-4">
                <h2 className="font-headline text-lg font-bold text-on-surface">
                  Impuestos (IVTM y tasas)
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!taxAmount) return;
                    upsertTax({
                      id: `tax-${Date.now()}`,
                      vehicleId: activeVehicle.id,
                      name: taxName.trim() || "IVTM",
                      year: Number(taxYear) || new Date().getFullYear(),
                      dueDate: taxDue,
                      amount: Number(taxAmount),
                      paid: taxPaid,
                      paidDate: taxPaid
                        ? new Date().toISOString().slice(0, 10)
                        : undefined,
                    });
                    setTaxAmount("");
                  }}
                  className="grid grid-cols-2 gap-2.5"
                >
                  <input
                    type="text"
                    value={taxName}
                    onChange={(e) => setTaxName(e.target.value)}
                    placeholder="IVTM Ayuntamiento"
                    className="col-span-2 rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2 text-sm"
                  />
                  <input
                    type="number"
                    value={taxYear}
                    onChange={(e) => setTaxYear(e.target.value)}
                    placeholder="Año"
                    className="rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm font-mono"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={taxAmount}
                    onChange={(e) => setTaxAmount(e.target.value)}
                    placeholder="Importe (€)"
                    className="rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm font-mono"
                    required
                  />
                  <input
                    type="date"
                    value={taxDue}
                    onChange={(e) => setTaxDue(e.target.value)}
                    className="rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm font-mono"
                  />
                  <label className="flex items-center gap-2 text-xs font-semibold px-2">
                    <input
                      type="checkbox"
                      checked={taxPaid}
                      onChange={(e) => setTaxPaid(e.target.checked)}
                    />
                    <span>Ya pagado</span>
                  </label>
                  <button
                    type="submit"
                    className="col-span-2 py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold"
                  >
                    Añadir impuesto
                  </button>
                </form>

                <div className="flex flex-col gap-2">
                  {vehicleTaxes.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-2xl bg-surface-container-low px-4 py-3 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-sm font-semibold text-on-surface">
                          {t.name} ({t.year})
                        </p>
                        <p className="font-mono text-xs text-on-surface-variant">
                          Vence {formatShortDate(t.dueDate)} ·{" "}
                          {formatEur(t.amount)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => upsertTax({ ...t, paid: !t.paid })}
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            t.paid
                              ? "bg-success text-on-success"
                              : "bg-warning text-on-warning"
                          }`}
                        >
                          {t.paid ? "Pagado" : "Marcar pagado"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadIcsReminder({
                              title: `${t.name} - ${activeVehicle.brand} ${activeVehicle.model}`,
                              description: `Importe: ${formatEur(t.amount)}`,
                              dateIso: t.dueDate,
                            })
                          }
                          className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-secondary"
                        >
                          <CalendarPlus className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTax(t.id)}
                          className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-error"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </article>

              {/* ITV + Guantera digital */}
              <div className="flex flex-col gap-5">
                <article className="card-organic p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-headline text-lg font-bold text-on-surface">
                        Control automático de ITV
                      </h2>
                      <p className="text-xs text-on-surface-variant">
                        Próxima ITV estimada:{" "}
                        <strong className="font-mono text-on-surface">
                          {formatShortDate(suggestedItv)}
                        </strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        downloadIcsReminder({
                          title: `ITV ${activeVehicle.brand} ${activeVehicle.model} (${activeVehicle.plate})`,
                          description: "Pedir cita previa de ITV",
                          dateIso: suggestedItv,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface-container text-xs font-semibold text-secondary"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      <span>Calendario</span>
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const next =
                        itvNext ||
                        calculateSuggestedNextItv(activeVehicle, itvDate);
                      upsertItv({
                        id: `itv-${Date.now()}`,
                        vehicleId: activeVehicle.id,
                        inspectionDate: itvDate,
                        nextDueDate: next,
                        station: itvStation.trim() || undefined,
                        result: itvResult,
                        cost: Number(itvCost) || 0,
                        kmAtItv: activeVehicle.currentKm,
                      });
                      setItvStation("");
                      setItvNext("");
                    }}
                    className="grid grid-cols-2 gap-2.5"
                  >
                    <input
                      type="date"
                      value={itvDate}
                      onChange={(e) => setItvDate(e.target.value)}
                      className="rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm font-mono"
                    />
                    <input
                      type="date"
                      value={itvNext}
                      onChange={(e) => setItvNext(e.target.value)}
                      placeholder="Próxima (auto)"
                      className="rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm font-mono"
                    />
                    <input
                      type="text"
                      value={itvStation}
                      onChange={(e) => setItvStation(e.target.value)}
                      placeholder="Estación ITV"
                      className="rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                    />
                    <div className="flex gap-2">
                      <select
                        value={itvResult}
                        onChange={(e) =>
                          setItvResult(
                            e.target.value as
                              | "favorable"
                              | "desfavorable"
                              | "negativa"
                          )
                        }
                        className="flex-1 rounded-2xl border border-outline-variant bg-surface-container-low px-2.5 py-2 text-xs"
                      >
                        <option value="favorable">Favorable</option>
                        <option value="desfavorable">Desfavorable</option>
                        <option value="negativa">Negativa</option>
                      </select>
                      <input
                        type="number"
                        step="0.01"
                        value={itvCost}
                        onChange={(e) => setItvCost(e.target.value)}
                        className="w-20 rounded-2xl border border-outline-variant bg-surface-container-low px-2.5 py-2 text-sm font-mono"
                      />
                    </div>
                    <button
                      type="submit"
                      className="col-span-2 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold"
                    >
                      Registrar inspección ITV
                    </button>
                  </form>

                  {vehicleItvs.map((itv) => (
                    <div
                      key={itv.id}
                      className="rounded-2xl bg-surface-container-low px-3.5 py-2.5 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-semibold text-on-surface">
                          {formatShortDate(itv.inspectionDate)} ·{" "}
                          {itv.result.toUpperCase()}
                        </span>
                        <p className="text-on-surface-variant font-mono">
                          Próx: {formatShortDate(itv.nextDueDate)} ·{" "}
                          {formatEur(itv.cost)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteItv(itv.id)}
                        className="text-error"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </article>

                {/* Guantera digital */}
                <article className="card-organic p-5 flex flex-col gap-3">
                  <h2 className="font-headline text-lg font-bold text-on-surface flex items-center gap-2">
                    <FolderLock className="w-5 h-5 text-secondary" />
                    <span>Guantera digital</span>
                  </h2>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!docTitle.trim()) return;
                      const nextDoc: GloveboxDoc = {
                        id: `doc-${Date.now()}`,
                        category: docCategory,
                        title: docTitle.trim(),
                        file: docFile,
                        createdAt: new Date().toISOString(),
                      };
                      upsertVehicle({
                        ...activeVehicle,
                        gloveboxDocs: [nextDoc, ...activeVehicle.gloveboxDocs],
                      });
                      setDocTitle("");
                      setDocFile(undefined);
                    }}
                    className="flex flex-col gap-2"
                  >
                    <div className="flex gap-2">
                      <select
                        value={docCategory}
                        onChange={(e) =>
                          setDocCategory(
                            e.target.value as GloveboxDoc["category"]
                          )
                        }
                        className="rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-xs"
                      >
                        <option value="ficha_tecnica">Ficha técnica</option>
                        <option value="permiso_circulacion">
                          Permiso circulación
                        </option>
                        <option value="distintivo">Distintivo DGT</option>
                        <option value="manual">Manual fabricante</option>
                        <option value="otro">Otro documento</option>
                      </select>
                      <input
                        type="text"
                        value={docTitle}
                        onChange={(e) => setDocTitle(e.target.value)}
                        placeholder="Nombre del documento"
                        className="flex-1 rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                        required
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container text-xs font-semibold">
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {docFile ? docFile.name : "Subir foto / PDF"}
                        </span>
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (f) setDocFile(await readFileAsAttached(f));
                          }}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-full bg-secondary text-on-secondary text-xs font-semibold"
                      >
                        Guardar
                      </button>
                    </div>
                  </form>

                  <div className="flex flex-col gap-2">
                    {activeVehicle.gloveboxDocs.map((d) => (
                      <div
                        key={d.id}
                        className="rounded-2xl bg-surface-container-low px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="w-4 h-4 text-secondary shrink-0" />
                          <span className="font-semibold truncate">
                            {d.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {d.file && (
                            <a
                              href={d.file.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-secondary underline font-semibold"
                            >
                              Abrir
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              upsertVehicle({
                                ...activeVehicle,
                                gloveboxDocs: activeVehicle.gloveboxDocs.filter(
                                  (x) => x.id !== d.id
                                ),
                              })
                            }
                            className="text-error"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              </div>
            </div>
          )}

          {/* TAB 4: NEUMÁTICOS, MULTAS Y OTROS GASTOS */}
          {tab === "otros" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {showAddForm && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!expTitle.trim() || !expAmount) return;
                  upsertExpense({
                    id: `exp-${Date.now()}`,
                    vehicleId: activeVehicle.id,
                    category: expCategory,
                    title: expTitle.trim(),
                    date: expDate,
                    amount: Number(expAmount),
                    provider: expProvider.trim() || undefined,
                    attachment: expAttachment,
                  });
                  setExpTitle("");
                  setExpAmount("");
                  setExpProvider("");
                  setExpAttachment(undefined);
                }}
                className="lg:col-span-5 card-organic p-5 flex flex-col gap-3 h-fit"
              >
                <h2 className="font-headline text-lg font-bold text-on-surface flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-primary" />
                  <span>Registrar otro gasto</span>
                </h2>
                <select
                  value={expCategory}
                  onChange={(e) =>
                    setExpCategory(e.target.value as ExpenseCategory)
                  }
                  className="rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm"
                >
                  <option value="neumaticos">Neumáticos / ruedas</option>
                  <option value="multas">Multas</option>
                  <option value="peajes_parking">Peajes y parking</option>
                  <option value="lavado_cuidado">Lavado y detailing</option>
                  <option value="accesorios">Accesorios y equipamiento</option>
                  <option value="otros">Otros gastos</option>
                </select>
                <input
                  type="text"
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  placeholder="Concepto (ej. 2 neumáticos traseros)"
                  className="rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm"
                  required
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="date"
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm font-mono"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    placeholder="Importe (€)"
                    className="rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm font-mono"
                    required
                  />
                </div>
                <input
                  type="text"
                  value={expProvider}
                  onChange={(e) => setExpProvider(e.target.value)}
                  placeholder="Proveedor / comercio (opcional)"
                  className="rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2 text-sm"
                />
                <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-container text-xs font-semibold w-fit">
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {expAttachment
                      ? expAttachment.name
                      : "Adjuntar factura o ticket"}
                  </span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) setExpAttachment(await readFileAsAttached(f));
                    }}
                    className="hidden"
                  />
                </label>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold"
                >
                  Guardar gasto
                </button>
              </form>
              )}

              <div className={`${showAddForm ? "lg:col-span-7" : "lg:col-span-12"} card-organic p-5 flex flex-col gap-3`}>
                <h2 className="font-headline text-lg font-bold text-on-surface">
                  Histórico de ruedas, multas y extras ({vehicleExpenses.length})
                </h2>
                {vehicleExpenses.length === 0 ? (
                  <p className="text-sm text-on-surface-variant">
                    No has añadido otros gastos todavía.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {vehicleExpenses.map((exp) => (
                      <div
                        key={exp.id}
                        className="rounded-2xl bg-surface-container-low px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div>
                          <span className="text-[11px] uppercase font-bold text-secondary">
                            {exp.category.replace(/_/g, " ")}
                          </span>
                          <p className="text-sm font-semibold text-on-surface">
                            {exp.title}
                          </p>
                          <p className="font-mono text-xs text-on-surface-variant">
                            {formatShortDate(exp.date)}
                            {exp.provider ? ` · ${exp.provider}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {exp.attachment && (
                            <a
                              href={exp.attachment.url}
                              target="_blank"
                              rel="noreferrer"
                              className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-secondary"
                            >
                              <Paperclip className="w-4 h-4" />
                            </a>
                          )}
                          <span className="font-mono text-sm font-bold text-on-surface tabular-nums">
                            {formatEur(exp.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() => deleteExpense(exp.id)}
                            className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-error"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
      <LegalFooter />
    </AppShell>
  );
}

export default function GastosPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Seguros, Impuestos y Gastos">
          <div className="h-48 rounded-[24px] bg-surface-container animate-pulse" />
        </AppShell>
      }
    >
      <GastosContent />
    </Suspense>
  );
}
