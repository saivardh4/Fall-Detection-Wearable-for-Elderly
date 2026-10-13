export type Status = "normal" | "warning" | "critical" | "none";

export function hrStatus(hr: number | null | undefined): Status {
  if (!hr) return "none";
  if (hr < 40 || hr > 130) return "critical";
  if (hr < 55 || hr > 100) return "warning";
  return "normal";
}
export function spo2Status(s: number | null | undefined): Status {
  if (!s) return "none";
  if (s >= 95) return "normal";
  if (s >= 90) return "warning";
  return "critical";
}
// Skin temperature from a wrist sensor (BMP180 near skin), not core body temp.
export function tempStatus(t: number | null | undefined): Status {
  if (t == null) return "none";
  if (t < 25 || t > 39) return "critical";
  if (t < 28 || t > 37.5) return "warning";
  return "normal";
}
export const statusLabel: Record<Status, string> = { normal: "Normal", warning: "Warning", critical: "Critical", none: "No data" };
export const statusText: Record<Status, string> = { normal: "text-ok", warning: "text-warn", critical: "text-crit", none: "text-muted-foreground" };
export const statusBg: Record<Status, string> = { normal: "bg-ok/15 text-ok", warning: "bg-warn/15 text-warn", critical: "bg-crit/15 text-crit", none: "bg-muted text-muted-foreground" };

export const OFFLINE_AFTER_MS = 15_000;
export const STEP_GOAL = 5000;
