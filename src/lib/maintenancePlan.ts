import { addMonthsIso } from "@/lib/calculations";
import type { MaintenanceTask, Vehicle } from "@/types/garage";

export interface ProposedMaintenanceItem {
  id: string;
  enabled: boolean;
  title: string;
  category: MaintenanceTask["category"];
  intervalKm?: number;
  intervalMonths?: number;
  assumedLastKm?: number;
  assumedLastDate?: string;
  nextDueKm?: number;
  nextDueDate?: string;
  notes?: string;
}

interface RawPlanSeed {
  title: string;
  category: MaintenanceTask["category"];
  intervalKm?: number;
  intervalMonths?: number;
  notes?: string;
}

export function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function computeSmartCycle(params: {
  currentKm: number;
  intervalKm?: number;
  intervalMonths?: number;
  referenceDateIso?: string;
  explicitLastKm?: number;
  explicitLastDate?: string;
}): {
  assumedLastKm?: number;
  assumedLastDate?: string;
  nextDueKm?: number;
  nextDueDate?: string;
} {
  const {
    currentKm,
    intervalKm,
    intervalMonths,
    referenceDateIso,
    explicitLastKm,
    explicitLastDate,
  } = params;

  let assumedLastKm: number | undefined;
  let nextDueKm: number | undefined;

  if (typeof intervalKm === "number" && intervalKm > 0) {
    if (typeof explicitLastKm === "number" && !Number.isNaN(explicitLastKm)) {
      assumedLastKm = Math.max(0, Math.round(explicitLastKm));
    } else {
      assumedLastKm =
        currentKm > 0 ? Math.floor(currentKm / intervalKm) * intervalKm : 0;
    }
    nextDueKm = assumedLastKm + intervalKm;
  }

  let assumedLastDate: string | undefined;
  let nextDueDate: string | undefined;
  const today = getTodayIso();

  if (typeof intervalMonths === "number" && intervalMonths > 0) {
    if (explicitLastDate && /^\d{4}-\d{2}-\d{2}/.test(explicitLastDate)) {
      assumedLastDate = explicitLastDate.slice(0, 10);
      nextDueDate = addMonthsIso(assumedLastDate, intervalMonths);
    } else if (referenceDateIso && /^\d{4}-\d{2}-\d{2}/.test(referenceDateIso)) {
      const start = referenceDateIso.slice(0, 10);
      if (start >= today) {
        assumedLastDate = today;
        nextDueDate = addMonthsIso(today, intervalMonths);
      } else {
        let cursor = start;
        let guard = 0;
        while (guard < 120) {
          const candidate = addMonthsIso(cursor, intervalMonths);
          if (candidate > today) {
            break;
          }
          cursor = candidate;
          guard += 1;
        }
        assumedLastDate = cursor;
        nextDueDate = addMonthsIso(cursor, intervalMonths);
      }
    } else {
      assumedLastDate = today;
      nextDueDate = addMonthsIso(today, intervalMonths);
    }
  }

  return {
    assumedLastKm,
    assumedLastDate,
    nextDueKm,
    nextDueDate,
  };
}

export function getVehicleReferenceDate(vehicle: Vehicle): string {
  if (vehicle.registrationDate) return vehicle.registrationDate;
  if (vehicle.purchaseDate) return vehicle.purchaseDate;
  if (vehicle.year && vehicle.year > 1970) return `${vehicle.year}-06-15`;
  return getTodayIso();
}

export function rawSeedToProposed(
  seed: RawPlanSeed,
  idx: number,
  vehicle: Vehicle,
  explicitLastKm?: number,
  explicitLastDate?: string
): ProposedMaintenanceItem {
  const cycle = computeSmartCycle({
    currentKm: vehicle.currentKm,
    intervalKm: seed.intervalKm,
    intervalMonths: seed.intervalMonths,
    referenceDateIso: getVehicleReferenceDate(vehicle),
    explicitLastKm,
    explicitLastDate,
  });

  return {
    id: `plan-${Date.now()}-${idx}`,
    enabled: true,
    title: seed.title,
    category: seed.category,
    intervalKm: seed.intervalKm,
    intervalMonths: seed.intervalMonths,
    notes: seed.notes,
    ...cycle,
  };
}

export function recalculateProposedItem(
  item: ProposedMaintenanceItem,
  vehicle: Vehicle,
  explicitLastKm?: number,
  explicitLastDate?: string
): ProposedMaintenanceItem {
  const cycle = computeSmartCycle({
    currentKm: vehicle.currentKm,
    intervalKm: item.intervalKm,
    intervalMonths: item.intervalMonths,
    referenceDateIso: getVehicleReferenceDate(vehicle),
    explicitLastKm,
    explicitLastDate,
  });

  return {
    ...item,
    ...cycle,
  };
}

export function buildStandardMaintenancePlan(
  vehicle: Vehicle
): ProposedMaintenanceItem[] {
  const isMoto = vehicle.type === "moto";
  const isEv = vehicle.fuelType === "electrico";
  const isDiesel = vehicle.fuelType === "diesel";
  const isHybrid = vehicle.fuelType === "hibrido";

  let seeds: RawPlanSeed[];

  if (isMoto) {
    seeds = [
      {
        title: "Cambio de aceite de motor y filtro",
        category: "aceite",
        intervalKm: 10000,
        intervalMonths: 12,
        notes: "Comprobar nivel y par de apriete del tapón.",
      },
      {
        title: "Engrase, limpieza y tensión de cadena",
        category: "otro",
        intervalKm: 1000,
        intervalMonths: 2,
        notes: "Revisar holgura según manual del basculante.",
      },
      {
        title: "Filtro de aire y revisión de bujías",
        category: "filtros",
        intervalKm: 15000,
        intervalMonths: 24,
        notes: "Sustituir o limpiar según uso urbano o carretera.",
      },
      {
        title: "Líquido de frenos DOT 4",
        category: "frenos",
        intervalKm: 20000,
        intervalMonths: 24,
        notes: "Purga delantera y trasera para mantener tacto firme.",
      },
      {
        title: "Revisión de pastillas y presión de neumáticos",
        category: "neumaticos",
        intervalKm: 6000,
        intervalMonths: 6,
        notes: "Vigilar desgaste uniforme y profundidad mínima.",
      },
      {
        title: "Reglaje de válvulas / distribución",
        category: "distribucion",
        intervalKm: 24000,
        intervalMonths: 48,
        notes: "Según tabla de fabricante para este motor.",
      },
    ];
  } else if (isEv) {
    seeds = [
      {
        title: "Filtro de habitáculo (polen y carbón activo)",
        category: "filtros",
        intervalKm: 30000,
        intervalMonths: 24,
        notes: "Mantiene limpio el flujo de climatización.",
      },
      {
        title: "Sustitución de líquido de frenos",
        category: "frenos",
        intervalKm: 45000,
        intervalMonths: 24,
        notes: "Clave en eléctricos al frenar menos por regeneración.",
      },
      {
        title: "Rotación y alineación de neumáticos",
        category: "neumaticos",
        intervalKm: 15000,
        intervalMonths: 12,
        notes: "El par eléctrico desgasta más rápido el eje tractor.",
      },
      {
        title: "Chequeo de batería de alta tensión y 12V",
        category: "bateria",
        intervalKm: 30000,
        intervalMonths: 12,
        notes: "Comprobar estado de salud (SoH) y refrigerante.",
      },
      {
        title: "Limpiaparabrisas y revisión general de chasis",
        category: "revision_general",
        intervalKm: 20000,
        intervalMonths: 12,
        notes: "Inspección de rótulas, escobillas y luces.",
      },
    ];
  } else {
    seeds = [
      {
        title: isDiesel
          ? "Cambio de aceite sintético y filtro de aceite"
          : "Cambio de aceite y filtro de aceite",
        category: "aceite",
        intervalKm: isDiesel ? 20000 : 15000,
        intervalMonths: 12,
        notes: isDiesel
          ? "Especificación baja en cenizas (Low SAPS) para filtro de partículas."
          : "Aceite homologado por el fabricante según viscosidad recomendada.",
      },
      {
        title: "Filtro de habitáculo y filtro de aire",
        category: "filtros",
        intervalKm: 30000,
        intervalMonths: 24,
        notes: "Mejora consumo y calidad de aire interior.",
      },
      {
        title: isDiesel
          ? "Sustitución de filtro de gasoil"
          : isHybrid
          ? "Limpieza de filtro de refrigeración batería híbrida"
          : "Sustitución de bujías de encendido",
        category: isDiesel ? "filtros" : isHybrid ? "bateria" : "revision_general",
        intervalKm: isDiesel ? 40000 : isHybrid ? 30000 : 60000,
        intervalMonths: isHybrid ? 24 : 48,
        notes: isDiesel
          ? "Evita impurezas y agua en el sistema de inyección."
          : isHybrid
          ? "Imprescindible para alargar la vida útil del sistema híbrido."
          : "Revisar electrodos o sustituir según motor.",
      },
      {
        title: "Cambio de líquido de frenos",
        category: "frenos",
        intervalKm: 40000,
        intervalMonths: 24,
        notes: "Evita pérdida de eficacia por humedad.",
      },
      {
        title: "Revisión de pastillas, discos y neumáticos",
        category: "neumaticos",
        intervalKm: 15000,
        intervalMonths: 12,
        notes: "Control de espesor de pastillas, dibujo y paralelo.",
      },
      {
        title: "Kit de distribución / correa auxiliar",
        category: "distribucion",
        intervalKm: 120000,
        intervalMonths: 72,
        notes: "Si lleva cadena, revisar tensión, patines y correa de accesorios.",
      },
      {
        title: "Revisión de batería 12V y líquido refrigerante",
        category: "bateria",
        intervalKm: 30000,
        intervalMonths: 24,
        notes: "Comprobar estado de carga y nivel de anticongelante.",
      },
    ];
  }

  return seeds.map((s, idx) => rawSeedToProposed(s, idx, vehicle));
}

export function proposedItemsToTasks(
  items: ProposedMaintenanceItem[],
  vehicleId: string,
  source: "ai" | "template"
): MaintenanceTask[] {
  return items
    .filter((i) => i.enabled && i.title.trim())
    .map((item, idx) => ({
      id: `m-plan-${Date.now()}-${idx}`,
      vehicleId,
      title: item.title.trim(),
      category: item.category,
      status: "pendiente" as const,
      intervalKm: item.intervalKm || undefined,
      intervalMonths: item.intervalMonths || undefined,
      lastDoneKm: item.assumedLastKm,
      lastDoneDate: item.assumedLastDate,
      nextDueKm: item.nextDueKm,
      nextDueDate: item.nextDueDate,
      notes: item.notes?.trim() || undefined,
      planSource: source,
      attachments: [],
    }));
}
