import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatDate, formatNumber } from "@/lib/utils";

export default async function AdminQrsPage() {
  const qrs = await prisma.qrCode.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, email: true } },
      _count: { select: { scans: true } },
    },
    take: 500, // safety cap; serve paginazione se cresce
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Tutti i QR code</h1>
        <p className="text-sm text-muted mt-1">
          {qrs.length} QR code totali (mostrati massimo i 500 più recenti).
        </p>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-bg/60 text-left">
              <th className="p-3 font-medium">Nome</th>
              <th className="p-3 font-medium">Proprietario</th>
              <th className="p-3 font-medium">Tipo</th>
              <th className="p-3 font-medium">Short code</th>
              <th className="p-3 font-medium text-right">Scans</th>
              <th className="p-3 font-medium">Creato il</th>
              <th className="p-3 font-medium">Stato</th>
            </tr>
          </thead>
          <tbody>
            {qrs.map((qr) => (
              <tr key={qr.id} className="border-b border-border last:border-0 hover:bg-border/30">
                <td className="p-3">
                  <p className="font-medium">{qr.name}</p>
                  <p className="text-xs text-muted truncate max-w-md">{qr.targetUrl}</p>
                </td>
                <td className="p-3 text-xs">
                  <Link href={`/admin/users/${qr.user.id}`} className="text-accent hover:underline">
                    {qr.user.email}
                  </Link>
                </td>
                <td className="p-3">
                  <span className={`badge ${qr.type === "dynamic" ? "badge-success" : ""}`}>
                    {qr.type === "dynamic" ? "dinamico" : "statico"}
                  </span>
                </td>
                <td className="p-3 font-mono text-xs">
                  {qr.shortCode ? (
                    <code className="px-2 py-0.5 rounded bg-border/40">/q/{qr.shortCode}</code>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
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
      </div>
    </div>
  );
}
