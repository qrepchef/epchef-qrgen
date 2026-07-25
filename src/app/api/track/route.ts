import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashIp, parseUserAgent } from "@/lib/scan-tracking";

type TrackBody = {
  qrCodeId: string;
  variant?: "A" | "B" | null;
  ip?: string;
  userAgent?: string | null;
  referrer?: string | null;
  country?: string | null;
  region?: string | null;
  city?: string | null;
  latitude?: string | null;
  longitude?: string | null;
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as TrackBody;
    if (!body?.qrCodeId) return NextResponse.json({ ok: false }, { status: 400 });

    const { device, os, browser, isBot } = parseUserAgent(body.userAgent ?? null);
    const lat = body.latitude ? parseFloat(body.latitude) : null;
    const lng = body.longitude ? parseFloat(body.longitude) : null;

    await prisma.scan.create({
      data: {
        qrCodeId: body.qrCodeId,
        ipHash: body.ip ? hashIp(body.ip) : null,
        userAgent: body.userAgent?.slice(0, 500) ?? null,
        device,
        os,
        browser,
        isBot,
        variant: body.variant ?? null,
        referrer: body.referrer?.slice(0, 500) ?? null,
        country: body.country ?? null,
        region: body.region ?? null,
        city: body.city ?? null,
        latitude: lat !== null && !Number.isNaN(lat) ? lat : null,
        longitude: lng !== null && !Number.isNaN(lng) ? lng : null,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && (e as { code: string }).code === "P2003") {
      // QR cancellato mid-flight, ignora silenziosamente
      return NextResponse.json({ ok: true, skipped: "fk_violation" });
    }
    console.error("track failed:", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
