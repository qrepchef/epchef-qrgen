"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { loginAction } from "../actions";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="card p-8 w-full max-w-md">
        <Link href="/" className="text-sm text-muted hover:text-fg mb-4 inline-block">
          ← Indietro
        </Link>
        <h1 className="text-2xl font-bold mb-1">Accedi</h1>
        <p className="text-sm text-muted mb-6">Bentornato su QRGen</p>

        <form
          action={(fd) => {
            setError(null);
            start(async () => {
              const res = await loginAction(fd);
              if (res?.error) setError(res.error);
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
          <div>
            <label className="label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="input"
            />
          </div>
          {error && (
            <div className="text-sm p-3 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400">{error}</div>
          )}
          <button type="submit" disabled={pending} className="btn btn-primary w-full">
            {pending ? "Accesso in corso…" : "Accedi"}
          </button>
        </form>

        <p className="text-sm text-center mt-4">
          <Link href="/forgot-password" className="text-muted hover:text-fg hover:underline">
            Password dimenticata?
          </Link>
        </p>

        <p className="text-sm text-muted mt-6 text-center">
          Non hai un account?{" "}
          <Link href="/register" className="text-accent hover:underline">
            Creane uno
          </Link>
        </p>
      </div>
    </div>
  );
}
