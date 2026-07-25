"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateUniqueShortCode } from "@/lib/short-code";
import { revalidatePath } from "next/cache";

type Row = {
  name: string;
  targetUrl: string;
  fgColor?: string;
  bgColor?: string;
  customShortCode?: string;
};

export type BulkResult = {
  created: { id: string; name: string; shortCode: string }[];
  errors: { row: number; name: string; error: string }[];
};

const SHORTCODE_RE = /^[a-zA-Z0-9_-]{4,30}$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const MAX_ROWS = 200;

export async function bulkCreateAction(csv: string): Promise<BulkResult> {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const rows = parseCsv(csv);
  if (rows.length === 0) throw new Error("CSV vuoto o non valido");
  if (rows.length > MAX_ROWS) throw new Error(`Massimo ${MAX_ROWS} righe per import. Hai inviato ${rows.length}.`);

  const result: BulkResult = { created: [], errors: [] };

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]!;
    const rowNum = i + 2; // header + 1-based
    try {
      if (!r.name) throw new Error("Campo name mancante");
      if (!r.targetUrl) throw new Error("Campo targetUrl mancante");
      if (r.fgColor && !HEX_RE.test(r.fgColor)) throw new Error("fgColor non è un hex valido (#RRGGBB)");
      if (r.bgColor && !HEX_RE.test(r.bgColor)) throw new Error("bgColor non è un hex valido (#RRGGBB)");

      let shortCode: string;
      if (r.customShortCode) {
        if (!SHORTCODE_RE.test(r.customShortCode)) {
          throw new Error("customShortCode non valido (4-30 caratteri: a-z A-Z 0-9 _ -)");
        }
        const taken = await prisma.qrCode.findUnique({ where: { shortCode: r.customShortCode } });
        if (taken) throw new Error(`shortCode "${r.customShortCode}" già in uso`);
        shortCode = r.customShortCode;
      } else {
        shortCode = await generateUniqueShortCode();
      }

      const created = await prisma.qrCode.create({
        data: {
          userId: session.user.id,
          name: r.name.slice(0, 120),
          type: "dynamic",
          contentType: "url",
          targetUrl: r.targetUrl.slice(0, 8000),
          shortCode,
          fgColor: r.fgColor ?? "#000000",
          bgColor: r.bgColor ?? "#FFFFFF",
        },
      });

      result.created.push({ id: created.id, name: created.name, shortCode: created.shortCode! });
    } catch (e) {
      result.errors.push({ row: rowNum, name: r.name ?? "?", error: e instanceof Error ? e.message : "errore sconosciuto" });
    }
  }

  revalidatePath("/dashboard");
  return result;
}

// Parser CSV minimale, supporta quote doppie e virgole nei valori quoted.
function parseCsv(input: string): Row[] {
  const text = input.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!text) return [];
  const lines = splitCsvLines(text);
  if (lines.length < 2) return [];

  const header = parseCsvLine(lines[0]!).map((h) => h.trim());
  const idx = {
    name: header.indexOf("name"),
    targetUrl: header.indexOf("targetUrl"),
    fgColor: header.indexOf("fgColor"),
    bgColor: header.indexOf("bgColor"),
    customShortCode: header.indexOf("customShortCode"),
  };
  if (idx.name === -1 || idx.targetUrl === -1) {
    throw new Error("CSV deve avere le colonne name,targetUrl nell'intestazione");
  }

  const rows: Row[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i]!);
    if (cells.every((c) => c.trim() === "")) continue; // skip righe vuote
    rows.push({
      name: cells[idx.name]?.trim() ?? "",
      targetUrl: cells[idx.targetUrl]?.trim() ?? "",
      fgColor: idx.fgColor >= 0 ? cells[idx.fgColor]?.trim() || undefined : undefined,
      bgColor: idx.bgColor >= 0 ? cells[idx.bgColor]?.trim() || undefined : undefined,
      customShortCode: idx.customShortCode >= 0 ? cells[idx.customShortCode]?.trim() || undefined : undefined,
    });
  }
  return rows;
}

function splitCsvLines(text: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        current += '""';
        i++;
      } else {
        inQuotes = !inQuotes;
        current += ch;
      }
    } else if (ch === "\n" && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  if (current) result.push(current);
  return result;
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current);
  return cells;
}
