import Link from "next/link";
import { auth } from "@/lib/auth";
import { SiteFooter } from "@/components/site-footer";

export default async function LandingPage() {
  const session = await auth();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border">
        <nav className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <Logo />
            <span>QRGen</span>
          </Link>
          <div className="flex items-center gap-2">
            {session ? (
              <Link href="/dashboard" className="btn btn-primary">
                Dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn btn-ghost">
                  Accedi
                </Link>
                <Link href="/register" className="btn btn-primary">
                  Inizia gratis
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-6 py-24 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/10 text-accent text-xs font-medium mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" /> QR code statici e dinamici
          </div>
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight max-w-3xl mx-auto leading-[1.05]">
            QR code che <span className="text-accent">non scadono mai</span>.
          </h1>
          <p className="mt-6 text-lg text-muted max-w-2xl mx-auto">
            Crea QR code professionali con il tuo logo. Monitora ogni singola scansione — dispositivo,
            paese, browser — in tempo reale. Modifica la destinazione senza ristampare.
          </p>
          <div className="mt-10 flex items-center justify-center gap-3">
            <Link href={session ? "/dashboard" : "/register"} className="btn btn-primary px-5 py-2.5 text-base">
              Crea il tuo primo QR
            </Link>
            <Link href="#features" className="btn btn-secondary px-5 py-2.5 text-base">
              Scopri le funzionalità
            </Link>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl px-6 pb-24 grid md:grid-cols-3 gap-6">
          <Feature
            title="QR Code Dinamici"
            body="Cambia l'URL di destinazione in qualsiasi momento — il tuo QR stampato continua a funzionare. Perfetto per menù, manifesti e packaging."
          />
          <Feature
            title="Analitiche in Tempo Reale"
            body="Vedi ogni scansione con paese, città, dispositivo, sistema operativo e browser. Grafici, mappe ed export CSV inclusi."
          />
          <Feature
            title="Design Personalizzato"
            body="Colori a scelta, moduli arrotondati, gradienti e un logo al centro. Esportazione PNG ad alta risoluzione."
          />
          <Feature
            title="Accorciatore di URL"
            body={`Short link integrati sul tuo dominio (${process.env.SHORT_DOMAIN ?? "gmw.qr"}/q/abc). Tracciali come scansioni QR.`}
          />
          <Feature
            title="Privacy al Primo Posto"
            body="Gli IP vengono hashati con SHA-256 salato. La geolocalizzazione è approssimativa. Conforme al GDPR di default."
          />
          <Feature
            title="Tanti Tipi di Contenuto"
            body="URL, vCard, WiFi, email, telefono, SMS, WhatsApp — tutto in un unico posto con encoding intelligente."
          />
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function Logo() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      <rect x="14" y="14" width="3" height="3" fill="currentColor" />
      <rect x="18" y="18" width="3" height="3" fill="currentColor" />
      <rect x="14" y="18" width="3" height="3" fill="currentColor" />
      <rect x="18" y="14" width="3" height="3" fill="currentColor" />
    </svg>
  );
}

function Feature({ title, body }: { title: string; body: string }) {
  return (
    <div className="card p-6">
      <h3 className="font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted leading-relaxed">{body}</p>
    </div>
  );
}
