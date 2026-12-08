"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Car, CheckCircle2, ShieldCheck } from "lucide-react";
import { formatEur, formatNumberEs, formatShortDate } from "@/lib/calculations";
import type { SharedPassportData } from "@/types/garage";

function decodeFallbackParam(encoded: string): SharedPassportData | null {
  try {
    const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const jsonStr = decodeURIComponent(
      Array.prototype.map
        .call(atob(base64), (c: string) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join("")
    );
    return JSON.parse(jsonStr) as SharedPassportData;
  } catch {
    return null;
  }
}

export default function PublicPassportPage() {
  const params = useParams<{ token: string }>();
  const searchParams = useSearchParams();
  const fallbackParam = searchParams.get("d");
  const fallbackData = useMemo(
    () => (fallbackParam ? decodeFallbackParam(fallbackParam) : null),
    [fallbackParam]
  );
  const [remoteData, setRemoteData] = useState<SharedPassportData | null>(null);
  const [loading, setLoading] = useState(!fallbackData);

  const data = fallbackData ?? remoteData;

  useEffect(() => {
    if (fallbackData) return;

    fetch(`/api/passport/share?token=${encodeURIComponent(params.token)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.payload) setRemoteData(json.payload as SharedPassportData);
      })
      .finally(() => setLoading(false));
  }, [params.token, fallbackData]);

  return (
    <div className="min-h-screen px-4 py-8 max-w-4xl mx-auto flex flex-col gap-6">
      <header className="flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center">
            <Car className="w-4 h-4" />
          </div>
          <span className="font-headline text-lg font-extrabold">GarajeBox</span>
        </Link>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success/15 text-success text-xs font-bold">
          <ShieldCheck className="w-4 h-4" />
          <span>Pasaporte verificable</span>
        </span>
      </header>

      {loading ? (
        <div className="h-64 rounded-[24px] bg-surface-container animate-pulse" />
      ) : !data ? (
        <div className="card-organic p-8 text-center">
          <h1 className="font-headline text-2xl font-bold">
            Pasaporte no encontrado
          </h1>
          <p className="text-sm text-on-surface-variant mt-2">
            Comprueba el enlace o pide al propietario que vuelva a generarlo.
          </p>
        </div>
      ) : (
        <article className="card-organic p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 border-b border-outline-variant pb-5">
            <img
              src={data.vehicleSummary.photoUrl || "/images/car-hero.jpg"}
              alt={data.vehicleSummary.title}
              className="w-28 h-24 rounded-2xl object-cover border border-outline-variant"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-success text-on-success text-xs font-bold">
                  Índice de cuidado: {data.aiReport.trustScore}/100
                </span>
                <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-surface-container">
                  {data.vehicleSummary.plate}
                </span>
              </div>
              <h1 className="font-headline text-2xl sm:text-3xl font-bold mt-2">
                {data.vehicleSummary.title}
              </h1>
              <p className="font-mono text-xs text-on-surface-variant mt-1">
                {formatNumberEs(data.vehicleSummary.currentKm)} km · Año{" "}
                {data.vehicleSummary.year} · {data.vehicleSummary.fuelType} · DGT{" "}
                {data.vehicleSummary.dgtLabel || "N/D"}
                {data.vehicleSummary.ownerLabel
                  ? ` · Titular: ${data.vehicleSummary.ownerLabel}`
                  : ""}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-surface-container-low p-5">
            <h2 className="font-headline text-lg font-bold">
              {data.aiReport.headline}
            </h2>
            <p className="text-sm text-on-surface-variant mt-1.5 leading-relaxed">
              {data.aiReport.executiveSummary}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-2xl border border-outline-variant p-4">
              <p className="font-bold text-success mb-2">Puntos verificados</p>
              <ul className="space-y-1.5">
                {data.aiReport.highlights.map((h, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-outline-variant p-4">
              <p className="font-bold text-secondary mb-2">
                Qué comprobar en persona
              </p>
              <ul className="list-disc pl-4 space-y-1">
                {data.aiReport.buyerChecklist.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          </div>

          {data.maintenances && data.maintenances.length > 0 && (
            <div className="rounded-2xl border border-outline-variant p-4">
              <h3 className="font-semibold text-sm mb-2">
                Historial de mantenimiento ({data.maintenances.length})
              </h3>
              <div className="space-y-1.5 text-xs">
                {data.maintenances.map((m, i) => (
                  <div
                    key={i}
                    className="flex justify-between py-1 border-b border-outline-variant/50 last:border-none"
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

          {data.metrics && (
            <div className="rounded-2xl bg-surface-container-low p-4 flex flex-wrap gap-6 text-xs font-mono">
              <span>
                Coste uso: <strong>{formatEur(data.metrics.costPerKm)}/km</strong>
              </span>
              {data.metrics.avgConsumptionL100 !== null && (
                <span>
                  Consumo medio:{" "}
                  <strong>
                    {formatNumberEs(data.metrics.avgConsumptionL100, 1)} L/100 km
                  </strong>
                </span>
              )}
            </div>
          )}

          <p className="text-[11px] text-on-surface-variant text-center pt-2">
            Informe generado el {formatShortDate(data.createdAt)} con GarajeBox
          </p>
        </article>
      )}
    </div>
  );
}
