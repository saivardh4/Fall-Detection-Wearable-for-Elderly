import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { guard, json, preflight } from "@/lib/device-api.server";

const num = (min: number, max: number) =>
  z.preprocess((v) => (typeof v === "number" && Number.isFinite(v) ? v : null), z.number().min(min).max(max).nullable());

const Reading = z.object({
  device_id: z.string().min(1).max(64),
  hr: num(0, 250).optional(),
  spo2: num(0, 100).optional(),
  temp: num(-20, 60).optional(),
  pressure: num(300, 1200).optional(),
  steps: num(0, 1_000_000).optional(),
  finger_on: z.boolean().optional(),
  wifi_rssi: num(-120, 0).optional(),
  uptime_s: num(0, 1e9).optional(),
});

export const Route = createFileRoute("/api/public/readings")({
  server: {
    handlers: {
      OPTIONS: async () => preflight(),
      POST: async ({ request }) => {
        const denied = guard(request);
        if (denied) return denied;
        let raw: unknown;
        try { raw = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
        const p = Reading.safeParse(raw);
        if (!p.success) return json({ error: "Invalid payload", details: p.error.flatten() }, 400);
        const d = p.data;
        const hr = d.hr && d.hr > 0 ? d.hr : null; // 0/null = no finger
        const spo2 = d.spo2 && d.spo2 > 0 ? d.spo2 : null;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin.from("readings").insert({
          device_id: d.device_id, hr, spo2,
          temp: d.temp ?? null, pressure: d.pressure ?? null,
          steps: d.steps != null ? Math.round(d.steps) : null,
          finger_on: (d.finger_on ?? hr !== null) && hr !== null,
          wifi_rssi: d.wifi_rssi != null ? Math.round(d.wifi_rssi) : null,
          uptime_s: d.uptime_s != null ? Math.round(d.uptime_s) : null,
        });
        if (error) { console.error(error); return json({ error: "Storage failed" }, 500); }
        return json({ ok: true }, 201);
      },
    },
  },
});
