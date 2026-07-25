import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";

export const metadata = {
  title: "Privacy Policy — QRGen",
  description: "Informativa privacy GDPR del servizio QRGen di Giovanni Murgia.",
};

const LAST_UPDATED = "22 giugno 2026";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border">
        <nav className="mx-auto max-w-3xl px-6 h-16 flex items-center justify-between">
          <Link href="/" className="font-semibold">
            ← QRGen
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/terms" className="text-muted hover:text-fg">
              Termini
            </Link>
            <Link href="/login" className="text-muted hover:text-fg">
              Accedi
            </Link>
          </div>
        </nav>
      </header>

      <main className="flex-1 mx-auto max-w-3xl w-full px-6 py-12">
        <h1 className="text-3xl font-bold">Informativa sulla Privacy</h1>
        <p className="text-sm text-muted mt-2">Ultimo aggiornamento: {LAST_UPDATED}</p>

        <div className="prose-custom mt-8 space-y-6 text-[15px] leading-relaxed">
          <section>
            <h2 className="text-xl font-semibold mb-2">1. Titolare del trattamento</h2>
            <p>
              Il titolare del trattamento dei dati personali raccolti tramite QRGen è <strong>Giovanni Murgia</strong>{" "}
              (di seguito "Titolare"), contattabile all&apos;indirizzo{" "}
              <a href="mailto:gmwebdesigner1@gmail.com" className="text-accent hover:underline">
                gmwebdesigner1@gmail.com
              </a>
              .
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-2">2. Dati raccolti</h2>
            <p>QRGen tratta due categorie di dati:</p>
            <h3 className="font-semibold mt-4 mb-1">2.1 Dati di account (utenti registrati)</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>Indirizzo email</li>
              <li>Nome (facoltativo)</li>
              <li>Password (memorizzata cifrata con bcrypt, mai in chiaro)</li>
              <li>Cookie di sessione strettamente necessario per mantenerti autenticato</li>
            </ul>

            <h3 className="font-semibold mt-4 mb-1">2.2 Dati di scansione (chiunque scansiona un QR dinamico)</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>
                Indirizzo IP <strong>pseudoanonimizzato</strong> tramite hash SHA-256 con sale segreto: non è possibile risalire all&apos;IP originale
              </li>
              <li>User agent del browser</li>
              <li>Tipo di dispositivo (mobile / tablet / desktop), sistema operativo, browser</li>
              <li>
                Geolocalizzazione <strong>approssimata</strong> derivata dall&apos;IP (paese, regione, città, coordinate
                con precisione tipicamente di alcuni chilometri)
              </li>
              <li>Referrer HTTP</li>
              <li>Data e ora della scansione</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-2">3. Finalità del trattamento</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>Fornire il servizio di generazione e redirect dei QR code (base giuridica: esecuzione del contratto, art. 6.1.b GDPR)</li>
              <li>
                Generare statistiche aggregate di scansione per il proprietario del QR code (base giuridica: legittimo interesse, art. 6.1.f GDPR)
              </li>
              <li>Comunicazioni di servizio: email di benvenuto, reset password (base giuridica: esecuzione del contratto)</li>
              <li>Sicurezza e prevenzione abusi (base giuridica: legittimo interesse)</li>
            </ul>
            <p className="mt-2">
              <strong>Nessun dato viene venduto a terze parti né utilizzato per marketing pubblicitario.</strong>
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-2">4. Periodo di conservazione</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>Dati di account: fino alla cancellazione dell&apos;account o richiesta dell&apos;utente</li>
              <li>Dati di scansione: fino a 24 mesi, poi cancellati o ulteriormente aggregati in modo non identificabile</li>
              <li>Email di servizio inviate: 30 giorni (log Resend)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-2">5. Servizi di terze parti (responsabili del trattamento)</h2>
            <p>I dati possono essere trattati dai seguenti fornitori di servizi GDPR-compliant:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>
                <strong>Vercel Inc.</strong> (USA) — hosting dell&apos;applicazione, edge network, log richieste.
                Trasferimento extra-UE coperto da Standard Contractual Clauses.
              </li>
              <li>
                <strong>Neon Inc.</strong> (UE, Francoforte) — database PostgreSQL gestito.
              </li>
              <li>
                <strong>Resend Inc.</strong> (USA) — invio email transazionali (benvenuto, reset password). Trasferimento
                extra-UE coperto da Standard Contractual Clauses.
              </li>
              <li>
                <strong>Serverplan / dnshigh</strong> — registrar e gestione DNS del dominio.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-2">6. Cookie</h2>
            <p>
              QRGen utilizza esclusivamente <strong>cookie tecnici essenziali</strong> per mantenere la sessione di
              autenticazione (NextAuth, cookie HttpOnly e firmato). Non utilizziamo cookie di profilazione, marketing o
              analytics di terze parti, quindi non è richiesto un cookie banner ai sensi della normativa europea.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-2">7. I tuoi diritti</h2>
            <p>In qualsiasi momento puoi esercitare i seguenti diritti previsti dagli artt. 15-22 GDPR:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Accesso ai tuoi dati personali</li>
              <li>Rettifica di dati inesatti</li>
              <li>Cancellazione (&quot;diritto all&apos;oblio&quot;)</li>
              <li>Limitazione del trattamento</li>
              <li>Portabilità dei dati in formato strutturato</li>
              <li>Opposizione al trattamento basato su legittimo interesse</li>
              <li>
                Reclamo all&apos;Autorità Garante per la protezione dei dati personali (
                <a
                  href="https://www.garanteprivacy.it"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent hover:underline"
                >
                  garanteprivacy.it
                </a>
                )
              </li>
            </ul>
            <p className="mt-2">
              Per esercitare i tuoi diritti, scrivi a{" "}
              <a href="mailto:gmwebdesigner1@gmail.com" className="text-accent hover:underline">
                gmwebdesigner1@gmail.com
              </a>
              . Risponderemo entro 30 giorni.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-2">8. Sicurezza</h2>
            <p>
              Adottiamo misure tecniche e organizzative ragionevoli: HTTPS forzato (HSTS), password hashate con bcrypt,
              database protetto da credenziali e accesso ristretto, log limitato e periodico, 2FA sugli account dei
              servizi terzi.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-2">9. Modifiche all&apos;informativa</h2>
            <p>
              Eventuali modifiche significative saranno notificate via email agli utenti registrati e segnalate in
              questa pagina con aggiornamento della data sopra.
            </p>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
