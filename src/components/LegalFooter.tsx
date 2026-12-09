import Link from "next/link";

export function LegalFooter() {
  return (
    <footer className="no-print border-t border-outline-variant pt-5 pb-3 text-[11px] text-on-surface-variant flex flex-col sm:flex-row items-center justify-between gap-3 text-center">
      <p>GarajeBox · Tus vehículos siempre sincronizados online</p>
      <nav
        aria-label="Enlaces legales"
        className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5"
      >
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
      </nav>
    </footer>
  );
}
