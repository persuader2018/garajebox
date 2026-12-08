"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Loader2, ScanLine, Sparkles } from "lucide-react";
import { readFileAsAttached } from "@/lib/files";
import { useGarage } from "@/lib/store";

export interface ScannedReceiptPayload {
  kind: "combustible" | "mantenimiento" | "impuesto" | "seguro" | "otro";
  title: string;
  date: string;
  amount: number;
  provider: string;
  liters?: number;
  km?: number;
  notes: string;
  fileDataUrl: string;
  fileName: string;
}

interface ReceiptScannerButtonProps {
  onScanned: (data: ScannedReceiptPayload) => void;
}

export function ReceiptScannerButton({ onScanned }: ReceiptScannerButtonProps) {
  const { state } = useGarage();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!state.pro.active) {
    return (
      <Link
        href="/cuenta#pro"
        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary/15 text-secondary text-xs font-semibold hover:bg-secondary/20 transition-colors"
      >
        <Sparkles className="w-3.5 h-3.5" />
        <span>Escáner de tickets con IA (PRO)</span>
      </Link>
    );
  }

  const handleScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setLoading(true);
    try {
      const attached = await readFileAsAttached(file);
      const res = await fetch("/api/ai/scan-receipt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proActive: state.pro.active,
          imageDataUrl: attached.url,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.receipt) {
        throw new Error(json.error || "No se pudo leer el ticket.");
      }
      onScanned({
        ...json.receipt,
        fileDataUrl: attached.url,
        fileName: attached.name,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error escaneando ticket.");
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="flex flex-col items-start gap-1">
      <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary text-on-secondary text-xs font-semibold hover:opacity-95 transition-opacity">
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <ScanLine className="w-3.5 h-3.5" />
        )}
        <span>
          {loading ? "Leyendo factura con IA..." : "Escanear ticket / factura IA"}
        </span>
        <input
          type="file"
          accept="image/*"
          onChange={handleScan}
          disabled={loading}
          className="hidden"
        />
      </label>
      {error && <p className="text-xs text-error font-semibold">{error}</p>}
    </div>
  );
}
