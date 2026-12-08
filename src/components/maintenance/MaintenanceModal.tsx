"use client";

import React, { useState } from "react";
import { Paperclip, Trash2, Upload, Wrench, Hammer, X } from "lucide-react";
import { addMonthsIso } from "@/lib/calculations";
import { readFileAsAttached } from "@/lib/files";
import type {
  AttachedFile,
  MaintenanceExecutor,
  MaintenanceStatus,
  MaintenanceTask,
  Vehicle,
} from "@/types/garage";

interface MaintenanceModalProps {
  vehicle: Vehicle;
  initial?: MaintenanceTask | null;
  defaultStatus?: MaintenanceStatus;
  onSave: (task: MaintenanceTask, createNextRecurring?: MaintenanceTask) => void;
  onClose: () => void;
}

export function MaintenanceModal({
  vehicle,
  initial,
  defaultStatus,
  onSave,
  onClose,
}: MaintenanceModalProps) {
  const [title, setTitle] = useState(initial?.title || "");
  const [category, setCategory] = useState<MaintenanceTask["category"]>(
    initial?.category || "aceite"
  );
  const [status, setStatus] = useState<MaintenanceStatus>(
    defaultStatus || initial?.status || "pendiente"
  );
  const [intervalKm, setIntervalKm] = useState(
    String(initial?.intervalKm ?? 15000)
  );
  const [intervalMonths, setIntervalMonths] = useState(
    String(initial?.intervalMonths ?? 12)
  );
  const [nextDueKm, setNextDueKm] = useState(
    String(initial?.nextDueKm ?? vehicle.currentKm + 15000)
  );
  const [nextDueDate, setNextDueDate] = useState(
    initial?.nextDueDate || addMonthsIso(new Date().toISOString().slice(0, 10), 12)
  );

  // Campos al marcar realizada
  const [executor, setExecutor] = useState<MaintenanceExecutor>(
    initial?.executor || "taller"
  );
  const [completedDate, setCompletedDate] = useState(
    initial?.completedDate || new Date().toISOString().slice(0, 10)
  );
  const [completedKm, setCompletedKm] = useState(
    String(initial?.completedKm ?? vehicle.currentKm)
  );
  const [workshopName, setWorkshopName] = useState(initial?.workshopName || "");
  const [cost, setCost] = useState(String(initial?.cost ?? ""));
  const [timeSpentMinutes, setTimeSpentMinutes] = useState(
    String(initial?.timeSpentMinutes ?? 45)
  );
  const [partsUsed, setPartsUsed] = useState(initial?.partsUsed || "");
  const [notes, setNotes] = useState(initial?.notes || "");
  const [attachments, setAttachments] = useState<AttachedFile[]>(
    initial?.attachments || []
  );
  const [scheduleNext, setScheduleNext] = useState(Boolean(initial?.id));
  const [error, setError] = useState<string | null>(null);

  const handleFileAdd = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    try {
      const uploaded = await Promise.all(files.map((f) => readFileAsAttached(f)));
      setAttachments((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo adjuntar el archivo."
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Escribe el nombre de la tarea de mantenimiento.");
      return;
    }

    const intKm = Number(intervalKm) || undefined;
    const intMonths = Number(intervalMonths) || undefined;
    const doneKm = Number(completedKm) || vehicle.currentKm;

    const saved: MaintenanceTask = {
      id: initial?.id || `m-${Date.now()}`,
      vehicleId: vehicle.id,
      title: title.trim(),
      category,
      status,
      intervalKm: intKm,
      intervalMonths: intMonths,
      lastDoneKm: status === "realizada" ? doneKm : initial?.lastDoneKm,
      lastDoneDate:
        status === "realizada" ? completedDate : initial?.lastDoneDate,
      nextDueKm: status === "pendiente" ? Number(nextDueKm) || undefined : initial?.nextDueKm,
      nextDueDate: status === "pendiente" ? nextDueDate || undefined : initial?.nextDueDate,
      completedDate: status === "realizada" ? completedDate : undefined,
      completedKm: status === "realizada" ? doneKm : undefined,
      executor: status === "realizada" ? executor : undefined,
      workshopName:
        status === "realizada" && executor === "taller"
          ? workshopName.trim() || "Taller"
          : undefined,
      cost: status === "realizada" ? Number(cost) || 0 : undefined,
      timeSpentMinutes:
        status === "realizada" && executor === "diy"
          ? Number(timeSpentMinutes) || 0
          : undefined,
      partsUsed: partsUsed.trim() || undefined,
      notes: notes.trim() || undefined,
      attachments,
    };

    let nextRecurring: MaintenanceTask | undefined;
    if (
      status === "realizada" &&
      scheduleNext &&
      (intKm || intMonths)
    ) {
      nextRecurring = {
        id: `m-next-${Date.now()}`,
        vehicleId: vehicle.id,
        title: title.trim(),
        category,
        status: "pendiente",
        intervalKm: intKm,
        intervalMonths: intMonths,
        lastDoneKm: doneKm,
        lastDoneDate: completedDate,
        nextDueKm: intKm ? doneKm + intKm : undefined,
        nextDueDate: intMonths ? addMonthsIso(completedDate, intMonths) : undefined,
        attachments: [],
      };
    }

    onSave(saved, nextRecurring);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-[24px] bg-surface-container-lowest border border-outline-variant p-6 my-8 animate-surface-enter max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-outline-variant">
          <div>
            <h2 className="font-headline text-2xl font-bold text-on-surface">
              {status === "realizada"
                ? "Registrar mantenimiento realizado"
                : initial
                ? "Editar revisión programada"
                : "Programar nuevo mantenimiento"}
            </h2>
            <p className="text-xs text-on-surface-variant">
              {vehicle.brand} {vehicle.model} · {vehicle.plate}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-full bg-surface-container">
            <button
              type="button"
              onClick={() => setStatus("pendiente")}
              className={`py-2 rounded-full text-sm font-semibold transition-colors ${
                status === "pendiente"
                  ? "bg-surface-container-lowest text-on-surface"
                  : "text-on-surface-variant"
              }`}
            >
              Programada / Pendiente
            </button>
            <button
              type="button"
              onClick={() => setStatus("realizada")}
              className={`py-2 rounded-full text-sm font-semibold transition-colors ${
                status === "realizada"
                  ? "bg-primary text-on-primary"
                  : "text-on-surface-variant"
              }`}
            >
              Ya realizada (Taller o DIY)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Tarea de mantenimiento *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Cambio de aceite y filtro"
                className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Categoría
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as MaintenanceTask["category"])
                }
                className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface"
              >
                <option value="aceite">Aceite y filtros</option>
                <option value="filtros">Filtros aire/habitáculo</option>
                <option value="frenos">Frenos y líquido</option>
                <option value="neumaticos">Neumáticos</option>
                <option value="bateria">Batería</option>
                <option value="distribucion">Distribución / Cadena</option>
                <option value="revision_general">Revisión general</option>
                <option value="otro">Otro</option>
              </select>
            </div>
          </div>

          {status === "pendiente" ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Próxima a los (km)
                </label>
                <input
                  type="number"
                  value={nextDueKm}
                  onChange={(e) => setNextDueKm(e.target.value)}
                  className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 text-sm font-mono text-on-surface"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Próxima fecha
                </label>
                <input
                  type="date"
                  value={nextDueDate}
                  onChange={(e) => setNextDueDate(e.target.value)}
                  className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 text-sm font-mono text-on-surface"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Repetir cada (km)
                </label>
                <input
                  type="number"
                  value={intervalKm}
                  onChange={(e) => setIntervalKm(e.target.value)}
                  className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 text-sm font-mono text-on-surface"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Repetir cada (meses)
                </label>
                <input
                  type="number"
                  value={intervalMonths}
                  onChange={(e) => setIntervalMonths(e.target.value)}
                  className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 text-sm font-mono text-on-surface"
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4 rounded-2xl bg-surface-container-low p-4 border border-outline-variant">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setExecutor("taller")}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-2xl border text-sm font-semibold transition-colors ${
                    executor === "taller"
                      ? "border-primary bg-primary text-on-primary"
                      : "border-outline-variant bg-surface-container-lowest text-on-surface"
                  }`}
                >
                  <Wrench className="w-4 h-4" />
                  <span>En taller</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExecutor("diy")}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-2xl border text-sm font-semibold transition-colors ${
                    executor === "diy"
                      ? "border-secondary bg-secondary text-on-secondary"
                      : "border-outline-variant bg-surface-container-lowest text-on-surface"
                  }`}
                >
                  <Hammer className="w-4 h-4" />
                  <span>Hecho por mí (DIY)</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Fecha realizada
                  </label>
                  <input
                    type="date"
                    value={completedDate}
                    onChange={(e) => setCompletedDate(e.target.value)}
                    className="w-full rounded-2xl border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm font-mono text-on-surface"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Km al hacerla
                  </label>
                  <input
                    type="number"
                    value={completedKm}
                    onChange={(e) => setCompletedKm(e.target.value)}
                    className="w-full rounded-2xl border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm font-mono text-on-surface"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    {executor === "taller" ? "Importe factura (€)" : "Coste piezas (€)"}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                    placeholder="0,00"
                    className="w-full rounded-2xl border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm font-mono text-on-surface"
                  />
                </div>
              </div>

              {executor === "taller" ? (
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Nombre del taller
                  </label>
                  <input
                    type="text"
                    value={workshopName}
                    onChange={(e) => setWorkshopName(e.target.value)}
                    placeholder="Ej. Taller MotorBox o Servicio Oficial"
                    className="w-full rounded-2xl border border-outline-variant bg-surface-container-lowest px-3.5 py-2 text-sm text-on-surface"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Tiempo que has tardado (minutos)
                  </label>
                  <input
                    type="number"
                    value={timeSpentMinutes}
                    onChange={(e) => setTimeSpentMinutes(e.target.value)}
                    className="w-full rounded-2xl border border-outline-variant bg-surface-container-lowest px-3.5 py-2 text-sm font-mono text-on-surface"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Piezas / materiales empleados
                </label>
                <input
                  type="text"
                  value={partsUsed}
                  onChange={(e) => setPartsUsed(e.target.value)}
                  placeholder="Ej. 5L Aceite Castrol 0W-20 + filtro Mann + arandela"
                  className="w-full rounded-2xl border border-outline-variant bg-surface-container-lowest px-3.5 py-2 text-sm text-on-surface"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-on-surface cursor-pointer">
                <input
                  type="checkbox"
                  checked={scheduleNext}
                  onChange={(e) => setScheduleNext(e.target.checked)}
                  className="rounded"
                />
                <span>
                  Programar automáticamente la siguiente revisión según el intervalo ({intervalKm || "—"} km / {intervalMonths || "—"} meses)
                </span>
              </label>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1">
              Detalle / notas de lo realizado
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Anotaciones útiles, par de apriete, observaciones del mecánico..."
              className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2 text-sm text-on-surface"
            />
          </div>

          {/* Adjuntar facturas o fotos */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-on-surface-variant">
                Facturas o fotos de piezas ({attachments.length})
              </span>
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high">
                <Upload className="w-3.5 h-3.5" />
                <span>Adjuntar foto / PDF</span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  multiple
                  onChange={handleFileAdd}
                  className="hidden"
                />
              </label>
            </div>
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container-low border border-outline-variant text-xs"
                  >
                    <Paperclip className="w-3.5 h-3.5 text-secondary" />
                    <a
                      href={att.url}
                      target="_blank"
                      rel="noreferrer"
                      className="underline max-w-[150px] truncate"
                    >
                      {att.name}
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) =>
                          prev.filter((a) => a.id !== att.id)
                        )
                      }
                      aria-label="Quitar adjunto"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-error" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && (
            <p className="text-xs font-semibold text-error bg-error-container px-4 py-2 rounded-full">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full bg-surface-container text-on-surface text-sm font-semibold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold"
            >
              Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
