"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Car, Cloud, Eye, EyeOff, ShieldCheck, Sparkles } from "lucide-react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase";
import { useGarage } from "@/lib/store";
import { LegalFooter } from "@/components/LegalFooter";

export default function LoginPage() {
  const router = useRouter();
  const { authUser, authLoading } = useGarage();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const supabaseConfigured = isSupabaseConfigured();

  useEffect(() => {
    if (!authLoading && authUser) {
      router.replace("/");
    }
  }, [authLoading, authUser, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("El servicio de cuentas no está disponible en este momento.");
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
        router.replace("/?welcome=1");
      } else {
        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (err) throw err;
        if (data.session) {
          router.replace("/?welcome=1");
          return;
        }
        setMessage(
          "Cuenta creada. Revisa tu correo electrónico para confirmar el registro y entra con tu contraseña."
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
        redirectTo: `${window.location.origin}/?welcome=1`,
      },
    });
  };

  return (
    <div className="min-h-screen flex flex-col justify-between p-4 sm:p-6 lg:p-8 safe-top-bar max-w-[1160px] mx-auto gap-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch flex-1">
        {/* Escaparate visual limpio estilo Apple */}
        <section className="lg:col-span-7 relative rounded-[32px] overflow-hidden bg-[#121318] text-white min-h-[280px] lg:min-h-[580px] flex flex-col justify-between p-6 lg:p-10">
          <img
            src="/images/login-hero.jpg"
            alt="GarajeBox vehículo"
            className="absolute inset-0 w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C10] via-[#0B0C10]/55 to-black/25" />

          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-primary text-on-primary flex items-center justify-center shadow-sm">
                <Car className="w-5 h-5" />
              </div>
              <span className="font-display text-xl font-bold tracking-tight">
                GarajeBox
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-[11px] font-semibold">
              <Cloud className="w-3.5 h-3.5" />
              <span>Guardado online</span>
            </span>
          </div>

          <div className="relative z-10 flex flex-col gap-3.5">
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 text-[#1D1D1F] text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                Todas las funciones IA incluidas
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 text-[#1D1D1F] text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-secondary" />
                Móvil y navegador sincronizados
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Tu garaje, en cualquier dispositivo.
            </h1>
            <p className="text-sm sm:text-base text-white/80 max-w-lg leading-relaxed">
              Controla revisiones, facturas, seguros, impuestos, averías y
              tasación. Todo se guarda automáticamente en tu cuenta.
            </p>
          </div>
        </section>

        {/* Acceso obligatorio con cuenta */}
        <main className="lg:col-span-5 flex items-center justify-center">
          <div className="w-full max-w-md card-organic p-6 sm:p-8 flex flex-col gap-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-on-surface">
                Accede a tu garaje
              </h2>
              <p className="text-xs text-on-surface-variant mt-1">
                Inicia sesión o regístrate gratis para guardar tus vehículos
                online en móvil y web sin perder nada.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-surface-container">
              <button
                type="button"
                onClick={() => setMode("login")}
                className={`py-2 rounded-full text-xs font-semibold transition-colors ${
                  mode === "login"
                    ? "bg-surface-container-lowest text-on-surface shadow-xs"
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
                    ? "bg-surface-container-lowest text-on-surface shadow-xs"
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
                  <p className="text-xs font-semibold text-error bg-error/10 border border-error/20 px-4 py-2.5 rounded-2xl">
                    {error}
                  </p>
                )}
                {message && (
                  <p className="text-xs font-semibold text-success bg-success/15 px-4 py-2.5 rounded-2xl">
                    {message}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-full bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors"
                >
                  {loading
                    ? "Conectando..."
                    : mode === "login"
                    ? "Entrar a mi garaje"
                    : "Crear mi cuenta"}
                </button>

                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  className="w-full py-2.5 rounded-full bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high transition-colors"
                >
                  Continuar con Google
                </button>
              </form>
            ) : (
              <div className="rounded-2xl bg-surface-container-low border border-outline-variant p-4 text-xs text-on-surface-variant">
                Falta configurar las variables de Supabase para conectar el
                acceso online.
              </div>
            )}
          </div>
        </main>
      </div>

      <LegalFooter />
    </div>
  );
}
