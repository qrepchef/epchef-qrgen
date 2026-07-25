import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { isCurrentUserSuperadmin } from "@/lib/admin";
import { formatDate, formatNumber } from "@/lib/utils";
import { DeleteUserButton, ToggleRoleButton } from "@/components/admin-user-actions";
import { ApproveUserButton, RejectUserButton } from "@/components/admin-approval-actions";

export default async function AdminUsersPage() {
  const session = await auth();
  const isSuper = await isCurrentUserSuperadmin();
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { qrCodes: true } },
    },
  });
  const pending = users.filter((u) => u.status !== "approved");

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Utenti</h1>
        <p className="text-sm text-muted mt-1">{users.length} utenti registrati sulla piattaforma.</p>
      </div>

      {pending.length > 0 && (
        <div className="card overflow-hidden border-amber-500/40">
          <div className="p-4 border-b border-border bg-amber-500/10">
            <h2 className="font-semibold">Registrazioni in attesa di approvazione ({pending.length})</h2>
            <p className="text-xs text-muted mt-1">
              {isSuper
                ? "Approva per attivare l'accesso, oppure rimuovi la registrazione."
                : "Solo il superadmin può approvare o rimuovere queste registrazioni."}
            </p>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-bg/60 text-left">
                <th className="p-3 font-medium">Email</th>
                <th className="p-3 font-medium">Nome</th>
                <th className="p-3 font-medium">Registrato il</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {pending.map((u) => (
                <tr key={u.id} className="border-b border-border last:border-0">
                  <td className="p-3 font-medium">{u.email}</td>
                  <td className="p-3 text-muted">{u.name ?? "—"}</td>
                  <td className="p-3 text-muted text-xs">{formatDate(u.createdAt)}</td>
                  <td className="p-3">
                    <div className="flex items-center justify-end gap-2">
                      {isSuper ? (
                        <>
                          <ApproveUserButton userId={u.id} />
                          <RejectUserButton userId={u.id} email={u.email} />
                        </>
                      ) : (
                        <span className="badge badge-warning">in attesa</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-bg/60 text-left">
              <th className="p-3 font-medium">Email</th>
              <th className="p-3 font-medium">Nome</th>
              <th className="p-3 font-medium">Ruolo</th>
              <th className="p-3 font-medium">Stato</th>
              <th className="p-3 font-medium text-right">QR creati</th>
              <th className="p-3 font-medium">Registrato il</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-border last:border-0 hover:bg-border/30">
                <td className="p-3 font-medium">{u.email}</td>
                <td className="p-3 text-muted">{u.name ?? "—"}</td>
                <td className="p-3">
                  <span className={`badge ${u.role === "admin" ? "badge-warning" : ""}`}>{u.role}</span>
                </td>
                <td className="p-3">
                  <span className={`badge ${u.status === "approved" ? "badge-success" : "badge-warning"}`}>
                    {u.status === "approved" ? "attivo" : "in attesa"}
                  </span>
                </td>
                <td className="p-3 text-right">{formatNumber(u._count.qrCodes)}</td>
                <td className="p-3 text-muted text-xs">{formatDate(u.createdAt)}</td>
                <td className="p-3">
                  <div className="flex items-center justify-end gap-2 flex-wrap">
                    <Link
                      href={`/admin/users/${u.id}`}
                      className="text-accent text-xs font-medium hover:underline"
                    >
                      Dettagli →
                    </Link>
                    {session?.user.id !== u.id && (
                      <>
                        <ToggleRoleButton userId={u.id} currentRole={u.role} />
                        <DeleteUserButton userId={u.id} email={u.email} />
                      </>
                    )}
                    {session?.user.id === u.id && (
                      <span className="text-xs text-muted italic">(te stesso)</span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
