"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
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
  AlertTriangle,
  X,
} from "lucide-react";
import { useGarage } from "@/lib/store";
import {
  buildAllGarageAlerts,
  buildVehicleAlerts,
  calculateVehicleMetrics,
  formatNumberEs,
} from "@/lib/calculations";
import {
  buildGoogleCalendarUrl,
  downloadIcsReminder,
  requestBrowserNotifications,
  showBrowserNotification,
} from "@/lib/calendar";

interface AppShellProps {
  children: React.ReactNode;
  onAddVehicle?: () => void;
  title?: string;
  subtitle?: string;
}

const NAV_ITEMS = [
  { href: "/", label: "Resumen", shortLabel: "Garaje", icon: Home },
  {
    href: "/mantenimiento",
    label: "Mantenimiento",
    shortLabel: "Taller",
    icon: Wrench,
  },
  {
    href: "/guia-ia",
    label: "Guía IA DIY",
    shortLabel: "Guía IA",
    icon: Sparkles,
    pro: true,
  },
  {
    href: "/gastos",
    label: "Seguros y Gastos",
    shortLabel: "Gastos",
    icon: ReceiptText,
  },
  {
    href: "/averias",
    label: "Daños y Averías",
    shortLabel: "Averías",
    icon: AlertTriangle,
  },
  {
    href: "/pasaporte",
    label: "Pasaporte y Tasación",
    shortLabel: "Pasaporte",
    icon: FileBadge2,
    pro: true,
  },
  {
    href: "/cuenta",
    label: "Cuenta, Copias y PRO",
    shortLabel: "Cuenta",
    icon: UserCircle2,
  },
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
    <div className="min-h-screen flex flex-col pb-24 lg:pb-8">
      {/* Barra superior */}
      <header className="no-print sticky top-0 z-30 border-b border-outline-variant bg-surface-container-lowest/95 backdrop-blur-md px-4 lg:px-8 py-3">
        <div className="max-w-[1320px] mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 transition-transform duration-150 hover:scale-105"
              aria-label="Ir al inicio de GarajeBox"
            >
              <Car className="w-5 h-5" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-headline text-xl font-extrabold tracking-tight text-on-surface leading-none">
                  GarajeBox
                </span>
                {state.pro.active && (
                  <span className="px-2 py-0.5 rounded-full bg-secondary text-on-secondary text-[11px] font-semibold tracking-wide">
                    PRO
                  </span>
                )}
              </div>
              <p className="text-xs text-on-surface-variant truncate mt-0.5">
                {title || "Garaje inteligente multi-dispositivo"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Estado de sincronización */}
            <Link
              href="/cuenta"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high transition-colors"
            >
              {authUser ? (
                <>
                  <Cloud className="w-3.5 h-3.5 text-success" />
                  <span>
                    {cloudStatus === "syncing"
                      ? "Sincronizando..."
                      : "Supabase conectado"}
                  </span>
                </>
              ) : (
                <>
                  <CloudOff className="w-3.5 h-3.5 text-on-surface-variant" />
                  <span>Guardado local · Backup</span>
                </>
              )}
            </Link>

            {/* Botón PRO si no está activo */}
            {!state.pro.active && (
              <Link
                href="/cuenta#pro"
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-secondary text-on-secondary text-xs font-semibold hover:opacity-95 transition-transform duration-150 active:scale-95"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Probar PRO 3 meses</span>
              </Link>
            )}

            {/* Centro de alertas */}
            <button
              type="button"
              onClick={() => setAlertsOpen((v) => !v)}
              className="relative w-10 h-10 rounded-full bg-surface-container text-on-surface flex items-center justify-center hover:bg-surface-container-high transition-colors"
              aria-label="Abrir avisos y recordatorios"
            >
              <Bell className="w-4 h-4" />
              {allAlerts.length > 0 && (
                <span
                  className={`absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[11px] font-bold flex items-center justify-center ${
                    urgentCount > 0
                      ? "bg-primary text-on-primary"
                      : "bg-warning text-on-warning"
                  }`}
                >
                  {allAlerts.length}
                </span>
              )}
            </button>

            {/* Tema claro / oscuro */}
            <button
              type="button"
              onClick={() =>
                setTheme(state.theme === "dark" ? "light" : "dark")
              }
              className="w-10 h-10 rounded-full bg-surface-container text-on-surface flex items-center justify-center hover:bg-surface-container-high transition-colors"
              aria-label="Cambiar entre modo claro y oscuro"
            >
              {state.theme === "dark" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {/* Avatar cuenta */}
            <Link
              href="/cuenta"
              className="flex items-center gap-2 pl-2 border-l border-outline-variant"
            >
              <div className="w-9 h-9 rounded-full bg-primary text-on-primary font-headline font-bold text-sm flex items-center justify-center shrink-0">
                {initials || "GB"}
              </div>
              <div className="hidden xl:block text-left">
                <p className="text-sm font-semibold text-on-surface leading-tight">
                  {state.userName}
                </p>
                <p className="text-xs text-on-surface-variant">
                  {authUser ? "Nube activa" : "Modo local"}
                </p>
              </div>
            </Link>
          </div>
        </div>
      </header>

      {/* Panel desplegable de alertas */}
      {alertsOpen && (
        <div className="no-print fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]">
          <div className="w-full max-w-md bg-surface-container-lowest h-full overflow-y-auto p-6 border-l border-outline-variant flex flex-col gap-5 animate-surface-enter">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-headline text-xl font-bold text-on-surface">
                  Avisos y recordatorios
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Revisiones, seguro, IVTM, ITV y averías pendientes
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAlertsOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface"
                aria-label="Cerrar panel de avisos"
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
                    ? "Activadas para recordatorios próximos"
                    : "Actívalas para recibir avisos del navegador/móvil"}
                </p>
              </div>
              <button
                type="button"
                onClick={handleEnableNotifications}
                className="px-3.5 py-1.5 rounded-full bg-primary text-on-primary text-xs font-semibold shrink-0"
              >
                {state.notificationsEnabled ? "Probar aviso" : "Activar"}
              </button>
            </div>

            {allAlerts.length === 0 ? (
              <div className="rounded-2xl bg-surface-container-low p-6 text-center flex flex-col items-center gap-2">
                <CheckCircle2 className="w-8 h-8 text-success" />
                <p className="font-semibold text-on-surface">
                  Todo tu garaje está al día
                </p>
                <p className="text-xs text-on-surface-variant">
                  No tienes revisiones, seguros ni impuestos próximos a vencer.
                </p>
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
                        className="px-3 py-1.5 rounded-full bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container"
                      >
                        Abrir módulo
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
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container"
                          >
                            <CalendarPlus className="w-3.5 h-3.5 text-secondary" />
                            <span>Calendario (.ics)</span>
                          </button>
                          <a
                            href={buildGoogleCalendarUrl({
                              title: `${alert.vehicleTitle}: ${alert.title}`,
                              description: alert.detail,
                              dateIso: alert.dueDate,
                            })}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-secondary hover:bg-surface-container"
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

      {/* Carrusel móvil de vehículos */}
      <div className="no-print lg:hidden px-4 pt-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            Tu garaje ({state.vehicles.length})
          </span>
          {onAddVehicle ? (
            <button
              type="button"
              onClick={onAddVehicle}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary text-on-primary text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Añadir</span>
            </button>
          ) : (
            <Link
              href="/?nuevo=1"
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface-container text-on-surface text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Vehículo</span>
            </Link>
          )}
        </div>
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {state.vehicles.map((v) => {
            const selected = activeVehicle?.id === v.id;
            const vAlerts = buildVehicleAlerts(v, state);
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setActiveVehicleId(v.id)}
                className={`shrink-0 flex items-center gap-2.5 px-3 py-2 rounded-2xl border transition-all duration-150 ${
                  selected
                    ? "border-2 border-primary bg-surface-container-lowest"
                    : "border-outline-variant bg-surface-container-low"
                }`}
              >
                <img
                  src={v.photoUrl || "/images/car-hero.jpg"}
                  alt={`${v.brand} ${v.model}`}
                  className="w-11 h-8 rounded-lg object-cover shrink-0"
                />
                <div className="text-left">
                  <p className="text-xs font-bold text-on-surface leading-tight whitespace-nowrap">
                    {v.brand} {v.model}
                  </p>
                  <p className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                    {v.plate} · {formatNumberEs(v.currentKm)} km
                  </p>
                </div>
                {vAlerts.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-warning text-on-warning text-[10px] font-bold">
                    {vAlerts.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cuerpo principal en cuadrícula de 12 columnas en escritorio */}
      <div className="flex-1 max-w-[1320px] w-full mx-auto px-4 lg:px-8 py-5 lg:py-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar izquierda en escritorio */}
        <aside className="no-print hidden lg:flex lg:col-span-4 xl:col-span-3 flex-col gap-5 sticky top-24">
          {/* Bloque garaje */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-bold text-on-surface">
                Tu garaje
              </h2>
              {onAddVehicle ? (
                <button
                  type="button"
                  onClick={onAddVehicle}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Añadir</span>
                </button>
              ) : (
                <Link
                  href="/?nuevo=1"
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Añadir</span>
                </Link>
              )}
            </div>

            <div className="flex flex-col gap-2.5">
              {state.vehicles.map((v) => {
                const selected = activeVehicle?.id === v.id;
                const metrics = calculateVehicleMetrics(v, state);
                const vAlerts = buildVehicleAlerts(v, state);
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setActiveVehicleId(v.id)}
                    className={`text-left rounded-[20px] p-3.5 flex flex-col gap-2.5 transition-all duration-150 ${
                      selected
                        ? "border-2 border-primary bg-surface-container-lowest"
                        : "border border-outline-variant bg-surface-container-low hover:bg-surface-container-lowest"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface tabular-nums">
                        {v.plate}
                      </span>
                      {vAlerts.length > 0 ? (
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            vAlerts.some((a) => a.severity === "urgent")
                              ? "bg-primary text-on-primary"
                              : "bg-warning text-on-warning"
                          }`}
                        >
                          {vAlerts.length}{" "}
                          {vAlerts.length === 1 ? "aviso" : "avisos"}
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-success text-on-success text-[11px] font-semibold">
                          Al día
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <img
                        src={v.photoUrl || "/images/car-hero.jpg"}
                        alt={`${v.brand} ${v.model}`}
                        className="w-16 h-12 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <h3 className="font-semibold text-sm text-on-surface truncate">
                          {v.brand} {v.model}
                        </h3>
                        <p className="font-mono text-xs text-on-surface-variant tabular-nums">
                          {formatNumberEs(v.currentKm)} km ·{" "}
                          {formatNumberEs(metrics.costPerKm, 2)} €/km
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Navegación principal */}
          <nav
            aria-label="Secciones de GarajeBox"
            className="card-organic p-2.5 flex flex-col gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-full text-sm font-semibold transition-colors duration-150 ${
                    isActive
                      ? "bg-primary text-on-primary"
                      : "text-on-surface hover:bg-surface-container-low"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.pro && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-secondary/15 text-secondary"
                      }`}
                    >
                      IA
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Tarjeta lateral Pasaporte y PRO */}
          <article className="rounded-[24px] bg-inverse-surface text-inverse-on-surface p-5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-0.5 rounded-full bg-secondary text-on-secondary text-[11px] font-bold">
                {state.pro.active ? "PRO ACTIVO" : "IA PRO"}
              </span>
              <Sparkles className="w-4 h-4 text-inverse-primary" />
            </div>
            <h3 className="font-headline text-lg font-bold leading-snug">
              Pasaporte y Tasación
            </h3>
            <p className="text-xs text-inverse-on-surface/80 leading-relaxed">
              Genera un historial verificable con código QR o calcula cuánto
              aportar para cambiar de coche.
            </p>
            <Link
              href="/pasaporte"
              className="mt-1 w-fit px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold hover:opacity-95 transition-opacity"
            >
              Abrir Pasaporte IA
            </Link>
          </article>
        </aside>

        {/* Lienzo principal */}
        <main className="lg:col-span-8 xl:col-span-9 flex flex-col gap-6 min-w-0">
          {subtitle && (
            <div className="flex flex-col gap-1">
              <p className="text-sm text-on-surface-variant">{subtitle}</p>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Dock flotante inferior en móvil */}
      <nav
        aria-label="Navegación móvil"
        className="no-print lg:hidden fixed bottom-3 inset-x-3 z-40 rounded-full bg-surface-container-lowest/95 backdrop-blur-md border border-outline-variant px-2 py-1.5 shadow-lg flex items-center justify-around"
      >
        {NAV_ITEMS.slice(0, 6).map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition-colors ${
                isActive
                  ? "bg-primary text-on-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="mt-0.5 leading-none">{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
