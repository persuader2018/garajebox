import Link from "next/link";

export function LegalFooter() {
  return (
    <footer className="no-print border-t border-outline-variant mt-8 pt-5 pb-4 text-xs text-on-surface-variant flex flex-wrap items-center justify-between gap-3">
      <p>GarajeBox · Gestión inteligente de vehículos (Coches y Motos)</p>
      <div className="flex flex-wrap items-center gap-4">
        <Link href="/legal/privacidad" className="hover:text-on-surface">
          Privacidad
        </Link>
        <Link href="/legal/terminos" className="hover:text-on-surface">
          Términos
        </Link>
        <Link href="/legal/cookies" className="hover:text-on-surface">
          Cookies
        </Link>
        <Link href="/legal/aviso-legal" className="hover:text-on-surface">
          Aviso legal
        </Link>
        <Link href="/legal/baja-cuenta" className="hover:text-on-surface">
          Baja de cuenta
        </Link>
      </div>
    </footer>
  );
}
