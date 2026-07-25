import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { QrBuilder } from "@/components/qr-builder";
import { QrDetailActions } from "@/components/qr-detail-actions";
import { BreakdownBarChart, DonutChart, HourHeatmap, ScansOverTimeChart } from "@/components/analytics-charts";
import { LockButton, UnlockButton } from "@/components/lock-controls";
import { ShareLinkControls } from "@/components/share-link-controls";
import { DeleteScanButton, DeleteAllScansButton } from "@/components/scan-delete-controls";
import { headers } from "next/headers";
import { buildHourHeatmap, countryFlag, formatDate, formatNumber, romeBucket, romeParts, type Granularity } from "@/lib/utils";
import { TimeRangeControls } from "@/components/time-range-controls";
import { buildShortUrl } from "@/lib/short-url";

export default async function QrDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string; to?: string; g?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { id } = await params;
  const sp = await searchParams;

  const qr = await prisma.qrCode.findFirst({
    where: { id, userId: session.user.id },
    include: {
      scans: {
        orderBy: { timestamp: "desc" },
        take: 500,
      },
      reviews: {
        orderBy: { createdAt: "desc" },
        take: 500,
      },
    },
  });
  if (!qr) notFound();

  const isFeedback = qr.contentType === "feedback";
  const reviewCount = qr.reviews.length;
  const avgRating = reviewCount > 0 ? qr.reviews.reduce((s, r) => s + r.rating, 0) / reviewCount : 0;
  const ratingDist = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: qr.reviews.filter((r) => r.rating === star).length,
  }));

  const shortDomain = process.env.SHORT_DOMAIN ?? "gmw.qr";
  const shortUrlBase = buildShortUrl("").replace(/\/q\/$/, "");
  const publicShortUrl = qr.shortCode ? buildShortUrl(qr.shortCode) : null;
  const shortUrl = publicShortUrl;

  const humanScans = qr.scans.filter((s) => !s.isBot);
  const botScans = qr.scans.filter((s) => s.isBot);
  const totalScans = humanScans.length;
  const totalBotScans = botScans.length;
  const uniqueScans = new Set(humanScans.map((s) => s.ipHash).filter(Boolean)).size;
  const last7d = humanScans.filter((s) => s.timestamp > new Date(Date.now() - 7 * 86400_000)).length;
  const last24h = humanScans.filter((s) => s.timestamp > new Date(Date.now() - 86400_000)).length;
  // Periodo precedente per il confronto (delta) — ponytail: sui 500 scan caricati, alza il cap se i volumi crescono
  const prev24h = humanScans.filter(
    (s) => s.timestamp > new Date(Date.now() - 2 * 86400_000) && s.timestamp <= new Date(Date.now() - 86400_000)
  ).length;
  const prev7d = humanScans.filter(
    (s) => s.timestamp > new Date(Date.now() - 14 * 86400_000) && s.timestamp <= new Date(Date.now() - 7 * 86400_000)
  ).length;

  const h = await headers();
  const protocol = h.get("x-forwarded-proto") ?? "https";
  const host = h.get("host") ?? "qr.chefemanuelepittalis.com";
  const origin = `${protocol}://${host}`;

  // --- Serie temporale con range date + granularità (default: dalla creazione a oggi, per giorno) ---
  const dateRe = /^\d{4}-\d{2}-\d{2}$/;
  const createdParts = romeParts(qr.createdAt);
  const todayParts = romeParts(new Date());
  const defaultFrom = `${createdParts.y}-${createdParts.mo}-${createdParts.d}`;
  const defaultTo = `${todayParts.y}-${todayParts.mo}-${todayParts.d}`;
  let fromStr = sp.from && dateRe.test(sp.from) ? sp.from : defaultFrom;
  let toStr = sp.to && dateRe.test(sp.to) ? sp.to : defaultTo;
  if (fromStr > toStr) [fromStr, toStr] = [toStr, fromStr]; // ordina se invertite
  const requestedG: Granularity = sp.g === "hour" || sp.g === "minute" ? sp.g : "day";
  const { series, granularity, coarsened } = await buildScanTimeSeries(qr.id, fromStr, toStr, requestedG);

  const heatmap = buildHourHeatmap(humanScans.map((s) => s.timestamp));
  const variantA = humanScans.filter((s) => s.variant === "A").length;
  const variantB = humanScans.filter((s) => s.variant === "B").length;

  const byCountry = topCounts(humanScans.map((s) => s.country), 10);
  const byDevice = topCounts(humanScans.map((s) => s.device), 5);
  const byBrowser = topCounts(humanScans.map((s) => s.browser), 6);
  const byOs = topCounts(humanScans.map((s) => s.os), 6);

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <Link href="/dashboard" className="text-sm text-muted hover:text-fg">
          ← Torna a tutti i QR code
        </Link>
        <div className="flex items-start justify-between gap-4 mt-2 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold">{qr.name}</h1>
            <div className="flex items-center gap-2 mt-2 text-sm flex-wrap">
              <span className={`badge ${qr.type === "dynamic" ? "badge-success" : ""}`}>
                {qr.type === "dynamic" ? "dinamico" : "statico"}
              </span>
              {isFeedback && <span className="badge badge-warning">★ feedback</span>}
              <span className={`badge ${qr.isActive ? "badge-success" : "badge-danger"}`}>
                {qr.isActive ? "attivo" : "in pausa"}
              </span>
              {qr.locked && <span className="badge badge-warning">🔒 bloccato</span>}
              {publicShortUrl && (
                <code className="px-2 py-0.5 rounded bg-border/40 font-mono text-xs">{publicShortUrl}</code>
              )}
            </div>
          </div>
          <QrDetailActions id={qr.id} isActive={qr.isActive} shortUrl={shortUrl} locked={qr.locked} />
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Scansioni umane" value={formatNumber(totalScans)} />
        <StatCard label="Scansioni uniche" value={formatNumber(uniqueScans)} />
        <StatCard label="Ultime 24h" value={formatNumber(last24h)} cur={last24h} prev={prev24h} />
        <StatCard label="Ultimi 7 giorni" value={formatNumber(last7d)} cur={last7d} prev={prev7d} />
      </div>
      {totalBotScans > 0 && (
        <p className="text-xs text-muted -mt-4">
          Esclusi {formatNumber(totalBotScans)} accessi automatici (bot, crawler, anteprime link)
        </p>
      )}

      {isFeedback && (
        <div className="card p-6">
          <div className="flex items-start justify-between gap-4 flex-wrap mb-5">
            <div>
              <h3 className="font-semibold">Recensioni raccolte</h3>
              <p className="text-xs text-muted mt-1">
                {reviewCount > 0
                  ? `${formatNumber(reviewCount)} recensioni · ${totalScans > 0 ? Math.round((reviewCount / totalScans) * 100) : 0}% di chi ha scansionato`
                  : "Ancora nessuna recensione."}
              </p>
            </div>
            {reviewCount > 0 && (
              <a href={`/api/qr/${qr.id}/reviews.csv`} className="btn btn-secondary text-xs">
                Esporta CSV
              </a>
            )}
          </div>

          {reviewCount > 0 ? (
            <>
              <div className="grid sm:grid-cols-[160px_1fr] gap-6 items-center mb-6">
                <div className="text-center">
                  <div className="text-5xl font-bold">{avgRating.toFixed(1)}</div>
                  <Stars value={Math.round(avgRating)} />
                  <p className="text-xs text-muted mt-1">{formatNumber(reviewCount)} recensioni</p>
                </div>
                <div className="space-y-1.5">
                  {ratingDist.map((d) => (
                    <div key={d.star} className="flex items-center gap-2 text-sm">
                      <span className="w-8 text-muted text-xs whitespace-nowrap">{d.star} ★</span>
                      <div className="flex-1 h-2 bg-border rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-400"
                          style={{ width: `${reviewCount > 0 ? (d.count / reviewCount) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="w-8 text-right text-xs font-medium">{d.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              <ul className="divide-y divide-border">
                {qr.reviews.slice(0, 50).map((r) => (
                  <li key={r.id} className="py-3">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <Stars value={r.rating} />
                      <span className="text-xs text-muted">{formatDate(r.createdAt)}</span>
                    </div>
                    {r.comment && <p className="text-sm mt-1.5">{r.comment}</p>}
                    {(r.name || r.email) && (
                      <p className="text-xs text-muted mt-1">
                        {r.name}
                        {r.name && r.email ? " · " : ""}
                        {r.email && (
                          <a href={`mailto:${r.email}`} className="text-accent hover:underline">
                            {r.email}
                          </a>
                        )}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
              {reviewCount > 50 && (
                <p className="text-xs text-muted mt-3 text-center">
                  Mostrate le 50 più recenti. Esporta il CSV per l&apos;elenco completo.
                </p>
              )}
            </>
          ) : (
            <div className="text-sm text-muted py-8 text-center">
              Stampa il QR e mettilo dove i clienti possano scansionarlo: le recensioni appariranno qui.
            </div>
          )}
        </div>
      )}

      {qr.targetUrlB && (variantA + variantB) > 0 && (
        <div className="card p-6">
          <h3 className="font-semibold mb-3">A/B testing</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted uppercase tracking-wider">Variante A</p>
              <p className="text-2xl font-bold mt-1">{formatNumber(variantA)}</p>
              <p className="text-xs text-muted mt-1 truncate">{qr.targetUrl}</p>
            </div>
            <div>
              <p className="text-xs text-muted uppercase tracking-wider">Variante B</p>
              <p className="text-2xl font-bold mt-1">{formatNumber(variantB)}</p>
              <p className="text-xs text-muted mt-1 truncate">{qr.targetUrlB}</p>
            </div>
          </div>
          <p className="text-xs text-muted mt-3">
            Split impostato: A = {100 - (qr.splitB ?? 50)}% · B = {qr.splitB ?? 50}%
          </p>
        </div>
      )}

      <div className="card p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-1">
          <h3 className="font-semibold">Scansioni nel tempo</h3>
          <span className="text-xs text-muted">
            {granularity === "day" ? "per giorno" : granularity === "hour" ? "per ora" : "per minuto"}
            {" · "}
            {fromStr === toStr ? fromStr : `${fromStr} → ${toStr}`}
          </span>
        </div>
        <TimeRangeControls
          from={fromStr}
          to={toStr}
          granularity={granularity}
          createdAt={defaultFrom}
          today={defaultTo}
        />
        {coarsened && (
          <p className="text-xs text-amber-600 mt-2">
            Intervallo troppo ampio per questa granularità: mostrato {granularity === "hour" ? "per ora" : "per giorno"}. Restringi le date per un dettaglio maggiore.
          </p>
        )}
        <div className="mt-4">
          <ScansOverTimeChart data={series} />
        </div>
      </div>

      <div className="card p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
          <div>
            <h3 className="font-semibold">Orari delle scansioni</h3>
            <p className="text-xs text-muted mt-1">
              Quando vengono scansionati i tuoi QR (giorno × ora, fuso italiano).
            </p>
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
            <div className="text-sm text-muted py-8 text-center">Nessuna scansione ancora.</div>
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
          <ul className="grid grid-cols-2 gap-1 text-xs text-muted mt-3">
            {byDevice.map((d) => (
              <li key={d.label} className="flex justify-between">
                <span className="truncate">{d.label || "sconosciuto"}</span>
                <span>{d.value}</span>
              </li>
            ))}
          </ul>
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

      <div className="card overflow-hidden">
        <div className="p-6 pb-3 flex items-center justify-between">
          <div>
            <h3 className="font-semibold">Scansioni recenti</h3>
            <p className="text-xs text-muted mt-1">Ultime 50 scansioni. Esporta o elimina con i pulsanti a destra.</p>
          </div>
          <div className="flex items-center gap-2">
            <a href={`/api/qr/${qr.id}/scans.csv`} className="btn btn-secondary text-xs">
              Esporta CSV
            </a>
            {qr.scans.length > 0 && <DeleteAllScansButton qrId={qr.id} />}
          </div>
        </div>
        {qr.scans.length === 0 ? (
          <div className="text-sm text-muted py-12 text-center">Nessuna scansione ancora. Condividi il QR per iniziare a tracciare.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-y border-border bg-bg/60 text-left">
                <th className="px-6 py-2 font-medium">Quando</th>
                <th className="px-6 py-2 font-medium">Paese</th>
                <th className="px-6 py-2 font-medium">Città</th>
                <th className="px-6 py-2 font-medium">Dispositivo</th>
                <th className="px-6 py-2 font-medium">OS</th>
                <th className="px-6 py-2 font-medium">Browser</th>
                <th className="px-6 py-2 font-medium text-right"></th>
              </tr>
            </thead>
            <tbody>
              {qr.scans.slice(0, 50).map((s) => (
                <tr key={s.id} className="border-b border-border last:border-0">
                  <td className="px-6 py-2 text-muted text-xs whitespace-nowrap">{formatDate(s.timestamp)}</td>
                  <td className="px-6 py-2">
                    {s.country ? (
                      <>
                        <span>{countryFlag(s.country)}</span> <span className="text-xs">{s.country}</span>
                      </>
                    ) : (
                      <span className="text-muted text-xs">—</span>
                    )}
                  </td>
                  <td className="px-6 py-2 text-xs">{s.city ?? <span className="text-muted">—</span>}</td>
                  <td className="px-6 py-2 text-xs">{s.device ?? <span className="text-muted">—</span>}</td>
                  <td className="px-6 py-2 text-xs">{s.os ?? <span className="text-muted">—</span>}</td>
                  <td className="px-6 py-2 text-xs">{s.browser ?? <span className="text-muted">—</span>}</td>
                  <td className="px-6 py-2 text-right">
                    <DeleteScanButton scanId={s.id} qrId={qr.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card p-6">
        <h2 className="font-semibold mb-1">Condividi le analytics col cliente</h2>
        <p className="text-xs text-muted mb-4">
          Lì il cliente vede solo questi grafici (nessun accesso a edit, target URL, altri QR).
        </p>
        <ShareLinkControls qrId={qr.id} initialToken={qr.shareToken} origin={origin} />
      </div>

      <div>
        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          <h2 className="text-xl font-bold">Modifica QR code</h2>
          {qr.locked ? <UnlockButton qrId={qr.id} /> : <LockButton qrId={qr.id} />}
        </div>
        {qr.locked && (
          <div className="card p-4 mb-4 border-amber-500/40 bg-amber-500/10">
            <p className="text-sm text-amber-900 dark:text-amber-200">
              🔒 <strong>Questo QR è bloccato.</strong> È stato bloccato il {formatDate(qr.lockedAt ?? qr.updatedAt)} per evitare modifiche accidentali (es. dopo la stampa). Per modificarlo, eliminarlo o metterlo in pausa devi prima sbloccarlo dal pulsante qui sopra.
            </p>
          </div>
        )}
        <QrBuilder
          shortDomain={shortDomain}
          shortUrlBase={shortUrlBase}
          initial={{
            id: qr.id,
            name: qr.name,
            type: qr.type as "static" | "dynamic",
            contentType: qr.contentType as "url" | "text" | "wifi" | "email" | "phone" | "sms" | "whatsapp" | "vcard" | "feedback",
            targetUrl: qr.targetUrl,
            payloadJson: qr.payloadJson,
            fgColor: qr.fgColor,
            bgColor: qr.bgColor,
            dotStyle: qr.dotStyle as "square" | "rounded" | "dots",
            cornerStyle: qr.cornerStyle as "square" | "rounded" | "extra-rounded",
            errorLevel: qr.errorLevel as "L" | "M" | "Q" | "H",
            logoDataUrl: qr.logoDataUrl,
            logoSize: qr.logoSize,
            logoPadding: qr.logoPadding,
            logoRadius: qr.logoRadius,
            logoBgColor: qr.logoBgColor,
            shortCode: qr.shortCode,
            locked: qr.locked,
            utmSource: qr.utmSource,
            utmMedium: qr.utmMedium,
            utmCampaign: qr.utmCampaign,
            utmTerm: qr.utmTerm,
            utmContent: qr.utmContent,
            expiresAt: qr.expiresAt,
            scanLimit: qr.scanLimit,
            hasPassword: !!qr.passwordHash,
            useBrandedLanding: qr.useBrandedLanding,
            brandedLandingMessage: qr.brandedLandingMessage,
            brandedLandingButton: qr.brandedLandingButton,
            targetUrlB: qr.targetUrlB,
            splitB: qr.splitB,
            feedbackPublicUrl: qr.feedbackPublicUrl,
            feedbackHeading: qr.feedbackHeading,
            feedbackThankYou: qr.feedbackThankYou,
            feedbackCtaLabel: qr.feedbackCtaLabel,
            feedbackCollectContact: qr.feedbackCollectContact,
          }}
        />
      </div>
    </div>
  );
}

function Stars({ value }: { value: number }) {
  const v = Math.max(0, Math.min(5, Math.round(value)));
  return (
    <span aria-label={`${v} su 5 stelle`} className="inline-flex text-amber-400 leading-none">
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= v ? "" : "text-border"}>
          ★
        </span>
      ))}
    </span>
  );
}

function StatCard({ label, value, cur, prev }: { label: string; value: string; cur?: number; prev?: number }) {
  let delta = null;
  if (cur !== undefined && prev !== undefined) {
    if (prev === 0) {
      delta = <span className="text-xs text-muted mt-1 block">— nessun dato nel periodo precedente</span>;
    } else {
      const pct = Math.round(((cur - prev) / prev) * 100);
      const cls = pct > 0 ? "text-green-600 dark:text-green-400" : pct < 0 ? "text-red-500" : "text-muted";
      const arrow = pct > 0 ? "↑" : pct < 0 ? "↓" : "→";
      delta = (
        <span className={`text-xs mt-1 block ${cls}`}>
          {arrow} {pct > 0 ? "+" : ""}
          {pct}% <span className="text-muted">vs periodo prec. ({formatNumber(prev)})</span>
        </span>
      );
    }
  }
  return (
    <div className="card p-5">
      <p className="text-xs text-muted uppercase tracking-wider font-medium">{label}</p>
      <p className="text-3xl font-bold mt-2">{value}</p>
      {delta}
    </div>
  );
}

// Serie temporale delle scansioni tra due date (incluse), aggregata per giorno/ora/minuto
// nel fuso Europe/Rome. Gap-filled (bucket vuoti inclusi) e con auto-coarsen se troppi bucket.
async function buildScanTimeSeries(
  qrId: string,
  from: string,
  to: string,
  requested: Granularity
): Promise<{ series: { date: string; scans: number }[]; granularity: Granularity; coarsened: boolean }> {
  const pad = (n: number) => n.toString().padStart(2, "0");
  const startUTC = Date.UTC(+from.slice(0, 4), +from.slice(5, 7) - 1, +from.slice(8, 10));
  const endUTC = Date.UTC(+to.slice(0, 4), +to.slice(5, 7) - 1, +to.slice(8, 10));
  const days = Math.floor((endUTC - startUTC) / 86400_000) + 1;

  // Auto-coarsen per non generare troppi bucket (perf + leggibilità)
  const MAX = 3000;
  const count = (gr: Granularity) => (gr === "day" ? days : gr === "hour" ? days * 24 : days * 1440);
  let g = requested;
  let coarsened = false;
  if (count(g) > MAX) {
    coarsened = true;
    if (g === "minute") g = "hour";
    if (count(g) > MAX) g = "day";
  }

  // Gap-fill: genera tutti i bucket del range (chiavi calendario in fuso Roma)
  const buckets: { label: string; scans: number }[] = [];
  const index = new Map<string, number>();
  for (let dms = startUTC; dms <= endUTC; dms += 86400_000) {
    const d = new Date(dms);
    const y = d.getUTCFullYear();
    const mo = pad(d.getUTCMonth() + 1);
    const dd = pad(d.getUTCDate());
    if (g === "day") {
      index.set(`${y}-${mo}-${dd}`, buckets.length);
      buckets.push({ label: `${dd}/${mo}`, scans: 0 });
    } else if (g === "hour") {
      for (let hh = 0; hh < 24; hh++) {
        index.set(`${y}-${mo}-${dd} ${pad(hh)}`, buckets.length);
        buckets.push({ label: `${dd}/${mo} ${pad(hh)}:00`, scans: 0 });
      }
    } else {
      for (let hh = 0; hh < 24; hh++)
        for (let mi = 0; mi < 60; mi++) {
          index.set(`${y}-${mo}-${dd} ${pad(hh)}:${pad(mi)}`, buckets.length);
          buckets.push({ label: `${pad(hh)}:${pad(mi)}`, scans: 0 });
        }
    }
  }

  // Carica le scansioni nella finestra UTC (con margine ±1/2 giorni per coprire l'offset di fuso)
  const scans = await prisma.scan.findMany({
    where: {
      qrCodeId: qrId,
      isBot: false,
      timestamp: { gte: new Date(startUTC - 86400_000), lt: new Date(endUTC + 2 * 86400_000) },
    },
    select: { timestamp: true },
    take: 50000,
  });
  for (const s of scans) {
    const { key } = romeBucket(s.timestamp, g);
    const idx = index.get(key);
    if (idx !== undefined) buckets[idx]!.scans++;
  }

  return { series: buckets.map((b) => ({ date: b.label, scans: b.scans })), granularity: g, coarsened };
}

function topCounts(items: (string | null)[], topN: number): { label: string; value: number }[] {
  const counts = new Map<string, number>();
  for (const it of items) {
    const key = it ?? "sconosciuto";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, topN);
}
