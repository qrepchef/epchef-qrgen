"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { resetPasswordAction } from "../../actions";

export function ResetPasswordForm({ token }: { token: string }) {
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  if (done) {
    return (
      <div className="space-y-4">
        <div className="text-sm p-4 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
          Password aggiornata con successo. Ora puoi accedere con la nuova password.
        </div>
        <Link href="/login" className="btn btn-primary w-full">
          Vai al login
        </Link>
      </div>
    );
  }

  return (
    <form
      action={(fd) => {
        setError(null);
        fd.set("token", token);
        start(async () => {
          const res = await resetPasswordAction(fd);
          if (res.ok) setDone(true);
          else setError(res.error ?? "Qualcosa è andato storto");
        });
      }}
      className="space-y-4"
    >
      <div>
        <label className="label" htmlFor="password">
          Nuova password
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
        <p className="text-xs text-muted mt-1">Minimo 8 caratteri.</p>
      </div>
      <div>
        <label className="label" htmlFor="confirm">
          Conferma password
        </label>
        <input
          id="confirm"
          name="confirm"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className="input"
        />
      </div>
      {error && <div className="text-sm p-3 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400">{error}</div>}
      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "Salvataggio…" : "Imposta nuova password"}
      </button>
    </form>
  );
}
