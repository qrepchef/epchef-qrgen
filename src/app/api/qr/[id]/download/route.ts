import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { generateQrPng } from "@/lib/qr";
import { buildShortUrl } from "@/lib/short-url";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return new NextResponse("Unauthorized", { status: 401 });
  const { id } = await params;
  const url = new URL(req.url);
  const size = Math.min(parseInt(url.searchParams.get("size") ?? "1024"), 4096);
  const format = url.searchParams.get("format") ?? "png";
  const pdfLayout = url.searchParams.get("layout") ?? "biglietto"; // biglietto | a4 | etichette

  const qr = await prisma.qrCode.findFirst({ where: { id, userId: session.user.id } });
  if (!qr) return new NextResponse("Not found", { status: 404 });

  const data = qr.type === "dynamic" && qr.shortCode ? buildShortUrl(qr.shortCode) : qr.targetUrl;

  if (format === "svg") {
    const { renderQrSvg } = await import("@/lib/qr");
    const svg = await renderQrSvg({
      data,
      fgColor: qr.fgColor,
      bgColor: qr.bgColor,
      errorLevel: qr.errorLevel as "L" | "M" | "Q" | "H",
      size,
      margin: 2,
      dotStyle: qr.dotStyle as "square" | "rounded" | "dots",
      cornerStyle: qr.cornerStyle as "square" | "rounded" | "extra-rounded",
      logoDataUrl: qr.logoDataUrl,
      logoSize: qr.logoSize,
      logoPadding: qr.logoPadding,
      logoRadius: qr.logoRadius,
      logoBgColor: qr.logoBgColor,
    });
    return new NextResponse(svg, {
      headers: {
        "Content-Type": "image/svg+xml",
        "Content-Disposition": `attachment; filename="${slug(qr.name)}.svg"`,
      },
    });
  }

  const png = await generateQrPng({
    data,
    fgColor: qr.fgColor,
    bgColor: qr.bgColor,
    errorLevel: qr.errorLevel as "L" | "M" | "Q" | "H",
    size,
    logoDataUrl: qr.logoDataUrl,
    logoSize: qr.logoSize,
    logoPadding: qr.logoPadding,
    logoRadius: qr.logoRadius,
    logoBgColor: qr.logoBgColor,
    dotStyle: qr.dotStyle as "square" | "rounded" | "dots",
    cornerStyle: qr.cornerStyle as "square" | "rounded" | "extra-rounded",
  });

  if (format === "pdf") {
    const pdfBytes = await buildPdf(png, qr.name, pdfLayout);
    return new NextResponse(new Uint8Array(pdfBytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${slug(qr.name)}-${pdfLayout}.pdf"`,
      },
    });
  }

  return new NextResponse(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `attachment; filename="${slug(qr.name)}.png"`,
    },
  });
}

// 1 mm = 2.83465 pt
const MM = 2.83465;

async function buildPdf(qrPng: Buffer, name: string, layout: string): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  const image = await pdf.embedPng(qrPng);

  if (layout === "biglietto") {
    // Biglietto da visita standard 85x55 mm, QR centrato + nome sotto
    const w = 85 * MM;
    const h = 55 * MM;
    const page = pdf.addPage([w, h]);
    page.drawRectangle({ x: 0, y: 0, width: w, height: h, color: rgb(1, 1, 1) });
    const qrSize = 42 * MM;
    page.drawImage(image, {
      x: (w - qrSize) / 2,
      y: h - qrSize - 4 * MM,
      width: qrSize,
      height: qrSize,
    });
    const text = name.slice(0, 40);
    const tw = font.widthOfTextAtSize(text, 8);
    page.drawText(text, { x: (w - tw) / 2, y: 4 * MM, size: 8, font, color: rgb(0, 0.13, 0.32) });
    return pdf.save();
  }

  if (layout === "etichette") {
    // 21 etichette per A4 (3 colonne × 7 righe, formato 70×42.3mm tipo Avery 3475)
    const a4w = 210 * MM;
    const a4h = 297 * MM;
    const page = pdf.addPage([a4w, a4h]);
    const cols = 3;
    const rows = 7;
    const labelW = 70 * MM;
    const labelH = (297 / 7) * MM;
    const qrSize = 28 * MM;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x0 = c * labelW;
        const y0 = a4h - (r + 1) * labelH;
        const qrX = x0 + (labelW - qrSize) / 2;
        const qrY = y0 + (labelH - qrSize) / 2;
        page.drawImage(image, { x: qrX, y: qrY, width: qrSize, height: qrSize });
      }
    }
    return pdf.save();
  }

  // default: a4 (foglio A4 con un QR grande al centro + nome)
  const a4w = 210 * MM;
  const a4h = 297 * MM;
  const page = pdf.addPage([a4w, a4h]);
  const qrSize = 140 * MM;
  page.drawImage(image, {
    x: (a4w - qrSize) / 2,
    y: (a4h - qrSize) / 2 + 10 * MM,
    width: qrSize,
    height: qrSize,
  });
  const text = name.slice(0, 60);
  const tw = font.widthOfTextAtSize(text, 18);
  page.drawText(text, {
    x: (a4w - tw) / 2,
    y: (a4h - qrSize) / 2 - 5 * MM,
    size: 18,
    font,
    color: rgb(0, 0.13, 0.32),
  });
  return pdf.save();
}

function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "qrcode";
}
