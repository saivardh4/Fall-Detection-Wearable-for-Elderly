import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { guard, json, notifyNtfy, preflight } from "@/lib/device-api.server";

const opt = z.preprocess((v) => (typeof v === "number" && Number.isFinite(v) ? v : null), z.number().nullable()).optional();
const Event = z.object({
  device_id: z.string().min(1).max(64),
  type: z.enum(["FALL", "SOS", "FALL_CANCELLED"]),
  hr: opt, spo2: opt, temp: opt, steps: opt,
});

export const Route = createFileRoute("/api/public/events")({
  server: {
    handlers: {
      OPTIONS: async () => preflight(),
      POST: async ({ request }) => {
        const denied = guard(request);
        if (denied) return denied;
        let raw: unknown;
        try { raw = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
        const p = Event.safeParse(raw);
        if (!p.success) return json({ error: "Invalid payload", details: p.error.flatten() }, 400);
        const d = p.data;
        const row = {
          device_id: d.device_id, type: d.type,
          hr: d.hr && d.hr > 0 ? d.hr : null, spo2: d.spo2 && d.spo2 > 0 ? d.spo2 : null,
          temp: d.temp ?? null, steps: d.steps != null ? Math.round(d.steps) : null,
        };
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin.from("events").insert(row);
        if (error) { console.error(error); return json({ error: "Storage failed" }, 500); }
        if (d.type !== "FALL_CANCELLED") await notifyNtfy(d.type, row);
        return json({ ok: true }, 201);
      },
    },
  },
});
