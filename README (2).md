# Open-Source Health and Fall Detection Wearable

An affordable ESP32-based wearable prototype designed to support elderly care through **vital-sign monitoring, motion tracking, automated fall detection, and caregiver alerts**.

The project combines three connected parts:

1. **Wearable hardware** – collects sensor readings and detects possible falls.
2. **Web dashboard** – displays the latest vital readings and monitoring information received from the hardware.
3. **Mobile notifications** – sends alerts to a caregiver's phone when a fall or emergency event is detected.

The aim is to create an accessible, reproducible and customizable monitoring system using open-source hardware and software.

> **Important:** This is an educational prototype, not a certified medical device. It is not intended to diagnose, treat, or replace professional medical monitoring or emergency services.

---

## 1. The Problem

Falls and sudden changes in vital signs can become serious, particularly for elderly people living independently. A delay in notifying caregivers can delay assistance.

Commercial wearable and medical-alert solutions may also be expensive or tied to specific ecosystems and subscriptions, making them less accessible to some families.

This project explores a low-cost, open-source alternative that can monitor selected parameters, identify possible falls and communicate alerts to caregivers.

## 2. Our Solution

The wearable uses an **ESP32 microcontroller** connected to sensors that collect health-related and motion data.

- The sensor readings are processed by the ESP32.
- Current readings can be viewed locally on an OLED display.
- The device communicates monitoring data to an associated website.
- The website presents the latest available readings and monitoring status.
- When a possible fall is detected, the device can trigger a local buzzer and send an alert to the associated mobile notification system.
- A manual SOS button allows the wearer to raise an alert.

This creates a connected monitoring workflow between the wearer and caregiver.

## 3. Key Features

| Feature | Description |
|---|---|
| Heart-rate monitoring | Measures pulse rate using an optical sensor |
| SpO₂ monitoring | Estimates blood oxygen saturation using an optical sensor |
| Temperature monitoring | Reads temperature through the BMP180 sensor |
| Motion tracking | Uses the MPU6050 accelerometer and gyroscope |
| Fall detection | Identifies possible falls using impact, orientation change and inactivity checks |
| Live web dashboard | Displays the latest readings received from the wearable |
| Mobile alerts | Sends notifications for detected falls and emergency events |
| OLED display | Displays readings and device information locally |
| Manual SOS | Allows the wearer to trigger an emergency alert |
| Buzzer alert | Provides a local audible warning |
| Step counting | Tracks physical activity through motion data |

*Sensor readings are estimates and can be affected by placement, movement, sensor quality and environmental conditions.*

## 4. Hardware Components

| Component | Purpose |
|---|---|
| ESP32 Development Board | Main controller; processes sensor data and provides Wi-Fi connectivity |
| MPU6050 | 6-axis accelerometer and gyroscope for motion tracking and fall detection |
| MAX30102 / MAX30100 | Optical heart-rate and SpO₂ sensing (use the variant fitted in your hardware) |
| BMP180 | Measures ambient temperature and atmospheric pressure |
| SSD1306 OLED (128 × 64) | Displays live readings and device status |
| Push Button | Manual SOS trigger |
| Buzzer | Local audible alert |
| Power source | Supplies power to the wearable |

### Communication

The sensors and OLED share an I²C communication bus:

- **SDA:** GPIO 21
- **SCL:** GPIO 22

This reduces wiring by allowing multiple compatible modules to communicate through the same two data lines.

## 5. Hardware Pin Mapping

| ESP32 Pin | Connection |
|---|---|
| GPIO 21 | I²C SDA – sensors and OLED |
| GPIO 22 | I²C SCL – sensors and OLED |
| GPIO 18 | SOS push button (other side to GND; internal pull-up) |
| GPIO 19 | Buzzer |
| GPIO 34 | Optional MAX3010x interrupt input |
| 3.3V | Sensor power, subject to module specifications |
| VIN / 5V | OLED power only if required and supported by the particular display module |
| GND | Common ground |

**Typical I²C addresses used during development:**

| Module | Address |
|---|---|
| MPU6050 | `0x68` |
| BMP180 | `0x77` |
| MAX3010x | `0x57` |
| SSD1306 OLED | `0x3C` |

Addresses and power requirements can vary with module configuration. Check the actual modules before wiring. Do not connect a 5 V supply to a 3.3 V-only sensor.

## 6. How Fall Detection Works

The fall-detection logic uses multiple checks rather than relying on a single movement reading.

1. **Impact detection:** The accelerometer looks for a sudden change in acceleration that may indicate a fall.
2. **Orientation change:** The gyroscope helps identify a significant change in the wearer's orientation.
3. **Inactivity check:** The system checks whether movement remains low after the suspected impact.
4. **Cancellation window:** The local buzzer sounds, giving the wearer a short period to cancel a false alarm using the manual control.
5. **Wireless alert:** If the alert is not cancelled, the system sends an emergency event containing information such as the timestamp, event type and available vital readings to the caregiver notification system.

The thresholds and timing need to be calibrated and tested for the intended wearer and device placement. The prototype may produce false positives or miss some falls.

## 7. Website Dashboard

The wearable is associated with a web dashboard that gives caregivers a convenient way to view the latest data received from the device.

### Dashboard capabilities

- Latest heart-rate reading.
- Latest SpO₂ reading.
- Temperature and pressure readings.
- Step count and device status.
- Live monitoring information from the hardware.
- A time-based chart of recent readings.
- Event log for monitoring events.
- Fall-detection and SOS alerts.
- Online/offline device indication.

The dashboard is intended to make the sensor data easier to understand without requiring the caregiver to inspect the wearable itself.

## 8. Mobile Notifications and Emergency Alerts

The project also has an associated mobile notification workflow.

When the wearable identifies a possible fall or an SOS event:

1. The ESP32 processes the event.
2. The device sends an alert through the wireless connection.
3. The notification service forwards the alert to the caregiver's phone.
4. The caregiver receives a notification and can respond.

The alert workflow is designed to reduce the time between a possible emergency and caregiver awareness.

**Note:** Notification delivery depends on Wi-Fi availability, internet connectivity, backend availability and the notification service. The system should not be treated as a guaranteed emergency-response service.

## 9. System Architecture

```text
       ┌──────────────────────────────┐
       │       WEARABLE DEVICE        │
       │                              │
       │  MPU6050  ─┐                 │
       │  MAX3010x ─┼── I²C ──┐       │
       │  BMP180   ─┤         │       │
       │  OLED     ─┘         ▼       │
       │                  ESP32       │
       │              (Processing +   │
       │               Wi-Fi)         │
       │                  │           │
       │       SOS Button / Buzzer    │
       └──────────────────┬───────────┘
                          │ Wi-Fi
              ┌───────────┴───────────┐
              │                       │
              ▼                       ▼
       ┌──────────────┐       ┌────────────────┐
       │ Backend/API  │       │ Alert Service  │
       │              │       │                │
       └──────┬───────┘       └───────┬────────┘
              │                      │
              ▼                      ▼
       ┌──────────────┐       ┌────────────────┐
       │ Web Dashboard│       │ Caregiver's    │
       │ Live Vitals  │       │ Mobile Phone   │
       │ Charts/Logs  │       │ Notifications  │
       └──────────────┘       └────────────────┘
```

## 10. Software and Technologies

The project brings together embedded programming and a connected monitoring interface.

| Layer | Technology / Tool |
|---|---|
| Microcontroller | ESP32 |
| Embedded development | Arduino IDE |
| Firmware language | C/C++ (Arduino framework) |
| Sensor communication | I²C |
| Web backend | Python, FastAPI |
| Dashboard | Web-based interface |
| Alert delivery | ntfy-based notification workflow |
| Data visualization | Live readings, charts and event logs |

The exact software configuration may vary across project versions. Refer to the source files in this repository for the implementation currently included.

## 11. Getting Started

### Hardware setup

1. Connect the sensors and OLED to the ESP32 using the pin mapping above.
2. Ensure that all modules share a common ground.
3. Check each module's voltage requirements and I²C address.
4. Connect the SOS button and buzzer to their configured GPIO pins.
5. Connect the ESP32 to a computer using USB.

### Firmware setup

1. Install the Arduino IDE.
2. Install the ESP32 board package.
3. Install the libraries required by the firmware, such as the relevant sensor libraries and Adafruit SSD1306 / GFX libraries.
4. Open the ESP32 firmware sketch from the repository.
5. Add the required Wi-Fi and notification configuration.
6. Select the correct ESP32 board and port.
7. Upload the firmware and open the Serial Monitor to check sensor readings and connectivity.

### Backend and dashboard setup

The backend developed for this project uses FastAPI.

1. Install Python.
2. Open a terminal in the backend project directory.
3. Install the dependencies listed in the project's `requirements.txt`, if included.
4. Configure the backend and device communication settings.
5. Start the FastAPI application using the run instructions in the backend source.
6. Open the dashboard using the local address or deployment URL configured for the project.

### Mobile notification setup

Configure the notification topic/service used by the firmware and backend. Ensure that the caregiver's phone is subscribed to the corresponding notification channel and that notifications are enabled.

> Wi-Fi credentials, API endpoints and notification tokens should be configured locally. Do not commit passwords, private tokens or other secrets to GitHub.

## 12. Current Limitations

This is an educational prototype, and it has limitations:

- It is not a certified medical device.
- Optical heart-rate and SpO₂ readings can be affected by movement, wrist placement and other measurement conditions.
- The BMP180 measures ambient temperature and pressure; it does not provide a clinical body-temperature measurement.
- Fall-detection thresholds and step-counting logic require individual tuning.
- Wi-Fi and internet connectivity are needed for remote updates and notifications.
- False alarms and missed detections are possible.
- Notification delivery and response time cannot be guaranteed.

## 13. Future Scope

Potential improvements include:

- Machine-learning-based activity classification for improved fall detection.
- GPS location sharing and geofencing.
- A custom PCB and smaller wearable enclosure.
- Improved sensor calibration and signal processing.
- Medication reminders on the OLED display.
- More robust data storage and historical health trends.
- Improved connectivity and offline alert handling.
- User-specific fall-detection calibration.

## 14. Social Impact

The project aligns with several United Nations Sustainable Development Goals:

- **SDG 3 – Good Health and Well-being:** Supports continuous monitoring and quicker awareness of possible emergencies.
- **SDG 10 – Reduced Inequalities:** Explores an affordable, open-hardware alternative to expensive proprietary solutions.
- **SDG 11 – Sustainable Cities and Communities:** Supports safer independent living for elderly people.
- **SDG 9 – Industry, Innovation and Infrastructure:** Demonstrates how accessible IoT and embedded systems can address real-world needs.

## 15. Contributing

This is an open-source project intended to encourage learning, experimentation and improvement.

Contributions can include:
- Improving sensor accuracy and calibration.
- Refining fall-detection logic.
- Enhancing the dashboard and user experience.
- Improving alert reliability.
- Optimizing power consumption and hardware design.
- Adding documentation and testing.

If you would like to contribute, fork the repository, make your changes and submit a pull request.

## 16. License

Add your chosen open-source license to this repository (for example, MIT) before describing the project as licensed under it.

---

## Project Summary

**An affordable, connected health and fall-monitoring wearable that brings together embedded hardware, real-time data visualization and caregiver notifications.**

By combining an ESP32, multiple sensors, a web dashboard and mobile alerts, the project explores how open-source IoT technology can support safer and more independent living.
