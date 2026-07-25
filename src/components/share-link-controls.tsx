"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { generateShareTokenAction, revokeShareTokenAction } from "@/app/dashboard/actions";

export function ShareLinkControls({
  qrId,
  initialToken,
  origin,
}: {
  qrId: string;
  initialToken: string | null;
  origin: string;
}) {
  const [token, setToken] = useState(initialToken);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  const shareUrl = token ? `${origin}/share/${token}` : null;

  function handleGenerate() {
    start(async () => {
      try {
        const res = await generateShareTokenAction(qrId);
        setToken(res.token);
        router.refresh();
      } catch (e) {
        alert(e instanceof Error ? e.message : "Operazione fallita");
      }
    });
  }

  function handleRevoke() {
    const ok = window.confirm(
      "Revocare il link condiviso?\n\nIl cliente che ha già il link non potrà più accedere alle analytics. Potrai sempre generarne uno nuovo."
    );
    if (!ok) return;
    start(async () => {
      try {
        await revokeShareTokenAction(qrId);
        setToken(null);
        router.refresh();
      } catch (e) {
        alert(e instanceof Error ? e.message : "Operazione fallita");
      }
    });
  }

  function handleCopy() {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!token || !shareUrl) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted">
          Genera un link che il tuo cliente può aprire senza account. Vedrà solo le statistiche di questo QR
          in sola lettura. Puoi revocarlo in qualsiasi momento.
        </p>
        <button onClick={handleGenerate} disabled={pending} className="btn btn-primary">
          {pending ? "Genero…" : "Genera link condivisibile"}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">
        Link attivo. Dallo al cliente — vedrà queste analytics in sola lettura.
      </p>
      <div className="flex items-center gap-2">
        <input
          type="text"
          readOnly
          value={shareUrl}
          className="input font-mono text-xs flex-1"
          onClick={(e) => (e.target as HTMLInputElement).select()}
        />
        <button onClick={handleCopy} className="btn btn-secondary text-xs">
          {copied ? "Copiato ✓" : "Copia"}
        </button>
      </div>
      <div className="flex items-center gap-2">
        <a href={shareUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost text-xs">
          Apri →
        </a>
        <button onClick={handleRevoke} disabled={pending} className="btn btn-danger text-xs ml-auto">
          {pending ? "Revoca…" : "Revoca link"}
        </button>
      </div>
    </div>
  );
}
