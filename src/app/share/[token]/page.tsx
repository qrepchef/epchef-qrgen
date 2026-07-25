import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { buildShortUrl } from "@/lib/short-url";
import { BreakdownBarChart, DonutChart, HourHeatmap, ScansOverTimeChart } from "@/components/analytics-charts";
import { buildHourHeatmap, countryFlag, formatDate, formatNumber } from "@/lib/utils";
import { SiteFooter } from "@/components/site-footer";

export const metadata = {
  title: "Analytics QR — Report condiviso",
  robots: { index: false, follow: false },
};

export default async function SharedAnalyticsPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  const qr = await prisma.qrCode.findUnique({
    where: { shareToken: token },
    include: {
      scans: {
        orderBy: { timestamp: "desc" },
        take: 500,
      },
    },
  });
  if (!qr) notFound();

  const publicShortUrl = qr.shortCode ? buildShortUrl(qr.shortCode) : null;

  const humanScans = qr.scans.filter((s) => !s.isBot);
  const totalScans = humanScans.length;
  const uniqueScans = new Set(humanScans.map((s) => s.ipHash).filter(Boolean)).size;
  const last7d = humanScans.filter((s) => s.timestamp > new Date(Date.now() - 7 * 86400_000)).length;
  const last24h = humanScans.filter((s) => s.timestamp > new Date(Date.now() - 86400_000)).length;

  const series = buildDailySeries(humanScans.map((s) => s.timestamp), 14);
  const heatmap = buildHourHeatmap(humanScans.map((s) => s.timestamp));
  const byCountry = topCounts(humanScans.map((s) => s.country), 10);
  const byDevice = topCounts(humanScans.map((s) => s.device), 5);
  const byBrowser = topCounts(humanScans.map((s) => s.browser), 6);
  const byOs = topCounts(humanScans.map((s) => s.os), 6);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border bg-card">
        <div className="mx-auto max-w-6xl px-6 h-14 flex items-center justify-between">
          <Link href="/" className="font-semibold flex items-center gap-2">
            <Logo />
            <span>QRGen</span>
            <span className="badge ml-1 text-xs">report condiviso</span>
          </Link>
          <span className="text-xs text-muted">Sola lettura</span>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-6xl w-full px-6 py-8 space-y-8">
        <div>
          <h1 className="text-2xl font-bold">{qr.name}</h1>
          <p className="text-sm text-muted mt-1">
            Statistiche di scansione · creato il {formatDate(qr.createdAt)}
            {publicShortUrl && (
              <> · <code className="px-2 py-0.5 rounded bg-border/40 font-mono text-xs">{publicShortUrl}</code></>
            )}
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Scansioni totali" value={formatNumber(totalScans)} />
          <StatCard label="Scansioni uniche" value={formatNumber(uniqueScans)} />
          <StatCard label="Ultime 24h" value={formatNumber(last24h)} />
          <StatCard label="Ultimi 7 giorni" value={formatNumber(last7d)} />
        </div>

        <div className="card p-6">
          <h3 className="font-semibold mb-1">Scansioni nel tempo</h3>
          <p className="text-xs text-muted mb-4">Ultimi 14 giorni</p>
          <ScansOverTimeChart data={series} />
        </div>

        <div className="card p-6">
          <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
            <div>
              <h3 className="font-semibold">Orari delle scansioni</h3>
              <p className="text-xs text-muted mt-1">Quando i tuoi QR vengono scansionati (fuso italiano).</p>
            </div>
            {heatmap.peakLabel && (
              <div className="text-right">
                <p className="text-xs text-muted">Picco</p>
                <p className="text-sm font-semibold">{heatmap.peakLabel}</p>
              </div>
            )}
          </div>
          <HourHeatmap grid={heatmap.grid} max={heatmap.max} />
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="card p-6">
            <h3 className="font-semibold mb-4">Top paesi</h3>
            {byCountry.length === 0 ? (
              <p className="text-sm text-muted py-8 text-center">Nessuna scansione ancora.</p>
            ) : (
              <ul className="space-y-2">
                {byCountry.map((row) => (
                  <li key={row.label} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <span className="text-base">{countryFlag(row.label)}</span>
                      <span>{row.label || "Sconosciuto"}</span>
                    </span>
                    <div className="flex items-center gap-3">
                      <div className="w-32 h-1.5 bg-border rounded-full overflow-hidden">
                        <div
                          className="h-full bg-accent"
                          style={{ width: `${(row.value / byCountry[0]!.value) * 100}%` }}
                        />
                      </div>
                      <span className="font-medium w-8 text-right">{row.value}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card p-6">
            <h3 className="font-semibold mb-4">Dispositivi</h3>
            <DonutChart data={byDevice} />
          </div>

          <div className="card p-6">
            <h3 className="font-semibold mb-4">Top browser</h3>
            <BreakdownBarChart data={byBrowser} />
          </div>

          <div className="card p-6">
            <h3 className="font-semibold mb-4">Sistemi operativi</h3>
            <BreakdownBarChart data={byOs} />
          </div>
        </div>
      </main>

      <SiteFooter />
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

function Logo() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      <rect x="14" y="14" width="3" height="3" fill="currentColor" />
      <rect x="18" y="18" width="3" height="3" fill="currentColor" />
      <rect x="14" y="18" width="3" height="3" fill="currentColor" />
      <rect x="18" y="14" width="3" height="3" fill="currentColor" />
    </svg>
  );
}

function buildDailySeries(timestamps: Date[], days: number): { date: string; scans: number }[] {
  const result: { date: string; scans: number }[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const next = new Date(d);
    next.setDate(d.getDate() + 1);
    const count = timestamps.filter((t) => t >= d && t < next).length;
    result.push({ date: d.toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit" }), scans: count });
  }
  return result;
}

function topCounts(values: (string | null)[], take: number): { label: string; value: number }[] {
  const map = new Map<string, number>();
  for (const v of values) {
    if (!v) continue;
    map.set(v, (map.get(v) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, take);
}
