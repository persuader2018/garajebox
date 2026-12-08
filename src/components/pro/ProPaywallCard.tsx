"use client";

import React, { useState } from "react";
import { Check, CreditCard, Lock, Sparkles } from "lucide-react";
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
    const chosenEmail = (authUser?.email || emailInput || "conductor@garajebox.es").trim();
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
    <section className="rounded-[24px] border-2 border-secondary/40 bg-surface-container-lowest p-6 lg:p-8 flex flex-col gap-5 animate-surface-enter">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-full bg-secondary text-on-secondary flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-secondary/15 text-secondary text-xs font-bold">
                GarajeBox PRO · IA con Gemini
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-success/15 text-success text-xs font-bold">
                3 meses gratis · luego 2,99 €/mes
              </span>
            </div>
            <h2 className="font-headline text-2xl font-bold text-on-surface mt-2">
              {featureTitle}
            </h2>
            <p className="text-sm text-on-surface-variant mt-1 max-w-2xl">
              {featureDescription}
            </p>
          </div>
        </div>
        <div className="rounded-2xl bg-surface-container-low px-4 py-3 text-right shrink-0">
          <p className="text-xs text-on-surface-variant">Primeros 90 días</p>
          <p className="font-mono text-2xl font-bold text-success tabular-nums">
            0,00 €
          </p>
          <p className="font-mono text-xs text-on-surface-variant tabular-nums">
            Después 2,99 €/mes
          </p>
        </div>
      </div>

      {!compact && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-sm">
          {[
            "Guía DIY paso a paso + piezas Autodoc/Amazon + YouTube",
            "Análisis automático de póliza de seguro (qué te cubre)",
            "Diagnóstico guiado de averías (troubleshooting IA)",
            "Escáner automático de facturas y tickets por foto",
            "Pasaporte verificable con IA + enlace y código QR",
            "Tasación IA y comparativa de cambio con presupuesto extra",
          ].map((item) => (
            <div
              key={item}
              className="flex items-start gap-2 rounded-2xl bg-surface-container-low px-3.5 py-2.5"
            >
              <Check className="w-4 h-4 text-success shrink-0 mt-0.5" />
              <span className="text-xs text-on-surface font-medium">{item}</span>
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
            placeholder="Tu correo para la prueba PRO (ej. carlos@garajebox.es)"
            className="flex-1 rounded-full border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm text-on-surface focus:outline-none focus:border-secondary"
          />
        )}
        <button
          type="button"
          disabled={loading || state.pro.active}
          onClick={handleCheckout}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-secondary text-on-secondary font-semibold text-sm hover:opacity-95 transition-transform duration-150 active:scale-[0.98] disabled:opacity-60"
        >
          <CreditCard className="w-4 h-4" />
          <span>
            {loading
              ? "Abriendo pasarela de prueba..."
              : "Activar 3 meses gratis con Stripe"}
          </span>
        </button>
      </div>

      <p className="text-xs text-on-surface-variant flex items-center gap-1.5">
        <Lock className="w-3.5 h-3.5 shrink-0" />
        <span>
          Modo prueba activo: usa la tarjeta simulada{" "}
          <strong className="font-mono text-on-surface">
            4242 4242 4242 4242
          </strong>{" "}
          (cualquier fecha futura y CVC). Cancela en 1 clic cuando quieras.
        </span>
      </p>

      {error && (
        <p className="text-xs font-semibold text-error bg-error-container px-4 py-2 rounded-full">
          {error}
        </p>
      )}
    </section>
  );
}
