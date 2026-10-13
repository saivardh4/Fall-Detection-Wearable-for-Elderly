import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";
import { HeartPulse, Moon, Sun, Wifi, WifiOff, AlertTriangle, BellRing, RotateCcw, Undo2 } from "lucide-react";
import { useMonitor } from "@/hooks/use-monitor";
import { HeartCard, Spo2Card, TempCard, StepsCard } from "@/components/monitor/VitalCards";
import { Ecg } from "@/components/monitor/Ecg";
import { Timeline } from "@/components/monitor/Timeline";
import { Emergency } from "@/components/monitor/Emergency";
import { DeviceInfo, Architecture } from "@/components/monitor/Panels";
import { hrStatus } from "@/lib/vitals";

const HistoryCharts = lazy(() => import("@/components/monitor/HistoryCharts"));

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Health & Fall Monitor – Live Caregiver Dashboard" },
      { name: "description", content: "Open-source ESP32 wearable dashboard: live heart rate, SpO2, temperature, steps and instant fall/SOS alerts." },
      { property: "og:title", content: "Health & Fall Monitor – Live Caregiver Dashboard" },
      { property: "og:description", content: "Live vitals and fall/SOS alerts from an open-source ESP32 wearable." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const m = useMonitor();
  const [light, setLight] = useState(false);
  const [muted, setMuted] = useState(false);
  useEffect(() => { document.documentElement.classList.toggle("light", light); }, [light]);

  const latest = m.latest;
  const bpm = latest?.finger_on ? latest.hr : null;
  const lastSeen = latest ? Math.max(0, Math.round((m.now - new Date(latest.created_at).getTime()) / 1000)) : null;
  const rssi = latest?.wifi_rssi ?? null;
  const bars = rssi == null ? 0 : rssi > -60 ? 3 : rssi > -75 ? 2 : 1;

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 px-4 py-6 md:px-8">
      <header className="glass flex flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-gradient-accent p-2.5 text-primary-foreground"><HeartPulse className="h-7 w-7" aria-hidden /></div>
          <div>
            <h1 className="text-xl font-extrabold md:text-2xl">Health <span className="text-gradient">&amp; Fall Monitor</span></h1>
            <p className="text-xs text-muted-foreground">Open-source caregiver dashboard</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-full bg-muted px-4 py-2 text-sm" aria-live="polite">
            <span className="relative flex h-3 w-3">
              {m.online && <span className="absolute inline-flex h-full w-full rounded-full bg-ok animate-ping-soft" />}
              <span className={`relative inline-flex h-3 w-3 rounded-full ${m.online ? "bg-ok" : "bg-muted-foreground"}`} />
            </span>
            <span className="font-semibold">{m.online ? "Device online" : "Device offline"}</span>
            <span className="flex items-end gap-0.5" aria-label={`Wi-Fi signal ${bars} of 3`}>
              {[1, 2, 3].map((b) => <span key={b} className={`w-1 rounded-sm ${b <= bars ? "bg-ok" : "bg-border"}`} style={{ height: 4 + b * 3 }} />)}
            </span>
            <span className="text-muted-foreground tabular">{lastSeen == null ? "never" : lastSeen < 2 ? "now" : lastSeen < 120 ? `${lastSeen}s ago` : `${Math.round(lastSeen / 60)}m ago`}</span>
          </div>
          <label className="flex cursor-pointer items-center gap-2 rounded-full bg-muted px-4 py-2 text-sm font-semibold">
            Demo
            <button role="switch" aria-checked={m.demo} aria-label="Demo mode" onClick={() => m.setDemo(!m.demo)}
              className={`relative h-6 w-11 rounded-full transition ${m.demo ? "bg-gradient-accent" : "bg-border"}`}>
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-foreground transition-all ${m.demo ? "left-5" : "left-0.5"}`} />
            </button>
          </label>
          <button onClick={() => setLight(!light)} aria-label={light ? "Switch to dark theme" : "Switch to light theme"} className="rounded-full bg-muted p-2.5 transition hover:bg-accent">
            {light ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {!m.connected && (
        <div role="status" className="flex items-center gap-3 rounded-2xl border border-warn/40 bg-warn/10 px-5 py-3 text-warn">
          <WifiOff className="h-5 w-5" aria-hidden /> Connection lost – reconnecting automatically…
        </div>
      )}

      {m.demo && (
        <div className="glass flex flex-wrap items-center gap-3 px-6 py-4">
          <p className="mr-auto flex items-center gap-2 font-semibold"><Wifi className="h-5 w-5 text-cyan" aria-hidden />Demo mode – simulated wearable</p>
          <button onClick={() => m.simulate("FALL")} className="flex items-center gap-2 rounded-2xl bg-crit px-5 py-2.5 font-bold text-destructive-foreground transition hover:scale-105"><AlertTriangle className="h-5 w-5" />Simulate fall</button>
          <button onClick={() => m.simulate("SOS")} className="flex items-center gap-2 rounded-2xl bg-warn px-5 py-2.5 font-bold text-primary-foreground transition hover:scale-105"><BellRing className="h-5 w-5" />Simulate SOS</button>
          <button onClick={() => m.simulate("FALL_CANCELLED")} disabled={!m.alert} className="flex items-center gap-2 rounded-2xl border border-ok/50 px-5 py-2.5 font-semibold text-ok transition hover:bg-ok/10 disabled:opacity-40"><Undo2 className="h-5 w-5" />Wearer cancels</button>
          <button onClick={m.reset} className="flex items-center gap-2 rounded-2xl bg-muted px-5 py-2.5 font-semibold transition hover:bg-accent"><RotateCcw className="h-5 w-5" />Reset</button>
        </div>
      )}

      <Emergency alert={m.alert} cancelled={m.cancelled} muted={muted} setMuted={setMuted} onAck={m.acknowledge} />

      {m.loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-[220px]" />)}</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <HeartCard latest={latest} readings={m.readings} />
          <Spo2Card latest={latest} />
          <TempCard latest={latest} />
          <StepsCard latest={latest} />
        </div>
      )}

      <Ecg bpm={bpm ?? null} critical={!!m.alert || hrStatus(bpm) === "critical"} />

      <Suspense fallback={<div className="grid gap-4 lg:grid-cols-2"><div className="skeleton h-80" /><div className="skeleton h-80" /></div>}>
        <HistoryCharts readings={m.readings} now={m.now} />
      </Suspense>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2"><Timeline events={m.events} loading={m.loading} /></div>
        <div className="space-y-4"><DeviceInfo latest={latest} /><Architecture /></div>
      </div>

      <footer className="py-6 text-center text-sm text-muted-foreground">Educational prototype – not a certified medical device.</footer>
    </div>
  );
}
