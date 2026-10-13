# Device API (ESP32 → Cloud)

Base URL: your published app URL (e.g. `https://<app>.lovable.app`).
All device requests need header `X-API-Key: <DEVICE_API_KEY>`.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/public/readings` | Store a reading (hr 0/null = no finger) |
| POST | `/api/public/events` | Store FALL / SOS / FALL_CANCELLED; FALL & SOS push to ntfy |

History, event log, live stream and online status are read by the dashboard directly from the cloud database (readings kept 7 days).

## Settings (secrets)
| Name | Required | Meaning |
|---|---|---|
| DEVICE_API_KEY | yes | Key the ESP32 sends in `X-API-Key` |
| NTFY_TOPIC | no | ntfy topic for urgent phone alerts |
| NTFY_SERVER | no | defaults to https://ntfy.sh |

## Test
```bash
curl -X POST https://<app>/api/public/readings \
  -H "Content-Type: application/json" -H "X-API-Key: $KEY" \
  -d '{"device_id":"wearable-01","hr":72,"spo2":98,"temp":31.4,"pressure":1008.2,"steps":1234,"finger_on":true,"wifi_rssi":-58,"uptime_s":3600}'

curl -X POST https://<app>/api/public/events \
  -H "Content-Type: application/json" -H "X-API-Key: $KEY" \
  -d '{"device_id":"wearable-01","type":"FALL","hr":88,"spo2":96,"temp":31.4,"steps":1234}'
```
