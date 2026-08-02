"use client";

import { useState, useTransition } from "react";
import { deleteQrAction, duplicateQrAction, toggleQrActiveAction } from "@/app/dashboard/actions";

export function QrDetailActions({
  id,
  isActive,
  shortUrl,
  locked = false,
}: {
  id: string;
  isActive: boolean;
  shortUrl: string | null;
  locked?: boolean;
}) {
  const lockedTitle = locked ? "QR bloccato — sblocca prima per usare questa azione" : undefined;
  const [pending, start] = useTransition();
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    if (!shortUrl) return;
    navigator.clipboard.writeText(shortUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {shortUrl && (
        <button type="button" onClick={handleCopy} className="btn btn-secondary">
          {copied ? "Copiato ✓" : "Copia short URL"}
        </button>
      )}
      <a href={`/api/qr/${id}/download?format=png&size=1024`} className="btn btn-secondary" download>
        Scarica PNG
      </a>
      <a href={`/api/qr/${id}/download?format=svg&size=1024`} className="btn btn-secondary" download>
        Scarica SVG
      </a>
      <details className="relative inline-block">
        <summary className="btn btn-secondary cursor-pointer list-none">PDF stampa ▾</summary>
        <div className="absolute right-0 mt-2 w-56 card p-2 z-20 shadow-lg">
          <a href={`/api/qr/${id}/download?format=pdf&layout=biglietto&size=1024`} className="block px-3 py-2 rounded hover:bg-border/40 text-sm" download>
            Biglietto da visita 85×55mm
          </a>
          <a href={`/api/qr/${id}/download?format=pdf&layout=a4&size=2048`} className="block px-3 py-2 rounded hover:bg-border/40 text-sm" download>
            A4 con QR centrato
          </a>
          <a href={`/api/qr/${id}/download?format=pdf&layout=etichette&size=512`} className="block px-3 py-2 rounded hover:bg-border/40 text-sm" download>
            Etichette A4 (3×7 = 21 QR)
          </a>
        </div>
      </details>
      <button
        type="button"
        disabled={pending}
        onClick={() => start(() => duplicateQrAction(id))}
        className="btn btn-secondary"
        title="Crea una copia con un nuovo short code (il QR originale non viene toccato)"
      >
        Duplica
      </button>
      <button
        type="button"
        disabled={pending || locked}
        title={lockedTitle}
        onClick={() => start(() => toggleQrActiveAction(id))}
        className="btn btn-secondary"
      >
        {isActive ? "Metti in pausa" : "Attiva"}
      </button>
      <button
        type="button"
        disabled={pending || locked}
        title={lockedTitle}
        onClick={() => {
          if (confirm("Eliminare questo QR code? Tutti i dati delle scansioni andranno persi.")) {
            start(() => deleteQrAction(id));
          }
        }}
        className="btn btn-danger"
      >
        Elimina
      </button>
    </div>
  );
}
