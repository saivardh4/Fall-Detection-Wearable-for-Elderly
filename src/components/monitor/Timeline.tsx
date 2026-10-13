import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, BellRing, ShieldCheck, Undo2 } from "lucide-react";
import type { HealthEvent } from "@/hooks/use-monitor";

const meta = {
  FALL: { icon: AlertTriangle, label: "Fall detected", cls: "bg-crit/15 text-crit border-crit/40" },
  SOS: { icon: BellRing, label: "SOS pressed", cls: "bg-warn/15 text-warn border-warn/40" },
  FALL_CANCELLED: { icon: Undo2, label: "Cancelled by wearer", cls: "bg-ok/15 text-ok border-ok/40" },
} as const;

export function Timeline({ events, loading }: { events: HealthEvent[]; loading: boolean }) {
  return (
    <section aria-label="Incident timeline" className="glass flex flex-col p-6">
      <h2 className="mb-4 text-2xl font-bold">Incidents</h2>
      {loading ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-16" />)}</div>
      ) : events.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 py-10 text-center">
          <ShieldCheck className="h-14 w-14 text-ok" aria-hidden />
          <p className="text-lg font-semibold">No incidents. All clear.</p>
        </div>
      ) : (
        <ol className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
          <AnimatePresence initial={false}>
            {events.map((e) => {
              const m = meta[e.type as keyof typeof meta] ?? meta.SOS;
              const Icon = m.icon;
              return (
                <motion.li key={e.id} layout initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                  className={`flex items-start gap-3 rounded-2xl border p-3 ${m.cls}`}>
                  <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-semibold">{m.label}</p>
                      <time className="text-xs tabular opacity-80" dateTime={e.created_at}>{new Date(e.created_at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" })}</time>
                    </div>
                    <p className="text-xs tabular text-foreground/70">HR {e.hr ?? "--"} · SpO₂ {e.spo2 ?? "--"}% · {e.temp ?? "--"}°C · {e.steps ?? "--"} steps</p>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ol>
      )}
    </section>
  );
}
