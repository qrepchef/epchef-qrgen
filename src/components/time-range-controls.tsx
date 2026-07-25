"use client";

import { useRouter, usePathname } from "next/navigation";
import { useTransition } from "react";
import type { Granularity } from "@/lib/utils";

function shiftDays(date: string, delta: number): string {
  const t = Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10)) + delta * 86400_000;
  const d = new Date(t);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function TimeRangeControls({
  from,
  to,
  granularity,
  createdAt,
  today,
}: {
  from: string;
  to: string;
  granularity: Granularity;
  createdAt: string;
  today: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();

  function apply(next: { from?: string; to?: string; g?: string }) {
    const params = new URLSearchParams();
    params.set("from", next.from ?? from);
    params.set("to", next.to ?? to);
    params.set("g", next.g ?? granularity);
    start(() => router.push(`${pathname}?${params.toString()}`, { scroll: false }));
  }

  const presets = [
    { label: "Dalla creazione", from: createdAt, to: today },
    { label: "Ultimi 7g", from: shiftDays(today, -6), to: today },
    { label: "Ultimi 30g", from: shiftDays(today, -29), to: today },
    { label: "Ultimi 90g", from: shiftDays(today, -89), to: today },
    { label: "Oggi", from: today, to: today },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {presets.map((p) => {
          const active = p.from === from && p.to === to;
          return (
            <button
              key={p.label}
              type="button"
              onClick={() => apply({ from: p.from, to: p.to })}
              className={`text-xs px-3 py-1.5 rounded-lg border transition-all ${
                active ? "bg-accent text-accent-fg border-accent" : "bg-card border-border hover:bg-border/40"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="label">Da</label>
          <input type="date" value={from} max={to} onChange={(e) => apply({ from: e.target.value })} className="input" />
        </div>
        <div>
          <label className="label">A</label>
          <input type="date" value={to} min={from} onChange={(e) => apply({ to: e.target.value })} className="input" />
        </div>
        <div className="sm:ml-auto">
          <label className="label">Granularità</label>
          <div className="flex gap-1">
            {(["day", "hour", "minute"] as Granularity[]).map((gr) => (
              <button
                key={gr}
                type="button"
                onClick={() => apply({ g: gr })}
                className={`text-xs px-3 py-1.5 rounded-lg border transition-all ${
                  granularity === gr ? "bg-accent text-accent-fg border-accent" : "bg-card border-border hover:bg-border/40"
                }`}
              >
                {gr === "day" ? "Giorno" : gr === "hour" ? "Ora" : "Minuto"}
              </button>
            ))}
          </div>
        </div>
      </div>
      {pending && <p className="text-xs text-muted">Aggiorno…</p>}
    </div>
  );
}
