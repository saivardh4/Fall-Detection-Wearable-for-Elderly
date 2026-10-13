import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef } from "react";
import type { HealthEvent } from "@/hooks/use-monitor";

function useAlarm(active: boolean, muted: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);
  useEffect(() => {
    if (!active || muted) return;
    let ctx: AudioContext;
    try { ctx = ctxRef.current ??= new AudioContext(); } catch { return; }
    void ctx.resume();
    const iv = setInterval(() => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "square"; o.frequency.value = 880;
      g.gain.setValueAtTime(0.08, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
      o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.4);
    }, 700);
    return () => clearInterval(iv);
  }, [active, muted]);
}

export function Emergency({ alert, cancelled, muted, setMuted, onAck }: { alert: HealthEvent | null; cancelled: HealthEvent | null; muted: boolean; setMuted: (m: boolean) => void; onAck: () => void }) {
  useAlarm(!!alert, muted);
  const label = alert?.type === "FALL" ? "FALL DETECTED" : "SOS ALERT";
  const time = alert ? new Date(alert.created_at).toLocaleTimeString([], { hour12: false }) : "";
  return (
    <>
      <AnimatePresence>
        {alert && <motion.div key="v" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none fixed inset-0 z-40 vignette-crit" aria-hidden />}
      </AnimatePresence>
      <AnimatePresence>
        {alert && (
          <motion.div key="a" role="alert" aria-live="assertive" initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -40, opacity: 0 }}
            className="relative z-50 overflow-hidden rounded-3xl border-2 border-crit bg-crit/15 p-6 backdrop-blur-xl">
            <motion.div className="absolute inset-0 bg-crit/20" animate={{ opacity: [0.2, 0.7, 0.2] }} transition={{ duration: 1.2, repeat: Infinity }} aria-hidden />
            <div className="relative flex flex-wrap items-center gap-6">
              <AlertTriangle className="h-14 w-14 text-crit" aria-hidden />
              <div className="flex-1">
                <p className="text-3xl font-extrabold tracking-wide text-crit md:text-5xl tabular">{label} – {time}</p>
                <p className="mt-1 text-base tabular text-foreground/80">HR {alert.hr ?? "--"} bpm · SpO₂ {alert.spo2 ?? "--"}% · {alert.temp ?? "--"}°C · {alert.device_id}</p>
              </div>
              <button onClick={() => setMuted(!muted)} aria-label={muted ? "Unmute alarm" : "Mute alarm"} className="rounded-2xl border border-crit/50 p-3 text-crit transition hover:bg-crit/20">
                {muted ? <VolumeX className="h-6 w-6" /> : <Volume2 className="h-6 w-6" />}
              </button>
              <button onClick={onAck} className="rounded-2xl bg-crit px-6 py-3 text-lg font-bold text-destructive-foreground transition hover:scale-105">Acknowledge</button>
            </div>
          </motion.div>
        )}
        {cancelled && !alert && (
          <motion.div key="c" role="status" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="flex items-center gap-4 rounded-3xl border border-ok/50 bg-ok/10 p-5 backdrop-blur-xl">
            <CheckCircle2 className="h-8 w-8 text-ok" aria-hidden />
            <p className="text-xl font-semibold text-ok">Alarm cancelled by wearer – all calm.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
