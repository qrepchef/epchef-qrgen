import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";

export const metadata = {
  title: "Termini di Servizio — QRGen",
  description: "Termini e condizioni d'uso del servizio QRGen.",
};

const LAST_UPDATED = "22 giugno 2026";

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border">
        <nav className="mx-auto max-w-3xl px-6 h-16 flex items-center justify-between">
          <Link href="/" className="font-semibold">
            ← QRGen
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/privacy" className="text-muted hover:text-fg">
              Privacy
            </Link>
            <Link href="/login" className="text-muted hover:text-fg">
              Accedi
            </Link>
          </div>
        </nav>
      </header>

      <main className="flex-1 mx-auto max-w-3xl w-full px-6 py-12">
        <h1 className="text-3xl font-bold">Termini di Servizio</h1>
        <p className="text-sm text-muted mt-2">Ultimo aggiornamento: {LAST_UPDATED}</p>

        <div className="mt-8 space-y-6 text-[15px] leading-relaxed">
          <section>
            <h2 className="text-xl font-semibold mb-2">1. Oggetto del servizio</h2>
            <p>
              QRGen è un servizio web di generazione di QR code statici e dinamici con tracciamento delle scansioni e
              analytics aggregate. Il servizio è offerto da <strong>Giovanni Murgia</strong> (di seguito &quot;Fornitore&quot;),
              email{" "}
              <a href="mailto:gmwebdesigner1@gmail.com" className="text-accent hover:underline">
                gmwebdesigner1@gmail.com
              </a>
              .
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-2">2. Accettazione</h2>
            <p>
              Registrandoti e utilizzando QRGen dichiari di aver letto, compreso e accettato i presenti Termini e la{" "}
              <Link href="/privacy" className="text-accent hover:underline">
                Privacy Policy
              </Link>
              . Se non sei d&apos;accordo non utilizzare il servizio.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-2">3. Account</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>Devi fornire informazioni veritiere al momento della registrazione.</li>
              <li>Sei responsabile della riservatezza della tua password e di tutte le attività compiute dal tuo account.</li>
              <li>Comunica immediatamente al Fornitore qualsiasi uso non autorizzato del tuo account.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-2">4. Uso accettabile</h2>
            <p>È vietato utilizzare QRGen per:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Diffondere contenuti illegali, diffamatori, osceni o lesivi di diritti altrui</li>
              <li>Phishing, malware, frode o pratiche ingannevoli</li>
              <li>Spam o invio massivo non sollecitato</li>
              <li>Violare la proprietà intellettuale di terzi</li>
              <li>Tentare di compromettere l&apos;integrità o la sicurezza del servizio (scraping massivo, attacchi DDoS, exploit)</li>
            </ul>
            <p className="mt-2">
              Il Fornitore si riserva il diritto di sospendere o cancellare account che violino tali regole, senza preavviso e senza obbligo di rimborso.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-2">5. Responsabilità dei contenuti</h2>
            <p>
              I QR code che generi puntano a URL o contenuti scelti da te. <strong>Sei il solo responsabile</strong>{" "}
              dei contenuti delle destinazioni a cui i tuoi QR rimandano. Il Fornitore non controlla preventivamente
              tali destinazioni ma può, su segnalazione, disattivare QR che violino la legge o i presenti termini.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-2">6. Disponibilità del servizio</h2>
            <p>
              Il Fornitore si impegna a garantire il miglior uptime possibile ma il servizio è fornito{" "}
              <strong>&quot;as is&quot;</strong> senza SLA garantito. Possono verificarsi interruzioni dovute a
              manutenzione, problemi di fornitori terzi (Vercel, Neon, Resend) o cause di forza maggiore. Il
              Fornitore non risponde per danni derivanti da inaccessibilità temporanea.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-2">7. Limitazione di responsabilità</h2>
            <p>
              Nei limiti consentiti dalla legge, la responsabilità complessiva del Fornitore nei tuoi confronti per
              qualsiasi causa è limitata a quanto eventualmente pagato per il servizio nei 12 mesi precedenti.
              Il Fornitore non risponde di danni indiretti, mancato guadagno, perdita di dati o di clientela.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-2">8. Cancellazione</h2>
            <p>
              Puoi cancellare il tuo account in qualsiasi momento scrivendo a{" "}
              <a href="mailto:gmwebdesigner1@gmail.com" className="text-accent hover:underline">
                gmwebdesigner1@gmail.com
              </a>
              . La cancellazione comporta l&apos;eliminazione di tutti i QR code, statistiche di scansione e dati
              dell&apos;account, in modo irreversibile.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-2">9. Modifiche ai Termini</h2>
            <p>
              Il Fornitore può modificare i presenti Termini in qualsiasi momento. Le modifiche significative
              saranno notificate via email almeno 14 giorni prima della loro efficacia. L&apos;uso continuato del
              servizio dopo l&apos;entrata in vigore costituisce accettazione delle modifiche.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-2">10. Legge applicabile e foro</h2>
            <p>
              I presenti Termini sono regolati dalla legge italiana. Per ogni controversia è competente in via
              esclusiva il foro del luogo di residenza del consumatore, ove applicabile, o il foro di Cagliari per i
              rapporti business-to-business.
            </p>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
