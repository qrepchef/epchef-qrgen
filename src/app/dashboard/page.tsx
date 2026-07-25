import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate, formatNumber } from "@/lib/utils";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const qrs = await prisma.qrCode.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { scans: true, reviews: true } },
    },
  });

  const totalScans = qrs.reduce((sum, q) => sum + q._count.scans, 0);
  const activeQrs = qrs.filter((q) => q.isActive).length;

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">I miei QR code</h1>
          <p className="text-sm text-muted mt-1">Gestisci, modifica e monitora ogni QR che generi.</p>
        </div>
        <Link href="/dashboard/new" className="btn btn-primary">
          + Nuovo QR Code
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="QR code totali" value={formatNumber(qrs.length)} />
        <StatCard label="Attivi" value={formatNumber(activeQrs)} />
        <StatCard label="Scansioni totali" value={formatNumber(totalScans)} />
      </div>

      {qrs.length === 0 ? (
        <div className="card p-12 text-center">
          <h3 className="font-semibold text-lg mb-2">Nessun QR code ancora</h3>
          <p className="text-muted text-sm mb-6">Crea il tuo primo QR code in meno di un minuto.</p>
          <Link href="/dashboard/new" className="btn btn-primary inline-flex">
            + Crea QR Code
          </Link>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-bg/60 text-left">
                <th className="p-3 font-medium">Nome</th>
                <th className="p-3 font-medium">Tipo</th>
                <th className="p-3 font-medium">Short code</th>
                <th className="p-3 font-medium text-right">Scansioni</th>
                <th className="p-3 font-medium">Creato il</th>
                <th className="p-3 font-medium">Stato</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {qrs.map((qr) => (
                <tr key={qr.id} className="border-b border-border last:border-0 hover:bg-border/30">
                  <td className="p-3">
                    <Link href={`/dashboard/${qr.id}`} className="font-medium hover:text-accent">
                      {qr.name}
                    </Link>
                    <div className="text-xs text-muted mt-0.5 truncate max-w-xs">
                      {qr.contentType === "feedback" ? "Pagina recensioni" : qr.targetUrl}
                    </div>
                  </td>
                  <td className="p-3">
                    <span className={`badge ${qr.type === "dynamic" ? "badge-success" : ""}`}>
                      {qr.type === "dynamic" ? "dinamico" : "statico"}
                    </span>
                    {qr.contentType === "feedback" && (
                      <span className="badge badge-warning ml-1">★</span>
                    )}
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
                  <td className="p-3 text-right">
                    <Link href={`/dashboard/${qr.id}`} className="text-accent text-xs font-medium hover:underline">
                      Apri →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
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
