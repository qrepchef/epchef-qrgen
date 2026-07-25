export function cn(...inputs: (string | undefined | null | false)[]): string {
  return inputs.filter(Boolean).join(" ");
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("it-IT").format(n);
}

export function formatDate(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("it-IT", {
    timeZone: "Europe/Rome", // mostra sempre l'ora italiana (CET/CEST), non l'UTC del server
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

// Timestamp in fuso Europe/Rome, formato ordinabile "YYYY-MM-DD HH:MM:SS" (per export CSV).
const romeCsvFmt = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Rome",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});
export function formatDateTimeRome(d: Date): string {
  return romeCsvFmt.format(d).replace(",", "");
}

// Componenti data/ora di un istante nel fuso Europe/Rome (per il bucketing delle scansioni).
const romePartsFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Rome",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
export function romeParts(d: Date): { y: string; mo: string; d: string; h: string; mi: string } {
  const p = romePartsFmt.formatToParts(d);
  const get = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  const h = get("hour") === "24" ? "00" : get("hour"); // en-GB può dare "24" a mezzanotte
  return { y: get("year"), mo: get("month"), d: get("day"), h, mi: get("minute") };
}

export type Granularity = "day" | "hour" | "minute";

// Chiave bucket (per raggruppare) e label (per il grafico) di un istante, in fuso Roma.
export function romeBucket(d: Date, g: Granularity): { key: string; label: string } {
  const { y, mo, d: dd, h, mi } = romeParts(d);
  if (g === "day") return { key: `${y}-${mo}-${dd}`, label: `${dd}/${mo}` };
  if (g === "hour") return { key: `${y}-${mo}-${dd} ${h}`, label: `${dd}/${mo} ${h}:00` };
  return { key: `${y}-${mo}-${dd} ${h}:${mi}`, label: `${dd}/${mo} ${h}:${mi}` };
}

export function countryFlag(code: string | null | undefined): string {
  if (!code || code.length !== 2) return "🌍";
  const A = 0x1f1e6;
  const a = "A".charCodeAt(0);
  return String.fromCodePoint(
    A + code.toUpperCase().charCodeAt(0) - a,
    A + code.toUpperCase().charCodeAt(1) - a
  );
}

const tzFormatter = new Intl.DateTimeFormat("it-IT", {
  timeZone: "Europe/Rome",
  weekday: "short",
  hour: "2-digit",
  hour12: false,
});

/** Restituisce {weekday: 0=Lun..6=Dom, hour: 0..23} per un timestamp in tz Europe/Rome. */
function extractWeekdayHour(d: Date): { weekday: number; hour: number } {
  const parts = tzFormatter.formatToParts(d);
  const wd = parts.find((p) => p.type === "weekday")?.value ?? "";
  const hh = parts.find((p) => p.type === "hour")?.value ?? "0";
  const map: Record<string, number> = { lun: 0, mar: 1, mer: 2, gio: 3, ven: 4, sab: 5, dom: 6 };
  const key = wd.replace(/[.,]/g, "").slice(0, 3).toLowerCase();
  return { weekday: map[key] ?? 0, hour: parseInt(hh, 10) % 24 };
}

/**
 * Aggrega le scansioni in una matrice 7x24 (giorni Lun→Dom × ore 0-23) usando il fuso Europe/Rome.
 * Restituisce anche min/max per la scala colore e il picco.
 */
export function buildHourHeatmap(timestamps: Date[]): {
  grid: number[][]; // [weekday][hour]
  max: number;
  peakLabel: string | null;
} {
  const grid: number[][] = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => 0));
  let max = 0;
  let peakDay = 0;
  let peakHour = 0;

  for (const ts of timestamps) {
    const { weekday, hour } = extractWeekdayHour(ts);
    grid[weekday]![hour]! += 1;
    if (grid[weekday]![hour]! > max) {
      max = grid[weekday]![hour]!;
      peakDay = weekday;
      peakHour = hour;
    }
  }

  const dayNames = ["Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato", "Domenica"];
  const peakLabel =
    max > 0 ? `${dayNames[peakDay]} ${peakHour.toString().padStart(2, "0")}:00–${((peakHour + 1) % 24).toString().padStart(2, "0")}:00` : null;

  return { grid, max, peakLabel };
}
