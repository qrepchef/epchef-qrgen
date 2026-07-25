import Link from "next/link";
import { BulkForm } from "./bulk-form";

export const metadata = { title: "Crea in blocco — QRGen" };

export default function BulkPage() {
  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div>
        <Link href="/dashboard" className="text-sm text-muted hover:text-fg">
          ← Dashboard
        </Link>
        <h1 className="text-2xl font-bold mt-2">Crea QR in blocco</h1>
        <p className="text-sm text-muted mt-1">
          Carica un file CSV per generare molti QR dinamici in una volta.
        </p>
      </div>

      <div className="card p-6">
        <h2 className="font-semibold mb-2">Formato CSV</h2>
        <p className="text-sm text-muted mb-3">
          Il CSV deve avere queste colonne (la prima riga è l&apos;intestazione):
        </p>
        <pre className="text-xs font-mono bg-bg-elevated p-3 rounded border border-border overflow-x-auto">
{`name,targetUrl,fgColor,bgColor,customShortCode
Relis Valutazione,https://relisimmobiliare.it/valutazione,#002252,#FFFFFF,relis-val
Relis Affitti,https://relisimmobiliare.it/affitti,,,
Menu Estate,https://ristorante.it/menu-estate,#000000,,menu-estate`}
        </pre>
        <ul className="text-xs text-muted mt-3 space-y-1">
          <li>· Solo <code>name</code> e <code>targetUrl</code> sono obbligatori. Le altre colonne sono opzionali.</li>
          <li>· I QR creati sono <strong>dinamici</strong> (URL).</li>
          <li>· Se <code>customShortCode</code> è vuoto, il codice viene generato automaticamente.</li>
          <li>· I valori con virgole interne vanno tra virgolette doppie.</li>
          <li>· Massimo 200 QR per import.</li>
        </ul>
      </div>

      <div className="card p-6">
        <BulkForm />
      </div>
    </div>
  );
}
