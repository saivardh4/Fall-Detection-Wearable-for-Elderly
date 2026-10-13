import { Cpu, Wifi, Cloud, UserRound, ChevronRight } from "lucide-react";
import type { Reading } from "@/hooks/use-monitor";

function fmtUptime(s: number | null | undefined) {
  if (s == null) return "--";
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return `${h}h ${m}m`;
}

export function DeviceInfo({ latest }: { latest: Reading | null }) {
  const rows: [string, string][] = [
    ["Device", latest?.device_id ?? "--"],
    ["Uptime", fmtUptime(latest?.uptime_s)],
    ["Wi-Fi signal", latest?.wifi_rssi != null ? `${latest.wifi_rssi} dBm` : "--"],
    ["Pressure", latest?.pressure != null ? `${latest.pressure.toFixed(1)} hPa` : "--"],
    ["Sensors", "MAX30102 · MPU6050 · BMP180"],
  ];
  return (
    <section aria-label="Device info" className="glass p-6">
      <h2 className="mb-4 text-xl font-bold">Device</h2>
      <dl className="space-y-3">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 border-b border-border pb-2 text-sm last:border-0">
            <dt className="text-muted-foreground">{k}</dt><dd className="text-right font-semibold tabular">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function Architecture() {
  const nodes = [
    { icon: Cpu, label: "ESP32", sub: "Wearable" },
    { icon: Wifi, label: "Wi-Fi", sub: "HTTPS" },
    { icon: Cloud, label: "Cloud", sub: "Store + stream" },
    { icon: UserRound, label: "Caregiver", sub: "Live view" },
  ];
  return (
    <section aria-label="System architecture" className="glass p-6">
      <h2 className="mb-6 text-xl font-bold">How it works</h2>
      <ol className="flex items-center justify-between gap-1">
        {nodes.map((n, i) => (
          <li key={n.label} className="flex items-center gap-1">
            <div className="flex flex-col items-center text-center">
              <div className="mb-2 rounded-2xl bg-gradient-accent p-3 text-primary-foreground"><n.icon className="h-6 w-6" aria-hidden /></div>
              <p className="text-sm font-semibold">{n.label}</p>
              <p className="text-xs text-muted-foreground">{n.sub}</p>
            </div>
            {i < nodes.length - 1 && <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />}
          </li>
        ))}
      </ol>
    </section>
  );
}
