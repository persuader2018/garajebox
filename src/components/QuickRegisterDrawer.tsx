"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  Fuel,
  Gauge,
  Hammer,
  Receipt,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { useGarage } from "@/lib/store";
import { formatNumberEs } from "@/lib/calculations";
import { MaintenanceModal } from "@/components/maintenance/MaintenanceModal";
import { VehicleFormModal } from "@/components/garage/VehicleFormModal";

interface QuickRegisterDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function QuickRegisterDrawer({
  open,
  onClose,
}: QuickRegisterDrawerProps) {
  const {
    state,
    activeVehicle,
    updateVehicleKm,
    upsertFuelLog,
    upsertMaintenance,
    upsertVehicle,
    deleteVehicle,
  } = useGarage();

  const [section, setSection] = useState<"menu" | "km" | "fuel">("menu");
  const [kmInput, setKmInput] = useState("");
  const [fuelKm, setFuelKm] = useState("");
  const [fuelLiters, setFuelLiters] = useState("");
  const [fuelCost, setFuelCost] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [maintOpen, setMaintOpen] = useState(false);
  const [vehicleOpen, setVehicleOpen] = useState(false);

  if (!open && !maintOpen && !vehicleOpen) return null;

  const handleClose = () => {
    setSection("menu");
    setFeedback(null);
    onClose();
  };

  return (
    <>
      {open && (
        <div className="no-print fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]">
          <div className="w-full max-w-md bg-surface-container-lowest h-full overflow-y-auto p-6 border-l border-outline-variant flex flex-col gap-5 animate-drawer-in">
            <div className="flex items-center justify-between border-b border-outline-variant pb-4">
              <div>
                <h2 className="font-headline text-xl font-bold text-on-surface">
                  Registrar en un clic
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {activeVehicle
                    ? `${activeVehicle.brand} ${activeVehicle.model} · ${activeVehicle.plate}`
                    : "Selecciona o añade un vehículo"}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface"
                aria-label="Cerrar panel rápido"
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

            {section === "menu" && (
              <div className="flex flex-col gap-3">
                {activeVehicle && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        setMaintOpen(true);
                      }}
                      className="text-left rounded-[20px] border-2 border-primary/25 bg-primary/5 hover:bg-primary/10 p-4 flex items-center gap-3.5 transition-colors"
                    >
                      <div className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0">
                        <Wrench className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm text-on-surface">
                          Registrar revisión o mantenimiento
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          En taller (con factura) o hecho por ti (DIY)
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
                      <div className="w-11 h-11 rounded-full bg-surface-container-lowest border border-outline-variant flex items-center justify-center shrink-0">
                        <Gauge className="w-5 h-5 text-on-surface" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm text-on-surface">
                          Actualizar kilometraje actual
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
                      <div className="w-11 h-11 rounded-full bg-secondary/15 text-secondary flex items-center justify-center shrink-0">
                        <Fuel className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm text-on-surface">
                          Anotar repostaje
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          Calcula consumo L/100 km y coste por km
                        </p>
                      </div>
                    </button>

                    <Link
                      href="/gastos?tab=otros"
                      onClick={handleClose}
                      className="rounded-[20px] border border-outline-variant bg-surface-container-low hover:bg-surface-container p-4 flex items-center gap-3.5 transition-colors"
                    >
                      <div className="w-11 h-11 rounded-full bg-surface-container-lowest border border-outline-variant flex items-center justify-center shrink-0">
                        <Receipt className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm text-on-surface">
                          Seguro, IVTM, ITV o gasto
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          Escanea ticket con IA o añade póliza e impuesto
                        </p>
                      </div>
                    </Link>

                    <Link
                      href="/averias"
                      onClick={handleClose}
                      className="rounded-[20px] border border-outline-variant bg-surface-container-low hover:bg-surface-container p-4 flex items-center gap-3.5 transition-colors"
                    >
                      <div className="w-11 h-11 rounded-full bg-warning/15 text-warning flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm text-on-surface">
                          Daño, arañazo o avería
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          Sube foto del desperfecto o diagnostica con IA
                        </p>
                      </div>
                    </Link>

                    <Link
                      href="/guia-ia"
                      onClick={handleClose}
                      className="rounded-[20px] bg-secondary/10 border border-secondary/30 hover:bg-secondary/15 p-4 flex items-center gap-3.5 transition-colors"
                    >
                      <div className="w-11 h-11 rounded-full bg-secondary text-on-secondary flex items-center justify-center shrink-0">
                        <Hammer className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm text-on-surface flex items-center gap-1.5">
                          <span>Guía IA DIY</span>
                          <Sparkles className="w-3.5 h-3.5 text-secondary" />
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          Pasos, piezas Autodoc/Amazon y vídeos YouTube
                        </p>
                      </div>
                    </Link>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    setVehicleOpen(true);
                  }}
                  className="rounded-[20px] border border-dashed border-outline p-4 flex items-center gap-3 text-left hover:bg-surface-container-low transition-colors"
                >
                  <Car className="w-5 h-5 text-on-surface-variant" />
                  <span className="text-sm font-semibold text-on-surface">
                    Añadir un coche o moto nuevo al garaje
                  </span>
                </button>
              </div>
            )}

            {section === "km" && activeVehicle && (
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
                className="flex flex-col gap-4"
              >
                <label className="text-sm font-semibold text-on-surface">
                  ¿Cuántos kilómetros marca ahora el cuentakilómetros?
                </label>
                <input
                  type="number"
                  value={kmInput}
                  onChange={(e) => setKmInput(e.target.value)}
                  className="rounded-2xl border border-outline-variant bg-surface-container-low px-4 py-3 text-lg font-mono"
                  autoFocus
                  required
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSection("menu")}
                    className="flex-1 py-2.5 rounded-full bg-surface-container text-sm font-semibold"
                  >
                    Volver
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold"
                  >
                    Guardar km
                  </button>
                </div>
              </form>
            )}

            {section === "fuel" && activeVehicle && (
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
                  setFeedback(`Repostaje de ${cost} € guardado.`);
                  setFuelLiters("");
                  setFuelCost("");
                  setSection("menu");
                }}
                className="flex flex-col gap-3"
              >
                <p className="text-sm font-semibold text-on-surface">
                  Repostaje rápido
                </p>
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Kilómetros actuales
                  </label>
                  <input
                    type="number"
                    value={fuelKm}
                    onChange={(e) => setFuelKm(e.target.value)}
                    className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 font-mono text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                      Litros
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={fuelLiters}
                      onChange={(e) => setFuelLiters(e.target.value)}
                      placeholder="42.5"
                      className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 font-mono text-sm"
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
                      placeholder="66.40"
                      className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 font-mono text-sm"
                      required
                    />
                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSection("menu")}
                    className="flex-1 py-2.5 rounded-full bg-surface-container text-sm font-semibold"
                  >
                    Volver
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold"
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

      {vehicleOpen && (
        <VehicleFormModal
          defaultOwnerName={state.userName}
          onSave={(v) => {
            upsertVehicle(v);
            setVehicleOpen(false);
          }}
          onDelete={(id) => {
            deleteVehicle(id);
            setVehicleOpen(false);
          }}
          onClose={() => setVehicleOpen(false)}
        />
      )}
    </>
  );
}
