"use client";

import React, { useState } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { useGarage } from "@/lib/store";

export default function BajaCuentaPage() {
  const { authUser, signOutCloud, clearAllToEmpty } = useGarage();
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleDeleteAll = async () => {
    if (
      !window.confirm(
        "¿Seguro que quieres borrar todos tus datos locales y tu cuenta en la nube? Esta acción no se puede deshacer."
      )
    ) {
      return;
    }
    setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const session = supabase
        ? (await supabase.auth.getSession()).data.session
        : null;

      await fetch("/api/account/delete", {
        method: "POST",
        headers: session?.access_token
          ? { Authorization: `Bearer ${session.access_token}` }
          : undefined,
      });

      window.localStorage.removeItem("garajebox_state_v1");
      window.localStorage.removeItem("garajebox_state_v2");
      clearAllToEmpty();
      if (authUser) await signOutCloud();
      setStatus("Todos tus datos y tu cuenta han sido eliminados.");
    } catch {
      setStatus("No se pudo completar la baja automática.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-3xl mx-auto px-5 py-10 space-y-5">
      <Link href="/" className="text-xs font-semibold text-secondary underline">
        ← Volver a GarajeBox
      </Link>
      <h1 className="font-headline text-3xl font-bold">
        Eliminación de cuenta y datos
      </h1>
      <p className="text-sm text-on-surface-variant">
        Desde esta página puedes solicitar y ejecutar el borrado completo de tus
        vehículos, adjuntos, suscripción y cuenta de usuario tanto en este
        dispositivo como en Supabase (requisito de Google Play).
      </p>
      <button
        type="button"
        disabled={loading}
        onClick={handleDeleteAll}
        className="px-6 py-3 rounded-full bg-error text-on-error text-sm font-semibold"
      >
        {loading
          ? "Eliminando datos..."
          : "Eliminar mi cuenta y todos mis datos"}
      </button>
      {status && (
        <p className="text-sm font-semibold text-success">{status}</p>
      )}
    </main>
  );
}
