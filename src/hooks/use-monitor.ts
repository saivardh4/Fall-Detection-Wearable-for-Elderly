import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Reading = Tables<"readings">;
export type HealthEvent = Tables<"events">;

const HISTORY_MS = 24 * 60 * 60 * 1000;

export function useMonitor() {
  const [readings, setReadings] = useState<Reading[]>([]);
  const [events, setEvents] = useState<HealthEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(true);
  const [demo, setDemo] = useState(false);
  const [alert, setAlert] = useState<HealthEvent | null>(null);
  const [cancelled, setCancelled] = useState<HealthEvent | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const demoRef = useRef(demo);
  demoRef.current = demo;
  const idRef = useRef(-1);

  const handleEvent = useCallback((e: HealthEvent) => {
    setEvents((p) => [e, ...p].slice(0, 50));
    if (e.type === "FALL" || e.type === "SOS") { setAlert(e); setCancelled(null); }
    if (e.type === "FALL_CANCELLED") { setAlert(null); setCancelled(e); setTimeout(() => setCancelled(null), 8000); }
  }, []);

  // Initial load
  useEffect(() => {
    let alive = true;
    (async () => {
      const since = new Date(Date.now() - HISTORY_MS).toISOString();
      const [r, e] = await Promise.all([
        supabase.from("readings").select("*").gte("created_at", since).order("created_at", { ascending: false }).limit(2000),
        supabase.from("events").select("*").order("created_at", { ascending: false }).limit(50),
      ]);
      if (!alive) return;
      if (r.data) setReadings(r.data.reverse());
      if (e.data) setEvents(e.data);
      setLoading(false);
    })();
    return () => { alive = false; };
  }, []);

  // Live feed with auto-reconnect handled by realtime client
  useEffect(() => {
    const ch = supabase
      .channel("monitor-live")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "readings" }, (p) => {
        if (demoRef.current) return;
        setReadings((prev) => [...prev, p.new as Reading].slice(-3000));
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "events" }, (p) => {
        if (demoRef.current) return;
        handleEvent(p.new as HealthEvent);
      })
      .subscribe((status) => setConnected(status === "SUBSCRIBED"));
    const onOff = () => setConnected(navigator.onLine);
    window.addEventListener("offline", onOff);
    window.addEventListener("online", onOff);
    return () => { supabase.removeChannel(ch); window.removeEventListener("offline", onOff); window.removeEventListener("online", onOff); };
  }, [handleEvent]);

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  // Demo simulator: realistic data without hardware
  useEffect(() => {
    if (!demo) return;
    let hr = 74, steps = readings.at(-1)?.steps ?? 1200, uptime = 3600, t = 0;
    const tick = () => {
      t++;
      hr += (Math.random() - 0.5) * 3 + (78 - hr) * 0.08 + Math.sin(t / 15) * 0.6;
      hr = Math.max(65, Math.min(95, hr));
      steps += Math.random() < 0.6 ? Math.round(Math.random() * 3) : 0;
      uptime += 1;
      const r: Reading = {
        id: idRef.current--, device_id: "wearable-01 (demo)",
        hr: Math.round(hr), spo2: Math.round(96 + Math.random() * 3), temp: +(31.2 + Math.random() * 0.4).toFixed(1),
        pressure: +(1008 + Math.random()).toFixed(1), steps, finger_on: true,
        wifi_rssi: -55 - Math.round(Math.random() * 8), uptime_s: uptime, created_at: new Date().toISOString(),
      };
      setReadings((p) => [...p, r].slice(-3000));
    };
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo]);

  const simulate = useCallback((type: "FALL" | "SOS" | "FALL_CANCELLED") => {
    const last = readings.at(-1);
    handleEvent({
      id: idRef.current--, device_id: "wearable-01 (demo)", type,
      hr: type === "FALL" ? 112 : (last?.hr ?? 88), spo2: last?.spo2 ?? 96, temp: last?.temp ?? 31.4, steps: last?.steps ?? 0,
      created_at: new Date().toISOString(),
    });
  }, [readings, handleEvent]);

  const reset = useCallback(() => { setAlert(null); setCancelled(null); setEvents((p) => p.filter((e) => e.id > 0)); }, []);

  const latest = readings.at(-1) ?? null;
  const online = demo || (!!latest && now - new Date(latest.created_at).getTime() < 15_000);

  return { readings, events, latest, online, loading, connected, demo, setDemo, alert, cancelled, acknowledge: () => setAlert(null), simulate, reset, now };
}
