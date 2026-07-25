import QRCode from "qrcode";
import sharp from "sharp";

export type CornerStyle = "square" | "rounded" | "extra-rounded";
export type DotStyle = "square" | "rounded" | "dots";

export type QrOptions = {
  data: string;
  fgColor?: string;
  bgColor?: string;
  errorLevel?: "L" | "M" | "Q" | "H";
  size?: number;
  margin?: number;
  logoDataUrl?: string | null;
  logoSize?: number; // 5-40 (% of QR size)
  logoPadding?: number; // 0-30 (% of logo size) — space around logo inside bg frame
  logoRadius?: number; // 0-50 (% of frame size) — 50 = perfectly round
  logoBgColor?: string | null; // null = match bgColor; "transparent" = no bg; hex = custom
  dotStyle?: DotStyle;
  cornerStyle?: CornerStyle;
};

export async function generateQrPng(opts: QrOptions): Promise<Buffer> {
  const {
    data,
    fgColor = "#000000",
    bgColor = "#FFFFFF",
    errorLevel = "H",
    size = 1024,
    margin = 2,
    logoDataUrl,
    logoSize = 20,
    logoPadding = 12,
    logoRadius = 20,
    logoBgColor = null,
    dotStyle = "square",
    cornerStyle = "square",
  } = opts;

  const svg = await renderQrSvg({ data, fgColor, bgColor, errorLevel, size, margin, dotStyle, cornerStyle });
  let img = sharp(Buffer.from(svg)).png();

  if (logoDataUrl) {
    const match = logoDataUrl.match(/^data:image\/[a-zA-Z+]+;base64,(.+)$/);
    if (match) {
      const logoBuffer = Buffer.from(match[1], "base64");
      const logoPx = Math.round((size * Math.min(Math.max(logoSize, 5), 40)) / 100);
      const padPct = Math.min(Math.max(logoPadding, 0), 30) / 100;
      const padding = Math.round(logoPx * padPct);
      const totalSize = logoPx + padding * 2;
      const radiusPct = Math.min(Math.max(logoRadius, 0), 50) / 100;
      const radius = Math.round(totalSize * radiusPct);

      const resizedLogo = await sharp(logoBuffer)
        .resize(logoPx, logoPx, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 0 } })
        .png()
        .toBuffer();

      const composites: sharp.OverlayOptions[] = [];

      // Background frame (skip if transparent)
      const effectiveBg = logoBgColor ?? bgColor;
      if (effectiveBg !== "transparent" && padding > 0) {
        const bgRect = Buffer.from(
          `<svg xmlns="http://www.w3.org/2000/svg" width="${totalSize}" height="${totalSize}"><rect width="${totalSize}" height="${totalSize}" rx="${radius}" ry="${radius}" fill="${effectiveBg}"/></svg>`
        );
        composites.push({ input: bgRect, gravity: "center" });
      } else if (effectiveBg !== "transparent" && padding === 0 && radiusPct > 0) {
        // No padding but rounded corners: draw a tight bg behind the logo
        const bgRect = Buffer.from(
          `<svg xmlns="http://www.w3.org/2000/svg" width="${logoPx}" height="${logoPx}"><rect width="${logoPx}" height="${logoPx}" rx="${Math.round(logoPx * radiusPct)}" ry="${Math.round(logoPx * radiusPct)}" fill="${effectiveBg}"/></svg>`
        );
        composites.push({ input: bgRect, gravity: "center" });
      }

      // Round-clip the logo itself if radius is large enough that it would otherwise look weird
      // (keep the logo rectangular - the user controls visible roundness via the bg frame)
      composites.push({ input: resizedLogo, gravity: "center" });

      const base = await img.toBuffer();
      img = sharp(base).composite(composites).png();
    }
  }

  return img.toBuffer();
}

export async function renderQrSvg(opts: {
  data: string;
  fgColor: string;
  bgColor: string;
  errorLevel: "L" | "M" | "Q" | "H";
  size: number;
  margin: number;
  dotStyle: DotStyle;
  cornerStyle?: CornerStyle;
  logoDataUrl?: string | null;
  logoSize?: number;
  logoPadding?: number;
  logoRadius?: number;
  logoBgColor?: string | null;
}): Promise<string> {
  const {
    data,
    fgColor,
    bgColor,
    errorLevel,
    size,
    margin,
    dotStyle,
    cornerStyle = "square",
    logoDataUrl,
    logoSize = 20,
    logoPadding = 12,
    logoRadius = 20,
    logoBgColor = null,
  } = opts;

  const qr = QRCode.create(data, { errorCorrectionLevel: errorLevel });
  const modules = qr.modules;
  const count = modules.size;
  const cellSize = size / (count + margin * 2);
  const fullMargin = cellSize * margin;

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" shape-rendering="${dotStyle === "square" && cornerStyle === "square" ? "crispEdges" : "geometricPrecision"}">`
  );
  parts.push(`<rect width="${size}" height="${size}" fill="${bgColor}"/>`);

  const r = dotStyle === "rounded" ? cellSize * 0.3 : dotStyle === "dots" ? cellSize / 2 : 0;

  // Finder pattern regions: 7x7 cells at top-left, top-right, bottom-left
  const finderRegions: { x: number; y: number }[] = [
    { x: 0, y: 0 },
    { x: count - 7, y: 0 },
    { x: 0, y: count - 7 },
  ];
  const isInFinder = (x: number, y: number): boolean => {
    return finderRegions.some((r) => x >= r.x && x < r.x + 7 && y >= r.y && y < r.y + 7);
  };

  for (let y = 0; y < count; y++) {
    for (let x = 0; x < count; x++) {
      if (isInFinder(x, y)) continue;
      if (modules.get(x, y)) {
        const cx = fullMargin + x * cellSize;
        const cy = fullMargin + y * cellSize;
        if (dotStyle === "dots") {
          parts.push(
            `<circle cx="${cx + cellSize / 2}" cy="${cy + cellSize / 2}" r="${cellSize / 2.1}" fill="${fgColor}"/>`
          );
        } else {
          parts.push(
            `<rect x="${cx}" y="${cy}" width="${cellSize}" height="${cellSize}" rx="${r}" ry="${r}" fill="${fgColor}"/>`
          );
        }
      }
    }
  }

  // Render the 3 finder patterns with cornerStyle
  for (const region of finderRegions) {
    parts.push(renderFinderPattern(region.x, region.y, cellSize, fullMargin, fgColor, bgColor, cornerStyle));
  }

  // Logo centrale (replica della logica di generateQrPng)
  if (logoDataUrl) {
    const logoPx = Math.round((size * Math.min(Math.max(logoSize, 5), 40)) / 100);
    const padPct = Math.min(Math.max(logoPadding, 0), 30) / 100;
    const padding = Math.round(logoPx * padPct);
    const totalSize = logoPx + padding * 2;
    const radiusPct = Math.min(Math.max(logoRadius, 0), 50) / 100;
    const radius = Math.round(totalSize * radiusPct);
    const effectiveBg = logoBgColor ?? bgColor;
    const centerX = size / 2;
    const centerY = size / 2;

    if (effectiveBg !== "transparent" && padding > 0) {
      const frameX = centerX - totalSize / 2;
      const frameY = centerY - totalSize / 2;
      parts.push(
        `<rect x="${frameX}" y="${frameY}" width="${totalSize}" height="${totalSize}" rx="${radius}" ry="${radius}" fill="${effectiveBg}"/>`
      );
    } else if (effectiveBg !== "transparent" && padding === 0 && radiusPct > 0) {
      const tightRadius = Math.round(logoPx * radiusPct);
      const tightX = centerX - logoPx / 2;
      const tightY = centerY - logoPx / 2;
      parts.push(
        `<rect x="${tightX}" y="${tightY}" width="${logoPx}" height="${logoPx}" rx="${tightRadius}" ry="${tightRadius}" fill="${effectiveBg}"/>`
      );
    }

    const logoX = centerX - logoPx / 2;
    const logoY = centerY - logoPx / 2;

    // Per i logo SVG: inline come nested <svg> così funziona in tutti i viewer (Illustrator/InDesign/Inkscape/print).
    // Per gli altri formati (PNG/JPG): <image> con data URL.
    const inlinedSvg = tryInlineSvgLogo(logoDataUrl, logoX, logoY, logoPx);
    if (inlinedSvg) {
      parts.push(inlinedSvg);
    } else {
      parts.push(
        `<image href="${escapeXmlAttr(logoDataUrl)}" xlink:href="${escapeXmlAttr(logoDataUrl)}" x="${logoX}" y="${logoY}" width="${logoPx}" height="${logoPx}" preserveAspectRatio="xMidYMid meet"/>`
      );
    }
  }

  parts.push(`</svg>`);
  return parts.join("");
}

function escapeXmlAttr(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function tryInlineSvgLogo(dataUrl: string, x: number, y: number, sizePx: number): string | null {
  // Accetta data URL SVG sia base64 sia percent-encoded
  const base64Match = dataUrl.match(/^data:image\/svg\+xml(?:;[^,]*)?;base64,(.+)$/i);
  const utf8Match = dataUrl.match(/^data:image\/svg\+xml(?:;[^,]*)?,(.+)$/i);
  let raw: string;
  if (base64Match) {
    try {
      raw = Buffer.from(base64Match[1], "base64").toString("utf-8");
    } catch {
      return null;
    }
  } else if (utf8Match) {
    try {
      raw = decodeURIComponent(utf8Match[1]);
    } catch {
      return null;
    }
  } else {
    return null;
  }

  const cleaned = raw
    .replace(/<\?xml[\s\S]*?\?>/g, "")
    .replace(/<!DOCTYPE[\s\S]*?>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .trim();

  const openTag = cleaned.match(/<svg\b([^>]*)>/i);
  if (!openTag) return null;
  const openEnd = (openTag.index ?? 0) + openTag[0].length;
  const closeStart = cleaned.lastIndexOf("</svg>");
  if (closeStart === -1 || closeStart < openEnd) return null;
  const attrs = openTag[1];
  const inner = cleaned.slice(openEnd, closeStart);

  const vbMatch = attrs.match(/viewBox\s*=\s*["']([^"']+)["']/i);
  let viewBox = vbMatch ? vbMatch[1] : null;
  if (!viewBox) {
    const wMatch = attrs.match(/\bwidth\s*=\s*["']?([0-9.]+)/i);
    const hMatch = attrs.match(/\bheight\s*=\s*["']?([0-9.]+)/i);
    if (wMatch && hMatch) viewBox = `0 0 ${wMatch[1]} ${hMatch[1]}`;
    else viewBox = "0 0 100 100";
  }

  // Riporta le dichiarazioni di namespace del tag originale (es. xmlns:serif di Affinity):
  // il contenuto può usare quei prefissi e senza dichiarazione l'XML è invalido.
  const nsDecls = (attrs.match(/xmlns:[a-zA-Z_][\w.-]*\s*=\s*["'][^"']*["']/gi) ?? []).join(" ");

  return `<svg ${nsDecls} x="${x}" y="${y}" width="${sizePx}" height="${sizePx}" viewBox="${viewBox}" preserveAspectRatio="xMidYMid meet" overflow="visible">${inner}</svg>`;
}

function renderFinderPattern(
  cellX: number,
  cellY: number,
  cellSize: number,
  fullMargin: number,
  fgColor: string,
  bgColor: string,
  style: CornerStyle
): string {
  const x = fullMargin + cellX * cellSize;
  const y = fullMargin + cellY * cellSize;
  const outerSize = 7 * cellSize;
  const middleSize = 5 * cellSize;
  const innerSize = 3 * cellSize;
  const middleOffset = cellSize;
  const innerOffset = 2 * cellSize;

  let rOuter = 0;
  let rInner = 0;
  if (style === "rounded") {
    rOuter = cellSize * 1.0;
    rInner = cellSize * 0.5;
  } else if (style === "extra-rounded") {
    rOuter = cellSize * 2.0;
    rInner = cellSize * 1.2;
  }

  return [
    // Outer ring
    `<rect x="${x}" y="${y}" width="${outerSize}" height="${outerSize}" rx="${rOuter}" ry="${rOuter}" fill="${fgColor}"/>`,
    // Cutout (middle)
    `<rect x="${x + middleOffset}" y="${y + middleOffset}" width="${middleSize}" height="${middleSize}" rx="${rOuter * 0.6}" ry="${rOuter * 0.6}" fill="${bgColor}"/>`,
    // Inner pupil
    `<rect x="${x + innerOffset}" y="${y + innerOffset}" width="${innerSize}" height="${innerSize}" rx="${rInner}" ry="${rInner}" fill="${fgColor}"/>`,
  ].join("");
}

export { buildEncodedContent } from "@/lib/qr-encode";
