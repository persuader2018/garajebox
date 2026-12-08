"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Car, CheckCircle2, Eye, EyeOff, Sparkles } from "lucide-react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const supabaseConfigured = isSupabaseConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      router.push("/");
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) throw err;
        router.push("/?welcome=1");
      } else {
        const { error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (err) throw err;
        setMessage(
          "Cuenta creada. Si tu proyecto requiere confirmación, revisa tu correo electrónico."
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo completar el acceso."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/cuenta`,
      },
    });
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 p-4 lg:p-6 gap-6">
      {/* Mitad izquierda: escaparate visual animado (fiel a Stitch) */}
      <section className="lg:col-span-7 relative rounded-[32px] overflow-hidden bg-[#1A1C1D] text-white min-h-[340px] lg:min-h-[640px] flex flex-col justify-between p-6 lg:p-10">
        <img
          src="/images/login-hero.jpg"
          alt="GarajeBox vehículo deportivo"
          className="absolute inset-0 w-full h-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#121315] via-[#121315]/45 to-black/25" />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center">
              <Car className="w-5 h-5" />
            </div>
            <span className="font-headline text-xl font-bold">GarajeBox</span>
          </div>
          <span className="px-3 py-1 rounded-full bg-black/50 backdrop-blur-md font-mono text-xs">
            MÓVIL · WEB · SUPABASE
          </span>
        </div>

        <div className="relative z-10 flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-[#1A1C1D] text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#0F766E]" />
              Mantenimiento al día
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-[#1A1C1D] text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-[#006398]" />
              Guía IA DIY · Autodoc
            </span>
            <span className="px-3 py-1.5 rounded-full bg-[#95002A] text-white font-mono text-xs font-semibold">
              0,19 €/km
            </span>
          </div>

          <h1 className="font-headline text-3xl sm:text-5xl font-extrabold leading-tight">
            Tu coche y tu moto, sin papeles ni líos.
          </h1>
          <p className="text-sm sm:text-base text-white/85 max-w-xl">
            Controla revisiones, facturas, seguros, IVTM, averías y el pasaporte
            de venta desde cualquier dispositivo.
          </p>
        </div>
      </section>

      {/* Mitad derecha: acceso */}
      <main className="lg:col-span-5 flex items-center justify-center">
        <div className="w-full max-w-md card-organic p-6 sm:p-8 flex flex-col gap-5">
          <div>
            <h2 className="font-headline text-2xl font-bold text-on-surface">
              Bienvenido a tu garaje
            </h2>
            <p className="text-xs text-on-surface-variant mt-1">
              Sincroniza tus vehículos en la nube o entra directamente en modo
              local.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-surface-container">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`py-2 rounded-full text-xs font-semibold transition-colors ${
                mode === "login"
                  ? "bg-surface-container-lowest text-on-surface"
                  : "text-on-surface-variant"
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`py-2 rounded-full text-xs font-semibold transition-colors ${
                mode === "signup"
                  ? "bg-surface-container-lowest text-on-surface"
                  : "text-on-surface-variant"
              }`}
            >
              Crear cuenta
            </button>
          </div>

          {supabaseConfigured ? (
            <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  required
                  className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Contraseña
                </label>
                <div className="relative">
                  <input
                    type={showPass ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    required
                    className="w-full rounded-2xl border border-outline-variant bg-surface-container-low px-4 py-2.5 pr-11 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
                    aria-label="Mostrar u ocultar contraseña"
                  >
                    {showPass ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <p className="text-xs font-semibold text-error bg-error-container px-4 py-2 rounded-full">
                  {error}
                </p>
              )}
              {message && (
                <p className="text-xs font-semibold text-success bg-success/15 px-4 py-2 rounded-full">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-full bg-primary text-on-primary text-sm font-semibold"
              >
                {loading
                  ? "Conectando..."
                  : mode === "login"
                  ? "Entrar a mi garaje"
                  : "Registrarme"}
              </button>

              <button
                type="button"
                onClick={handleGoogleLogin}
                className="w-full py-2.5 rounded-full bg-surface-container text-on-surface text-xs font-semibold"
              >
                Continuar con Google
              </button>
            </form>
          ) : (
            <div className="rounded-2xl bg-surface-container-low border border-outline-variant p-4 text-xs text-on-surface-variant">
              La sincronización en Supabase se activará en cuanto añadas las
              variables de tu proyecto en <code>.env.local</code> o Vercel.
              Mientras tanto puedes usar la app completa en este dispositivo.
            </div>
          )}

          <div className="pt-2 border-t border-outline-variant flex flex-col gap-2">
            <Link
              href="/?welcome=1"
              className="w-full py-3 rounded-full bg-surface-container-low border border-outline-variant text-on-surface text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-surface-container"
            >
              <span>Entrar en modo local sin registro</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
