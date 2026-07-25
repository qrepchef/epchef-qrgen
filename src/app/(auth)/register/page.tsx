"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { registerAction } from "../actions";

export default function RegisterPage() {
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [pending, start] = useTransition();

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="card p-8 w-full max-w-md text-center">
          <h1 className="text-2xl font-bold mb-3">Registrazione ricevuta</h1>
          <p className="text-sm text-muted mb-2">
            Il tuo account è stato creato ed è <strong>in attesa di approvazione</strong> da parte
            dell&apos;amministratore.
          </p>
          <p className="text-sm text-muted mb-6">
            Ti avviseremo via email appena sarà attivo: a quel punto potrai accedere normalmente.
          </p>
          <Link href="/login" className="btn btn-primary w-full">
            Vai al login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="card p-8 w-full max-w-md">
        <Link href="/" className="text-sm text-muted hover:text-fg mb-4 inline-block">
          ← Indietro
        </Link>
        <h1 className="text-2xl font-bold mb-1">Crea il tuo account</h1>
        <p className="text-sm text-muted mb-6">Inizia a generare QR code in pochi secondi</p>

        <form
          action={(fd) => {
            setError(null);
            start(async () => {
              const res = await registerAction(fd);
              if (res?.error) setError(res.error);
              else if (res?.ok) setSubmitted(true);
            });
          }}
          className="space-y-4"
        >
          <div>
            <label className="label" htmlFor="name">
              Nome (facoltativo)
            </label>
            <input id="name" name="name" type="text" autoComplete="name" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="email">
              Email
            </label>
            <input id="email" name="email" type="email" required autoComplete="email" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="input"
            />
            <p className="text-xs text-muted mt-1">Almeno 8 caratteri</p>
          </div>
          <div className="flex items-start gap-2 pt-1">
            <input
              id="consent"
              name="consent"
              type="checkbox"
              required
              className="mt-1 accent-accent"
            />
            <label htmlFor="consent" className="text-xs text-muted leading-relaxed">
              Ho letto e accetto la{" "}
              <Link href="/privacy" target="_blank" className="text-accent hover:underline">
                Privacy Policy
              </Link>{" "}
              e i{" "}
              <Link href="/terms" target="_blank" className="text-accent hover:underline">
                Termini di Servizio
              </Link>
              .
            </label>
          </div>
          {error && (
            <div className="text-sm p-3 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400">{error}</div>
          )}
          <button type="submit" disabled={pending} className="btn btn-primary w-full">
            {pending ? "Creazione account…" : "Crea account"}
          </button>
        </form>

        <p className="text-sm text-muted mt-6 text-center">
          Hai già un account?{" "}
          <Link href="/login" className="text-accent hover:underline">
            Accedi
          </Link>
        </p>
      </div>
    </div>
  );
}
