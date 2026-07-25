import { prisma } from "@/lib/prisma";
import { formatNumber } from "@/lib/utils";
import Link from "next/link";

export default async function AdminOverviewPage() {
  const [userCount, qrCount, scanCount, activeQrCount, dynamicCount, last24h, lastUsers] = await Promise.all([
    prisma.user.count(),
    prisma.qrCode.count(),
    prisma.scan.count(),
    prisma.qrCode.count({ where: { isActive: true } }),
    prisma.qrCode.count({ where: { type: "dynamic" } }),
    prisma.scan.count({ where: { timestamp: { gt: new Date(Date.now() - 86400_000) } } }),
    prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { id: true, email: true, name: true, createdAt: true } }),
  ]);

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Panoramica admin</h1>
        <p className="text-sm text-muted mt-1">Vista globale di tutti gli utenti, QR code e attività della piattaforma.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard label="Utenti" value={formatNumber(userCount)} />
        <StatCard label="QR totali" value={formatNumber(qrCount)} />
        <StatCard label="Dinamici" value={formatNumber(dynamicCount)} />
        <StatCard label="Attivi" value={formatNumber(activeQrCount)} />
        <StatCard label="Scansioni totali" value={formatNumber(scanCount)} />
        <StatCard label="Scansioni 24h" value={formatNumber(last24h)} />
      </div>

      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Ultimi utenti registrati</h2>
          <Link href="/admin/users" className="text-sm text-accent hover:underline">
            Tutti gli utenti →
          </Link>
        </div>
        {lastUsers.length === 0 ? (
          <p className="text-sm text-muted">Nessun utente ancora.</p>
        ) : (
          <ul className="divide-y divide-border">
            {lastUsers.map((u) => (
              <li key={u.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="font-medium">{u.name ?? u.email}</p>
                  <p className="text-xs text-muted">{u.email}</p>
                </div>
                <span className="text-xs text-muted">{u.createdAt.toLocaleDateString("it-IT")}</span>
              </li>
            ))}
          </ul>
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
