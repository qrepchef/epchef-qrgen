import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";

// Avvolge accessi cron — anche se il cron Vercel gira solo 1/giorno su Hobby,
// proteggiamo l'endpoint con CRON_SECRET come header Authorization.
function isAuthorized(req: NextRequest): boolean {
  const expected = process.env.CRON_SECRET;
  if (!expected) {
    // In dev locale senza secret, accetta solo localhost
    const host = req.headers.get("host") ?? "";
    return host.startsWith("localhost") || host.startsWith("127.0.0.1");
  }
  const header = req.headers.get("authorization") ?? "";
  return header === `Bearer ${expected}`;
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Periodo: mese precedente, fuso Europe/Rome → calcolo UTC equivalente approssimativo
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1, 0, 0, 0));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0));

  const monthName = start.toLocaleDateString("it-IT", { month: "long", year: "numeric", timeZone: "Europe/Rome" });

  const users = await prisma.user.findMany({
    where: { qrCodes: { some: {} } },
    select: {
      id: true,
      email: true,
      name: true,
      qrCodes: {
        select: {
          id: true,
          name: true,
          shortCode: true,
          scans: {
            where: { timestamp: { gte: start, lt: end }, isBot: false },
            select: { country: true, device: true },
          },
        },
      },
    },
  });

  let sent = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const user of users) {
    const qrSummaries = user.qrCodes
      .map((qr) => {
        const total = qr.scans.length;
        if (total === 0) return null;
        const byCountry = topCounts(qr.scans.map((s) => s.country));
        const byDevice = topCounts(qr.scans.map((s) => s.device));
        return {
          name: qr.name,
          shortCode: qr.shortCode,
          total,
          topCountry: byCountry[0]?.label ?? "—",
          topDevice: byDevice[0]?.label ?? "—",
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.total - a.total);

    const grandTotal = qrSummaries.reduce((s, q) => s + q.total, 0);

    if (grandTotal === 0) {
      skipped++;
      continue;
    }

    const html = renderMonthlyReportHtml({
      name: user.name,
      monthName,
      grandTotal,
      qrs: qrSummaries.slice(0, 10),
      othersCount: Math.max(0, qrSummaries.length - 10),
    });

    const res = await sendEmail({
      to: user.email,
      subject: `Report scansioni — ${monthName}`,
      html,
      text: `Nel ${monthName} hai totalizzato ${grandTotal} scansioni su ${qrSummaries.length} QR. Apri il dashboard per dettagli.`,
    });

    if (res.ok) sent++;
    else errors.push(`${user.email}: ${res.reason}`);
  }

  return NextResponse.json({ ok: true, sent, skipped, errors, period: { start, end } });
}

function topCounts(values: (string | null)[]): { label: string; value: number }[] {
  const map = new Map<string, number>();
  for (const v of values) {
    if (!v) continue;
    map.set(v, (map.get(v) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
}

const appUrl = process.env.APP_URL ?? process.env.NEXTAUTH_URL ?? "http://localhost:3000";

function renderMonthlyReportHtml(args: {
  name: string | null;
  monthName: string;
  grandTotal: number;
  qrs: { name: string; shortCode: string | null; total: number; topCountry: string; topDevice: string }[];
  othersCount: number;
}): string {
  const greeting = args.name ? `Ciao ${escapeHtml(args.name)},` : "Ciao,";
  const rows = args.qrs
    .map(
      (q) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #eee;">
          <div style="font-weight:600;color:#091D19;">${escapeHtml(q.name)}</div>
          ${q.shortCode ? `<div style="font-family:monospace;font-size:11px;color:#71727b;">/q/${escapeHtml(q.shortCode)}</div>` : ""}
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #eee;text-align:right;font-weight:700;color:#1F5D3B;">${q.total}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #eee;color:#555;font-size:13px;">${escapeHtml(q.topCountry)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #eee;color:#555;font-size:13px;">${escapeHtml(q.topDevice)}</td>
      </tr>`
    )
    .join("");

  return `<!doctype html>
<html lang="it"><head><meta charset="utf-8"><title>Report scansioni — ${escapeHtml(args.monthName)}</title></head>
<body style="margin:0;padding:0;background:#F6F1E8;font-family:-apple-system,'Segoe UI',Roboto,sans-serif;color:#091D19;">
  <div style="max-width:640px;margin:0 auto;padding:32px 16px;">
    <div style="background:#ffffff;border:1px solid #dedede;border-radius:14px;padding:28px;">
      <div style="font-weight:700;font-size:18px;color:#1F5D3B;margin-bottom:20px;">QRGen</div>
      <h1 style="margin:0 0 12px;font-size:22px;color:#091D19;">Report ${escapeHtml(args.monthName)}</h1>
      <p style="margin:0 0 16px;line-height:1.5;">${greeting}</p>
      <p style="margin:0 0 24px;line-height:1.5;">
        Nel periodo i tuoi QR code hanno totalizzato <strong style="color:#1F5D3B;font-size:18px;">${args.grandTotal}</strong> scansioni umane (escluse anteprime social e crawler).
      </p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <thead>
          <tr style="background:#F6F1E8;text-align:left;">
            <th style="padding:10px 12px;font-weight:600;font-size:12px;color:#555;">QR</th>
            <th style="padding:10px 12px;font-weight:600;font-size:12px;color:#555;text-align:right;">Scansioni</th>
            <th style="padding:10px 12px;font-weight:600;font-size:12px;color:#555;">Top paese</th>
            <th style="padding:10px 12px;font-weight:600;font-size:12px;color:#555;">Top device</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      ${args.othersCount > 0 ? `<p style="margin:12px 0 0;color:#71727b;font-size:12px;">+ altri ${args.othersCount} QR con scansioni</p>` : ""}
      <p style="margin:24px 0;">
        <a href="${appUrl}/dashboard" style="display:inline-block;background:#1F5D3B;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600;">Apri il dashboard</a>
      </p>
      <p style="margin:0;color:#71727b;font-size:12px;">Report automatico mensile. Per disattivarlo rispondi a questa email.</p>
    </div>
  </div>
</body></html>`;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
