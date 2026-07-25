"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteUserAction, deleteUserAndRedirectAction, toggleUserRoleAction } from "@/app/admin/actions";

export function DeleteUserButton({
  userId,
  email,
  redirectAfter = false,
  label = "Elimina",
}: {
  userId: string;
  email: string;
  redirectAfter?: boolean;
  label?: string;
}) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function handleClick() {
    const ok = window.confirm(
      `Sei sicuro di voler eliminare l'utente "${email}"?\n\nVerranno eliminati anche tutti i suoi QR code e le statistiche di scansione. L'operazione è irreversibile.`
    );
    if (!ok) return;
    startTransition(async () => {
      try {
        if (redirectAfter) {
          await deleteUserAndRedirectAction(userId);
        } else {
          await deleteUserAction(userId);
          router.refresh();
        }
      } catch (e) {
        alert(e instanceof Error ? e.message : "Eliminazione fallita");
      }
    });
  }

  return (
    <button onClick={handleClick} disabled={pending} className="btn btn-danger text-xs px-3 py-1.5">
      {pending ? "Elimino…" : label}
    </button>
  );
}

export function ToggleRoleButton({ userId, currentRole }: { userId: string; currentRole: string }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function handleClick() {
    const next = currentRole === "admin" ? "user" : "admin";
    const ok = window.confirm(`Cambiare il ruolo a "${next}"?`);
    if (!ok) return;
    startTransition(async () => {
      try {
        await toggleUserRoleAction(userId);
        router.refresh();
      } catch (e) {
        alert(e instanceof Error ? e.message : "Operazione fallita");
      }
    });
  }

  return (
    <button onClick={handleClick} disabled={pending} className="btn btn-secondary text-xs px-3 py-1.5">
      {pending ? "…" : currentRole === "admin" ? "Demote a user" : "Promuovi a admin"}
    </button>
  );
}
