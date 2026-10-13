// Shared helpers for device-facing HTTP endpoints (ESP32 → cloud).
const buckets = new Map<string, { count: number; reset: number }>();

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, X-API-Key",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    },
  });
}

export const preflight = () => json(null, 204);

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

/** Returns an error Response if the request is not allowed, otherwise null. */
export function guard(request: Request): Response | null {
  const expected = process.env["DEVICE_API_KEY"];
  if (!expected) return json({ error: "Server not configured: DEVICE_API_KEY missing" }, 500);
  const got = request.headers.get("x-api-key") ?? "";
  if (!safeEqual(got, expected)) return json({ error: "Invalid API key" }, 401);

  // Best-effort per-instance rate limit: 120 requests / minute per IP.
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  const now = Date.now();
  const b = buckets.get(ip);
  if (!b || b.reset < now) buckets.set(ip, { count: 1, reset: now + 60_000 });
  else if (++b.count > 120) return json({ error: "Rate limit exceeded" }, 429);
  return null;
}

export async function notifyNtfy(type: string, v: { hr?: number | null; spo2?: number | null; temp?: number | null }) {
  const topic = process.env["NTFY_TOPIC"];
  if (!topic) return;
  const server = process.env["NTFY_SERVER"] || "https://ntfy.sh";
  const title = type === "FALL" ? "FALL DETECTED" : "SOS button pressed";
  const body = `Vitals: HR ${v.hr ?? "--"} bpm, SpO2 ${v.spo2 ?? "--"}%, Temp ${v.temp ?? "--"}°C. Check on the wearer now.`;
  try {
    const res = await fetch(`${server.replace(/\/$/, "")}/${encodeURIComponent(topic)}`, {
      method: "POST",
      headers: { Title: title, Priority: "urgent", Tags: type === "FALL" ? "rotating_light" : "sos" },
      body,
    });
    if (!res.ok) console.error("ntfy failed", res.status, await res.text());
  } catch (e) {
    console.error("ntfy error", e);
  }
}
