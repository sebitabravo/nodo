import { PLAN } from "./economics";

// Estimador referencial de despacho por región de Chile.
// Mantiene el caso base de $4.000 para La Araucanía (piloto Temuco) y ajusta tramos transparentes
// para Zona Centro/Sur y Zonas Extremas, evitando promesas falsas de "envío gratis".

export interface ShippingQuote {
  zone: "local" | "central-south" | "extreme";
  zoneLabel: string;
  cost: number;
  etaLabel: string;
}

const EXTREME_REGIONS = new Set([
  "Arica y Parinacota",
  "Tarapacá",
  "Antofagasta",
  "Aysén",
  "Aysén del General Carlos Ibáñez del Campo",
  "Magallanes",
  "Magallanes y de la Antártica Chilena",
]);

export function shippingQuoteForRegion(region?: string | null): ShippingQuote {
  const clean = region?.trim() ?? "";

  if (!clean || clean === "La Araucanía") {
    return {
      zone: "local",
      zoneLabel: "La Araucanía (zona piloto Temuco)",
      cost: PLAN.shippingReference,
      etaLabel: "1 a 2 días hábiles estimados",
    };
  }

  if (EXTREME_REGIONS.has(clean)) {
    return {
      zone: "extreme",
      zoneLabel: "Zona extrema",
      cost: 6990,
      etaLabel: "4 a 6 días hábiles estimados",
    };
  }

  return {
    zone: "central-south",
    zoneLabel: "Zona centro y sur",
    cost: 4990,
    etaLabel: "2 a 4 días hábiles estimados",
  };
}
