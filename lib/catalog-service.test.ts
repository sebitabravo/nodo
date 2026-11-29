import { describe, expect, it } from "vitest";
import { isSafeImageUrl, slugify } from "./catalog-service";

describe("catalog service helpers", () => {
  it("slugifies Spanish product and category names cleanly", () => {
    expect(slugify("Carga Rápida USB-C 100W")).toBe("carga-rapida-usb-c-100w");
    expect(slugify("Diseño & Ergonomía")).toBe("diseno-ergonomia");
  });

  it("allows only local /images/ paths or https:// URLs for product photos", () => {
    expect(isSafeImageUrl("/images/products/soporte-aluminio-1.jpg")).toBe(true);
    expect(isSafeImageUrl("https://static.tp-link.com/photo.jpg")).toBe(true);
    expect(isSafeImageUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeImageUrl("http://insecure.example.com/a.jpg")).toBe(false);
  });
});
