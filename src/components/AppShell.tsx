"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  Bike,
  CalendarPlus,
  Car,
  CheckCircle2,
  Home,
  Plus,
  ReceiptText,
  Settings,
  Sparkles,
  UserCircle2,
  Wrench,
  X,
} from "lucide-react";
import { useGarage } from "@/lib/store";
import { buildAllGarageAlerts, buildVehicleAlerts } from "@/lib/calculations";
import {
  buildGoogleCalendarUrl,
  downloadAllAlertsIcs,
  downloadIcsReminder,
  getNotificationPermissionState,
  requestBrowserNotifications,
  showBrowserNotification,
} from "@/lib/calendar";
import { QuickRegisterDrawer } from "@/components/QuickRegisterDrawer";

interface AppShellProps {
  children: React.ReactNode;
  onAddVehicle?: () => void;
  title?: string;
}

const MOBILE_DOCK_ITEMS = [
  { href: "/", label: "Garaje", icon: Home },
  { href: "/mantenimiento", label: "Mantenimiento", icon: Wrench },
  { href: "/gastos", label: "Gastos", icon: ReceiptText },
  { href: "/guia-ia", label: "IA", icon: Sparkles },
];

export function AppShell({
  children,
  onAddVehicle,
  title,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    state,
    hydrated,
    authLoading,
    authUser,
    activeVehicle,
    cloudStatus,
    setActiveVehicleId,
    setNotificationsEnabled,
  } = useGarage();

  const [alertsOpen, setAlertsOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);

  const isHome = pathname === "/";
  const isMainTab =
    pathname === "/" ||
    pathname === "/mantenimiento" ||
    pathname === "/gastos" ||
    pathname === "/guia-ia";

  const allAlerts = useMemo(() => buildAllGarageAlerts(state), [state]);
  const urgentCount = useMemo(
    () => allAlerts.filter((a) => a.severity === "urgent").length,
    [allAlerts]
  );

  // Acceso obligatorio con cuenta para que todo quede guardado online sin pérdidas
  useEffect(() => {
    if (hydrated && !authLoading && !authUser) {
      router.replace("/login");
    }
  }, [hydrated, authLoading, authUser, router]);

  // Disparo diario automático de avisos urgentes/próximos si las notificaciones están habilitadas
  useEffect(() => {
    const isEnabled =
      state.notificationSettings?.enabled ?? state.notificationsEnabled;
    if (!isEnabled || allAlerts.length === 0) return;
    if (getNotificationPermissionState() !== "granted") return;

    const today = new Date().toISOString().slice(0, 10);
    try {
      const raw = window.localStorage.getItem("garajebox_notified_v1");
      const sentMap: Record<string, string> = raw ? JSON.parse(raw) : {};
      const nextToNotify = allAlerts.find((a) => sentMap[a.id] !== today);
      if (!nextToNotify) return;

      sentMap[nextToNotify.id] = today;
      window.localStorage.setItem(
        "garajebox_notified_v1",
        JSON.stringify(sentMap)
      );
      void showBrowserNotification(
        `${nextToNotify.vehicleTitle}: ${nextToNotify.title}`,
        nextToNotify.detail,
        `garajebox-${nextToNotify.id}`
      );
    } catch {
      // Ignorar errores de almacenamiento privado
    }
  }, [allAlerts, state.notificationSettings, state.notificationsEnabled]);

  const handleEnableNotifications = async () => {
    const perm = await requestBrowserNotifications();
    if (perm === "granted") {
      setNotificationsEnabled(true);
      const top = allAlerts[0];
      await showBrowserNotification(
        "Alertas de GarajeBox activadas",
        top
          ? `${top.vehicleTitle}: ${top.title}`
          : "Te avisaremos cuando se acerque una revisión, ITV, IVTM o seguro.",
        "garajebox-test"
      );
    } else {
      setNotificationsEnabled(false);
    }
  };

  // Mientras comprueba sesión o redirige al login, mostrar pantalla limpia
  if (!hydrated || authLoading || !authUser) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 bg-background">
        <div className="w-12 h-12 rounded-2xl bg-primary text-on-primary flex items-center justify-center shadow-sm">
          <Car className="w-6 h-6" />
        </div>
        <p className="text-sm font-semibold text-on-surface">
          Conectando con tu garaje...
        </p>
      </div>
    );
  }

  const headerTitle = isHome ? "GarajeBox" : title || "GarajeBox";

  return (
    <div className="min-h-screen flex flex-col pb-32 lg:pb-14">
      {/* Cabecera uniforme estilo Apple (idéntica altura y alineación en todas las páginas) */}
      <header className="no-print sticky top-0 z-30 border-b border-outline-variant bg-surface-container-lowest/92 backdrop-blur-xl safe-top-bar px-4 lg:px-8">
        <div className="max-w-[1180px] mx-auto h-14 flex items-center justify-between gap-3">
          {/* Izquierda: icono o volver + título corto de 1 línea */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {isMainTab ? (
              <Link
                href="/"
                className="w-9 h-9 rounded-xl bg-primary text-on-primary flex items-center justify-center shrink-0 shadow-xs"
                aria-label="GarajeBox"
              >
                <Car className="w-4 h-4" />
              </Link>
            ) : (
              <Link
                href="/"
                className="w-9 h-9 rounded-full bg-surface-container text-on-surface flex items-center justify-center hover:bg-surface-container-high transition-colors shrink-0"
                aria-label="Volver al garaje"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
            )}

            <div className="min-w-0 flex items-center gap-2">
              <span className="font-display text-lg font-extrabold tracking-tight text-on-surface truncate leading-none">
                {headerTitle}
              </span>
              {isHome && (
                <span
                  className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container text-[10px] font-semibold text-on-surface-variant shrink-0"
                  title="Sincronización automática con Supabase"
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      cloudStatus === "syncing"
                        ? "bg-warning animate-pulse"
                        : cloudStatus === "error"
                        ? "bg-error"
                        : "bg-success"
                    }`}
                  />
                  <span>
                    {cloudStatus === "syncing" ? "Guardando" : "Online"}
                  </span>
                </span>
              )}
            </div>
          </div>

          {/* Centro (escritorio): navegación rápida y selector de vehículo */}
          <nav
            aria-label="Secciones principales"
            className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-surface-container shrink-0"
          >
            {MOBILE_DOCK_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    isActive
                      ? "bg-surface-container-lowest text-on-surface shadow-xs"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Derecha: Únicamente 2 iconos uniformes (Campana + Cuenta) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAlertsOpen(true)}
              className="relative w-10 h-10 rounded-full bg-surface-container text-on-surface flex items-center justify-center hover:bg-surface-container-high transition-colors touch-manipulation"
              aria-label="Avisos y recordatorios"
            >
              <Bell className="w-4 h-4" />
              {allAlerts.length > 0 && (
                <span
                  className={`absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center ${
                    urgentCount > 0
                      ? "bg-primary text-on-primary"
                      : "bg-warning text-on-warning"
                  }`}
                >
                  {allAlerts.length}
                </span>
              )}
            </button>

            <Link
              href="/cuenta"
              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                pathname === "/cuenta"
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container text-on-surface hover:bg-surface-container-high"
              }`}
              aria-label="Tu cuenta y ajustes"
              title="Tu cuenta"
            >
              <UserCircle2 className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Selector de vehículos horizontal (solo cuando el usuario tiene vehículos) */}
      {state.vehicles.length > 0 && (
        <div className="no-print max-w-[1180px] w-full mx-auto px-4 lg:px-8 pt-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {state.vehicles.map((v) => {
              const selected = activeVehicle?.id === v.id;
              const vAlerts = buildVehicleAlerts(v, state);
              const Icon = v.type === "moto" ? Bike : Car;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setActiveVehicleId(v.id)}
                  className={`shrink-0 flex items-center gap-2 px-3.5 py-2 rounded-full border transition-all ${
                    selected
                      ? "border-primary bg-surface-container-lowest text-on-surface shadow-xs"
                      : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      selected ? "text-primary" : "text-on-surface-variant"
                    }`}
                  />
                  <span className="text-xs font-bold whitespace-nowrap">
                    {v.brand} {v.model}
                  </span>
                  {vAlerts.length > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-warning shrink-0" />
                  )}
                </button>
              );
            })}
            {onAddVehicle && (
              <button
                type="button"
                onClick={onAddVehicle}
                className="shrink-0 inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-dashed border-outline-variant text-xs font-semibold text-on-surface-variant hover:text-on-surface"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Vehículo</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Contenido */}
      <main className="flex-1 w-full max-w-[1180px] mx-auto px-4 lg:px-8 py-5 flex flex-col gap-6">
        {children}
      </main>

      {/* Botón flotante limpio "+" (separado de la barra superior para no tapar textos) */}
      <button
        type="button"
        onClick={() => setQuickOpen(true)}
        aria-label="Añadir o registrar"
        className="no-print fixed right-4 bottom-[calc(env(safe-area-inset-bottom,0px)+82px)] lg:bottom-8 lg:right-8 z-30 w-14 h-14 rounded-full bg-primary text-on-primary shadow-xl flex items-center justify-center hover:bg-primary-container active:scale-95 transition-transform touch-manipulation"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Panel de avisos y recordatorios */}
      {alertsOpen && (
        <div className="no-print fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]">
          <div className="w-full max-w-md bg-surface-container-lowest h-full overflow-y-auto safe-top-bar p-6 flex flex-col gap-4 border-l border-outline-variant animate-drawer-in">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant">
              <div>
                <h2 className="font-display text-xl font-bold text-on-surface">
                  Avisos
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Revisiones, seguros, IVTM e ITV
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAlertsOpen(false)}
                className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-surface-container-low border border-outline-variant p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-on-surface">
                    Notificaciones en este dispositivo
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    {state.notificationsEnabled
                      ? `Activadas · Antelación ${state.notificationSettings?.advanceDays ?? 30} días`
                      : "Recibe avisos antes de cada vencimiento"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleEnableNotifications}
                  className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold shrink-0"
                >
                  {state.notificationsEnabled ? "Probar" : "Activar"}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-outline-variant">
                <Link
                  href="/cuenta#notificaciones"
                  onClick={() => setAlertsOpen(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-on-surface"
                >
                  <Settings className="w-3.5 h-3.5 text-secondary" />
                  <span>Gestionar avisos</span>
                </Link>
                {allAlerts.some((a) => Boolean(a.dueDate)) && (
                  <button
                    type="button"
                    onClick={() => downloadAllAlertsIcs(allAlerts)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-secondary"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    <span>Exportar todos (.ics)</span>
                  </button>
                )}
              </div>
            </div>

            {allAlerts.length === 0 ? (
              <div className="rounded-2xl bg-surface-container-low p-6 text-center flex flex-col items-center gap-2">
                <CheckCircle2 className="w-8 h-8 text-success" />
                <p className="font-semibold text-sm">Todo al día</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {allAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="rounded-2xl border border-outline-variant bg-surface-container-low p-4 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-on-surface-variant">
                        {alert.vehicleTitle}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          alert.severity === "urgent"
                            ? "bg-primary text-on-primary"
                            : "bg-warning text-on-warning"
                        }`}
                      >
                        {alert.severity === "urgent" ? "Urgente" : "Próximo"}
                      </span>
                    </div>
                    <p className="font-semibold text-sm text-on-surface">
                      {alert.title}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      {alert.detail}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Link
                        href={alert.href}
                        onClick={() => setAlertsOpen(false)}
                        className="px-3 py-1.5 rounded-full bg-surface-container-lowest border border-outline-variant text-xs font-semibold"
                      >
                        Abrir
                      </Link>
                      {alert.dueDate && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              downloadIcsReminder({
                                title: `${alert.vehicleTitle}: ${alert.title}`,
                                description: alert.detail,
                                dateIso: alert.dueDate!,
                              })
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface-container-lowest border border-outline-variant text-xs font-semibold"
                          >
                            <CalendarPlus className="w-3.5 h-3.5 text-secondary" />
                            <span>Calendario</span>
                          </button>
                          <a
                            href={buildGoogleCalendarUrl({
                              title: `${alert.vehicleTitle}: ${alert.title}`,
                              description: alert.detail,
                              dateIso: alert.dueDate,
                            })}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-1.5 rounded-full bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-secondary"
                          >
                            Google Calendar
                          </a>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Barra inferior móvil limpia de 4 pestañas */}
      <nav
        aria-label="Navegación móvil"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface-container-lowest/95 backdrop-blur-xl border-t border-outline-variant px-3 pt-1.5 safe-bottom-dock grid grid-cols-4 gap-1"
      >
        {MOBILE_DOCK_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-2xl text-[11px] font-semibold transition-colors ${
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-on-surface-variant"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="mt-0.5 leading-tight">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <QuickRegisterDrawer
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
      />
    </div>
  );
}
