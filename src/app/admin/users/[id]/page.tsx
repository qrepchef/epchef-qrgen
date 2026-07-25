import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { formatDate, formatNumber } from "@/lib/utils";
import { DeleteUserButton, ToggleRoleButton } from "@/components/admin-user-actions";

export default async function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();

  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      qrCodes: {
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { scans: true } } },
      },
    },
  });
  if (!user) notFound();

  const totalScans = user.qrCodes.reduce((s, q) => s + q._count.scans, 0);

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <Link href="/admin/users" className="text-sm text-muted hover:text-fg">
          ← Tutti gli utenti
        </Link>
        <div className="flex items-start justify-between gap-4 mt-2 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold">{user.name ?? user.email}</h1>
            <p className="text-sm text-muted mt-1">
              {user.email} · ruolo <span className={`badge ${user.role === "admin" ? "badge-warning" : ""}`}>{user.role}</span> · registrato il {formatDate(user.createdAt)}
            </p>
          </div>
          {session?.user.id !== user.id && (
            <div className="flex items-center gap-2">
              <ToggleRoleButton userId={user.id} currentRole={user.role} />
              <DeleteUserButton userId={user.id} email={user.email} redirectAfter label="Elimina utente" />
            </div>
          )}
          {session?.user.id === user.id && (
            <span className="text-xs text-muted italic">Questo sei tu — non puoi auto-eliminarti.</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="QR code creati" value={formatNumber(user.qrCodes.length)} />
        <StatCard label="Attivi" value={formatNumber(user.qrCodes.filter((q) => q.isActive).length)} />
        <StatCard label="Scansioni totali" value={formatNumber(totalScans)} />
      </div>

      <div className="card overflow-hidden">
        <div className="px-4 py-3 border-b border-border font-semibold">QR Code di questo utente</div>
        {user.qrCodes.length === 0 ? (
          <p className="p-6 text-sm text-muted">Nessun QR code creato.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-bg/60 text-left">
                <th className="p-3 font-medium">Nome</th>
                <th className="p-3 font-medium">Tipo</th>
                <th className="p-3 font-medium">Short code</th>
                <th className="p-3 font-medium text-right">Scansioni</th>
                <th className="p-3 font-medium">Creato il</th>
                <th className="p-3 font-medium">Stato</th>
              </tr>
            </thead>
            <tbody>
              {user.qrCodes.map((qr) => (
                <tr key={qr.id} className="border-b border-border last:border-0">
                  <td className="p-3">
                    <p className="font-medium">{qr.name}</p>
                    <p className="text-xs text-muted truncate max-w-md">{qr.targetUrl}</p>
                  </td>
                  <td className="p-3">
                    <span className={`badge ${qr.type === "dynamic" ? "badge-success" : ""}`}>
                      {qr.type === "dynamic" ? "dinamico" : "statico"}
                    </span>
                  </td>
                  <td className="p-3 font-mono text-xs">
                    {qr.shortCode ? <code className="px-2 py-0.5 rounded bg-border/40">/q/{qr.shortCode}</code> : <span className="text-muted">—</span>}
                  </td>
                  <td className="p-3 text-right font-medium">{formatNumber(qr._count.scans)}</td>
                  <td className="p-3 text-muted text-xs">{formatDate(qr.createdAt)}</td>
                  <td className="p-3">
                    <div className="flex flex-col gap-1 items-start">
                      <span className={`badge ${qr.isActive ? "badge-success" : "badge-danger"}`}>
                        {qr.isActive ? "attivo" : "in pausa"}
                      </span>
                      {qr.locked && <span className="badge badge-warning">🔒 bloccato</span>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-5">
      <p className="text-xs text-muted uppercase tracking-wider font-medium">{label}</p>
      <p className="text-3xl font-bold mt-2">{value}</p>
    </div>
  );
}
