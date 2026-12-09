"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  DEFAULT_NOTIFICATION_SETTINGS,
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

const LEGACY_STORAGE_KEY = "garajebox_state_v2";

function userStorageKey(userId: string): string {
  return `garajebox_state_v3_${userId}`;
}

interface AuthUserSummary {
  id: string;
  email: string;
}

interface GarageContextValue {
  state: GarageState;
  hydrated: boolean;
  authLoading: boolean;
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
  // Copias y nube
  setProState: (pro: ProSubscriptionState) => void;
  exportBackupJson: () => string;
  importBackupJson: (raw: string) => { ok: boolean; error?: string };
  clearAllToEmpty: () => void;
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
    version: 3,
    isDemoMode: false,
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
    pro: { active: true, status: "active" },
    lastBackupAt: parsed.lastBackupAt,
    lastCloudSyncAt: parsed.lastCloudSyncAt,
    lastModifiedAt: parsed.lastModifiedAt,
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

function readCachedUserState(userId: string): GarageState | null {
  try {
    const scopedRaw = window.localStorage.getItem(userStorageKey(userId));
    if (scopedRaw) {
      return sanitizeLoadedState(JSON.parse(scopedRaw) as Partial<GarageState>);
    }
    // Migración única de caché v2 si el usuario tenía vehículos reales sin demo
    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw) as Partial<GarageState>;
      if (
        !legacyParsed.isDemoMode &&
        Array.isArray(legacyParsed.vehicles) &&
        legacyParsed.vehicles.length > 0
      ) {
        return sanitizeLoadedState(legacyParsed);
      }
    }
  } catch {
    // Ignorar storage corrupto
  }
  return null;
}

export function GarageProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<GarageState>(EMPTY_GARAGE_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [cloudStatus, setCloudStatus] = useState<
    "idle" | "syncing" | "synced" | "error"
  >("idle");
  const [cloudMessage, setCloudMessage] = useState<string | null>(null);

  const cloudReadyUserRef = useRef<string | null>(null);
  const lastSyncedModifiedAtRef = useRef<string>("");
  const lastPullTsRef = useRef<number>(0);

  // Marca hydrated en el cliente
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setHydrated(true);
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

  // Guardar copia en caché local asociada a la cuenta conectada
  useEffect(() => {
    if (!hydrated || !authUser) return;
    try {
      window.localStorage.setItem(
        userStorageKey(authUser.id),
        JSON.stringify(state)
      );
    } catch {
      // Cuota de storage llena
    }
  }, [state, hydrated, authUser]);

  // Escuchar sesión de Supabase
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      queueMicrotask(() => setAuthLoading(false));
      return;
    }

    let mounted = true;
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!mounted) return;
        if (data.user) {
          setAuthUser({
            id: data.user.id,
            email: data.user.email || "",
          });
        }
        setAuthLoading(false);
      })
      .catch(() => {
        if (mounted) setAuthLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (session?.user) {
        setAuthUser({
          id: session.user.id,
          email: session.user.email || "",
        });
      } else {
        cloudReadyUserRef.current = null;
        lastSyncedModifiedAtRef.current = "";
        setAuthUser(null);
        setState(EMPTY_GARAGE_STATE);
        setCloudStatus("idle");
        setCloudMessage(null);
      }
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Sincronización inicial al iniciar sesión (descarga desde Supabase o sube datos previos)
  useEffect(() => {
    if (!authUser || !hydrated) return;
    let cancelled = false;
    cloudReadyUserRef.current = null;

    (async () => {
      const localCached = readCachedUserState(authUser.id);
      if (localCached && !cancelled) {
        lastSyncedModifiedAtRef.current = localCached.lastModifiedAt || "";
        setState(localCached);
      }

      setCloudStatus("syncing");
      setCloudMessage("Sincronizando con tu cuenta...");
      const res = await pullGarageFromCloud(authUser.id);
      if (cancelled) return;

      if (res.error) {
        cloudReadyUserRef.current = authUser.id;
        setCloudStatus("error");
        setCloudMessage(res.error);
        return;
      }

      const remoteData = res.data ? sanitizeLoadedState(res.data) : null;
      const remoteUpdated =
        res.updatedAt || remoteData?.lastModifiedAt || "";
      const localUpdated = localCached?.lastModifiedAt || "";

      const shouldUseRemote =
        remoteData &&
        (!localCached ||
          !localUpdated ||
          remoteUpdated >= localUpdated ||
          (localCached.vehicles.length === 0 && remoteData.vehicles.length > 0));

      if (shouldUseRemote && remoteData) {
        const stamped = remoteUpdated || new Date().toISOString();
        lastSyncedModifiedAtRef.current = stamped;
        setState({
          ...remoteData,
          lastCloudSyncAt: stamped,
          lastModifiedAt: stamped,
        });
      } else if (localCached && localCached.vehicles.length > 0) {
        const pushed = await pushGarageToCloud(authUser.id, localCached);
        if (!cancelled && pushed.ok && pushed.updatedAt) {
          lastSyncedModifiedAtRef.current = pushed.updatedAt;
        }
      }

      if (!cancelled) {
        cloudReadyUserRef.current = authUser.id;
        lastPullTsRef.current = Date.now();
        setCloudStatus("synced");
        setCloudMessage("Guardado online");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authUser, hydrated]);

  // Auto-guardado automático en Supabase cada vez que hay un cambio real del usuario
  useEffect(() => {
    if (!hydrated || !authUser) return;
    if (cloudReadyUserRef.current !== authUser.id) return;
    if (!state.lastModifiedAt) return;
    if (state.lastModifiedAt === lastSyncedModifiedAtRef.current) return;

    const targetModified = state.lastModifiedAt;
    const timer = window.setTimeout(async () => {
      setCloudStatus("syncing");
      setCloudMessage("Guardando cambios...");
      const res = await pushGarageToCloud(authUser.id, state);
      if (!res.ok) {
        setCloudStatus("error");
        setCloudMessage(res.error || "Error al guardar online");
        return;
      }
      lastSyncedModifiedAtRef.current = targetModified;
      setCloudStatus("synced");
      setCloudMessage("Guardado online");
      setState((prev) =>
        prev.lastModifiedAt === targetModified
          ? { ...prev, lastCloudSyncAt: res.updatedAt || new Date().toISOString() }
          : prev
      );
    }, 550);

    return () => window.clearTimeout(timer);
  }, [state, hydrated, authUser]);

  // Al volver a la app (entre móvil y navegador), descargar si la nube tiene datos más recientes
  useEffect(() => {
    if (!authUser || !hydrated) return;

    const refreshFromCloudIfNewer = async () => {
      if (document.visibilityState === "hidden") return;
      if (cloudReadyUserRef.current !== authUser.id) return;
      const nowMs = Date.now();
      if (nowMs - lastPullTsRef.current < 4000) return;
      lastPullTsRef.current = nowMs;

      const res = await pullGarageFromCloud(authUser.id);
      if (res.error || !res.data) return;

      const remoteUpdated = res.updatedAt || res.data.lastModifiedAt || "";
      const currentLocalModified = lastSyncedModifiedAtRef.current;
      if (remoteUpdated && remoteUpdated > currentLocalModified) {
        const sanitized = sanitizeLoadedState(res.data);
        lastSyncedModifiedAtRef.current = remoteUpdated;
        setState({
          ...sanitized,
          lastCloudSyncAt: remoteUpdated,
          lastModifiedAt: remoteUpdated,
        });
        setCloudStatus("synced");
        setCloudMessage("Actualizado desde otro dispositivo");
      }
    };

    window.addEventListener("focus", refreshFromCloudIfNewer);
    document.addEventListener("visibilitychange", refreshFromCloudIfNewer);
    return () => {
      window.removeEventListener("focus", refreshFromCloudIfNewer);
      document.removeEventListener("visibilitychange", refreshFromCloudIfNewer);
    };
  }, [authUser, hydrated]);

  // Helper central que marca lastModifiedAt automáticamente en toda edición
  const mutateState = useCallback((updater: (prev: GarageState) => GarageState) => {
    const stamp = new Date().toISOString();
    setState((prev) => ({
      ...updater(prev),
      isDemoMode: false,
      lastModifiedAt: stamp,
    }));
  }, []);

  const syncNowWithCloud = useCallback(async () => {
    if (!authUser) {
      setCloudMessage("Inicia sesión para guardar online.");
      return;
    }
    setCloudStatus("syncing");
    setCloudMessage("Sincronizando...");
    const stamp = state.lastModifiedAt || new Date().toISOString();
    const res = await pushGarageToCloud(authUser.id, {
      ...state,
      lastModifiedAt: stamp,
    });
    if (!res.ok) {
      setCloudStatus("error");
      setCloudMessage(res.error || "Error al sincronizar");
      return;
    }
    lastSyncedModifiedAtRef.current = stamp;
    setState((prev) => ({
      ...prev,
      lastModifiedAt: stamp,
      lastCloudSyncAt: res.updatedAt || new Date().toISOString(),
    }));
    setCloudStatus("synced");
    setCloudMessage("Todo sincronizado en la nube");
  }, [authUser, state]);

  const signOutCloud = useCallback(async () => {
    cloudReadyUserRef.current = null;
    lastSyncedModifiedAtRef.current = "";
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuthUser(null);
    setState(EMPTY_GARAGE_STATE);
    setCloudStatus("idle");
    setCloudMessage(null);
  }, []);

  const setActiveVehicleId = useCallback(
    (id: string) => {
      mutateState((prev) => ({ ...prev, activeVehicleId: id }));
    },
    [mutateState]
  );

  const setTheme = useCallback(
    (theme: "light" | "dark") => {
      mutateState((prev) => ({ ...prev, theme }));
    },
    [mutateState]
  );

  const setNotificationsEnabled = useCallback(
    (notificationsEnabled: boolean) => {
      mutateState((prev) => ({
        ...prev,
        notificationsEnabled,
        notificationSettings: {
          ...DEFAULT_NOTIFICATION_SETTINGS,
          ...(prev.notificationSettings || {}),
          enabled: notificationsEnabled,
        },
      }));
    },
    [mutateState]
  );

  const setNotificationSettings = useCallback(
    (patch: Partial<NotificationSettings>) => {
      mutateState((prev) => {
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
    [mutateState]
  );

  const setUserName = useCallback(
    (userName: string) => {
      mutateState((prev) => ({ ...prev, userName }));
    },
    [mutateState]
  );

  const upsertVehicle = useCallback(
    (vehicle: Vehicle) => {
      mutateState((prev) => {
        const vehicles = upsertById(prev.vehicles, vehicle);
        const activeVehicleId = prev.activeVehicleId || vehicle.id;
        return { ...prev, vehicles, activeVehicleId };
      });
    },
    [mutateState]
  );

  const deleteVehicle = useCallback(
    (vehicleId: string) => {
      mutateState((prev) => {
        const vehicles = prev.vehicles.filter((v) => v.id !== vehicleId);
        const activeVehicleId =
          prev.activeVehicleId === vehicleId
            ? vehicles[0]?.id || ""
            : prev.activeVehicleId;
        return {
          ...prev,
          vehicles,
          activeVehicleId,
          maintenances: prev.maintenances.filter(
            (m) => m.vehicleId !== vehicleId
          ),
          insurances: prev.insurances.filter((i) => i.vehicleId !== vehicleId),
          taxes: prev.taxes.filter((t) => t.vehicleId !== vehicleId),
          itvs: prev.itvs.filter((itv) => itv.vehicleId !== vehicleId),
          fuelLogs: prev.fuelLogs.filter((f) => f.vehicleId !== vehicleId),
          expenses: prev.expenses.filter((e) => e.vehicleId !== vehicleId),
          damages: prev.damages.filter((d) => d.vehicleId !== vehicleId),
          breakdowns: prev.breakdowns.filter((b) => b.vehicleId !== vehicleId),
        };
      });
    },
    [mutateState]
  );

  const updateVehicleKm = useCallback(
    (vehicleId: string, km: number) => {
      mutateState((prev) => ({
        ...prev,
        vehicles: prev.vehicles.map((v) =>
          v.id === vehicleId
            ? {
                ...v,
                currentKm: Math.max(0, km),
                updatedAt: new Date().toISOString(),
              }
            : v
        ),
      }));
    },
    [mutateState]
  );

  const upsertMaintenance = useCallback(
    (task: MaintenanceTask) => {
      mutateState((prev) => {
        let vehicles = prev.vehicles;
        if (task.status === "realizada" && typeof task.completedKm === "number") {
          vehicles = vehicles.map((v) =>
            v.id === task.vehicleId && task.completedKm! > v.currentKm
              ? {
                  ...v,
                  currentKm: task.completedKm!,
                  updatedAt: new Date().toISOString(),
                }
              : v
          );
        }
        return {
          ...prev,
          vehicles,
          maintenances: upsertById(prev.maintenances, task),
        };
      });
    },
    [mutateState]
  );

  const deleteMaintenance = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        maintenances: prev.maintenances.filter((x) => x.id !== id),
      }));
    },
    [mutateState]
  );

  const applyMaintenancePlan = useCallback(
    (
      vehicleId: string,
      tasks: MaintenanceTask[],
      mode: "replace_pending" | "append"
    ) => {
      mutateState((prev) => {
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
    [mutateState]
  );

  const markAllMaintenanceUpToDate = useCallback(
    (
      vehicleId: string,
      refDateIso: string,
      refKm: number,
      recordInHistory: boolean
    ) => {
      mutateState((prev) => {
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
    [mutateState]
  );

  const upsertInsurance = useCallback(
    (policy: InsurancePolicy) => {
      mutateState((prev) => ({
        ...prev,
        insurances: upsertById(prev.insurances, policy),
      }));
    },
    [mutateState]
  );

  const deleteInsurance = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        insurances: prev.insurances.filter((x) => x.id !== id),
      }));
    },
    [mutateState]
  );

  const upsertTax = useCallback(
    (tax: TaxRecord) => {
      mutateState((prev) => ({
        ...prev,
        taxes: upsertById(prev.taxes, tax),
      }));
    },
    [mutateState]
  );

  const deleteTax = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        taxes: prev.taxes.filter((x) => x.id !== id),
      }));
    },
    [mutateState]
  );

  const upsertItv = useCallback(
    (itv: ItvRecord) => {
      mutateState((prev) => ({
        ...prev,
        itvs: upsertById(prev.itvs, itv),
      }));
    },
    [mutateState]
  );

  const deleteItv = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        itvs: prev.itvs.filter((x) => x.id !== id),
      }));
    },
    [mutateState]
  );

  const upsertFuelLog = useCallback(
    (log: FuelLog) => {
      mutateState((prev) => ({
        ...prev,
        vehicles: prev.vehicles.map((v) =>
          v.id === log.vehicleId && log.km > v.currentKm
            ? { ...v, currentKm: log.km, updatedAt: new Date().toISOString() }
            : v
        ),
        fuelLogs: upsertById(prev.fuelLogs, log),
      }));
    },
    [mutateState]
  );

  const deleteFuelLog = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        fuelLogs: prev.fuelLogs.filter((x) => x.id !== id),
      }));
    },
    [mutateState]
  );

  const upsertExpense = useCallback(
    (expense: ExpenseRecord) => {
      mutateState((prev) => ({
        ...prev,
        expenses: upsertById(prev.expenses, expense),
      }));
    },
    [mutateState]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((x) => x.id !== id),
      }));
    },
    [mutateState]
  );

  const upsertDamage = useCallback(
    (damage: DamageRecord) => {
      mutateState((prev) => ({
        ...prev,
        damages: upsertById(prev.damages, damage),
      }));
    },
    [mutateState]
  );

  const deleteDamage = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        damages: prev.damages.filter((x) => x.id !== id),
      }));
    },
    [mutateState]
  );

  const upsertBreakdown = useCallback(
    (breakdown: BreakdownRecord) => {
      mutateState((prev) => ({
        ...prev,
        breakdowns: upsertById(prev.breakdowns, breakdown),
      }));
    },
    [mutateState]
  );

  const deleteBreakdown = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        breakdowns: prev.breakdowns.filter((x) => x.id !== id),
      }));
    },
    [mutateState]
  );

  const setProState = useCallback(
    (pro: ProSubscriptionState) => {
      mutateState((prev) => ({ ...prev, pro }));
    },
    [mutateState]
  );

  const exportBackupJson = useCallback(() => {
    const now = new Date().toISOString();
    const snapshot: GarageState = { ...state, lastBackupAt: now };
    mutateState((prev) => ({ ...prev, lastBackupAt: now }));
    return JSON.stringify(snapshot, null, 2);
  }, [state, mutateState]);

  const importBackupJson = useCallback(
    (raw: string) => {
      try {
        const parsed = JSON.parse(raw) as Partial<GarageState>;
        if (!parsed || !Array.isArray(parsed.vehicles)) {
          return {
            ok: false,
            error: "El archivo no corresponde a una copia válida de GarajeBox.",
          };
        }
        const next = sanitizeLoadedState(parsed);
        const stamp = new Date().toISOString();
        setState({ ...next, lastModifiedAt: stamp });
        return { ok: true };
      } catch {
        return {
          ok: false,
          error: "No se pudo leer el JSON de la copia de seguridad.",
        };
      }
    },
    []
  );

  const clearAllToEmpty = useCallback(() => {
    const stamp = new Date().toISOString();
    setState({ ...EMPTY_GARAGE_STATE, lastModifiedAt: stamp });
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
    authLoading,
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
    clearAllToEmpty,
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
