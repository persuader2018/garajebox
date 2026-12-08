import Link from "next/link";

export default function CookiesPage() {
  return (
    <main className="max-w-3xl mx-auto px-5 py-10 space-y-4">
      <Link href="/" className="text-xs font-semibold text-secondary underline">
        ← Volver a GarajeBox
      </Link>
      <h1 className="font-headline text-3xl font-bold">Política de Cookies</h1>
      <p className="text-sm text-on-surface-variant">
        GarajeBox utiliza exclusivamente almacenamiento local técnico del
        navegador (`localStorage`) y cookies de sesión imprescindibles cuando
        activas la sincronización con Supabase o realizas un pago en Stripe. No
        utilizamos cookies publicitarias ni vendemos datos a terceros.
      </p>
    </main>
  );
}
