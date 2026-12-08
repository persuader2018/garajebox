"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CreditCard, Lock, ShieldCheck } from "lucide-react";

function StripeTestCheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [fallbackSessionId] = useState(() => `sim_cs_${Date.now()}`);
  const sessionId = searchParams.get("session_id") || fallbackSessionId;
  const emailParam = searchParams.get("email") || "conductor@garajebox.es";

  const [cardNumber, setCardNumber] = useState("4242 4242 4242 4242");
  const [expiry, setExpiry] = useState("12/29");
  const [cvc, setCvc] = useState("424");
  const [name, setName] = useState("Carlos Ruiz");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handlePay = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const clean = cardNumber.replace(/\s+/g, "");
    if (clean !== "4242424242424242") {
      setError(
        "En modo prueba usa la tarjeta simulada 4242 4242 4242 4242."
      );
      return;
    }
    setLoading(true);
    setTimeout(() => {
      router.push(
        `/cuenta?checkout=success&session_id=${encodeURIComponent(
          sessionId
        )}&email=${encodeURIComponent(emailParam)}#pro`
      );
    }, 500);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-3xl grid grid-cols-1 md:grid-cols-12 rounded-[24px] overflow-hidden border border-outline-variant bg-surface-container-lowest shadow-lg">
        {/* Columna resumen */}
        <div className="md:col-span-5 bg-surface-container-low p-6 flex flex-col justify-between gap-6 border-b md:border-b-0 md:border-r border-outline-variant">
          <div>
            <Link
              href="/cuenta#pro"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant hover:text-on-surface"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver a GarajeBox</span>
            </Link>
            <div className="mt-5 flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-warning text-on-warning text-[11px] font-bold">
                MODO PRUEBA STRIPE
              </span>
            </div>
            <h1 className="font-headline text-2xl font-bold text-on-surface mt-3">
              GarajeBox PRO
            </h1>
            <p className="font-mono text-3xl font-extrabold text-success mt-2 tabular-nums">
              0,00 € hoy
            </p>
            <p className="text-xs text-on-surface-variant mt-1">
              Prueba gratuita de 3 meses (90 días). Después 2,99 €/mes. Cancela
              cuando quieras antes de que termine la prueba.
            </p>
          </div>

          <div className="rounded-2xl bg-surface-container-lowest p-3.5 border border-outline-variant text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Cuenta</span>
              <span className="font-semibold">{emailParam}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Hoy</span>
              <span className="font-mono font-bold text-success">0,00 €</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Tras 3 meses</span>
              <span className="font-mono font-semibold">2,99 €/mes</span>
            </div>
          </div>
        </div>

        {/* Columna tarjeta de prueba */}
        <form
          onSubmit={handlePay}
          className="md:col-span-7 p-6 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-lg font-bold text-on-surface">
              Tarjeta de prueba
            </h2>
            <ShieldCheck className="w-5 h-5 text-success" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1">
              Número de tarjeta (simulada)
            </label>
            <div className="relative">
              <input
                type="text"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-4 py-2.5 pr-10 font-mono text-sm"
                required
              />
              <CreditCard className="w-4 h-4 text-on-surface-variant absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Caducidad
              </label>
              <input
                type="text"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 font-mono text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                CVC
              </label>
              <input
                type="text"
                value={cvc}
                onChange={(e) => setCvc(e.target.value)}
                className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 font-mono text-sm"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1">
              Titular de la tarjeta
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm"
              required
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-error bg-error-container px-4 py-2 rounded-full">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-secondary text-on-secondary text-sm font-semibold mt-1"
          >
            {loading ? "Activando prueba PRO..." : "Iniciar prueba gratis de 3 meses"}
          </button>

          <p className="text-[11px] text-on-surface-variant flex items-center justify-center gap-1">
            <Lock className="w-3 h-3" />
            <span>Pago simulado sin cargo real (tarjeta 4242 4242 4242 4242).</span>
          </p>
        </form>
      </div>
    </div>
  );
}

export default function StripeTestCheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <StripeTestCheckoutContent />
    </Suspense>
  );
}
