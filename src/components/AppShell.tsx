"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Bike,
  CalendarPlus,
  Car,
  CheckCircle2,
  Cloud,
  CloudOff,
  FileBadge2,
  Home,
  Moon,
  Plus,
  ReceiptText,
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
  downloadIcsReminder,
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
  { href: "/mantenimiento", label: "Revisiones", icon: Wrench },
  { href: "/guia-ia", label: "Guía IA", icon: Sparkles },
  { href: "/gastos", label: "Gastos", icon: ReceiptText },
  { href: "/averias", label: "Averías", icon: AlertTriangle },
  { href: "/pasaporte", label: "Pasaporte", icon: FileBadge2 },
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
    cloudStatus,
    setActiveVehicleId,
    setTheme,
    setNotificationsEnabled,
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
      showBrowserNotification(
        "Alertas de GarajeBox activadas",
        top
          ? `${top.vehicleTitle}: ${top.title}`
          : "Te avisaremos cuando se acerque una revisión, ITV, IVTM o seguro."
      );
    } else {
      setNotificationsEnabled(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col pb-24 lg:pb-10">
      {/* Cabecera limpia con selector de vehículos en píldora (fiel a Diseño2 / Stitch Mantenimiento) */}
      <header className="no-print sticky top-0 z-30 border-b border-outline-variant bg-surface-container-lowest/90 backdrop-blur-md px-4 lg:px-8 py-3">
        <div className="max-w-[1220px] mx-auto flex items-center justify-between gap-3">
          {/* Izquierda: Logo o volver a Garaje */}
          <div className="flex items-center gap-3 min-w-0">
            {!isHome && (
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high transition-colors shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Garaje</span>
              </Link>
            )}
            <Link
              href="/"
              className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 transition-transform duration-150 hover:scale-105"
              aria-label="GarajeBox"
            >
              <Car className="w-5 h-5" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-headline text-lg sm:text-xl font-extrabold tracking-tight text-on-surface leading-none">
                  GarajeBox
                </span>
                {state.pro.active && (
                  <span className="px-2 py-0.5 rounded-full bg-secondary text-on-secondary text-[10px] font-bold">
                    PRO
                  </span>
                )}
              </div>
              <p className="text-[11px] text-on-surface-variant truncate mt-0.5 flex items-center gap-1">
                {authUser ? (
                  <>
                    <Cloud className="w-3 h-3 text-success shrink-0" />
                    <span>
                      {cloudStatus === "syncing"
                        ? "Sincronizando..."
                        : title || "Supabase · Sincronizado"}
                    </span>
                  </>
                ) : (
                  <>
                    <CloudOff className="w-3 h-3 shrink-0" />
                    <span>{title || "Guardado local · Backup"}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Centro (escritorio): Selector rápido de vehículos en píldora */}
          <nav
            aria-label="Vehículos del garaje"
            className="hidden lg:inline-flex items-center gap-1 p-1 rounded-full bg-surface-container max-w-[460px] overflow-x-auto no-scrollbar"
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
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-150 ${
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
                  <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                    {v.plate}
                  </span>
                  {vAlerts.length > 0 && (
                    <span className="w-2 h-2 rounded-full bg-warning" />
                  )}
                </button>
              );
            })}
            {onAddVehicle ? (
              <button
                type="button"
                onClick={onAddVehicle}
                aria-label="Añadir vehículo"
                className="w-8 h-8 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center hover:bg-surface-container-high shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setQuickOpen(true)}
                aria-label="Registro rápido o añadir vehículo"
                className="w-8 h-8 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center hover:bg-surface-container-high shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}
          </nav>

          {/* Derecha: Registrar rápido, PRO, avisos, tema y cuenta */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setQuickOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-transform duration-150 active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Registrar</span>
            </button>

            {!state.pro.active && (
              <Link
                href="/cuenta#pro"
                className="hidden md:inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-secondary text-on-secondary text-xs font-semibold hover:opacity-95 transition-transform duration-150 active:scale-95"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>PRO</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setAlertsOpen(true)}
              className="relative w-9 h-9 rounded-full bg-surface-container text-on-surface flex items-center justify-center hover:bg-surface-container-high transition-colors"
              aria-label="Avisos y recordatorios"
            >
              <Bell className="w-4 h-4" />
              {allAlerts.length > 0 && (
                <span
                  className={`absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center ${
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
              className="w-9 h-9 rounded-full bg-surface-container text-on-surface flex items-center justify-center hover:bg-surface-container-high transition-colors"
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
              className="w-9 h-9 rounded-full bg-inverse-surface text-inverse-on-surface font-headline font-bold text-xs flex items-center justify-center shrink-0 hover:opacity-90"
              title="Cuenta, Copias y PRO"
            >
              {initials || <UserCircle2 className="w-4 h-4" />}
            </Link>
          </div>
        </div>
      </header>

      {/* Carrusel móvil de vehículos */}
      <div className="no-print lg:hidden px-4 pt-3">
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {state.vehicles.map((v) => {
            const selected = activeVehicle?.id === v.id;
            const vAlerts = buildVehicleAlerts(v, state);
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setActiveVehicleId(v.id)}
                className={`shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all duration-150 ${
                  selected
                    ? "border-primary bg-surface-container-lowest text-on-surface"
                    : "border-outline-variant bg-surface-container-low text-on-surface-variant"
                }`}
              >
                <img
                  src={v.photoUrl || "/images/car-hero.jpg"}
                  alt={`${v.brand} ${v.model}`}
                  className="w-7 h-7 rounded-full object-cover shrink-0"
                />
                <span className="text-xs font-bold whitespace-nowrap">
                  {v.brand} {v.model}
                </span>
                <span className="font-mono text-[11px] tabular-nums">
                  {v.plate}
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
              className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface-container text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Vehículo</span>
            </button>
          )}
        </div>
      </div>

      {/* Lienzo principal centrado y aireado */}
      <main className="flex-1 max-w-[1220px] w-full mx-auto px-4 lg:px-8 py-6 lg:py-8 flex flex-col gap-6">
        {subtitle && (
          <p className="text-sm text-on-surface-variant -mb-2">{subtitle}</p>
        )}
        {children}
      </main>

      {/* Panel de alertas y calendario */}
      {alertsOpen && (
        <div className="no-print fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]">
          <div className="w-full max-w-md bg-surface-container-lowest h-full overflow-y-auto p-6 border-l border-outline-variant flex flex-col gap-5 animate-drawer-in">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-headline text-xl font-bold text-on-surface">
                  Avisos y recordatorios
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Revisiones, seguro, IVTM, ITV y averías
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAlertsOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-surface-container-low border border-outline-variant p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-on-surface">
                  Notificaciones en este dispositivo
                </p>
                <p className="text-xs text-on-surface-variant">
                  {state.notificationsEnabled
                    ? "Activadas para tus vencimientos"
                    : "Recibe avisos cuando toque revisión o seguro"}
                </p>
              </div>
              <button
                type="button"
                onClick={handleEnableNotifications}
                className="px-3.5 py-1.5 rounded-full bg-primary text-on-primary text-xs font-semibold shrink-0"
              >
                {state.notificationsEnabled ? "Probar" : "Activar"}
              </button>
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
                            <span>.ics</span>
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

      {/* Dock flotante inferior en móvil */}
      <nav
        aria-label="Navegación móvil"
        className="no-print lg:hidden fixed bottom-3 inset-x-3 z-40 rounded-full bg-surface-container-lowest/95 backdrop-blur-md border border-outline-variant px-2 py-1.5 shadow-lg flex items-center justify-around"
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
              className={`flex flex-col items-center justify-center px-2.5 py-1.5 rounded-full text-[10px] font-semibold transition-colors ${
                isActive
                  ? "bg-primary text-on-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="mt-0.5 leading-none">{item.label}</span>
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
