"use client";

import React, { useState } from "react";
import { Check, CreditCard, Crown, Lock, Sparkles } from "lucide-react";
import { useGarage } from "@/lib/store";

interface ProPaywallCardProps {
  featureTitle: string;
  featureDescription: string;
  compact?: boolean;
}

export function ProPaywallCard({
  featureTitle,
  featureDescription,
  compact = false,
}: ProPaywallCardProps) {
  const { state, authUser } = useGarage();
  const [emailInput, setEmailInput] = useState(authUser?.email || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCheckout = async () => {
    setError(null);
    const chosenEmail = (
      authUser?.email ||
      emailInput ||
      "conductor@garajebox.es"
    ).trim();
    if (!chosenEmail.includes("@")) {
      setError("Introduce un correo electrónico válido para la prueba PRO.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: chosenEmail,
          userId: authUser?.id || "local-demo",
        }),
      });
      const json = (await res.json()) as {
        url?: string;
        error?: string;
      };
      if (!res.ok || !json.url) {
        throw new Error(json.error || "No se pudo abrir la pasarela de pago.");
      }
      window.location.href = json.url;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error iniciando suscripción."
      );
      setLoading(false);
    }
  };

  return (
    <section className="pro-surface-premium rounded-[28px] p-6 sm:p-8 flex flex-col gap-6 animate-surface-enter">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl pro-pill-glass flex items-center justify-center shrink-0">
            <Crown className="w-6 h-6 text-[#38BDF8]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="pro-pill-glass px-3 py-1 rounded-full text-[11px] font-bold tracking-wide inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#38BDF8]" />
                <span>GarajeBox PRO</span>
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-emerald-200 text-[11px] font-bold">
                3 meses gratis · luego 2,99 €/mes
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-3 tracking-tight">
              {featureTitle}
            </h2>
            <p className="text-sm text-white/75 mt-1.5 max-w-2xl leading-relaxed">
              {featureDescription}
            </p>
          </div>
        </div>

        <div className="pro-pill-glass rounded-2xl px-4 py-3 text-left sm:text-right shrink-0">
          <p className="text-[11px] text-white/70">Primeros 90 días</p>
          <p className="font-mono text-2xl font-bold text-emerald-300 tabular-nums">
            0,00 €
          </p>
          <p className="font-mono text-xs text-white/65 tabular-nums">
            Después 2,99 €/mes
          </p>
        </div>
      </div>

      {!compact && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-sm">
          {[
            "Guía DIY paso a paso + recambios Autodoc y Amazon",
            "Análisis automático de tu póliza con IA",
            "Diagnóstico guiado de averías (Troubleshooting)",
            "Escáner instantáneo de tickets y facturas",
            "Pasaporte verificable con enlace y código QR",
            "Tasación inteligente y comparador de cambio",
          ].map((item) => (
            <div
              key={item}
              className="pro-pill-glass rounded-2xl px-3.5 py-2.5 flex items-start gap-2"
            >
              <Check className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
              <span className="text-xs text-white/90 font-medium leading-snug">
                {item}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
        {!authUser && (
          <input
            type="email"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="Tu correo para la prueba PRO"
            className="flex-1 rounded-full border border-white/20 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-white/50"
          />
        )}
        <button
          type="button"
          disabled={loading || state.pro.active}
          onClick={handleCheckout}
          className="pro-btn-premium inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-sm disabled:opacity-60 touch-manipulation"
        >
          <CreditCard className="w-4 h-4" />
          <span>
            {loading
              ? "Abriendo Stripe..."
              : "Probar 3 meses gratis"}
          </span>
        </button>
      </div>

      <p className="text-xs text-white/65 flex items-center gap-1.5">
        <Lock className="w-3.5 h-3.5 shrink-0" />
        <span>
          Modo prueba activo: usa la tarjeta simulada{" "}
          <strong className="font-mono text-white">4242 4242 4242 4242</strong>.
          Cancela en 1 clic cuando quieras.
        </span>
      </p>

      {error && (
        <p className="text-xs font-semibold text-red-200 bg-red-900/50 border border-red-400/30 px-4 py-2 rounded-full">
          {error}
        </p>
      )}
    </section>
  );
}
