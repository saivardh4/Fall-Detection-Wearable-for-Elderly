import { useEffect, useRef } from "react";
import { Activity } from "lucide-react";

// PQRST template for one heartbeat, sampled 0..1
function beat(x: number) {
  const g = (m: number, s: number, a: number) => a * Math.exp(-((x - m) ** 2) / (2 * s * s));
  return g(0.18, 0.025, 0.12) + g(0.37, 0.008, -0.12) + g(0.4, 0.01, 1) + g(0.43, 0.01, -0.25) + g(0.68, 0.045, 0.25);
}

export function Ecg({ bpm, critical }: { bpm: number | null; critical: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const bpmRef = useRef(bpm);
  bpmRef.current = bpm;

  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, last = performance.now(), phase = 0, x = 0;
    const buf: number[] = [];
    const resize = () => { const r = c.getBoundingClientRect(); c.width = r.width * devicePixelRatio; c.height = r.height * devicePixelRatio; buf.length = 0; x = 0; };
    resize();
    window.addEventListener("resize", resize);
    const color = getComputedStyle(c).color;
    const draw = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      const w = c.width, h = c.height, speed = w / 4; // 4s across the screen
      const b = bpmRef.current;
      const steps = Math.max(1, Math.round(speed * dt));
      for (let i = 0; i < steps; i++) {
        phase += (b ? b / 60 : 0) * (dt / steps);
        const y = b ? beat(phase % 1) : 0;
        buf[x] = y + (Math.random() - 0.5) * 0.015;
        x = (x + 1) % Math.ceil(w);
      }
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = color; ctx.lineWidth = 2.5 * devicePixelRatio; ctx.shadowBlur = 18 * devicePixelRatio; ctx.shadowColor = color;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < buf.length; i++) {
        if (Math.abs(i - x) < 30 * devicePixelRatio) { started = false; continue; } // sweep gap
        const yy = h * 0.65 - (buf[i] ?? 0) * h * 0.55;
        if (!started) { ctx.moveTo(i, yy); started = true; } else ctx.lineTo(i, yy);
      }
      ctx.stroke();
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [critical]);

  return (
    <section aria-label="Live heartbeat waveform" className="glass relative overflow-hidden p-6">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground"><Activity className="h-4 w-4" aria-hidden />Live waveform</h2>
        <span className="text-sm text-muted-foreground tabular">{bpm ? `${bpm} BPM` : "No signal"}</span>
      </div>
      <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(var(--foreground)_1px,transparent_1px),linear-gradient(90deg,var(--foreground)_1px,transparent_1px)] [background-size:24px_24px]" />
      <canvas ref={ref} className={`h-40 w-full md:h-48 ${critical ? "text-crit" : "text-teal"}`} role="img" aria-label={bpm ? `Simulated ECG trace at ${bpm} beats per minute` : "Flat line, no signal"} />
    </section>
  );
}
