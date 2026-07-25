import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { buildEncodedContent, generateQrPng } from "@/lib/qr";
import { buildShortUrl } from "@/lib/short-url";

const schema = z.object({
  type: z.enum(["static", "dynamic"]).default("static"),
  contentType: z.enum(["url", "text", "wifi", "email", "phone", "sms", "whatsapp", "vcard", "feedback"]).default("url"),
  payload: z.record(z.string(), z.string().optional()).default({}),
  shortDomain: z.string().default(process.env.SHORT_DOMAIN ?? "gmw.qr"),
  previewCode: z.string().default("preview"),
  fgColor: z.string().default("#000000"),
  bgColor: z.string().default("#FFFFFF"),
  dotStyle: z.enum(["square", "rounded", "dots"]).default("square"),
  cornerStyle: z.enum(["square", "rounded", "extra-rounded"]).default("square"),
  errorLevel: z.enum(["L", "M", "Q", "H"]).default("H"),
  logoDataUrl: z.string().optional().nullable(),
  logoSize: z.number().min(5).max(40).default(20),
  logoPadding: z.number().min(0).max(30).default(12),
  logoRadius: z.number().min(0).max(50).default(20),
  logoBgColor: z.string().nullable().optional(),
  size: z.number().min(128).max(2048).default(512),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const opts = schema.parse(body);

    const encoded =
      opts.type === "dynamic"
        ? buildShortUrl(opts.previewCode)
        : buildEncodedContent({ contentType: opts.contentType, payload: opts.payload });

    if (!encoded) {
      return NextResponse.json({ error: "Empty content" }, { status: 400 });
    }

    const png = await generateQrPng({
      data: encoded,
      fgColor: opts.fgColor,
      bgColor: opts.bgColor,
      errorLevel: opts.errorLevel,
      size: opts.size,
      logoDataUrl: opts.logoDataUrl,
      logoSize: opts.logoSize,
      logoPadding: opts.logoPadding,
      logoRadius: opts.logoRadius,
      logoBgColor: opts.logoBgColor ?? null,
      dotStyle: opts.dotStyle,
      cornerStyle: opts.cornerStyle,
    });

    return new NextResponse(new Uint8Array(png), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "preview failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
