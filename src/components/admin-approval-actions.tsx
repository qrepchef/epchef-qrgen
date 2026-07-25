"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { approveUserAction, rejectUserAction } from "@/app/admin/actions";

export function ApproveUserButton({ userId }: { userId: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();

  function handleClick() {
    start(async () => {
      try {
        await approveUserAction(userId);
        router.refresh();
      } catch (e) {
        alert(e instanceof Error ? e.message : "Operazione fallita");
      }
    });
  }

  return (
    <button onClick={handleClick} disabled={pending} className="btn btn-primary text-xs px-3 py-1.5">
      {pending ? "Approvo…" : "Approva"}
    </button>
  );
}

export function RejectUserButton({ userId, email }: { userId: string; email: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();

  function handleClick() {
    const ok = window.confirm(`Rimuovere la registrazione di "${email}"?\n\nL'account verrà eliminato. L'operazione è irreversibile.`);
    if (!ok) return;
    start(async () => {
      try {
        await rejectUserAction(userId);
        router.refresh();
      } catch (e) {
        alert(e instanceof Error ? e.message : "Operazione fallita");
      }
    });
  }

  return (
    <button onClick={handleClick} disabled={pending} className="btn btn-danger text-xs px-3 py-1.5">
      {pending ? "Rimuovo…" : "Rimuovi"}
    </button>
  );
}
