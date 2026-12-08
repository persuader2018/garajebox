import Link from "next/link";

export default function AvisoLegalPage() {
  return (
    <main className="max-w-3xl mx-auto px-5 py-10 space-y-4">
      <Link href="/" className="text-xs font-semibold text-secondary underline">
        ← Volver a GarajeBox
      </Link>
      <h1 className="font-headline text-3xl font-bold">Aviso Legal</h1>
      <p className="text-sm text-on-surface-variant">
        GarajeBox es una aplicación de gestión vehicular multi-dispositivo
        preparada para su uso web, PWA y Android. Para soporte o incidencias
        relacionadas con tus datos, utiliza el apartado Cuenta y Copias dentro de
        la propia aplicación.
      </p>
    </main>
  );
}
