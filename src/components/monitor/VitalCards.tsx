import { motion } from "framer-motion";
import { Heart, Droplets, Thermometer, Footprints, Fingerprint } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, YAxis } from "recharts";
import type { ReactNode } from "react";
import type { Reading } from "@/hooks/use-monitor";
import { AnimatedNumber } from "./AnimatedNumber";
import { hrStatus, spo2Status, tempStatus, statusBg, statusLabel, statusText, STEP_GOAL, type Status } from "@/lib/vitals";

function Card({ title, icon, status, children, label }: { title: string; icon: ReactNode; status: Status; children: ReactNode; label: string }) {
  return (
    <section aria-label={label} className="glass glass-hover relative flex min-h-[220px] flex-col p-6">
      <header className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground">{icon}{title}</div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusBg[status]}`}>{statusLabel[status]}</span>
      </header>
      {children}
    </section>
  );
}

function NoFinger() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 text-muted-foreground">
      <Fingerprint className="h-10 w-10 animate-float text-cyan" aria-hidden />
      <p className="text-sm font-medium">Place finger on sensor</p>
    </div>
  );
}

export function HeartCard({ latest, readings }: { latest: Reading | null; readings: Reading[] }) {
  const hr = latest?.finger_on ? latest.hr : null;
  const s = hrStatus(hr);
  const spark = readings.slice(-40).map((r) => ({ v: r.hr ?? null }));
  const beat = hr ? 60 / hr : 1;
  return (
    <Card title="Heart rate" label="Heart rate" status={s} icon={<Heart className="h-4 w-4" aria-hidden />}>
      {!hr ? <NoFinger /> : (
        <>
          <div className="flex items-end gap-3">
            <motion.div animate={{ scale: [1, 1.25, 1] }} transition={{ duration: beat, repeat: Infinity, times: [0, 0.15, 1] }}>
              <Heart className={`h-12 w-12 fill-current ${statusText[s]}`} aria-hidden />
            </motion.div>
            <p className={`text-6xl font-bold leading-none ${statusText[s]}`}><AnimatedNumber value={hr} /></p>
            <span className="pb-1 text-lg text-muted-foreground">BPM</span>
          </div>
          <div className="mt-auto h-14" aria-hidden>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={spark}>
                <defs><linearGradient id="sp" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--crit)" stopOpacity={0.5} /><stop offset="100%" stopColor="var(--crit)" stopOpacity={0} /></linearGradient></defs>
                <YAxis hide domain={["dataMin - 5", "dataMax + 5"]} />
                <Area type="monotone" dataKey="v" stroke="var(--crit)" strokeWidth={2} fill="url(#sp)" isAnimationActive={false} connectNulls />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </Card>
  );
}

function Ring({ pct, color, children, size = 130 }: { pct: number; color: string; children: ReactNode; size?: number }) {
  const r = size / 2 - 10, c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--muted)" strokeWidth={10} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={10} strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.min(1, pct)) }} transition={{ duration: 1, ease: "easeOut" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

const colorVar: Record<Status, string> = { normal: "var(--ok)", warning: "var(--warn)", critical: "var(--crit)", none: "var(--muted-foreground)" };

export function Spo2Card({ latest }: { latest: Reading | null }) {
  const v = latest?.finger_on ? latest.spo2 : null;
  const s = spo2Status(v);
  return (
    <Card title="SpO₂" label="Blood oxygen" status={s} icon={<Droplets className="h-4 w-4" aria-hidden />}>
      {!v ? <NoFinger /> : (
        <div className="flex flex-1 items-center justify-between gap-4">
          <Ring pct={(v - 80) / 20} color={colorVar[s]}>
            <p className={`text-4xl font-bold ${statusText[s]}`}><AnimatedNumber value={v} /><span className="text-xl">%</span></p>
          </Ring>
          <ul className="space-y-1.5 text-xs text-muted-foreground">
            <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-ok" />≥95 normal</li>
            <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-warn" />90–94 low</li>
            <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-crit" />&lt;90 critical</li>
          </ul>
        </div>
      )}
    </Card>
  );
}

export function TempCard({ latest }: { latest: Reading | null }) {
  const t = latest?.temp ?? null;
  const s = tempStatus(t);
  const pct = t == null ? 0 : Math.max(0, Math.min(1, (t - 20) / 20));
  return (
    <Card title="Temperature" label="Skin temperature" status={s} icon={<Thermometer className="h-4 w-4" aria-hidden />}>
      <div className="flex flex-1 items-center gap-6">
        <div className="relative flex h-32 w-7 flex-col justify-end overflow-hidden rounded-full bg-muted" aria-hidden>
          <motion.div className="w-full rounded-full bg-gradient-accent" animate={{ height: `${pct * 100}%` }} transition={{ duration: 1 }} />
        </div>
        <div>
          <p className={`text-6xl font-bold leading-none ${statusText[s]}`}>{t == null ? "--" : <AnimatedNumber value={t} decimals={1} />}<span className="text-2xl text-muted-foreground">°C</span></p>
          <p className="mt-2 text-sm text-muted-foreground">Skin · {latest?.pressure ? `${latest.pressure.toFixed(0)} hPa` : "-- hPa"}</p>
        </div>
      </div>
    </Card>
  );
}

export function StepsCard({ latest }: { latest: Reading | null }) {
  const steps = latest?.steps ?? 0;
  return (
    <Card title="Steps" label="Steps today" status={latest ? "normal" : "none"} icon={<Footprints className="h-4 w-4" aria-hidden />}>
      <div className="flex flex-1 items-center justify-between gap-4">
        <Ring pct={steps / STEP_GOAL} color="var(--cyan)">
          <p className="text-3xl font-bold"><AnimatedNumber value={steps} /></p>
          <p className="text-xs text-muted-foreground">of {STEP_GOAL.toLocaleString()}</p>
        </Ring>
        <p className="text-right text-sm text-muted-foreground"><span className="block text-3xl font-bold text-gradient">{Math.min(100, Math.round((steps / STEP_GOAL) * 100))}%</span>daily goal</p>
      </div>
    </Card>
  );
}
