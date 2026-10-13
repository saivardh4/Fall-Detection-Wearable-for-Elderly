import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Reading } from "@/hooks/use-monitor";

const RANGES = [{ k: "5m", ms: 5 * 60e3 }, { k: "30m", ms: 30 * 60e3 }, { k: "1h", ms: 60 * 60e3 }, { k: "24h", ms: 24 * 60 * 60e3 }] as const;

function stats(vals: number[]) {
  if (!vals.length) return null;
  return { min: Math.min(...vals), max: Math.max(...vals), avg: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) };
}

function Chart({ title, unit, data, k, color, domain }: { title: string; unit: string; data: { t: number; hr: number | null; spo2: number | null }[]; k: "hr" | "spo2"; color: string; domain: [number | string, number | string] }) {
  const s = stats(data.map((d) => d[k]).filter((v): v is number => v != null));
  return (
    <div className="glass p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold">{title}</h3>
        <div className="flex gap-2 text-xs tabular">
          {s ? (["min", "avg", "max"] as const).map((x) => (
            <span key={x} className="rounded-full bg-muted px-3 py-1"><span className="uppercase text-muted-foreground">{x}</span> <b>{Math.round(s[x])}</b>{unit}</span>
          )) : <span className="text-muted-foreground">No data in range</span>}
        </div>
      </div>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ left: -20, right: 8 }}>
            <defs><linearGradient id={`g-${k}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={0.45} /><stop offset="100%" stopColor={color} stopOpacity={0} /></linearGradient></defs>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]} scale="time" tickFormatter={(t) => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} stroke="var(--muted-foreground)" fontSize={12} />
            <YAxis domain={domain} stroke="var(--muted-foreground)" fontSize={12} />
            <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--foreground)" }}
              labelFormatter={(t) => new Date(t as number).toLocaleTimeString()} formatter={(v) => [`${v}${unit}`, title]} />
            <Area type="monotone" dataKey={k} stroke={color} strokeWidth={2.5} fill={`url(#g-${k})`} connectNulls isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function HistoryCharts({ readings, now }: { readings: Reading[]; now: number }) {
  const [range, setRange] = useState<(typeof RANGES)[number]["k"]>("30m");
  const data = useMemo(() => {
    const ms = RANGES.find((r) => r.k === range)!.ms;
    const rows = readings.filter((r) => now - new Date(r.created_at).getTime() <= ms);
    const step = Math.max(1, Math.ceil(rows.length / 300));
    return rows.filter((_, i) => i % step === 0).map((r) => ({ t: new Date(r.created_at).getTime(), hr: r.hr, spo2: r.spo2 }));
  }, [readings, range, now]);

  return (
    <section aria-label="History" className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">History</h2>
        <div role="tablist" aria-label="Time range" className="glass flex gap-1 p-1">
          {RANGES.map((r) => (
            <button key={r.k} role="tab" aria-selected={range === r.k} onClick={() => setRange(r.k)}
              className={`rounded-xl px-4 py-1.5 text-sm font-semibold transition ${range === r.k ? "bg-gradient-accent text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>{r.k}</button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Chart title="Heart rate" unit=" bpm" data={data} k="hr" color="var(--crit)" domain={["dataMin - 5", "dataMax + 5"]} />
        <Chart title="SpO₂" unit="%" data={data} k="spo2" color="var(--cyan)" domain={[85, 100]} />
      </div>
    </section>
  );
}
