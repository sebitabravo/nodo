import { describe, expect, it } from "vitest";
import { decodeDemoFlowToken, encodeDemoFlowToken, signFlowParams } from "./flow";

describe("Flow.cl API v1 signing and demo token helpers", () => {
  it("computes deterministic alphabetical HMAC-SHA256 signatures ignoring s", () => {
    const paramsA = {
      amount: 38990,
      apiKey: "TEST-API-KEY",
      commerceOrder: "NODO-1001",
      currency: "CLP",
      email: "cliente@nodo.cl",
      subject: "Hub TP-Link UH6120C",
    };
    const paramsB = {
      subject: "Hub TP-Link UH6120C",
      email: "cliente@nodo.cl",
      currency: "CLP",
      commerceOrder: "NODO-1001",
      apiKey: "TEST-API-KEY",
      amount: 38990,
      s: "should-be-ignored",
    };
    const sigA = signFlowParams(paramsA, "super-secret-key");
    const sigB = signFlowParams(paramsB, "super-secret-key");
    expect(sigA).toBe(sigB);
    expect(sigA).toMatch(/^[a-f0-9]{64}$/);
  });

  it("encodes and verifies signed demo Flow tokens and rejects modified tokens", () => {
    const token = encodeDemoFlowToken({
      commerceOrder: "NODO-ABC",
      flowOrder: "FLW-12345",
      amount: 38990,
      payer: "cliente@nodo.cl",
      subject: "Pedido NODO",
      method: "card",
    });
    expect(token.startsWith("demo_")).toBe(true);
    expect(decodeDemoFlowToken(token)).toMatchObject({
      commerceOrder: "NODO-ABC",
      flowOrder: "FLW-12345",
      amount: 38990,
    });
    expect(decodeDemoFlowToken(`${token}tamper`)).toBeNull();
  });
});
