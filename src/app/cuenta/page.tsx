"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bell,
  BellRing,
  CalendarPlus,
  CheckCircle2,
  Cloud,
  Download,
  LogOut,
  Moon,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Sun,
  Upload,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { LegalFooter } from "@/components/LegalFooter";
import { ProPaywallCard } from "@/components/pro/ProPaywallCard";
import { useGarage } from "@/lib/store";
import { buildAllGarageAlerts, formatShortDate } from "@/lib/calculations";
import {
  downloadAllAlertsIcs,
  getNotificationPermissionState,
  requestBrowserNotifications,
  showBrowserNotification,
} from "@/lib/calendar";

function CuentaContent() {
  const searchParams = useSearchParams();
  const {
    state,
    hydrated,
    authUser,
    cloudStatus,
    cloudMessage,
    setUserName,
    setTheme,
    setNotificationsEnabled,
    setNotificationSettings,
    setProState,
    exportBackupJson,
    importBackupJson,
    loadDemoData,
    clearAllToEmpty,
    syncNowWithCloud,
    signOutCloud,
  } = useGarage();

  const [manualPermState, setPermState] = useState<string | null>(null);
  const permState = hydrated
    ? manualPermState ?? getNotificationPermissionState()
    : "default";
  const notifPrefs = state.notificationSettings ?? {
    enabled: state.notificationsEnabled,
    maintenance: true,
    insurance: true,
    itv: true,
    taxes: true,
    breakdowns: true,
    advanceDays: 30,
    advanceKm: 2000,
  };
  const allAlerts = buildAllGarageAlerts(state);

  const [nameInput, setNameInput] = useState<string | null>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [checkoutBanner, setCheckoutBanner] = useState<string | null>(() =>
    searchParams.get("checkout") === "cancel"
      ? "Has cancelado el proceso de alta PRO."
      : null
  );

  // Verificar regreso desde Stripe Checkout / Simulador
  useEffect(() => {
    const checkout = searchParams.get("checkout");
    const sessionId = searchParams.get("session_id");
    const simEmail = searchParams.get("email") || "";
    if (checkout === "success" && sessionId) {
      fetch(
        `/api/stripe/verify-session?session_id=${encodeURIComponent(
          sessionId
        )}&email=${encodeURIComponent(simEmail)}`
      )
        .then((r) => r.json())
        .then((json) => {
          if (json.active) {
            setProState({
              active: true,
              status: json.status || "trialing",
              email: json.email,
              customerId: json.customerId,
              subscriptionId: json.subscriptionId,
              trialEnd: json.trialEnd,
              currentPeriodEnd: json.currentPeriodEnd,
              mode: json.mode,
            });
            setCheckoutBanner(
              "¡GarajeBox PRO activado! Disfruta de tus 3 meses gratis con todas las funciones IA."
            );
          }
        })
        .catch(() => {});
    }
  }, [searchParams, setProState]);

  const handleDownloadBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `garajebox-copia-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setBackupMessage("Copia de seguridad descargada correctamente.");
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importBackupJson(text);
    setBackupMessage(
      res.ok
        ? "Copia restaurada: ya tienes todos tus vehículos y registros en este dispositivo."
        : res.error || "Archivo inválido."
    );
    e.target.value = "";
  };

  const handleOpenStripePortal = async () => {
    const res = await fetch("/api/stripe/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: state.pro.customerId,
        email: state.pro.email || authUser?.email,
      }),
    });
    const json = await res.json();
    if (json.url) {
      window.location.href = json.url;
    } else {
      setBackupMessage(json.error || "Portal no disponible en modo simulado.");
    }
  };

  return (
    <AppShell title="Cuenta, Copias de Seguridad y GarajeBox PRO">
      {checkoutBanner && (
        <div className="rounded-full bg-success text-on-success px-5 py-3 text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{checkoutBanner}</span>
        </div>
      )}

      {/* PERFIL Y SINCRONIZACIÓN SUPABASE */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <article className="card-organic p-6 flex flex-col gap-4">
          <h1 className="font-headline text-2xl font-bold text-on-surface">
            Tu perfil y sincronización
          </h1>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setUserName((nameInput ?? state.userName).trim() || "Conductor");
              setBackupMessage("Nombre actualizado.");
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={nameInput ?? state.userName}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Tu nombre"
              className="flex-1 rounded-full border border-outline-variant bg-surface-container-low px-4 py-2 text-sm"
            />
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold"
            >
              Guardar
            </button>
          </form>

          <div className="rounded-2xl bg-surface-container-low border border-outline-variant p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cloud className="w-4 h-4 text-secondary" />
                <span className="text-sm font-semibold text-on-surface">
                  {authUser
                    ? `Conectado como ${authUser.email}`
                    : "Modo local (sin cuenta conectada)"}
                </span>
              </div>
              {authUser && (
                <button
                  type="button"
                  onClick={signOutCloud}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-error"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Salir</span>
                </button>
              )}
            </div>

            {authUser ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={syncNowWithCloud}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-secondary text-on-secondary text-xs font-semibold"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${
                      cloudStatus === "syncing" ? "animate-spin" : ""
                    }`}
                  />
                  <span>Sincronizar ahora con Supabase</span>
                </button>
                {cloudMessage && (
                  <span className="text-xs text-on-surface-variant">
                    {cloudMessage}
                  </span>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-on-surface-variant">
                  Inicia sesión o regístrate para ver tu garaje desde ordenador
                  y móvil automáticamente.
                </p>
                <Link
                  href="/login"
                  className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold"
                >
                  Iniciar sesión / Crear cuenta
                </Link>
              </div>
            )}
          </div>

          {/* Preferencias */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                setTheme(state.theme === "dark" ? "light" : "dark")
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container text-xs font-semibold"
            >
              {state.theme === "dark" ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
              <span>
                Tema: {state.theme === "dark" ? "Oscuro" : "Claro"}
              </span>
            </button>
            <a
              href="#notificaciones"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container text-xs font-semibold"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>
                Avisos:{" "}
                {notifPrefs.enabled ? "Activados" : "Desactivados"}
              </span>
            </a>
          </div>
        </article>

        {/* COPIAS DE SEGURIDAD PORTABLES (como Nutrievolution) */}
        <article className="card-organic p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-headline text-2xl font-bold text-on-surface">
              Copias de seguridad y exportación
            </h2>
            <p className="text-sm text-on-surface-variant mt-1">
              Descarga un archivo con todos tus vehículos, facturas, seguros y
              averías para guardarlo o pasarlo a otro dispositivo al instante.
            </p>
            {state.lastBackupAt && (
              <p className="text-xs font-mono text-on-surface-variant mt-2">
                Última copia: {formatShortDate(state.lastBackupAt)}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold"
            >
              <Download className="w-4 h-4" />
              <span>Exportar copia (.json)</span>
            </button>

            <label className="cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high">
              <Upload className="w-4 h-4" />
              <span>Importar copia</span>
              <input
                type="file"
                accept="application/json,.json"
                onChange={handleImportBackup}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={() => {
                loadDemoData();
                setBackupMessage("Demo interactiva cargada.");
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-surface-container-low border border-outline-variant text-xs font-semibold text-on-surface"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Ver demo</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    "¿Vaciar este dispositivo para empezar desde cero con tus propios vehículos?"
                  )
                ) {
                  clearAllToEmpty();
                  setBackupMessage("Garaje vaciado listo para tus vehículos.");
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-surface-container-low border border-outline-variant text-xs font-semibold text-on-surface-variant"
            >
              <span>Vaciar garaje</span>
            </button>
          </div>

          {backupMessage && (
            <p className="text-xs font-semibold text-secondary bg-surface-container-low px-4 py-2.5 rounded-full">
              {backupMessage}
            </p>
          )}
        </article>
      </div>

      {/* GESTIÓN DE NOTIFICACIONES Y RECORDATORIOS */}
      <article id="notificaciones" className="card-organic p-6 flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-2xl font-bold text-on-surface">
              Notificaciones y avisos del vehículo
            </h2>
            <p className="text-sm text-on-surface-variant mt-0.5">
              Elige qué alertas quieres recibir por revisiones, vencimiento de
              seguro, ITV o impuestos municipales.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                permState === "granted" && notifPrefs.enabled
                  ? "bg-success/15 text-success"
                  : permState === "denied"
                  ? "bg-error/15 text-error"
                  : "bg-surface-container text-on-surface-variant"
              }`}
            >
              {permState === "denied"
                ? "Bloqueadas en ajustes del navegador/móvil"
                : notifPrefs.enabled && permState === "granted"
                ? "Permiso activo"
                : "Desactivadas"}
            </span>

            <button
              type="button"
              onClick={async () => {
                if (notifPrefs.enabled) {
                  setNotificationsEnabled(false);
                  setBackupMessage("Notificaciones desactivadas.");
                  return;
                }
                const perm = await requestBrowserNotifications();
                setPermState(perm);
                if (perm === "granted") {
                  setNotificationsEnabled(true);
                  await showBrowserNotification(
                    "GarajeBox · Avisos activados",
                    "Te avisaremos antes de cada revisión, ITV, IVTM o renovación de seguro.",
                    "garajebox-enable"
                  );
                  setBackupMessage("Notificaciones activadas en este dispositivo.");
                } else {
                  setNotificationsEnabled(false);
                  setBackupMessage(
                    "Permiso denegado: habilita las notificaciones de GarajeBox en los ajustes del móvil o navegador."
                  );
                }
              }}
              className={`px-5 py-2 rounded-full text-xs font-semibold ${
                notifPrefs.enabled
                  ? "bg-surface-container text-on-surface"
                  : "bg-primary text-on-primary"
              }`}
            >
              {notifPrefs.enabled ? "Desactivar avisos" : "Habilitar notificaciones"}
            </button>
          </div>
        </div>

        {/* Categorías individuales */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {[
            { key: "maintenance" as const, label: "Mantenimiento" },
            { key: "insurance" as const, label: "Seguros" },
            { key: "itv" as const, label: "ITV" },
            { key: "taxes" as const, label: "Impuestos (IVTM)" },
            { key: "breakdowns" as const, label: "Averías abiertas" },
          ].map((cat) => {
            const active = notifPrefs[cat.key];
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() =>
                  setNotificationSettings({ [cat.key]: !active })
                }
                className={`rounded-2xl border px-4 py-3 text-left flex items-center justify-between gap-2 transition-colors ${
                  active
                    ? "border-primary/40 bg-primary/5 text-on-surface"
                    : "border-outline-variant bg-surface-container-low text-on-surface-variant"
                }`}
              >
                <span className="text-xs font-semibold">{cat.label}</span>
                <span
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                    active ? "bg-primary" : "bg-outline-variant"
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Antelación */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
              Avisar con antelación por fecha
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[15, 30, 45, 60].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setNotificationSettings({ advanceDays: d })}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${
                    notifPrefs.advanceDays === d
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container text-on-surface-variant"
                  }`}
                >
                  {d} días antes
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
              Avisar con antelación por kilómetros
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[500, 1000, 2000, 3000].map((km) => (
                <button
                  key={km}
                  type="button"
                  onClick={() => setNotificationSettings({ advanceKm: km })}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold font-mono ${
                    notifPrefs.advanceKm === km
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container text-on-surface-variant"
                  }`}
                >
                  {km.toLocaleString("es-ES")} km
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-outline-variant">
          <button
            type="button"
            onClick={async () => {
              const perm = await requestBrowserNotifications();
              setPermState(perm);
              if (perm === "granted") {
                setNotificationsEnabled(true);
                const first = allAlerts[0];
                await showBrowserNotification(
                  first
                    ? `GarajeBox · ${first.vehicleTitle}`
                    : "GarajeBox · Prueba de aviso",
                  first
                    ? `${first.title} — ${first.detail}`
                    : "Las notificaciones funcionan correctamente en tu dispositivo.",
                  "garajebox-manual-test"
                );
                setBackupMessage("Notificación de prueba enviada.");
              } else {
                setBackupMessage(
                  "No se pudo enviar: el dispositivo bloqueó el permiso de notificaciones."
                );
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container text-on-surface text-xs font-semibold"
          >
            <BellRing className="w-3.5 h-3.5 text-primary" />
            <span>Probar notificación ahora</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!allAlerts.some((a) => Boolean(a.dueDate))) {
                setBackupMessage(
                  "No hay avisos próximos con fecha para exportar al calendario."
                );
                return;
              }
              downloadAllAlertsIcs(allAlerts);
              setBackupMessage(
                "Archivo de calendario (.ics) con todos tus próximos avisos descargado."
              );
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container-low border border-outline-variant text-xs font-semibold text-secondary"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            <span>Exportar avisos a tu calendario (.ics)</span>
          </button>
        </div>
      </article>

      {/* SUSCRIPCIÓN GARAJEBOX PRO */}
      <div id="pro">
        {state.pro.active ? (
          <section className="pro-surface-premium rounded-[28px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl pro-pill-glass flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-[#38BDF8]" />
              </div>
              <div>
                <span className="px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-emerald-200 text-xs font-bold">
                  {state.pro.status === "trialing"
                    ? "Prueba gratuita 3 meses activa"
                    : "Suscripción PRO activa"}
                </span>
                <h2 className="font-display text-2xl font-bold text-white mt-2">
                  GarajeBox PRO desbloqueado
                </h2>
                <p className="text-xs text-white/75 mt-1">
                  Acceso completo a Guía DIY IA, análisis de pólizas,
                  troubleshooting, escáner de tickets, pasaporte QR y tasación.
                  {state.pro.trialEnd
                    ? ` Fin del periodo de prueba: ${formatShortDate(
                        state.pro.trialEnd
                      )}.`
                    : ""}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              {state.pro.mode === "stripe" && (
                <button
                  type="button"
                  onClick={handleOpenStripePortal}
                  className="pro-pill-glass px-4 py-2 rounded-full text-xs font-semibold"
                >
                  Gestionar en Stripe
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  setProState({ active: false, status: "canceled" })
                }
                className="px-4 py-2 rounded-full bg-red-500/20 border border-red-400/30 text-red-200 text-xs font-semibold"
              >
                Desactivar prueba PRO
              </button>
            </div>
          </section>
        ) : (
          <ProPaywallCard
            featureTitle="Activa GarajeBox PRO — 3 meses gratis, luego 2,99 €/mes"
            featureDescription="Desbloquea todas las herramientas con Inteligencia Artificial de Gemini. Pruébalo 90 días gratis con Stripe en modo prueba."
          />
        )}
      </div>

      <LegalFooter />
    </AppShell>
  );
}

export default function CuentaPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Cuenta y PRO">
          <div className="h-48 rounded-[24px] bg-surface-container animate-pulse" />
        </AppShell>
      }
    >
      <CuentaContent />
    </Suspense>
  );
}
