import crypto from "crypto";
import { UAParser } from "ua-parser-js";

const IP_SALT = process.env.AUTH_SECRET ?? "qrgen-salt";

export function hashIp(ip: string): string {
  return crypto.createHash("sha256").update(ip + IP_SALT).digest("hex").slice(0, 32);
}

export function extractClientIp(headers: Headers): string {
  const fwd = headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return headers.get("x-real-ip") ?? "0.0.0.0";
}

export function parseUserAgent(ua: string | null): {
  device: string | null;
  os: string | null;
  browser: string | null;
  isBot: boolean;
} {
  if (!ua) return { device: null, os: null, browser: null, isBot: false };
  const parser = new UAParser(ua);
  const r = parser.getResult();
  const deviceType = r.device.type;
  return {
    device: deviceType ?? "desktop",
    os: r.os.name ?? null,
    browser: r.browser.name ?? null,
    isBot: isBotUserAgent(ua),
  };
}

/**
 * Riconosce bot, crawler, link unfurler (Slack/WhatsApp/Telegram/Facebook), preview iOS/Android.
 * Lista pragmatica: nessun database esterno, solo pattern noti su UA.
 */
const BOT_PATTERNS: RegExp[] = [
  /bot\b/i,
  /crawl/i,
  /spider/i,
  /slurp/i,
  /\bcurl\b/i,
  /wget/i,
  /python-requests/i,
  /libwww-perl/i,
  /go-http-client/i,
  /java\//i,
  /okhttp/i,
  /facebookexternalhit/i,
  /facebookcatalog/i,
  /twitterbot/i,
  /linkedinbot/i,
  /slackbot/i,
  /discordbot/i,
  /telegrambot/i,
  /whatsapp/i,
  /skypeuripreview/i,
  /viber/i,
  /pinterest/i,
  /tumblrbot/i,
  /redditbot/i,
  /vkshare/i,
  /embedly/i,
  /quora/i,
  /flipboard/i,
  /applebot/i,
  /bingpreview/i,
  /yandex/i,
  /baidu/i,
  /duckduckbot/i,
  /sogou/i,
  /headlesschrome/i,
  /phantomjs/i,
  /puppeteer/i,
  /playwright/i,
  /chrome-lighthouse/i,
  /pagespeed/i,
  /uptimerobot/i,
  /pingdom/i,
  /statuscake/i,
  /betteruptime/i,
];

export function isBotUserAgent(ua: string | null | undefined): boolean {
  if (!ua) return true; // assenza di UA = probabilmente bot/script
  return BOT_PATTERNS.some((re) => re.test(ua));
}

export type GeoData = {
  country: string | null;
  region: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
};

export async function lookupGeo(ip: string, headers: Headers): Promise<GeoData> {
  // Vercel injects geo headers — use them when available
  const vercelCountry = headers.get("x-vercel-ip-country");
  if (vercelCountry) {
    return {
      country: vercelCountry,
      region: headers.get("x-vercel-ip-country-region"),
      city: headers.get("x-vercel-ip-city") ? decodeURIComponent(headers.get("x-vercel-ip-city")!) : null,
      latitude: parseFloat(headers.get("x-vercel-ip-latitude") ?? "") || null,
      longitude: parseFloat(headers.get("x-vercel-ip-longitude") ?? "") || null,
    };
  }

  // Local dev or non-Vercel: skip external lookup for privacy/perf in dev
  if (!ip || ip === "0.0.0.0" || ip === "127.0.0.1" || ip.startsWith("192.168.") || ip.startsWith("10.")) {
    return { country: null, region: null, city: null, latitude: null, longitude: null };
  }

  try {
    const res = await fetch(`https://ipapi.co/${ip}/json/`, {
      headers: { "User-Agent": "QRGen/1.0" },
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) throw new Error("geo lookup failed");
    const data = (await res.json()) as {
      country_code?: string;
      region?: string;
      city?: string;
      latitude?: number;
      longitude?: number;
    };
    return {
      country: data.country_code ?? null,
      region: data.region ?? null,
      city: data.city ?? null,
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
    };
  } catch {
    return { country: null, region: null, city: null, latitude: null, longitude: null };
  }
}
