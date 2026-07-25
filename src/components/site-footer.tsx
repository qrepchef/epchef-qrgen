import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-border py-8 text-sm text-muted">
      <div className="mx-auto max-w-6xl px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div>QRGen · qr.chefemanuelepittalis.com · © {new Date().getFullYear()}</div>
        <nav className="flex items-center gap-4">
          <Link href="/privacy" className="hover:text-fg">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-fg">
            Termini
          </Link>
          <a href="mailto:gmwebdesigner1@gmail.com" className="hover:text-fg">
            Contatti
          </a>
        </nav>
      </div>
    </footer>
  );
}
