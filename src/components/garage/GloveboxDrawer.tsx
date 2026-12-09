"use client";

import React, { useState } from "react";
import {
  FileText,
  FolderLock,
  Paperclip,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { readFileAsAttached } from "@/lib/files";
import type { AttachedFile, GloveboxDoc, Vehicle } from "@/types/garage";

interface GloveboxDrawerProps {
  open: boolean;
  vehicle: Vehicle;
  onSaveVehicle: (vehicle: Vehicle) => void;
  onClose: () => void;
}

const DOC_CATEGORY_LABELS: Record<GloveboxDoc["category"], string> = {
  ficha_tecnica: "Ficha técnica",
  permiso_circulacion: "Permiso de circulación",
  distintivo: "Distintivo DGT",
  manual: "Manual / Libro",
  otro: "Otro documento",
};

export function GloveboxDrawer({
  open,
  vehicle,
  onSaveVehicle,
  onClose,
}: GloveboxDrawerProps) {
  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] =
    useState<GloveboxDoc["category"]>("ficha_tecnica");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<AttachedFile | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const docs = vehicle.gloveboxDocs || [];

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    setError(null);
    try {
      const attached = await readFileAsAttached(picked);
      setFile(attached);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo adjuntar el documento."
      );
    }
  };

  const handleAddDoc = (e: React.FormEvent) => {
    e.preventDefault();
    const docTitle = title.trim() || DOC_CATEGORY_LABELS[category];
    const nextDoc: GloveboxDoc = {
      id: `doc-${Date.now()}`,
      category,
      title: docTitle,
      notes: notes.trim() || undefined,
      file,
      createdAt: new Date().toISOString(),
    };
    onSaveVehicle({
      ...vehicle,
      gloveboxDocs: [nextDoc, ...docs],
      updatedAt: new Date().toISOString(),
    });
    setTitle("");
    setNotes("");
    setFile(undefined);
    setShowForm(false);
  };

  const handleDeleteDoc = (docId: string) => {
    onSaveVehicle({
      ...vehicle,
      gloveboxDocs: docs.filter((d) => d.id !== docId),
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div
      onClick={onClose}
      className="no-print fixed inset-0 z-50 flex items-end sm:items-stretch justify-end bg-black/50 backdrop-blur-[3px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-surface-container-lowest rounded-t-[28px] sm:rounded-none sm:h-full max-h-[88vh] sm:max-h-none overflow-y-auto p-6 safe-bottom-dock border-t sm:border-t-0 sm:border-l border-outline-variant flex flex-col gap-5 animate-surface-enter sm:animate-drawer-in"
      >
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-outline-variant">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-secondary/10 text-secondary flex items-center justify-center shrink-0">
              <FolderLock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-on-surface truncate">
                Guantera digital
              </h2>
              <p className="text-xs text-on-surface-variant truncate">
                {vehicle.brand} {vehicle.model} · {vehicle.plate}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center shrink-0"
            aria-label="Cerrar guantera"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-on-surface-variant">
            {docs.length}{" "}
            {docs.length === 1 ? "documento guardado" : "documentos guardados"}
          </p>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showForm ? "Cerrar" : "Añadir documento"}</span>
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleAddDoc}
            className="rounded-2xl bg-surface-container-low border border-outline-variant p-4 flex flex-col gap-3"
          >
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Tipo de documento
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as GloveboxDoc["category"])
                }
                className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xs"
              >
                <option value="ficha_tecnica">Ficha técnica (tarjeta ITV)</option>
                <option value="permiso_circulacion">
                  Permiso de circulación
                </option>
                <option value="distintivo">Distintivo ambiental DGT</option>
                <option value="manual">Manual / Libro de mantenimiento</option>
                <option value="otro">Otro documento</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Título (opcional)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={DOC_CATEGORY_LABELS[category]}
                className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Notas
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej. Bastidor o fecha de renovación"
                className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xs"
              />
            </div>

            <label className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-full bg-surface-container px-4 py-2 text-xs font-semibold text-on-surface">
              <Upload className="w-3.5 h-3.5" />
              <span>{file ? file.name : "Adjuntar foto o PDF"}</span>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {error && (
              <p className="text-xs font-semibold text-error">{error}</p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold"
            >
              Guardar en guantera
            </button>
          </form>
        )}

        {docs.length === 0 ? (
          <div className="rounded-2xl bg-surface-container-low p-6 text-center flex flex-col items-center gap-2">
            <FileText className="w-7 h-7 text-on-surface-variant" />
            <p className="text-xs text-on-surface-variant">
              Guarda aquí la ficha técnica, el permiso de circulación o tu
              distintivo ambiental para tenerlos siempre a mano.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {docs.map((doc) => (
              <div
                key={doc.id}
                className="rounded-2xl border border-outline-variant bg-surface-container-low p-3.5 flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-secondary">
                      {DOC_CATEGORY_LABELS[doc.category]}
                    </span>
                    <p className="text-sm font-bold text-on-surface">
                      {doc.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteDoc(doc.id)}
                    className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-error shrink-0"
                    aria-label="Eliminar documento"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {doc.notes && (
                  <p className="text-xs text-on-surface-variant">{doc.notes}</p>
                )}

                {doc.file && (
                  <a
                    href={doc.file.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-secondary w-fit"
                  >
                    <Paperclip className="w-3.5 h-3.5" />
                    <span className="truncate max-w-[200px]">
                      {doc.file.name}
                    </span>
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
