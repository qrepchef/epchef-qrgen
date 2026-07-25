"use client";

import { useState, useTransition } from "react";
import { unlockAndRedirectAction } from "./actions";

export function UnlockForm({ code }: { code: string }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await unlockAndRedirectAction(code, password);
      if (res.ok && res.target) {
        window.location.href = res.target;
      } else {
        setError(res.error ?? "Sblocco fallito");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input
        type="password"
        required
        autoFocus
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="input text-center"
      />
      {error && (
        <div className="text-sm p-3 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400">{error}</div>
      )}
      <button type="submit" disabled={pending || !password} className="btn btn-primary w-full">
        {pending ? "Verifica…" : "Apri"}
      </button>
    </form>
  );
}
