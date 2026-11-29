import { findRow, isLaptop } from "./compat";
import { COMPAT_ROWS } from "./compat-data";

// "Comprados juntos" en fase 1: reglas de compatibilidad asignadas a mano, como en Search & Discovery.
// El filtrado colaborativo ítem-ítem llega en fase 3 (300 pedidos entregados y 10 productos activos).

export type BundleAvailability = "available" | "stage-2";

export interface BundleItem {
  id: string;
  name: string;
  price: number;
  reason: string;
  fits: "laptops" | "all";
  fitsText: string;
  availability: BundleAvailability;
}

const RULES: Record<string, readonly BundleItem[]> = {
  "tp-link-uh6120c": [
    {
      id: "soporte-aluminio",
      name: "Soporte de aluminio para notebook",
      price: 9990,
      reason: "Complemento del hub para el escritorio.",
      fits: "laptops",
      fitsText: "Encaja con MacBook Air y MacBook Pro; no aplica a Mac mini ni iMac.",
      availability: "stage-2",
    },
  ],
};

export function bundleFor(productId: string, macId?: string | null): BundleItem[] {
  const items = RULES[productId] ?? [];
  const mac = findRow(COMPAT_ROWS, macId);
  if (!mac) return [...items];
  return items.filter((item) => item.fits === "all" || (item.fits === "laptops" && isLaptop(mac)));
}
