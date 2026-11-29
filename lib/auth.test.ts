import { describe, expect, it } from "vitest";
import { createSessionToken, hashPassword, verifyPassword, verifySessionToken } from "./auth";

describe("auth crypto helpers", () => {
  it("hashes and verifies passwords with scrypt + salt", () => {
    const hash = hashPassword("Admin123!");
    expect(hash).toContain(":");
    expect(verifyPassword("Admin123!", hash)).toBe(true);
    expect(verifyPassword("WrongPass!", hash)).toBe(false);
  });

  it("signs and verifies HMAC-SHA256 session tokens and rejects tampering", () => {
    const token = createSessionToken({
      id: "usr-1",
      name: "Admin NODO",
      email: "admin@nodo.cl",
      role: "ADMIN",
      createdAt: Date.now(),
    });
    const decoded = verifySessionToken(token);
    expect(decoded).toMatchObject({ id: "usr-1", email: "admin@nodo.cl", role: "ADMIN" });

    const tampered = `${token.slice(0, -4)}XXXX`;
    expect(verifySessionToken(tampered)).toBeNull();
  });
});
