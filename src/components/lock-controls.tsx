"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { lockQrAction, unlockQrAction } from "@/app/dashboard/actions";

export function LockButton({ qrId }: { qrId: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();

  function handleClick() {
    const ok = window.confirm(
      "Bloccare questo QR?\n\n" +
        "Dopo il blocco non sarà più possibile modificarlo, eliminarlo o metterlo in pausa finché non lo sblocchi reinserendo la password del tuo account."
    );
    if (!ok) return;
    start(async () => {
      try {
        await lockQrAction(qrId);
        router.refresh();
      } catch (e) {
        alert(e instanceof Error ? e.message : "Operazione fallita");
      }
    });
  }

  return (
    <button onClick={handleClick} disabled={pending} className="btn btn-secondary">
      {pending ? "Blocco…" : "🔒 Blocca QR"}
    </button>
  );
}

export function UnlockButton({ qrId }: { qrId: string }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await unlockQrAction(qrId, password);
      if (res.ok) {
        setOpen(false);
        setPassword("");
        router.refresh();
      } else {
        setError(res.error ?? "Sblocco fallito");
      }
    });
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn btn-secondary">
        🔓 Sblocca QR
      </button>

      {open && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center px-4"
          onClick={() => !pending && setOpen(false)}
        >
          <div
            className="card p-6 w-full max-w-md animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold mb-1">Sblocca QR code</h2>
            <p className="text-sm text-muted mb-5">
              Questo QR è bloccato per evitare modifiche accidentali. Per sbloccarlo conferma con la password
              del tuo account.
            </p>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label" htmlFor="unlock-pwd">
                  Password account
                </label>
                <input
                  id="unlock-pwd"
                  type="password"
                  required
                  autoFocus
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input"
                />
              </div>
              {error && (
                <div className="text-sm p-3 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400">
                  {error}
                </div>
              )}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  disabled={pending}
                  className="btn btn-ghost"
                >
                  Annulla
                </button>
                <button type="submit" disabled={pending || !password} className="btn btn-primary">
                  {pending ? "Verifico…" : "Sblocca"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
