import Link from "next/link";

export default function TerminosPage() {
  return (
    <main className="max-w-3xl mx-auto px-5 py-10 space-y-4">
      <Link href="/" className="text-xs font-semibold text-secondary underline">
        ← Volver a GarajeBox
      </Link>
      <h1 className="font-headline text-3xl font-bold">Términos de Uso</h1>
      <p className="text-sm text-on-surface-variant">
        GarajeBox ofrece herramientas de organización personal de vehículos y
        módulos orientativos con Inteligencia Artificial (GarajeBox PRO). Las
        guías DIY, diagnósticos de averías, análisis de pólizas y tasaciones son
        orientativos y no sustituyen la inspección de un taller autorizado ni la
        letra oficial de tu contrato de seguro.
      </p>
      <p className="text-sm text-on-surface-variant">
        La suscripción GarajeBox PRO incluye 3 meses de prueba gratuita y pasa a
        2,99 €/mes IVA incluido salvo cancelación previa desde Cuenta o el
        portal de Stripe.
      </p>
    </main>
  );
}
