import { describe, it, expect } from "vitest";
import { spo2Status, hrStatus, OFFLINE_AFTER_MS, STEP_GOAL } from "@/lib/vitals";

describe("vitals rules", () => {
  it("SpO2 >=95 is normal", () => expect(spo2Status(95)).toBe("normal"));
  it("SpO2 90-94 is warning", () => { expect(spo2Status(90)).toBe("warning"); expect(spo2Status(94)).toBe("warning"); });
  it("SpO2 <90 is critical", () => expect(spo2Status(89)).toBe("critical"));
  it("HR 0 means no finger", () => expect(hrStatus(0)).toBe("none"));
  it("offline after 15s", () => expect(OFFLINE_AFTER_MS).toBe(15000));
  it("step goal is 5000", () => expect(STEP_GOAL).toBe(5000));
});
