import { describe, expect, it } from "vitest";
import { cleanRut, formatRut, isValidRut, rutCheckDigit } from "./rut";

describe("rutCheckDigit", () => {
  it("computes the modulo 11 check digit", () => {
    expect(rutCheckDigit("12345678")).toBe("5");
    expect(rutCheckDigit("7654321")).toBe("6");
  });

  it("returns K when the remainder is 10 and 0 when it is 11", () => {
    expect(rutCheckDigit("10000013")).toBe("K");
    expect(rutCheckDigit("10000004")).toBe("0");
  });
});

describe("isValidRut", () => {
  it("accepts the same RUT with dots, without dots and without a dash", () => {
    expect(isValidRut("12.345.678-5")).toBe(true);
    expect(isValidRut("12345678-5")).toBe(true);
    expect(isValidRut("123456785")).toBe(true);
  });

  it("accepts a lowercase k and surrounding spaces", () => {
    expect(isValidRut(" 10.000.013-k ")).toBe(true);
  });

  it("accepts seven-digit bodies", () => {
    expect(isValidRut("7.654.321-6")).toBe(true);
  });

  it("rejects a wrong check digit", () => {
    expect(isValidRut("12.345.678-9")).toBe(false);
  });

  it("rejects empty input, letters and bodies that are too short or too long", () => {
    expect(isValidRut("")).toBe(false);
    expect(isValidRut("abc")).toBe(false);
    expect(isValidRut("123-4")).toBe(false);
    expect(isValidRut("1234567890-1")).toBe(false);
  });
});

describe("cleanRut and formatRut", () => {
  it("strips dots, dashes and spaces and uppercases K", () => {
    expect(cleanRut("10.000.013-k")).toBe("10000013K");
  });

  it("formats a valid RUT with dots and a dash", () => {
    expect(formatRut("123456785")).toBe("12.345.678-5");
    expect(formatRut("76543216")).toBe("7.654.321-6");
  });

  it("leaves an invalid RUT as typed so the user can fix it", () => {
    expect(formatRut(" 12.345.678-9 ")).toBe("12.345.678-9");
  });
});
