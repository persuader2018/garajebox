import Link from "next/link";

export default function PrivacidadPage() {
  return (
    <main className="max-w-3xl mx-auto px-5 py-10 space-y-4">
      <Link href="/" className="text-xs font-semibold text-secondary underline">
        ← Volver a GarajeBox
      </Link>
      <h1 className="font-headline text-3xl font-bold">Política de Privacidad</h1>
      <p className="text-sm text-on-surface-variant">
        En GarajeBox tus datos de vehículos, mantenimientos, pólizas, gastos y
        fotos se almacenan por defecto en tu propio dispositivo. Si decides
        iniciar sesión con Supabase, se guardan cifrados en tu cuenta privada
        para sincronizarlos entre tus dispositivos.
      </p>
      <p className="text-sm text-on-surface-variant">
        Cuando utilizas funciones de Inteligencia Artificial PRO, únicamente se
        envían los datos o documentos de esa consulta concreta a la API de
        Google Gemini para generar la guía, diagnóstico o pasaporte solicitado.
        Puedes exportar o eliminar toda tu información en cualquier momento desde{" "}
        <Link href="/cuenta" className="underline text-primary">
          Cuenta y Copias
        </Link>{" "}
        o{" "}
        <Link href="/legal/baja-cuenta" className="underline text-primary">
          Baja de cuenta
        </Link>
        .
      </p>
    </main>
  );
}
