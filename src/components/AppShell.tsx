"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  Bike,
  CalendarPlus,
  Car,
  CheckCircle2,
  Home,
  Moon,
  Plus,
  ReceiptText,
  Settings,
  Sparkles,
  Sun,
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
  subtitle?: string;
}

const MOBILE_DOCK_ITEMS = [
  { href: "/", label: "Garaje", icon: Home },
  { href: "/mantenimiento", label: "Taller", icon: Wrench },
  { href: "/gastos", label: "Gastos", icon: ReceiptText },
  { href: "/guia-ia", label: "IA PRO", icon: Sparkles, pro: true },
  { href: "/cuenta", label: "Cuenta", icon: UserCircle2 },
];

export function AppShell({
  children,
  onAddVehicle,
  title,
  subtitle,
}: AppShellProps) {
  const pathname = usePathname();
  const {
    state,
    activeVehicle,
    authUser,
    setActiveVehicleId,
    setTheme,
    setNotificationsEnabled,
    clearAllToEmpty,
  } = useGarage();

  const [alertsOpen, setAlertsOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);

  const isHome = pathname === "/";
  const allAlerts = useMemo(() => buildAllGarageAlerts(state), [state]);
  const urgentCount = useMemo(
    () => allAlerts.filter((a) => a.severity === "urgent").length,
    [allAlerts]
  );

  const initials = useMemo(() => {
    const parts = (state.userName || "GB").trim().split(/\s+/);
    return parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("");
  }, [state.userName]);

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

  return (
    <div className="min-h-screen flex flex-col pb-28 lg:pb-12">
      {/* Cabecera fija con Safe Area protegida para Android/iOS */}
      <header className="no-print sticky top-0 z-30 border-b border-outline-variant bg-surface-container-lowest/90 backdrop-blur-xl safe-top-bar pb-3 px-4 lg:px-8">
        <div className="max-w-[1180px] mx-auto flex items-center justify-between gap-3">
          {/* Izquierda: volver o marca */}
          <div className="flex items-center gap-2.5 min-w-0">
            {!isHome ? (
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-full bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high transition-colors shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Garaje</span>
              </Link>
            ) : (
              <Link
                href="/"
                className="w-10 h-10 rounded-2xl bg-primary text-on-primary flex items-center justify-center shrink-0 shadow-sm"
                aria-label="GarajeBox"
              >
                <Car className="w-5 h-5" />
              </Link>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-extrabold tracking-tight text-on-surface leading-none">
                  {isHome ? "GarajeBox" : title || "GarajeBox"}
                </span>
                {state.pro.active && (
                  <span className="px-2 py-0.5 rounded-full bg-[#0F172A] text-white text-[10px] font-bold tracking-wider">
                    PRO
                  </span>
                )}
              </div>
              {isHome && (
                <p className="text-[11px] text-on-surface-variant mt-0.5">
                  {authUser ? "Nube conectada" : "Tu garaje privado"}
                </p>
              )}
            </div>
          </div>

          {/* Centro (escritorio): selector limpio de vehículos */}
          {state.vehicles.length > 0 && (
            <nav
              aria-label="Vehículos del garaje"
              className="hidden lg:inline-flex items-center gap-1 p-1 rounded-full bg-surface-container max-w-[480px] overflow-x-auto no-scrollbar"
            >
              {state.vehicles.map((v) => {
                const selected = activeVehicle?.id === v.id;
                const vAlerts = buildVehicleAlerts(v, state);
                const Icon = v.type === "moto" ? Bike : Car;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setActiveVehicleId(v.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                      selected
                        ? "bg-surface-container-lowest text-on-surface shadow-xs"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 ${
                        selected ? "text-primary" : "text-on-surface-variant"
                      }`}
                    />
                    <span>
                      {v.brand} {v.model}
                    </span>
                    {vAlerts.length > 0 && (
                      <span className="w-2 h-2 rounded-full bg-warning" />
                    )}
                  </button>
                );
              })}
              {onAddVehicle && (
                <button
                  type="button"
                  onClick={onAddVehicle}
                  aria-label="Añadir vehículo"
                  className="w-8 h-8 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center hover:bg-surface-container-high shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              )}
            </nav>
          )}

          {/* Derecha: Botón Añadir en 1 clic cómodo + Avisos + Tema + Cuenta */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setQuickOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-full bg-primary text-on-primary text-xs font-bold shadow-sm hover:bg-primary-container active:scale-95 transition-all touch-manipulation"
              aria-label="Añadir o registrar en un clic"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Añadir</span>
            </button>

            <button
              type="button"
              onClick={() => setAlertsOpen(true)}
              className="relative w-[42px] h-[42px] rounded-full bg-surface-container text-on-surface flex items-center justify-center hover:bg-surface-container-high transition-colors touch-manipulation"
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

            <button
              type="button"
              onClick={() =>
                setTheme(state.theme === "dark" ? "light" : "dark")
              }
              className="hidden sm:flex w-[42px] h-[42px] rounded-full bg-surface-container text-on-surface items-center justify-center hover:bg-surface-container-high transition-colors"
              aria-label="Cambiar tema claro/oscuro"
            >
              {state.theme === "dark" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <Link
              href="/cuenta"
              className="w-[42px] h-[42px] rounded-full bg-inverse-surface text-inverse-on-surface font-display font-bold text-xs flex items-center justify-center shrink-0 hover:opacity-90"
              title="Cuenta, Copias y PRO"
            >
              {initials || <UserCircle2 className="w-4 h-4" />}
            </Link>
          </div>
        </div>
      </header>

      {/* Aviso discreto si está viendo la demo */}
      {state.isDemoMode && (
        <div className="no-print bg-[#141519] text-white px-4 py-2.5 text-xs">
          <div className="max-w-[1180px] mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>
              Estás explorando la <strong>demo interactiva</strong> con datos de
              ejemplo.
            </span>
            <button
              type="button"
              onClick={clearAllToEmpty}
              className="px-3.5 py-1 rounded-full bg-white text-[#141519] font-bold text-[11px] hover:bg-white/90"
            >
              Vaciar y empezar mi garaje
            </button>
          </div>
        </div>
      )}

      {/* Selector móvil de vehículos (solo si hay más de 0) */}
      {state.vehicles.length > 0 && (
        <div className="no-print lg:hidden px-4 pt-3">
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {state.vehicles.map((v) => {
              const selected = activeVehicle?.id === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setActiveVehicleId(v.id)}
                  className={`shrink-0 flex items-center gap-2 px-3.5 py-2 rounded-full border transition-all ${
                    selected
                      ? "border-primary bg-surface-container-lowest text-on-surface shadow-xs"
                      : "border-outline-variant bg-surface-container-low text-on-surface-variant"
                  }`}
                >
                  <img
                    src={v.photoUrl || "/images/car-hero.jpg"}
                    alt={`${v.brand} ${v.model}`}
                    className="w-6 h-6 rounded-full object-cover shrink-0"
                  />
                  <span className="text-xs font-bold whitespace-nowrap">
                    {v.brand} {v.model}
                  </span>
                </button>
              );
            })}
            {onAddVehicle && (
              <button
                type="button"
                onClick={onAddVehicle}
                className="shrink-0 inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-surface-container text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nuevo</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Contenido principal aireado */}
      <main className="flex-1 max-w-[1180px] w-full mx-auto px-4 lg:px-8 py-6 lg:py-8 flex flex-col gap-6">
        {subtitle && (
          <p className="text-sm text-on-surface-variant -mb-2">{subtitle}</p>
        )}
        {children}
      </main>

      {/* Panel de alertas */}
      {alertsOpen && (
        <div className="no-print fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]">
          <div className="w-full max-w-md bg-surface-container-lowest h-full overflow-y-auto p-6 safe-top-bar border-l border-outline-variant flex flex-col gap-5 animate-drawer-in">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-on-surface">
                  Avisos y recordatorios
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Revisiones, seguro, IVTM, ITV y averías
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
                      : "Recibe avisos de mantenimiento, seguro, ITV e IVTM"}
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

      {/* Dock inferior móvil limpio (5 botones amplios con Safe Area) */}
      <nav
        aria-label="Navegación móvil"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface-container-lowest/95 backdrop-blur-xl border-t border-outline-variant px-2 pt-1.5 safe-bottom-dock flex items-center justify-around"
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
              className={`flex flex-col items-center justify-center min-w-[60px] py-1.5 px-2.5 rounded-2xl text-[11px] font-semibold transition-colors ${
                isActive
                  ? item.pro
                    ? "bg-[#111827] text-white"
                    : "bg-primary/10 text-primary"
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
