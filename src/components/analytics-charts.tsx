"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const ACCENT = "#002252";
const PALETTE = ["#002252", "#0EA5E9", "#10B981", "#F59E0B", "#EF4444", "#EC4899", "#8B5CF6", "#14B8A6"];

export function ScansOverTimeChart({ data }: { data: { date: string; scans: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="gradScans" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={ACCENT} stopOpacity={0.5} />
            <stop offset="95%" stopColor={ACCENT} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb20" />
        <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#9ca3af" />
        <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" allowDecimals={false} />
        <Tooltip
          contentStyle={{
            background: "rgb(var(--card))",
            border: "1px solid rgb(var(--border))",
            borderRadius: 8,
            fontSize: 12,
          }}
        />
        <Area type="monotone" dataKey="scans" stroke={ACCENT} strokeWidth={2} fill="url(#gradScans)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function BreakdownBarChart({ data }: { data: { label: string; value: number }[] }) {
  if (data.length === 0) {
    return <div className="text-sm text-muted py-8 text-center">No data yet.</div>;
  }
  return (
    <ResponsiveContainer width="100%" height={Math.max(120, data.length * 32)}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
        <XAxis type="number" hide allowDecimals={false} />
        <YAxis type="category" dataKey="label" tick={{ fontSize: 12 }} stroke="#9ca3af" width={100} />
        <Tooltip
          contentStyle={{
            background: "rgb(var(--card))",
            border: "1px solid rgb(var(--border))",
            borderRadius: 8,
            fontSize: 12,
          }}
        />
        <Bar dataKey="value" fill={ACCENT} radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function DonutChart({ data }: { data: { label: string; value: number }[] }) {
  if (data.length === 0) {
    return <div className="text-sm text-muted py-8 text-center">No data yet.</div>;
  }
  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="label" innerRadius={45} outerRadius={75} paddingAngle={2}>
          {data.map((_, i) => (
            <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            background: "rgb(var(--card))",
            border: "1px solid rgb(var(--border))",
            borderRadius: 8,
            fontSize: 12,
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

const DAY_LABELS = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];

export function HourHeatmap({ grid, max }: { grid: number[][]; max: number }) {
  if (max === 0) {
    return <div className="text-sm text-muted py-8 text-center">Nessuna scansione ancora.</div>;
  }
  return (
    <div className="overflow-x-auto">
      <div className="inline-block min-w-full">
        <div className="grid" style={{ gridTemplateColumns: "auto repeat(24, minmax(14px, 1fr))" }}>
          <div />
          {Array.from({ length: 24 }, (_, h) => (
            <div key={h} className="text-[10px] text-muted text-center font-mono">
              {h % 3 === 0 ? h.toString().padStart(2, "0") : ""}
            </div>
          ))}
          {grid.map((row, di) => (
            <Row key={di} day={di} cells={row} max={max} />
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2 text-xs text-muted">
          <span>Meno</span>
          <div className="flex h-3 w-32 overflow-hidden rounded">
            {[0.08, 0.25, 0.45, 0.7, 1].map((alpha, i) => (
              <div
                key={i}
                className="flex-1"
                style={{ background: `rgb(var(--accent) / ${alpha})` }}
              />
            ))}
          </div>
          <span>Più</span>
          <span className="ml-auto">Fuso: Europe/Rome</span>
        </div>
      </div>
    </div>
  );
}

function Row({ day, cells, max }: { day: number; cells: number[]; max: number }) {
  return (
    <>
      <div className="text-xs text-muted pr-2 self-center font-medium">{DAY_LABELS[day]}</div>
      {cells.map((value, hour) => {
        const alpha = value === 0 ? 0 : 0.1 + (value / max) * 0.9;
        return (
          <div
            key={hour}
            title={`${DAY_LABELS[day]} ${hour.toString().padStart(2, "0")}:00 — ${value} scansion${value === 1 ? "e" : "i"}`}
            className="aspect-square rounded-sm border border-border/50 m-px"
            style={{
              background: value === 0 ? "rgb(var(--border) / 0.3)" : `rgb(var(--accent) / ${alpha})`,
            }}
          />
        );
      })}
    </>
  );
}
