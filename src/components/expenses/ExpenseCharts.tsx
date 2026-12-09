"use client";

import React from "react";
import { formatEur, formatNumberEs, type VehicleMetrics } from "@/lib/calculations";
import type { FuelLog } from "@/types/garage";

interface ExpenseChartsProps {
  metrics: VehicleMetrics;
  fuelLogs: FuelLog[];
}

export function ExpenseCharts({ metrics, fuelLogs }: ExpenseChartsProps) {
  const total = metrics.totalRunningCost || 1;
  const sortedFuel = [...fuelLogs].sort((a, b) => a.km - b.km);

  // Calcular consumo tramo a tramo entre repostajes
  const consumptionPoints: Array<{ label: string; l100: number }> = [];
  for (let i = 1; i < sortedFuel.length; i++) {
    const prev = sortedFuel[i - 1];
    const curr = sortedFuel[i];
    const deltaKm = curr.km - prev.km;
    if (deltaKm >= 30 && curr.liters > 0) {
      consumptionPoints.push({
        label: curr.date.slice(5),
        l100: Number(((curr.liters / deltaKm) * 100).toFixed(2)),
      });
    }
  }

  const maxL100 = Math.max(10, ...consumptionPoints.map((p) => p.l100));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Desglose visual de gasto por categoría */}
      <article className="card-organic p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-headline text-lg font-bold text-on-surface">
              Reparto del coste por km
            </h3>
            <p className="text-xs text-on-surface-variant">
              Total acumulado en uso: {formatEur(metrics.totalRunningCost)}
            </p>
          </div>
          <span className="font-mono text-xl font-bold text-primary tabular-nums">
            {formatNumberEs(metrics.costPerKm, 2)} €/km
          </span>
        </div>

        {/* Barra apilada horizontal */}
        <div className="h-4 w-full rounded-full overflow-hidden bg-surface-container flex">
          {metrics.breakdownByCategory.map((cat) => (
            <div
              key={cat.id}
              style={{
                width: `${Math.max(4, (cat.amount / total) * 100)}%`,
                backgroundColor: cat.color,
              }}
              title={`${cat.label}: ${formatEur(cat.amount)}`}
            />
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {metrics.breakdownByCategory.map((cat) => {
            const pct = Math.round((cat.amount / total) * 100);
            return (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-2 rounded-2xl bg-surface-container-low px-3 py-2"
              >
                <span className="flex items-center gap-2 text-xs font-medium text-on-surface truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="truncate">{cat.label}</span>
                </span>
                <span className="font-mono text-xs font-semibold text-on-surface tabular-nums shrink-0">
                  {formatEur(cat.amount, 0)} ({pct}%)
                </span>
              </div>
            );
          })}
        </div>
      </article>

      {/* Consumo real L/100 km */}
      <article className="card-organic p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-headline text-lg font-bold text-on-surface">
              Consumo real de combustible
            </h3>
            <p className="text-xs text-on-surface-variant">
              Calculado entre repostajes consecutivos
            </p>
          </div>
          <span className="font-mono text-xl font-bold text-secondary tabular-nums">
            {metrics.avgConsumptionL100 !== null
              ? `${formatNumberEs(metrics.avgConsumptionL100, 1)} L/100`
              : "— L/100"}
          </span>
        </div>

        {consumptionPoints.length === 0 ? (
          <div className="flex-1 rounded-2xl bg-surface-container-low p-5 flex items-center justify-center text-center text-xs text-on-surface-variant">
            Añade al menos 2 repostajes con kilometraje para dibujar la curva de consumo real.
          </div>
        ) : (
          <div className="flex items-end gap-3 h-36 pt-4 px-2 rounded-2xl bg-surface-container-low">
            {consumptionPoints.map((pt, idx) => {
              const heightPct = Math.max(
                18,
                Math.round((pt.l100 / maxL100) * 100)
              );
              return (
                <div
                  key={`${pt.label}-${idx}`}
                  className="flex-1 flex flex-col items-center justify-end gap-1.5 h-full pb-2"
                >
                  <span className="font-mono text-[11px] font-semibold text-secondary tabular-nums">
                    {formatNumberEs(pt.l100, 1)}
                  </span>
                  <div
                    className="w-full max-w-[38px] rounded-t-xl bg-secondary/85 transition-all duration-300"
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="font-mono text-[10px] text-on-surface-variant">
                    {pt.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </article>

      {/* Coste total por año (incluyendo todos los gastos) */}
      <article className="lg:col-span-2 card-organic p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-headline text-lg font-bold text-on-surface">
              Coste por año (todos los gastos incluidos)
            </h3>
            <p className="text-xs text-on-surface-variant">
              Suma anual de combustible, mantenimiento, seguro, impuestos, ITV, averías, daños y otros.
            </p>
          </div>
          <div className="text-right">
            <span className="block text-[11px] text-on-surface-variant">
              Media anual
            </span>
            <span className="font-mono text-xl font-bold text-primary tabular-nums">
              {formatEur(metrics.avgAnnualCost, 0)} / año
            </span>
          </div>
        </div>

        {metrics.yearlyTotals.length === 0 ? (
          <p className="text-xs text-on-surface-variant">
            Todavía no hay gastos registrados para calcular el desglose por año.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {metrics.yearlyTotals.map((row) => {
              const maxYr = Math.max(
                1,
                ...metrics.yearlyTotals.map((y) => y.total)
              );
              const pct = Math.round((row.total / maxYr) * 100);
              return (
                <div
                  key={row.year}
                  className="rounded-2xl bg-surface-container-low border border-outline-variant p-3.5 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-on-surface">
                      Año {row.year}
                    </span>
                    <span className="font-mono text-sm font-bold text-primary tabular-nums">
                      {formatEur(row.total)}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-surface-container overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.max(8, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </article>
    </div>
  );
}
