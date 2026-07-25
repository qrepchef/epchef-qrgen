import { NextRequest, NextResponse, after } from "next/server";
import { neon } from "@neondatabase/serverless";

export const runtime = "edge";

type QrLookup = {
  id: string;
  target_url: string;
  content_type: string;
  is_active: boolean;
  expires_at: Date | null;
  scan_limit: number | null;
  scans_count: number;
  has_password: boolean;
  use_branded_landing: boolean;
  target_url_b: string | null;
  split_b: number | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_term: string | null;
  utm_content: string | null;
};

// Invia il tracking della scansione a /api/track (Node runtime).
// Usa after(): il redirect viene restituito subito, ma la piattaforma tiene viva
// la funzione edge finché il salvataggio non è completato — così la scansione NON
// si perde quando la funzione termina (problema dei fetch fire-and-forget, specie
// con il DB Neon "freddo"). Il comportamento del redirect resta identico.
function fireTracking(req: NextRequest, qrCodeId: string, variant: "A" | "B" | null) {
  const trackUrl = new URL("/api/track", req.url).toString();
  const trackBody = {
    qrCodeId,
    variant,
    ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? req.headers.get("x-real-ip") ?? "",
    userAgent: req.headers.get("user-agent"),
    referrer: req.headers.get("referer"),
    country: req.headers.get("x-vercel-ip-country"),
    region: req.headers.get("x-vercel-ip-country-region"),
    city: req.headers.get("x-vercel-ip-city"),
    latitude: req.headers.get("x-vercel-ip-latitude"),
    longitude: req.headers.get("x-vercel-ip-longitude"),
  };
  after(
    fetch(trackUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(trackBody),
      keepalive: true,
    })
      .then(() => undefined)
      .catch(() => undefined)
  );
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;

  const sql = neon(process.env.DATABASE_URL!);
  const rows = (await sql`
    SELECT q.id,
           q."targetUrl"  AS target_url,
           q."contentType" AS content_type,
           q."isActive"   AS is_active,
           q."expiresAt"  AS expires_at,
           q."scanLimit"  AS scan_limit,
           (q."passwordHash" IS NOT NULL) AS has_password,
           q."useBrandedLanding" AS use_branded_landing,
           q."targetUrlB"        AS target_url_b,
           q."splitB"            AS split_b,
           q."utmSource"   AS utm_source,
           q."utmMedium"   AS utm_medium,
           q."utmCampaign" AS utm_campaign,
           q."utmTerm"     AS utm_term,
           q."utmContent"  AS utm_content,
           COALESCE((SELECT count(*)::int FROM "Scan" s WHERE s."qrCodeId" = q.id AND s."isBot" = false), 0) AS scans_count
    FROM "QrCode" q
    WHERE q."shortCode" = ${code}
    LIMIT 1
  `) as unknown as QrLookup[];

  const qr = rows[0];
  if (!qr) return new NextResponse("Not found", { status: 404 });
  if (!qr.is_active) return new NextResponse("This QR code is paused.", { status: 403 });
  if (qr.expires_at && new Date(qr.expires_at) < new Date()) {
    return new NextResponse("This QR code has expired.", { status: 410 });
  }
  if (qr.scan_limit && qr.scans_count >= qr.scan_limit) {
    return new NextResponse("Scan limit reached.", { status: 410 });
  }

  // QR di tipo "feedback": non c'è redirect, mostriamo la pagina hosted con le stelle (Node runtime).
  // Tracciamo comunque la scansione (= visualizzazione del form) per il tasso di conversione.
  if (qr.content_type === "feedback") {
    fireTracking(req, qr.id, null);
    return NextResponse.redirect(new URL(`/q/${code}/feedback`, req.url), 302);
  }

  // Se il QR ha password, mandiamo l'utente alla pagina di sblocco (Node runtime)
  if (qr.has_password) {
    return NextResponse.redirect(new URL(`/q/${code}/unlock`, req.url), 302);
  }

  // Se il QR usa una landing brandizzata intermedia, mandiamo l'utente lì (Node runtime)
  // Solo se il request non viene già dalla landing (param ?go=1 bypassa).
  const goParam = req.nextUrl.searchParams.get("go");
  if (qr.use_branded_landing && goParam !== "1") {
    return NextResponse.redirect(new URL(`/q/${code}/intro`, req.url), 302);
  }

  // A/B testing: scegli variante in base a splitB%
  let chosenTarget = qr.target_url;
  let variant: "A" | "B" | null = null;
  if (qr.target_url_b && qr.split_b && qr.split_b > 0 && qr.split_b < 100) {
    const roll = Math.random() * 100;
    if (roll < qr.split_b) {
      chosenTarget = qr.target_url_b;
      variant = "B";
    } else {
      variant = "A";
    }
  }

  // Tracking asincrono — non blocca il redirect
  fireTracking(req, qr.id, variant);

  let url = chosenTarget.trim();
  if (!/^https?:\/\//i.test(url) && !url.startsWith("mailto:") && !url.startsWith("tel:") && !url.startsWith("sms:")) {
    url = `https://${url}`;
  }

  // Appendi UTM se configurati, solo per URL http(s) (non per mailto/tel/sms)
  if (/^https?:\/\//i.test(url)) {
    const utm: [string, string | null][] = [
      ["utm_source", qr.utm_source],
      ["utm_medium", qr.utm_medium],
      ["utm_campaign", qr.utm_campaign],
      ["utm_term", qr.utm_term],
      ["utm_content", qr.utm_content],
    ];
    const present = utm.filter(([, v]) => v && v.length > 0) as [string, string][];
    if (present.length > 0) {
      try {
        const u = new URL(url);
        for (const [k, v] of present) {
          if (!u.searchParams.has(k)) u.searchParams.set(k, v);
        }
        url = u.toString();
      } catch {
        // se l'URL è malformato, lascia com'è
      }
    }
  }

  return NextResponse.redirect(url, 302);
}
