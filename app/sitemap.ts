import type { MetadataRoute } from "next";
import { STORE_PRODUCTS } from "@/lib/catalog";
import { GUIDES } from "@/lib/guides";

function baseUrl(): string {
  const raw = process.env.SITE_URL?.trim() || process.env.VERCEL_URL?.trim();
  if (!raw) return "http://localhost:3000";
  return raw.startsWith("http") ? raw.replace(/\/$/, "") : `https://${raw.replace(/\/$/, "")}`;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = baseUrl();
  const staticPaths = ["/", "/productos", "/compatibilidad", "/envios", "/cambios-y-garantia", "/terminos-y-privacidad"];
  const productPaths = STORE_PRODUCTS.map((p) => p.path);
  const guidePaths = GUIDES.map((g) => `/guias/${g.slug}`);

  return [...staticPaths, ...productPaths, ...guidePaths].map((pathname) => ({
    url: `${origin}${pathname}`,
    changeFrequency: pathname === "/" || pathname.startsWith("/productos") ? "weekly" : "monthly",
    priority: pathname === "/" ? 1 : pathname.startsWith("/productos/") ? 0.9 : 0.7,
  }));
}
