"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { requestPasswordResetAction } from "../actions";

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="card p-8 w-full max-w-md">
        <Link href="/login" className="text-sm text-muted hover:text-fg mb-4 inline-block">
          ← Torna al login
        </Link>
        <h1 className="text-2xl font-bold mb-1">Password dimenticata</h1>
        <p className="text-sm text-muted mb-6">
          Inserisci la tua email e ti invieremo un link per reimpostare la password.
        </p>

        {sent ? (
          <div className="text-sm p-4 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
            Se l&apos;email è registrata, riceverai un messaggio con il link per il reset entro qualche minuto.
            <br />
            <br />
            Controlla anche la cartella spam. Il link è valido per 1 ora.
          </div>
        ) : (
          <form
            action={(fd) => {
              setError(null);
              start(async () => {
                const res = await requestPasswordResetAction(fd);
                if (res.ok) setSent(true);
                else setError(res.error ?? "Qualcosa è andato storto");
              });
            }}
            className="space-y-4"
          >
            <div>
              <label className="label" htmlFor="email">
                Email
              </label>
              <input id="email" name="email" type="email" required autoComplete="email" className="input" />
            </div>
            {error && (
              <div className="text-sm p-3 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400">{error}</div>
            )}
            <button type="submit" disabled={pending} className="btn btn-primary w-full">
              {pending ? "Invio…" : "Invia link di reset"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
