import type {
  GarageState,
  Vehicle,
} from "@/types/garage";

export interface VehicleMetrics {
  kmDriven: number;
  maintenanceCost: number;
  insuranceCost: number;
  taxCost: number;
  itvCost: number;
  fuelCost: number;
  otherExpensesCost: number;
  breakdownCost: number;
  damageRepairCost: number;
  totalRunningCost: number;
  totalWithPurchaseCost: number;
  costPerKm: number;
  costPerKmWithPurchase: number;
  avgAnnualCost: number;
  yearlyTotals: Array<{ year: number; total: number }>;
  totalDamagesAndBreakdownsCost: number;
  avgConsumptionL100: number | null;
  totalLiters: number;
  breakdownByCategory: Array<{
    id: string;
    label: string;
    amount: number;
    color: string;
  }>;
}

export interface VehicleAlert {
  id: string;
  vehicleId: string;
  vehicleTitle: string;
  kind: "mantenimiento" | "seguro" | "impuesto" | "itv" | "averia";
  severity: "urgent" | "warning" | "info";
  title: string;
  detail: string;
  dueDate?: string;
  href: string;
}

export function formatNumberEs(value: number, decimals = 0): string {
  return new Intl.NumberFormat("es-ES", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatEur(value: number, decimals = 2): string {
  return `${formatNumberEs(value, decimals)} €`;
}

export function formatShortDate(iso?: string): string {
  if (!iso) return "Sin fecha";
  const parsed = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export function daysUntil(iso?: string): number | null {
  if (!iso) return null;
  const target = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function addMonthsIso(iso: string, months: number): string {
  const base = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(base.getTime())) return iso;
  base.setMonth(base.getMonth() + months);
  return base.toISOString().slice(0, 10);
}

/**
 * Calcula la próxima fecha orientativa de ITV según normativa española:
 * - Turismos / furgonetas ligeras: exentos hasta 4 años, cada 2 años hasta 10, anual >10 años.
 * - Motocicletas: exentas hasta 4 años, luego cada 2 años.
 */
export function calculateSuggestedNextItv(
  vehicle: Vehicle,
  lastItvDate?: string
): string {
  const regIso =
    vehicle.registrationDate ||
    vehicle.purchaseDate ||
    `${vehicle.year}-06-15`;
  const regDate = new Date(`${regIso.slice(0, 10)}T12:00:00`);
  const now = new Date();
  const ageYears =
    (now.getTime() - regDate.getTime()) / (1000 * 60 * 60 * 24 * 365.25);

  if (ageYears < 4 && !lastItvDate) {
    const firstItv = new Date(regDate);
    firstItv.setFullYear(firstItv.getFullYear() + 4);
    return firstItv.toISOString().slice(0, 10);
  }

  const refIso = lastItvDate || regIso;
  if (vehicle.type === "moto") {
    return addMonthsIso(refIso, 24);
  }
  if (ageYears >= 10) {
    return addMonthsIso(refIso, 12);
  }
  return addMonthsIso(refIso, 24);
}

export function calculateVehicleMetrics(
  vehicle: Vehicle,
  state: GarageState
): VehicleMetrics {
  const maintenances = state.maintenances.filter(
    (m) => m.vehicleId === vehicle.id && m.status === "realizada"
  );
  const insurances = state.insurances.filter((i) => i.vehicleId === vehicle.id);
  const taxes = state.taxes.filter((t) => t.vehicleId === vehicle.id && t.paid);
  const itvs = state.itvs.filter((itv) => itv.vehicleId === vehicle.id);
  const fuelLogs = state.fuelLogs
    .filter((f) => f.vehicleId === vehicle.id)
    .sort((a, b) => a.km - b.km);
  const expenses = state.expenses.filter((e) => e.vehicleId === vehicle.id);
  const breakdowns = state.breakdowns.filter(
    (b) => b.vehicleId === vehicle.id && b.status === "reparada"
  );
  const damages = state.damages.filter(
    (d) => d.vehicleId === vehicle.id && d.repaired
  );

  const maintenanceCost = maintenances.reduce((acc, m) => acc + (m.cost || 0), 0);
  const insuranceCost = insurances.reduce((acc, i) => acc + (i.annualCost || 0), 0);
  const taxCost = taxes.reduce((acc, t) => acc + (t.amount || 0), 0);
  const itvCost = itvs.reduce((acc, itv) => acc + (itv.cost || 0), 0);
  const fuelCost = fuelLogs.reduce((acc, f) => acc + (f.totalCost || 0), 0);
  const expensesAveriasCost = expenses
    .filter((e) => e.category === "averias")
    .reduce((acc, e) => acc + (e.amount || 0), 0);
  const expensesDanosCost = expenses
    .filter((e) => e.category === "danos")
    .reduce((acc, e) => acc + (e.amount || 0), 0);
  const otherExpensesOnlyCost = expenses
    .filter((e) => e.category !== "averias" && e.category !== "danos")
    .reduce((acc, e) => acc + (e.amount || 0), 0);

  const otherExpensesCost = expenses.reduce((acc, e) => acc + (e.amount || 0), 0);
  const breakdownCost =
    breakdowns.reduce((acc, b) => acc + (b.repairCost || 0), 0) +
    expensesAveriasCost;
  const damageRepairCost =
    damages.reduce((acc, d) => acc + (d.repairCost || 0), 0) +
    expensesDanosCost;
  const totalDamagesAndBreakdownsCost = breakdownCost + damageRepairCost;

  const totalRunningCost =
    maintenanceCost +
    insuranceCost +
    taxCost +
    itvCost +
    fuelCost +
    otherExpensesOnlyCost +
    breakdownCost +
    damageRepairCost;

  const totalWithPurchaseCost = totalRunningCost + (vehicle.purchasePrice || 0);

  // Desglose por año y coste medio anual
  const yearMap = new Map<number, number>();
  const addYearAmount = (iso: string | undefined, amount: number | undefined, fallbackYear?: number) => {
    const val = amount || 0;
    if (val <= 0) return;
    let yr = fallbackYear;
    if (!yr && iso && /^\d{4}/.test(iso)) {
      yr = Number(iso.slice(0, 4));
    }
    if (!yr || Number.isNaN(yr)) {
      yr = new Date().getFullYear();
    }
    yearMap.set(yr, (yearMap.get(yr) || 0) + val);
  };

  for (const m of maintenances) addYearAmount(m.completedDate, m.cost);
  for (const i of insurances) addYearAmount(i.startDate, i.annualCost);
  for (const t of taxes) addYearAmount(t.paidDate || t.dueDate, t.amount, t.year);
  for (const itv of itvs) addYearAmount(itv.inspectionDate, itv.cost);
  for (const f of fuelLogs) addYearAmount(f.date, f.totalCost);
  for (const e of expenses) addYearAmount(e.date, e.amount);
  for (const b of breakdowns) addYearAmount(b.repairDate || b.date, b.repairCost);
  for (const d of damages) addYearAmount(d.date, d.repairCost);

  const yearlyTotals = Array.from(yearMap.entries())
    .map(([year, total]) => ({ year, total }))
    .sort((a, b) => b.year - a.year);

  const purchaseYear = vehicle.purchaseDate
    ? Number(vehicle.purchaseDate.slice(0, 4))
    : new Date().getFullYear();
  const elapsedYears = Math.max(1, new Date().getFullYear() - purchaseYear + 1);
  const yearsDenominator = Math.max(1, Math.max(yearlyTotals.length, elapsedYears > 1 ? yearlyTotals.length || 1 : 1));
  const avgAnnualCost = totalRunningCost / yearsDenominator;

  const kmDriven = Math.max(1, vehicle.currentKm - vehicle.initialKm);
  const effectiveKmForAverage =
    vehicle.currentKm - vehicle.initialKm > 150
      ? vehicle.currentKm - vehicle.initialKm
      : Math.max(1, vehicle.currentKm);

  const costPerKm = totalRunningCost / effectiveKmForAverage;
  const costPerKmWithPurchase = totalWithPurchaseCost / effectiveKmForAverage;

  // Consumo real (L/100 km) entre repostajes ordenados por km
  const totalLiters = fuelLogs.reduce((acc, f) => acc + (f.liters || 0), 0);
  let avgConsumptionL100: number | null = null;
  if (fuelLogs.length >= 2) {
    const firstKm = fuelLogs[0].km;
    const lastKm = fuelLogs[fuelLogs.length - 1].km;
    const deltaKm = lastKm - firstKm;
    const litersSinceFirst = fuelLogs
      .slice(1)
      .reduce((acc, f) => acc + (f.liters || 0), 0);
    if (deltaKm >= 50 && litersSinceFirst > 0) {
      avgConsumptionL100 = (litersSinceFirst / deltaKm) * 100;
    }
  }

  const breakdownByCategory = [
    {
      id: "fuel",
      label: "Combustible",
      amount: fuelCost,
      color: "#006398",
    },
    {
      id: "maintenance",
      label: "Mantenimiento",
      amount: maintenanceCost,
      color: "#95002A",
    },
    {
      id: "insurance",
      label: "Seguros",
      amount: insuranceCost,
      color: "#00524B",
    },
    {
      id: "repairs",
      label: "Averías y daños",
      amount: breakdownCost + damageRepairCost,
      color: "#B45309",
    },
    {
      id: "taxes",
      label: "Impuestos e ITV",
      amount: taxCost + itvCost,
      color: "#5B4041",
    },
    {
      id: "other",
      label: "Ruedas, multas y otros",
      amount: otherExpensesOnlyCost,
      color: "#64748B",
    },
  ].filter((item) => item.amount > 0);

  return {
    kmDriven,
    maintenanceCost,
    insuranceCost,
    taxCost,
    itvCost,
    fuelCost,
    otherExpensesCost,
    breakdownCost,
    damageRepairCost,
    totalRunningCost,
    totalWithPurchaseCost,
    costPerKm,
    costPerKmWithPurchase,
    avgAnnualCost,
    yearlyTotals,
    totalDamagesAndBreakdownsCost,
    avgConsumptionL100,
    totalLiters,
    breakdownByCategory,
  };
}

export function buildVehicleAlerts(
  vehicle: Vehicle,
  state: GarageState
): VehicleAlert[] {
  const alerts: VehicleAlert[] = [];
  const vehicleTitle = `${vehicle.brand} ${vehicle.model}`;
  const prefs = {
    maintenance: state.notificationSettings?.maintenance ?? true,
    insurance: state.notificationSettings?.insurance ?? true,
    itv: state.notificationSettings?.itv ?? true,
    taxes: state.notificationSettings?.taxes ?? true,
    breakdowns: state.notificationSettings?.breakdowns ?? true,
    advanceDays: state.notificationSettings?.advanceDays ?? 30,
    advanceKm: state.notificationSettings?.advanceKm ?? 2000,
  };

  // 1. Mantenimientos pendientes
  const pendingMaint = prefs.maintenance
    ? state.maintenances.filter(
        (m) => m.vehicleId === vehicle.id && m.status === "pendiente"
      )
    : [];
  for (const task of pendingMaint) {
    const kmLeft =
      typeof task.nextDueKm === "number" ? task.nextDueKm - vehicle.currentKm : null;
    const daysLeft = daysUntil(task.nextDueDate);

    if (
      (kmLeft !== null && kmLeft <= 0) ||
      (daysLeft !== null && daysLeft <= 0)
    ) {
      alerts.push({
        id: `maint-${task.id}`,
        vehicleId: vehicle.id,
        vehicleTitle,
        kind: "mantenimiento",
        severity: "urgent",
        title: `${task.title} vencido`,
        detail:
          kmLeft !== null && kmLeft <= 0
            ? `Superado por ${formatNumberEs(Math.abs(kmLeft))} km`
            : `Venció el ${formatShortDate(task.nextDueDate)}`,
        dueDate: task.nextDueDate,
        href: "/mantenimiento",
      });
    } else if (
      (kmLeft !== null && kmLeft <= prefs.advanceKm) ||
      (daysLeft !== null && daysLeft <= prefs.advanceDays)
    ) {
      alerts.push({
        id: `maint-${task.id}`,
        vehicleId: vehicle.id,
        vehicleTitle,
        kind: "mantenimiento",
        severity: "warning",
        title: `Toca ${task.title}`,
        detail:
          kmLeft !== null && kmLeft <= prefs.advanceKm
            ? `En ${formatNumberEs(kmLeft)} km`
            : `En ${daysLeft} días (${formatShortDate(task.nextDueDate)})`,
        dueDate: task.nextDueDate,
        href: "/mantenimiento",
      });
    }
  }

  // 2. Seguros
  const policies = prefs.insurance
    ? state.insurances.filter((i) => i.vehicleId === vehicle.id)
    : [];
  for (const pol of policies) {
    const d = daysUntil(pol.endDate);
    if (d !== null && d <= 0) {
      alerts.push({
        id: `ins-${pol.id}`,
        vehicleId: vehicle.id,
        vehicleTitle,
        kind: "seguro",
        severity: "urgent",
        title: `Seguro ${pol.company} caducado`,
        detail: `Venció el ${formatShortDate(pol.endDate)}`,
        dueDate: pol.endDate,
        href: "/gastos?tab=seguros",
      });
    } else if (d !== null && d <= (pol.alertDaysBefore || prefs.advanceDays)) {
      alerts.push({
        id: `ins-${pol.id}`,
        vehicleId: vehicle.id,
        vehicleTitle,
        kind: "seguro",
        severity: "warning",
        title: `Renovación de seguro en ${d} días`,
        detail: `${pol.company} · Compara precios antes del ${formatShortDate(pol.endDate)}`,
        dueDate: pol.endDate,
        href: "/gastos?tab=seguros",
      });
    }
  }

  // 3. Impuestos (IVTM pendientes)
  const pendingTaxes = prefs.taxes
    ? state.taxes.filter((t) => t.vehicleId === vehicle.id && !t.paid)
    : [];
  for (const tax of pendingTaxes) {
    const d = daysUntil(tax.dueDate);
    if (d !== null && d <= prefs.advanceDays) {
      alerts.push({
        id: `tax-${tax.id}`,
        vehicleId: vehicle.id,
        vehicleTitle,
        kind: "impuesto",
        severity: d <= 0 ? "urgent" : "warning",
        title: `${tax.name} (${formatEur(tax.amount)})`,
        detail:
          d <= 0
            ? `Vencido el ${formatShortDate(tax.dueDate)}`
            : `Vence en ${d} días (${formatShortDate(tax.dueDate)})`,
        dueDate: tax.dueDate,
        href: "/gastos?tab=impuestos",
      });
    }
  }

  // 4. ITV
  if (prefs.itv) {
    const vehicleItvs = state.itvs
      .filter((i) => i.vehicleId === vehicle.id)
      .sort((a, b) => b.inspectionDate.localeCompare(a.inspectionDate));
    const nextItvDate =
      vehicleItvs[0]?.nextDueDate || calculateSuggestedNextItv(vehicle);
    const itvDays = daysUntil(nextItvDate);
    if (itvDays !== null && itvDays <= prefs.advanceDays) {
      alerts.push({
        id: `itv-${vehicle.id}`,
        vehicleId: vehicle.id,
        vehicleTitle,
        kind: "itv",
        severity: itvDays <= 0 ? "urgent" : "warning",
        title: itvDays <= 0 ? "ITV caducada" : `ITV en ${itvDays} días`,
        detail: `Fecha límite: ${formatShortDate(nextItvDate)}`,
        dueDate: nextItvDate,
        href: "/gastos?tab=impuestos",
      });
    }
  }

  // 5. Averías abiertas
  const openBreakdowns = prefs.breakdowns
    ? state.breakdowns.filter(
        (b) => b.vehicleId === vehicle.id && b.status === "abierta"
      )
    : [];
  for (const br of openBreakdowns) {
    alerts.push({
      id: `br-${br.id}`,
      vehicleId: vehicle.id,
      vehicleTitle,
      kind: "averia",
      severity: "warning",
      title: `Avería pendiente: ${br.title}`,
      detail: `Registrada el ${formatShortDate(br.date)}`,
      href: "/averias",
    });
  }

  return alerts.sort((a, b) => {
    const rank = { urgent: 0, warning: 1, info: 2 };
    return rank[a.severity] - rank[b.severity];
  });
}

export function buildAllGarageAlerts(state: GarageState): VehicleAlert[] {
  return state.vehicles
    .flatMap((v) => buildVehicleAlerts(v, state))
    .sort((a, b) => {
      const rank = { urgent: 0, warning: 1, info: 2 };
      return rank[a.severity] - rank[b.severity];
    });
}
