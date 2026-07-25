"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteScanAction, deleteAllScansAction } from "@/app/dashboard/actions";

type Result = { ok: boolean; error?: string };

function PasswordModal({
  title,
  description,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: (password: string) => Promise<Result>;
  onClose: () => void;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await onConfirm(password);
      if (res.ok) {
        onClose();
        router.refresh();
      } else {
        setError(res.error ?? "Operazione fallita");
      }
    });
  }

  return (
    <div
      className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center px-4"
      onClick={() => !pending && onClose()}
    >
      <div className="card p-6 w-full max-w-md animate-fade-in" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-bold mb-1">{title}</h2>
        <p className="text-sm text-muted mb-5">{description}</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="scan-del-pwd">
              Password account
            </label>
            <input
              id="scan-del-pwd"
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
            <div className="text-sm p-3 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400">{error}</div>
          )}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} disabled={pending} className="btn btn-ghost">
              Annulla
            </button>
            <button type="submit" disabled={pending || !password} className="btn btn-danger">
              {pending ? "Elimino…" : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DeleteScanButton({ scanId, qrId: _qrId }: { scanId: string; qrId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="text-xs text-red-500 hover:text-red-600 hover:underline"
        title="Elimina questa scansione"
      >
        Elimina
      </button>
      {open && (
        <PasswordModal
          title="Elimina scansione"
          description="Questa scansione verrà eliminata dalle statistiche. Conferma con la password del tuo account."
          confirmLabel="Elimina"
          onConfirm={(pwd) => deleteScanAction(scanId, pwd)}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

export function DeleteAllScansButton({ qrId }: { qrId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="btn btn-danger text-xs">
        Elimina tutte
      </button>
      {open && (
        <PasswordModal
          title="Elimina tutte le scansioni"
          description="TUTTE le scansioni di questo QR verranno eliminate e le statistiche azzerate. L'operazione è irreversibile. Conferma con la password del tuo account."
          confirmLabel="Elimina tutte"
          onConfirm={(pwd) => deleteAllScansAction(qrId, pwd)}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
