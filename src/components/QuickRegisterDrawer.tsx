"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Fuel,
  Gauge,
  Hammer,
  Loader2,
  Receipt,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { useGarage } from "@/lib/store";
import {
  addMonthsIso,
  calculateSuggestedNextItv,
  formatNumberEs,
} from "@/lib/calculations";
import { readFileAsAttached } from "@/lib/files";
import { MaintenanceModal } from "@/components/maintenance/MaintenanceModal";
import type { AttachedFile } from "@/types/garage";
import type { UniversalReceiptKind } from "@/app/api/ai/scan-receipt/route";

interface QuickRegisterDrawerProps {
  open: boolean;
  onClose: () => void;
}

const RECEIPT_KIND_LABELS: Record<UniversalReceiptKind, string> = {
  combustible: "Combustible (Repostaje)",
  mantenimiento: "Mantenimiento (Taller)",
  averia: "Avería",
  dano: "Daño o desperfecto",
  multa: "Multa",
  neumaticos: "Neumáticos",
  seguro: "Seguro",
  impuesto: "Impuesto (IVTM / tasa)",
  itv: "ITV",
  otro: "Otro gasto",
};

export function QuickRegisterDrawer({
  open,
  onClose,
}: QuickRegisterDrawerProps) {
  const {
    activeVehicle,
    updateVehicleKm,
    upsertFuelLog,
    upsertMaintenance,
    upsertExpense,
    upsertInsurance,
    upsertTax,
    upsertItv,
  } = useGarage();

  const [section, setSection] = useState<"menu" | "km" | "fuel" | "scan">(
    "menu"
  );
  const [kmInput, setKmInput] = useState("");
  const [fuelKm, setFuelKm] = useState("");
  const [fuelLiters, setFuelLiters] = useState("");
  const [fuelCost, setFuelCost] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [maintOpen, setMaintOpen] = useState(false);

  // Estado escáner IA universal
  const [scanLoading, setScanLoading] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanKind, setScanKind] = useState<UniversalReceiptKind>("otro");
  const [scanTitle, setScanTitle] = useState("");
  const [scanAmount, setScanAmount] = useState("");
  const [scanDate, setScanDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [scanProvider, setScanProvider] = useState("");
  const [scanLiters, setScanLiters] = useState("");
  const [scanKm, setScanKm] = useState("");
  const [scanNotes, setScanNotes] = useState("");
  const [scanFile, setScanFile] = useState<AttachedFile | undefined>(undefined);

  if (!open && !maintOpen) return null;

  const handleClose = () => {
    setSection("menu");
    setFeedback(null);
    setScanError(null);
    onClose();
  };

  const handleScanPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeVehicle) return;
    setScanError(null);
    setFeedback(null);
    setScanLoading(true);
    try {
      const attached = await readFileAsAttached(file);
      const res = await fetch("/api/ai/scan-receipt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proActive: true,
          imageDataUrl: attached.url,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.receipt) {
        throw new Error(json.error || "No se pudo leer el ticket.");
      }
      const r = json.receipt;
      setScanFile(attached);
      setScanKind((r.kind as UniversalReceiptKind) || "otro");
      setScanTitle(r.title || "");
      setScanAmount(String(r.amount || ""));
      setScanDate(r.date || new Date().toISOString().slice(0, 10));
      setScanProvider(r.provider || "");
      setScanLiters(r.liters ? String(r.liters) : "");
      setScanKm(r.km ? String(r.km) : String(activeVehicle.currentKm));
      setScanNotes(r.notes || "");
      setSection("scan");
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : "Error escaneando el documento."
      );
    } finally {
      setScanLoading(false);
      e.target.value = "";
    }
  };

  const handleConfirmScannedExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVehicle) return;
    const amountNum = Number(scanAmount) || 0;
    const kmNum = Number(scanKm) || activeVehicle.currentKm;
    const dateVal = scanDate || new Date().toISOString().slice(0, 10);

    if (scanKind === "combustible") {
      upsertFuelLog({
        id: `fuel-${Date.now()}`,
        vehicleId: activeVehicle.id,
        date: dateVal,
        km: kmNum,
        liters: Number(scanLiters) || 0,
        totalCost: amountNum,
        fullTank: true,
        station: scanProvider.trim() || undefined,
        attachment: scanFile,
      });
    } else if (scanKind === "mantenimiento") {
      upsertMaintenance({
        id: `m-scan-${Date.now()}`,
        vehicleId: activeVehicle.id,
        title: scanTitle.trim() || "Mantenimiento en taller",
        category: "revision_general",
        status: "realizada",
        completedDate: dateVal,
        completedKm: kmNum,
        lastDoneDate: dateVal,
        lastDoneKm: kmNum,
        executor: "taller",
        workshopName: scanProvider.trim() || "Taller",
        cost: amountNum,
        notes: scanNotes.trim() || undefined,
        attachments: scanFile ? [scanFile] : [],
      });
    } else if (scanKind === "seguro") {
      upsertInsurance({
        id: `ins-${Date.now()}`,
        vehicleId: activeVehicle.id,
        company: scanProvider.trim() || scanTitle.trim() || "Aseguradora",
        policyNumber: scanTitle.trim() || `POL-${Date.now().toString().slice(-4)}`,
        coverageType: "terceros_ampliado",
        startDate: dateVal,
        endDate: addMonthsIso(dateVal, 12),
        annualCost: amountNum,
        alertDaysBefore: 45,
        notes: scanNotes.trim() || undefined,
        policyFile: scanFile,
      });
    } else if (scanKind === "impuesto") {
      upsertTax({
        id: `tax-${Date.now()}`,
        vehicleId: activeVehicle.id,
        name: scanTitle.trim() || "IVTM Ayuntamiento",
        year: Number(dateVal.slice(0, 4)) || new Date().getFullYear(),
        dueDate: dateVal,
        amount: amountNum,
        paid: true,
        paidDate: dateVal,
        notes: scanNotes.trim() || undefined,
        attachment: scanFile,
      });
    } else if (scanKind === "itv") {
      upsertItv({
        id: `itv-${Date.now()}`,
        vehicleId: activeVehicle.id,
        inspectionDate: dateVal,
        nextDueDate: calculateSuggestedNextItv(activeVehicle, dateVal),
        station: scanProvider.trim() || "Estación ITV",
        result: "favorable",
        cost: amountNum,
        kmAtItv: kmNum,
        notes: scanNotes.trim() || undefined,
        attachment: scanFile,
      });
    } else {
      const expenseCategoryMap: Record<
        string,
        "averias" | "danos" | "multas" | "neumaticos" | "otros"
      > = {
        averia: "averias",
        dano: "danos",
        multa: "multas",
        neumaticos: "neumaticos",
        otro: "otros",
      };
      upsertExpense({
        id: `exp-${Date.now()}`,
        vehicleId: activeVehicle.id,
        category: expenseCategoryMap[scanKind] || "otros",
        title: scanTitle.trim() || RECEIPT_KIND_LABELS[scanKind],
        date: dateVal,
        amount: amountNum,
        km: kmNum,
        provider: scanProvider.trim() || undefined,
        notes: scanNotes.trim() || undefined,
        attachment: scanFile,
      });
    }

    setFeedback(`Guardado en ${RECEIPT_KIND_LABELS[scanKind]}.`);
    setSection("menu");
  };

  return (
    <>
      {open && (
        <div
          onClick={handleClose}
          className="no-print fixed inset-0 z-50 flex items-end sm:items-stretch justify-end bg-black/50 backdrop-blur-[3px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-surface-container-lowest rounded-t-[28px] sm:rounded-none sm:h-full max-h-[88vh] sm:max-h-none overflow-y-auto p-6 safe-bottom-dock border-t sm:border-t-0 sm:border-l border-outline-variant flex flex-col gap-5 animate-surface-enter sm:animate-drawer-in"
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-on-surface">
                  Acción rápida
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {activeVehicle
                    ? `${activeVehicle.brand} ${activeVehicle.model} · ${activeVehicle.plate}`
                    : "Añade primero un vehículo desde Garaje"}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-on-surface"
                aria-label="Cerrar panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {feedback && (
              <div className="rounded-full bg-success/15 text-success px-4 py-2.5 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{feedback}</span>
              </div>
            )}

            {scanError && (
              <div className="rounded-2xl bg-error/10 text-error px-4 py-2.5 text-xs font-semibold">
                {scanError}
              </div>
            )}

            {!activeVehicle ? (
              <div className="rounded-2xl bg-surface-container-low p-6 text-center">
                <p className="text-sm text-on-surface-variant">
                  Primero añade un coche o moto en la pantalla de{" "}
                  <strong className="text-on-surface">Garaje</strong> para poder
                  registrar gastos o revisiones.
                </p>
              </div>
            ) : section === "menu" ? (
              <div className="flex flex-col gap-2.5">
                {/* Escáner IA universal exclusivo en + */}
                <label className="cursor-pointer pro-surface-premium rounded-[20px] p-4 flex items-center gap-3.5 hover:opacity-95 transition-opacity">
                  <div className="w-11 h-11 rounded-2xl pro-pill-glass flex items-center justify-center shrink-0">
                    {scanLoading ? (
                      <Loader2 className="w-5 h-5 text-[#38BDF8] animate-spin" />
                    ) : (
                      <Camera className="w-5 h-5 text-[#38BDF8]" />
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-sm text-white flex items-center gap-1.5">
                      <span>
                        {scanLoading
                          ? "Leyendo y clasificando..."
                          : "Escanear factura o ticket con IA"}
                      </span>
                      <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
                    </p>
                    <p className="text-xs text-white/75">
                      Mantenimiento, avería, daño, multa, seguro o combustible
                    </p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleScanPhoto}
                    disabled={scanLoading}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    setMaintOpen(true);
                  }}
                  className="text-left rounded-[20px] border border-outline-variant bg-surface-container-low hover:bg-surface-container p-4 flex items-center gap-3.5 transition-colors"
                >
                  <div className="w-11 h-11 rounded-2xl bg-surface-container-lowest border border-outline-variant flex items-center justify-center shrink-0">
                    <Wrench className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-on-surface">
                      Registrar revisión o mantenimiento
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      En taller o hecha por ti (DIY)
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setKmInput(String(activeVehicle.currentKm));
                    setSection("km");
                    setFeedback(null);
                  }}
                  className="text-left rounded-[20px] border border-outline-variant bg-surface-container-low hover:bg-surface-container p-4 flex items-center gap-3.5 transition-colors"
                >
                  <div className="w-11 h-11 rounded-2xl bg-surface-container-lowest border border-outline-variant flex items-center justify-center shrink-0">
                    <Gauge className="w-5 h-5 text-on-surface" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-on-surface">
                      Actualizar kilómetros
                    </p>
                    <p className="font-mono text-xs text-on-surface-variant">
                      Actual: {formatNumberEs(activeVehicle.currentKm)} km
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFuelKm(String(activeVehicle.currentKm));
                    setSection("fuel");
                    setFeedback(null);
                  }}
                  className="text-left rounded-[20px] border border-outline-variant bg-surface-container-low hover:bg-surface-container p-4 flex items-center gap-3.5 transition-colors"
                >
                  <div className="w-11 h-11 rounded-2xl bg-secondary/10 text-secondary flex items-center justify-center shrink-0">
                    <Fuel className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-on-surface">
                      Anotar repostaje
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      Consumo real y coste por km
                    </p>
                  </div>
                </button>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <Link
                    href="/gastos"
                    onClick={handleClose}
                    className="rounded-[18px] border border-outline-variant bg-surface-container-low p-3.5 flex items-center gap-2.5 text-xs font-semibold text-on-surface"
                  >
                    <Receipt className="w-4 h-4 text-primary shrink-0" />
                    <span>Gastos y seguros</span>
                  </Link>
                  <Link
                    href="/averias"
                    onClick={handleClose}
                    className="rounded-[18px] border border-outline-variant bg-surface-container-low p-3.5 flex items-center gap-2.5 text-xs font-semibold text-on-surface"
                  >
                    <AlertTriangle className="w-4 h-4 text-warning shrink-0" />
                    <span>Daños y averías</span>
                  </Link>
                </div>

                <Link
                  href="/guia-ia"
                  onClick={handleClose}
                  className="rounded-[18px] border border-outline-variant bg-surface-container-low p-3.5 flex items-center gap-2.5 text-xs font-semibold text-on-surface"
                >
                  <Hammer className="w-4 h-4 text-secondary shrink-0" />
                  <span>Abrir Centro IA (Guía DIY / Diagnóstico)</span>
                </Link>
              </div>
            ) : section === "scan" ? (
              <form
                onSubmit={handleConfirmScannedExpense}
                className="flex flex-col gap-3"
              >
                <div className="rounded-2xl bg-secondary/10 border border-secondary/20 px-4 py-2.5 text-xs text-on-surface">
                  Hemos leído el documento. Comprueba el apartado detectado y
                  confirma para guardarlo.
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Apartado detectado por IA
                  </label>
                  <select
                    value={scanKind}
                    onChange={(e) =>
                      setScanKind(e.target.value as UniversalReceiptKind)
                    }
                    className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm font-semibold"
                  >
                    {Object.entries(RECEIPT_KIND_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Concepto
                  </label>
                  <input
                    type="text"
                    value={scanTitle}
                    onChange={(e) => setScanTitle(e.target.value)}
                    className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                      Importe (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={scanAmount}
                      onChange={(e) => setScanAmount(e.target.value)}
                      className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                      Fecha
                    </label>
                    <input
                      type="date"
                      value={scanDate}
                      onChange={(e) => setScanDate(e.target.value)}
                      className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                      Proveedor / Taller
                    </label>
                    <input
                      type="text"
                      value={scanProvider}
                      onChange={(e) => setScanProvider(e.target.value)}
                      className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                      {scanKind === "combustible" ? "Litros" : "Kilómetros"}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={scanKind === "combustible" ? scanLiters : scanKm}
                      onChange={(e) =>
                        scanKind === "combustible"
                          ? setScanLiters(e.target.value)
                          : setScanKm(e.target.value)
                      }
                      className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSection("menu")}
                    className="px-4 py-2.5 rounded-full bg-surface-container text-xs font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold"
                  >
                    Guardar en {RECEIPT_KIND_LABELS[scanKind]}
                  </button>
                </div>
              </form>
            ) : section === "km" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = Number(kmInput);
                  if (!Number.isNaN(val) && val >= 0) {
                    updateVehicleKm(activeVehicle.id, val);
                    setFeedback(
                      `Kilometraje actualizado a ${formatNumberEs(val)} km`
                    );
                    setSection("menu");
                  }
                }}
                className="flex flex-col gap-3"
              >
                <label className="text-xs font-semibold text-on-surface-variant">
                  Nuevo kilometraje del cuentakilómetros
                </label>
                <input
                  type="number"
                  value={kmInput}
                  onChange={(e) => setKmInput(e.target.value)}
                  className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-4 py-3 text-base font-mono"
                  required
                />
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSection("menu")}
                    className="px-4 py-2.5 rounded-full bg-surface-container text-xs font-semibold"
                  >
                    Volver
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold"
                  >
                    Guardar kilometraje
                  </button>
                </div>
              </form>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const liters = Number(fuelLiters);
                  const cost = Number(fuelCost);
                  const km = Number(fuelKm) || activeVehicle.currentKm;
                  if (!liters || !cost) return;
                  upsertFuelLog({
                    id: `fuel-${Date.now()}`,
                    vehicleId: activeVehicle.id,
                    date: new Date().toISOString().slice(0, 10),
                    km,
                    liters,
                    totalCost: cost,
                    fullTank: true,
                  });
                  setFeedback("Repostaje registrado y consumo actualizado");
                  setFuelLiters("");
                  setFuelCost("");
                  setSection("menu");
                }}
                className="flex flex-col gap-3"
              >
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                      Km actuales
                    </label>
                    <input
                      type="number"
                      value={fuelKm}
                      onChange={(e) => setFuelKm(e.target.value)}
                      className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 text-sm font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                      Litros / kWh
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={fuelLiters}
                      onChange={(e) => setFuelLiters(e.target.value)}
                      placeholder="42,5"
                      className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 text-sm font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                      Importe (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={fuelCost}
                      onChange={(e) => setFuelCost(e.target.value)}
                      placeholder="65,40"
                      className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 text-sm font-mono"
                      required
                    />
                  </div>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSection("menu")}
                    className="px-4 py-2.5 rounded-full bg-surface-container text-xs font-semibold"
                  >
                    Volver
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold"
                  >
                    Guardar repostaje
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {maintOpen && activeVehicle && (
        <MaintenanceModal
          vehicle={activeVehicle}
          defaultStatus="realizada"
          onSave={(task, next) => {
            upsertMaintenance(task);
            if (next) upsertMaintenance(next);
            setMaintOpen(false);
          }}
          onClose={() => setMaintOpen(false)}
        />
      )}
    </>
  );
}
