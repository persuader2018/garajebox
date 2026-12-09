"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  DEMO_GARAGE_STATE,
  EMPTY_GARAGE_STATE,
} from "@/data/seed";
import { addMonthsIso } from "@/lib/calculations";
import { pullGarageFromCloud, pushGarageToCloud } from "@/lib/cloudSync";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import type {
  BreakdownRecord,
  DamageRecord,
  ExpenseRecord,
  FuelLog,
  GarageState,
  InsurancePolicy,
  ItvRecord,
  MaintenanceTask,
  NotificationSettings,
  ProSubscriptionState,
  TaxRecord,
  Vehicle,
} from "@/types/garage";

const STORAGE_KEY = "garajebox_state_v2";

interface AuthUserSummary {
  id: string;
  email: string;
}

interface GarageContextValue {
  state: GarageState;
  hydrated: boolean;
  activeVehicle: Vehicle | null;
  authUser: AuthUserSummary | null;
  cloudStatus: "idle" | "syncing" | "synced" | "error";
  cloudMessage: string | null;
  setActiveVehicleId: (id: string) => void;
  setTheme: (theme: "light" | "dark") => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setNotificationSettings: (patch: Partial<NotificationSettings>) => void;
  setUserName: (name: string) => void;
  // Vehículos
  upsertVehicle: (vehicle: Vehicle) => void;
  deleteVehicle: (vehicleId: string) => void;
  updateVehicleKm: (vehicleId: string, km: number) => void;
  // Mantenimiento
  upsertMaintenance: (task: MaintenanceTask) => void;
  deleteMaintenance: (id: string) => void;
  applyMaintenancePlan: (
    vehicleId: string,
    tasks: MaintenanceTask[],
    mode: "replace_pending" | "append"
  ) => void;
  markAllMaintenanceUpToDate: (
    vehicleId: string,
    refDateIso: string,
    refKm: number,
    recordInHistory: boolean
  ) => void;
  // Seguros
  upsertInsurance: (policy: InsurancePolicy) => void;
  deleteInsurance: (id: string) => void;
  // Impuestos
  upsertTax: (tax: TaxRecord) => void;
  deleteTax: (id: string) => void;
  // ITV
  upsertItv: (itv: ItvRecord) => void;
  deleteItv: (id: string) => void;
  // Combustible
  upsertFuelLog: (log: FuelLog) => void;
  deleteFuelLog: (id: string) => void;
  // Gastos
  upsertExpense: (expense: ExpenseRecord) => void;
  deleteExpense: (id: string) => void;
  // Daños
  upsertDamage: (damage: DamageRecord) => void;
  deleteDamage: (id: string) => void;
  // Averías
  upsertBreakdown: (breakdown: BreakdownRecord) => void;
  deleteBreakdown: (id: string) => void;
  // PRO & Copias
  setProState: (pro: ProSubscriptionState) => void;
  exportBackupJson: () => string;
  importBackupJson: (raw: string) => { ok: boolean; error?: string };
  loadDemoData: () => void;
  clearAllToEmpty: () => void;
  resetDemoData: () => void;
  syncNowWithCloud: () => Promise<void>;
  signOutCloud: () => Promise<void>;
}

const GarageContext = createContext<GarageContextValue | null>(null);

function sanitizeLoadedState(parsed: Partial<GarageState>): GarageState {
  const vehicles = Array.isArray(parsed.vehicles) ? parsed.vehicles : [];
  const activeVehicleId =
    parsed.activeVehicleId &&
    vehicles.some((v) => v.id === parsed.activeVehicleId)
      ? parsed.activeVehicleId
      : vehicles[0]?.id || "";

  const enabled =
    parsed.notificationSettings?.enabled ?? Boolean(parsed.notificationsEnabled);

  return {
    version: 2,
    isDemoMode: Boolean(parsed.isDemoMode),
    userName: parsed.userName || "Mi Garaje",
    theme: parsed.theme === "dark" ? "dark" : "light",
    notificationsEnabled: enabled,
    notificationSettings: {
      ...DEFAULT_NOTIFICATION_SETTINGS,
      ...(parsed.notificationSettings || {}),
      enabled,
    },
    activeVehicleId,
    vehicles,
    maintenances: Array.isArray(parsed.maintenances) ? parsed.maintenances : [],
    insurances: Array.isArray(parsed.insurances) ? parsed.insurances : [],
    taxes: Array.isArray(parsed.taxes) ? parsed.taxes : [],
    itvs: Array.isArray(parsed.itvs) ? parsed.itvs : [],
    fuelLogs: Array.isArray(parsed.fuelLogs) ? parsed.fuelLogs : [],
    expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
    damages: Array.isArray(parsed.damages) ? parsed.damages : [],
    breakdowns: Array.isArray(parsed.breakdowns) ? parsed.breakdowns : [],
    pro: parsed.pro?.active
      ? parsed.pro
      : { active: false, status: parsed.pro?.status || "inactive" },
    lastBackupAt: parsed.lastBackupAt,
    lastCloudSyncAt: parsed.lastCloudSyncAt,
  };
}

function upsertById<T extends { id: string }>(list: T[], item: T): T[] {
  const idx = list.findIndex((x) => x.id === item.id);
  if (idx >= 0) {
    const next = [...list];
    next[idx] = item;
    return next;
  }
  return [item, ...list];
}

export function GarageProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<GarageState>(EMPTY_GARAGE_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [cloudStatus, setCloudStatus] = useState<
    "idle" | "syncing" | "synced" | "error"
  >("idle");
  const [cloudMessage, setCloudMessage] = useState<string | null>(null);

  // Hidratación inicial desde localStorage sin disparar cascadas síncronas
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<GarageState>;
          setState(sanitizeLoadedState(parsed));
        }
      } catch {
        // Mantiene datos semilla si el storage estuviese corrupto
      } finally {
        setHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Aplicar tema claro/oscuro al documento HTML
  useEffect(() => {
    if (!hydrated) return;
    const root = document.documentElement;
    if (state.theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [state.theme, hydrated]);

  // Persistir cambios en localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Cuota de storage llena: evitamos romper la UI
    }
  }, [state, hydrated]);

  // Escuchar sesión de Supabase si está configurada
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let mounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      if (data.user) {
        setAuthUser({
          id: data.user.id,
          email: data.user.email || "",
        });
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setAuthUser({
          id: session.user.id,
          email: session.user.email || "",
        });
      } else {
        setAuthUser(null);
        setCloudStatus("idle");
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Descargar estado inicial de la nube al autenticarse
  useEffect(() => {
    if (!authUser || !hydrated) return;
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setCloudStatus("syncing");
      const res = await pullGarageFromCloud(authUser.id);
      if (cancelled) return;
      if (res.error) {
        setCloudStatus("error");
        setCloudMessage(res.error);
        return;
      }
      if (res.data && Array.isArray(res.data.vehicles) && res.data.vehicles.length > 0) {
        setState((prev) => ({
          ...sanitizeLoadedState(res.data!),
          pro: prev.pro.active ? prev.pro : sanitizeLoadedState(res.data!).pro,
          lastCloudSyncAt: res.updatedAt || new Date().toISOString(),
        }));
      }
      setCloudStatus("synced");
      setCloudMessage("Sincronizado con Supabase");
    })();
    return () => {
      cancelled = true;
    };
  }, [authUser, hydrated]);

  const syncNowWithCloud = useCallback(async () => {
    if (!authUser) {
      setCloudMessage("Inicia sesión para sincronizar con Supabase.");
      return;
    }
    setCloudStatus("syncing");
    const res = await pushGarageToCloud(authUser.id, state);
    if (!res.ok) {
      setCloudStatus("error");
      setCloudMessage(res.error || "Error al sincronizar");
      return;
    }
    setState((prev) => ({ ...prev, lastCloudSyncAt: res.updatedAt }));
    setCloudStatus("synced");
    setCloudMessage("Copia sincronizada en Supabase");
  }, [authUser, state]);

  const signOutCloud = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuthUser(null);
    setCloudStatus("idle");
  }, []);

  const setActiveVehicleId = useCallback((id: string) => {
    setState((prev) => ({ ...prev, activeVehicleId: id }));
  }, []);

  const setTheme = useCallback((theme: "light" | "dark") => {
    setState((prev) => ({ ...prev, theme }));
  }, []);

  const setNotificationsEnabled = useCallback((notificationsEnabled: boolean) => {
    setState((prev) => ({
      ...prev,
      notificationsEnabled,
      notificationSettings: {
        ...DEFAULT_NOTIFICATION_SETTINGS,
        ...(prev.notificationSettings || {}),
        enabled: notificationsEnabled,
      },
    }));
  }, []);

  const setNotificationSettings = useCallback(
    (patch: Partial<NotificationSettings>) => {
      setState((prev) => {
        const merged: NotificationSettings = {
          ...DEFAULT_NOTIFICATION_SETTINGS,
          ...(prev.notificationSettings || {}),
          ...patch,
        };
        return {
          ...prev,
          notificationsEnabled: merged.enabled,
          notificationSettings: merged,
        };
      });
    },
    []
  );

  const setUserName = useCallback((userName: string) => {
    setState((prev) => ({ ...prev, userName }));
  }, []);

  const upsertVehicle = useCallback((vehicle: Vehicle) => {
    setState((prev) => {
      const vehicles = upsertById(prev.vehicles, vehicle);
      const activeVehicleId = prev.activeVehicleId || vehicle.id;
      return { ...prev, isDemoMode: false, vehicles, activeVehicleId };
    });
  }, []);

  const deleteVehicle = useCallback((vehicleId: string) => {
    setState((prev) => {
      const vehicles = prev.vehicles.filter((v) => v.id !== vehicleId);
      const activeVehicleId =
        prev.activeVehicleId === vehicleId
          ? vehicles[0]?.id || ""
          : prev.activeVehicleId;
      return {
        ...prev,
        vehicles,
        activeVehicleId,
        maintenances: prev.maintenances.filter((m) => m.vehicleId !== vehicleId),
        insurances: prev.insurances.filter((i) => i.vehicleId !== vehicleId),
        taxes: prev.taxes.filter((t) => t.vehicleId !== vehicleId),
        itvs: prev.itvs.filter((itv) => itv.vehicleId !== vehicleId),
        fuelLogs: prev.fuelLogs.filter((f) => f.vehicleId !== vehicleId),
        expenses: prev.expenses.filter((e) => e.vehicleId !== vehicleId),
        damages: prev.damages.filter((d) => d.vehicleId !== vehicleId),
        breakdowns: prev.breakdowns.filter((b) => b.vehicleId !== vehicleId),
      };
    });
  }, []);

  const updateVehicleKm = useCallback((vehicleId: string, km: number) => {
    setState((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) =>
        v.id === vehicleId
          ? { ...v, currentKm: Math.max(0, km), updatedAt: new Date().toISOString() }
          : v
      ),
    }));
  }, []);

  const upsertMaintenance = useCallback((task: MaintenanceTask) => {
    setState((prev) => {
      let vehicles = prev.vehicles;
      if (task.status === "realizada" && typeof task.completedKm === "number") {
        vehicles = vehicles.map((v) =>
          v.id === task.vehicleId && task.completedKm! > v.currentKm
            ? { ...v, currentKm: task.completedKm!, updatedAt: new Date().toISOString() }
            : v
        );
      }
      return {
        ...prev,
        vehicles,
        maintenances: upsertById(prev.maintenances, task),
      };
    });
  }, []);

  const deleteMaintenance = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      maintenances: prev.maintenances.filter((x) => x.id !== id),
    }));
  }, []);

  const applyMaintenancePlan = useCallback(
    (
      vehicleId: string,
      tasks: MaintenanceTask[],
      mode: "replace_pending" | "append"
    ) => {
      setState((prev) => {
        const preserved =
          mode === "replace_pending"
            ? prev.maintenances.filter(
                (m) => !(m.vehicleId === vehicleId && m.status === "pendiente")
              )
            : prev.maintenances;
        return {
          ...prev,
          maintenances: [...tasks, ...preserved],
        };
      });
    },
    []
  );

  const markAllMaintenanceUpToDate = useCallback(
    (
      vehicleId: string,
      refDateIso: string,
      refKm: number,
      recordInHistory: boolean
    ) => {
      setState((prev) => {
        const updated = prev.maintenances.map((task) => {
          if (task.vehicleId !== vehicleId || task.status !== "pendiente") {
            return task;
          }
          return {
            ...task,
            lastDoneKm: refKm,
            lastDoneDate: refDateIso,
            nextDueKm:
              typeof task.intervalKm === "number" && task.intervalKm > 0
                ? refKm + task.intervalKm
                : task.nextDueKm,
            nextDueDate:
              typeof task.intervalMonths === "number" && task.intervalMonths > 0
                ? addMonthsIso(refDateIso, task.intervalMonths)
                : task.nextDueDate,
          };
        });

        const vehicles = prev.vehicles.map((v) =>
          v.id === vehicleId && refKm > v.currentKm
            ? { ...v, currentKm: refKm, updatedAt: new Date().toISOString() }
            : v
        );

        const nextMaintenances = recordInHistory
          ? [
              {
                id: `m-uptodate-${Date.now()}`,
                vehicleId,
                title: "Puesta al día del plan de mantenimiento",
                category: "revision_general" as const,
                status: "realizada" as const,
                completedDate: refDateIso,
                completedKm: refKm,
                lastDoneDate: refDateIso,
                lastDoneKm: refKm,
                executor: "taller" as const,
                notes:
                  "Todas las tareas del plan marcadas al día en esta fecha y kilometraje.",
                attachments: [],
              },
              ...updated,
            ]
          : updated;

        return {
          ...prev,
          vehicles,
          maintenances: nextMaintenances,
        };
      });
    },
    []
  );

  const upsertInsurance = useCallback((policy: InsurancePolicy) => {
    setState((prev) => ({
      ...prev,
      insurances: upsertById(prev.insurances, policy),
    }));
  }, []);

  const deleteInsurance = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      insurances: prev.insurances.filter((x) => x.id !== id),
    }));
  }, []);

  const upsertTax = useCallback((tax: TaxRecord) => {
    setState((prev) => ({
      ...prev,
      taxes: upsertById(prev.taxes, tax),
    }));
  }, []);

  const deleteTax = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      taxes: prev.taxes.filter((x) => x.id !== id),
    }));
  }, []);

  const upsertItv = useCallback((itv: ItvRecord) => {
    setState((prev) => ({
      ...prev,
      itvs: upsertById(prev.itvs, itv),
    }));
  }, []);

  const deleteItv = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      itvs: prev.itvs.filter((x) => x.id !== id),
    }));
  }, []);

  const upsertFuelLog = useCallback((log: FuelLog) => {
    setState((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) =>
        v.id === log.vehicleId && log.km > v.currentKm
          ? { ...v, currentKm: log.km, updatedAt: new Date().toISOString() }
          : v
      ),
      fuelLogs: upsertById(prev.fuelLogs, log),
    }));
  }, []);

  const deleteFuelLog = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      fuelLogs: prev.fuelLogs.filter((x) => x.id !== id),
    }));
  }, []);

  const upsertExpense = useCallback((expense: ExpenseRecord) => {
    setState((prev) => ({
      ...prev,
      expenses: upsertById(prev.expenses, expense),
    }));
  }, []);

  const deleteExpense = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((x) => x.id !== id),
    }));
  }, []);

  const upsertDamage = useCallback((damage: DamageRecord) => {
    setState((prev) => ({
      ...prev,
      damages: upsertById(prev.damages, damage),
    }));
  }, []);

  const deleteDamage = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      damages: prev.damages.filter((x) => x.id !== id),
    }));
  }, []);

  const upsertBreakdown = useCallback((breakdown: BreakdownRecord) => {
    setState((prev) => ({
      ...prev,
      breakdowns: upsertById(prev.breakdowns, breakdown),
    }));
  }, []);

  const deleteBreakdown = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      breakdowns: prev.breakdowns.filter((x) => x.id !== id),
    }));
  }, []);

  const setProState = useCallback((pro: ProSubscriptionState) => {
    setState((prev) => ({ ...prev, pro }));
  }, []);

  const exportBackupJson = useCallback(() => {
    const now = new Date().toISOString();
    const snapshot: GarageState = { ...state, lastBackupAt: now };
    setState(snapshot);
    return JSON.stringify(snapshot, null, 2);
  }, [state]);

  const importBackupJson = useCallback((raw: string) => {
    try {
      const parsed = JSON.parse(raw) as Partial<GarageState>;
      if (!parsed || !Array.isArray(parsed.vehicles)) {
        return {
          ok: false,
          error: "El archivo no corresponde a una copia válida de GarajeBox.",
        };
      }
      const next = sanitizeLoadedState(parsed);
      setState(next);
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: "No se pudo leer el JSON de la copia de seguridad.",
      };
    }
  }, []);

  const loadDemoData = useCallback(() => {
    setState(DEMO_GARAGE_STATE);
  }, []);

  const clearAllToEmpty = useCallback(() => {
    setState(EMPTY_GARAGE_STATE);
  }, []);

  const resetDemoData = useCallback(() => {
    setState(DEMO_GARAGE_STATE);
  }, []);

  const activeVehicle = useMemo(
    () =>
      state.vehicles.find((v) => v.id === state.activeVehicleId) ||
      state.vehicles[0] ||
      null,
    [state.vehicles, state.activeVehicleId]
  );

  const value: GarageContextValue = {
    state,
    hydrated,
    activeVehicle,
    authUser,
    cloudStatus,
    cloudMessage,
    setActiveVehicleId,
    setTheme,
    setNotificationsEnabled,
    setNotificationSettings,
    setUserName,
    upsertVehicle,
    deleteVehicle,
    updateVehicleKm,
    upsertMaintenance,
    deleteMaintenance,
    applyMaintenancePlan,
    markAllMaintenanceUpToDate,
    upsertInsurance,
    deleteInsurance,
    upsertTax,
    deleteTax,
    upsertItv,
    deleteItv,
    upsertFuelLog,
    deleteFuelLog,
    upsertExpense,
    deleteExpense,
    upsertDamage,
    deleteDamage,
    upsertBreakdown,
    deleteBreakdown,
    setProState,
    exportBackupJson,
    importBackupJson,
    loadDemoData,
    clearAllToEmpty,
    resetDemoData,
    syncNowWithCloud,
    signOutCloud,
  };

  return (
    <GarageContext.Provider value={value}>{children}</GarageContext.Provider>
  );
}

export function useGarage(): GarageContextValue {
  const ctx = useContext(GarageContext);
  if (!ctx) {
    throw new Error("useGarage debe usarse dentro de GarageProvider");
  }
  return ctx;
}
