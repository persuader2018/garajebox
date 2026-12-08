"use client";

import React from "react";
import {
  Clock,
  Edit3,
  Hammer,
  Paperclip,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { formatEur, formatNumberEs, formatShortDate } from "@/lib/calculations";
import type { MaintenanceTask } from "@/types/garage";

interface HistoryDetailDrawerProps {
  task: MaintenanceTask | null;
  vehicleLabel: string;
  onClose: () => void;
  onEdit: (task: MaintenanceTask) => void;
  onDelete: (id: string) => void;
}

export function HistoryDetailDrawer({
  task,
  vehicleLabel,
  onClose,
  onEdit,
  onDelete,
}: HistoryDetailDrawerProps) {
  if (!task) return null;

  const isDiy = task.executor === "diy";

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]">
      <div className="w-full max-w-md bg-surface-container-lowest h-full overflow-y-auto p-6 border-l border-outline-variant flex flex-col justify-between gap-5 animate-drawer-in">
        <div className="flex flex-col gap-5">
          <div className="flex items-start justify-between gap-3 border-b border-outline-variant pb-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                  isDiy
                    ? "bg-secondary text-on-secondary"
                    : "bg-primary text-on-primary"
                }`}
              >
                {isDiy ? (
                  <Hammer className="w-5 h-5" />
                ) : (
                  <Wrench className="w-5 h-5" />
                )}
              </div>
              <div>
                <span className="text-xs font-semibold text-on-surface-variant">
                  {vehicleLabel}
                </span>
                <h2 className="font-headline text-xl font-bold text-on-surface leading-snug">
                  {task.title}
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center shrink-0"
              aria-label="Cerrar detalle"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Cifras clave */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-surface-container-low p-3.5">
              <p className="text-[11px] font-semibold text-on-surface-variant">
                Fecha realizada
              </p>
              <p className="font-mono text-sm font-bold text-on-surface mt-0.5">
                {formatShortDate(task.completedDate)}
              </p>
            </div>
            <div className="rounded-2xl bg-surface-container-low p-3.5">
              <p className="text-[11px] font-semibold text-on-surface-variant">
                Kilometraje
              </p>
              <p className="font-mono text-sm font-bold text-on-surface mt-0.5 tabular-nums">
                {task.completedKm
                  ? `${formatNumberEs(task.completedKm)} km`
                  : "No indicado"}
              </p>
            </div>
            <div className="rounded-2xl bg-surface-container-low p-3.5">
              <p className="text-[11px] font-semibold text-on-surface-variant">
                Coste total
              </p>
              <p className="font-mono text-lg font-bold text-primary mt-0.5 tabular-nums">
                {formatEur(task.cost || 0)}
              </p>
            </div>
            <div className="rounded-2xl bg-surface-container-low p-3.5">
              <p className="text-[11px] font-semibold text-on-surface-variant">
                {isDiy ? "Tiempo empleado" : "Taller"}
              </p>
              <p className="text-sm font-bold text-on-surface mt-0.5 flex items-center gap-1">
                {isDiy ? (
                  <>
                    <Clock className="w-3.5 h-3.5 text-secondary" />
                    <span className="font-mono">
                      {task.timeSpentMinutes ? `${task.timeSpentMinutes} min` : "DIY"}
                    </span>
                  </>
                ) : (
                  <span>{task.workshopName || "Taller"}</span>
                )}
              </p>
            </div>
          </div>

          {task.partsUsed && (
            <div className="rounded-2xl bg-surface-container-low p-4">
              <p className="text-xs font-bold text-on-surface mb-1">
                Piezas y consumibles utilizados
              </p>
              <p className="text-sm text-on-surface-variant">{task.partsUsed}</p>
            </div>
          )}

          {task.notes && (
            <div className="rounded-2xl border border-outline-variant p-4">
              <p className="text-xs font-bold text-on-surface mb-1">
                Notas del mantenimiento
              </p>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                {task.notes}
              </p>
            </div>
          )}

          {task.attachments.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-bold text-on-surface">
                Facturas y fotos adjuntas ({task.attachments.length})
              </p>
              <div className="grid grid-cols-1 gap-2.5">
                {task.attachments.map((att) => (
                  <a
                    key={att.id}
                    href={att.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-2xl overflow-hidden border border-outline-variant bg-surface-container-low p-2.5 flex items-center gap-3 hover:bg-surface-container transition-colors"
                  >
                    {att.mimeType.startsWith("image/") ? (
                      <img
                        src={att.url}
                        alt={att.name}
                        className="w-14 h-14 rounded-xl object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-surface-container flex items-center justify-center shrink-0">
                        <Paperclip className="w-5 h-5 text-secondary" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-on-surface truncate">
                        {att.name}
                      </p>
                      <p className="text-[11px] text-secondary font-semibold">
                        Abrir adjunto →
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-4 border-t border-outline-variant">
          <button
            type="button"
            onClick={() => {
              onDelete(task.id);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-error-container text-on-error-container text-xs font-semibold"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Eliminar</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(task);
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Editar / Añadir factura</span>
          </button>
        </div>
      </div>
    </div>
  );
}
