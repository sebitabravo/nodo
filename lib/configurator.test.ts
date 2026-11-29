import { describe, expect, it } from "vitest";
import { evaluateSetup } from "./configurator";

describe("NODO setup configurator (§6 rules)", () => {
  it("omits HDMI cable when user already owns one (Air M1 + 1 monitor + own cable)", () => {
    const res = evaluateSetup({
      macId: "air-m1",
      monitors: 1,
      needsEthernet: true,
      needsUsb: true,
      wantsStand: false,
      hasHdmiCable: true,
    });
    expect(res.status).toBe("recommended");
    expect(res.items.map((i) => i.id)).toEqual(["tp-link-uh6120c"]);
    expect(res.omitted.some((msg) => msg.includes("Cable HDMI"))).toBe(true);
  });

  it("includes HDMI cable and stand when needed on a laptop", () => {
    const res = evaluateSetup({
      macId: "air-m1",
      monitors: 1,
      needsEthernet: false,
      needsUsb: true,
      wantsStand: true,
      hasHdmiCable: false,
    });
    expect(res.items.map((i) => i.id)).toEqual(["tp-link-uh6120c", "cable-hdmi", "soporte-aluminio"]);
    expect(res.score).toBe(100);
    expect(res.total).toBe(34990 + 6990 + 9990);
  });

  it("applies hard rule blocking two monitors on the same UH6120C hub", () => {
    const res = evaluateSetup({
      macId: "air-m1",
      monitors: 2,
      needsEthernet: true,
      needsUsb: true,
      wantsStand: true,
      hasHdmiCable: false,
    });
    expect(res.status).toBe("blocked");
    expect(res.items).toEqual([]);
    expect(res.score).toBe(0);
  });

  it("omits laptop stand for desktop Macs (Mac mini)", () => {
    const res = evaluateSetup({
      macId: "mini-m4",
      monitors: 1,
      needsEthernet: false,
      needsUsb: true,
      wantsStand: true,
      hasHdmiCable: true,
    });
    expect(res.items.map((i) => i.id)).toEqual(["tp-link-uh6120c"]);
    expect(res.omitted.some((msg) => msg.includes("Soporte de aluminio"))).toBe(true);
  });
});
