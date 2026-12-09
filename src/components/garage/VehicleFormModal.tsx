"use client";

import React, { useState } from "react";
import { Upload, X } from "lucide-react";
import { readFileAsAttached } from "@/lib/files";
import type {
  DgtLabel,
  FuelType,
  Vehicle,
  VehicleType,
} from "@/types/garage";

interface VehicleFormModalProps {
  initial?: Vehicle | null;
  defaultOwnerName: string;
  onSave: (vehicle: Vehicle) => void;
  onDelete?: (vehicleId: string) => void;
  onClose: () => void;
}

const DEFAULT_PHOTO_BY_TYPE: Record<VehicleType, string> = {
  coche: "/images/car-hero.jpg",
  moto: "/images/moto-hero.jpg",
  furgoneta: "/images/car-alt.jpg",
  otro: "/images/car-hero.jpg",
};

export function VehicleFormModal({
  initial,
  defaultOwnerName,
  onSave,
  onDelete,
  onClose,
}: VehicleFormModalProps) {
  const [type, setType] = useState<VehicleType>(initial?.type || "coche");
  const [brand, setBrand] = useState(initial?.brand || "");
  const [model, setModel] = useState(initial?.model || "");
  const [version, setVersion] = useState(initial?.version || "");
  const [engine, setEngine] = useState(initial?.engine || "");
  const [year, setYear] = useState(String(initial?.year || new Date().getFullYear()));
  const [plate, setPlate] = useState(initial?.plate || "");
  const [vin, setVin] = useState(initial?.vin || "");
  const [fuelType, setFuelType] = useState<FuelType>(
    initial?.fuelType || "gasolina"
  );
  const [dgtLabel, setDgtLabel] = useState<DgtLabel>(initial?.dgtLabel || "C");
  const [ownerName, setOwnerName] = useState(
    initial?.ownerName || defaultOwnerName
  );
  const [purchaseDate, setPurchaseDate] = useState(
    initial?.purchaseDate || new Date().toISOString().slice(0, 10)
  );
  const [registrationDate, setRegistrationDate] = useState(
    initial?.registrationDate ||
      initial?.purchaseDate ||
      new Date().toISOString().slice(0, 10)
  );
  const [purchasePrice, setPurchasePrice] = useState(
    String(initial?.purchasePrice ?? 0)
  );
  const [initialKm, setInitialKm] = useState(String(initial?.initialKm ?? 0));
  const [currentKm, setCurrentKm] = useState(String(initial?.currentKm ?? 0));
  const [photoUrl, setPhotoUrl] = useState(
    initial?.photoUrl || DEFAULT_PHOTO_BY_TYPE[initial?.type || "coche"]
  );
  const [notes, setNotes] = useState(initial?.notes || "");
  const [error, setError] = useState<string | null>(null);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const attached = await readFileAsAttached(file);
      setPhotoUrl(attached.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cargar la foto.");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brand.trim() || !model.trim() || !plate.trim()) {
      setError("Indica al menos marca, modelo y matrícula.");
      return;
    }

    const now = new Date().toISOString();
    const vehicle: Vehicle = {
      id: initial?.id || `v-${Date.now()}`,
      type,
      brand: brand.trim(),
      model: model.trim(),
      version: version.trim(),
      engine: engine.trim() || undefined,
      year: Number(year) || new Date().getFullYear(),
      plate: plate.trim().toUpperCase(),
      vin: vin.trim().toUpperCase() || undefined,
      fuelType,
      dgtLabel,
      ownerName: ownerName.trim() || defaultOwnerName,
      purchaseDate,
      registrationDate: registrationDate || purchaseDate,
      purchasePrice: Math.max(0, Number(purchasePrice) || 0),
      initialKm: Math.max(0, Number(initialKm) || 0),
      currentKm: Math.max(0, Number(currentKm) || 0),
      photoUrl: photoUrl || DEFAULT_PHOTO_BY_TYPE[type],
      notes: notes.trim() || undefined,
      gloveboxDocs: initial?.gloveboxDocs || [],
      createdAt: initial?.createdAt || now,
      updatedAt: now,
    };

    onSave(vehicle);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-[24px] bg-surface-container-lowest border border-outline-variant p-6 my-8 animate-surface-enter max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-outline-variant">
          <div>
            <h2 className="font-headline text-2xl font-bold text-on-surface">
              {initial ? "Editar vehículo" : "Añadir vehículo al garaje"}
            </h2>
            <p className="text-xs text-on-surface-variant">
              Todos estos datos se pueden modificar cuando quieras.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          {/* Foto y tipo */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-5 relative rounded-2xl overflow-hidden bg-surface-container h-36 border border-outline-variant">
              <img
                src={photoUrl || DEFAULT_PHOTO_BY_TYPE[type]}
                alt="Vista previa vehículo"
                className="w-full h-full object-cover"
              />
              <label className="absolute bottom-2 right-2 cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-lowest/95 text-on-surface text-xs font-semibold border border-outline-variant">
                <Upload className="w-3.5 h-3.5" />
                <span>Cambiar foto</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>
            <div className="sm:col-span-7 grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Tipo de vehículo
                </label>
                <select
                  value={type}
                  onChange={(e) => {
                    const nextType = e.target.value as VehicleType;
                    setType(nextType);
                    if (!initial && photoUrl.startsWith("/images/")) {
                      setPhotoUrl(DEFAULT_PHOTO_BY_TYPE[nextType]);
                    }
                  }}
                  className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface"
                >
                  <option value="coche">Coche</option>
                  <option value="moto">Moto</option>
                  <option value="furgoneta">Furgoneta</option>
                  <option value="otro">Otro</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Combustible
                </label>
                <select
                  value={fuelType}
                  onChange={(e) => setFuelType(e.target.value as FuelType)}
                  className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface"
                >
                  <option value="gasolina">Gasolina</option>
                  <option value="diesel">Diésel</option>
                  <option value="hibrido">Híbrido</option>
                  <option value="electrico">Eléctrico</option>
                  <option value="glp">GLP / GNC</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Etiqueta DGT
                </label>
                <select
                  value={dgtLabel}
                  onChange={(e) => setDgtLabel(e.target.value as DgtLabel)}
                  className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface"
                >
                  <option value="0">0 Emisiones</option>
                  <option value="ECO">ECO</option>
                  <option value="C">C (Verde)</option>
                  <option value="B">B (Amarilla)</option>
                  <option value="sin_distintivo">Sin distintivo</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Año
                </label>
                <input
                  type="number"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm font-mono text-on-surface"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Marca *
              </label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Ej. Cupra, Seat, Yamaha"
                className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Modelo *
              </label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="Ej. Formentor, MT-07"
                className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Motor / cilindrada
              </label>
              <input
                type="text"
                value={engine}
                onChange={(e) => setEngine(e.target.value)}
                placeholder="Ej. 1.5 TSI 150 CV, 2.0 TDI, 64 kWh"
                className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Acabado / versión
              </label>
              <input
                type="text"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="Ej. DSG, VZ, Comfort"
                className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Matrícula *
              </label>
              <input
                type="text"
                value={plate}
                onChange={(e) => setPlate(e.target.value)}
                placeholder="4821 MKL"
                className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm font-mono uppercase text-on-surface"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Titular / Dueño
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Bastidor / VIN (opcional)
              </label>
              <input
                type="text"
                value={vin}
                onChange={(e) => setVin(e.target.value)}
                className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm font-mono uppercase text-on-surface"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Fecha adquisición
              </label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 text-sm font-mono text-on-surface"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                1ª Matriculación (ITV)
              </label>
              <input
                type="date"
                value={registrationDate}
                onChange={(e) => setRegistrationDate(e.target.value)}
                className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 text-sm font-mono text-on-surface"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Km al comprarlo
              </label>
              <input
                type="number"
                value={initialKm}
                onChange={(e) => setInitialKm(e.target.value)}
                className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 text-sm font-mono text-on-surface"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Kilometraje actual
              </label>
              <input
                type="number"
                value={currentKm}
                onChange={(e) => setCurrentKm(e.target.value)}
                className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 text-sm font-mono text-on-surface"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Precio de compra (€)
              </label>
              <input
                type="number"
                step="0.01"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm font-mono text-on-surface"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Notas del vehículo
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej. Código de pintura, medida de neumáticos..."
                className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs font-semibold text-error bg-error-container px-4 py-2 rounded-full">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-outline-variant">
            {initial && onDelete ? (
              <button
                type="button"
                onClick={() => onDelete(initial.id)}
                className="px-4 py-2.5 rounded-full bg-error-container text-on-error-container text-xs font-semibold hover:opacity-90"
              >
                Eliminar vehículo
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-full bg-surface-container text-on-surface text-sm font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors"
              >
                {initial ? "Guardar cambios" : "Añadir al garaje"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
