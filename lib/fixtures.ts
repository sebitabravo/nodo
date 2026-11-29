import type { CartLine } from "./cart";
import { EMPTY_FORM, type CheckoutForm } from "./checkout";
import { PRODUCT } from "./catalog";

// Escenarios de prueba de casos borde para desarrollo (?data=<escenario>).

export type DataScenario = "demo" | "worst" | "edge" | "empty" | "stockout";

export const DEMO_FORM: CheckoutForm = {
  name: "Camila Demo",
  email: "camila@example.com",
  phone: "",
  rut: "12.345.678-5",
  region: "La Araucanía",
  comuna: "Temuco",
  street: "Calle Demostración 123",
  unit: "",
};

export const WORST_FORM: CheckoutForm = {
  name: "María José de los Ángeles Fernández-Riquelme Altamirano",
  email: "maria.jose.fernandez.riquelme+pedidos@departamento-de-informatica.universidad.example.cl",
  phone: "+56 9 8765 4321",
  rut: "10000013k",
  region: "Aysén del General Carlos Ibáñez del Campo",
  comuna: "Río Ibáñez",
  street: "Avenida Libertador General Bernardo O'Higgins 12345, block 4",
  unit: "Departamento 1502, torre B, condominio Los Aromos del Sur",
};

// Casos borde §10: nombre de una letra, texto no latino, emoji y 99 unidades.
export const EDGE_FORM: CheckoutForm = {
  name: "A",
  email: "tanaka.taro+nodo-verificacion-2026@subdominio-muy-largo.ejemplo.cl",
  phone: "+56912345678",
  rut: "10000013K",
  region: "Magallanes y de la Antártica Chilena",
  comuna: "Punta Arenas",
  street: "Calle 田中太郎 42 · Escritorio 💻",
  unit: "Oficina العربية / 한글 9B 🔌",
};

export interface ScenarioData {
  id: DataScenario;
  label: string;
  cart: CartLine[];
  form: CheckoutForm;
  /** Stock que reporta la guardia de caja al pagar; null = la guardia no está conectada. */
  stock: number | null;
}

export const SCENARIOS: readonly ScenarioData[] = [
  { id: "demo", label: "Demo", cart: [{ productId: PRODUCT.id, qty: 1 }], form: DEMO_FORM, stock: null },
  { id: "worst", label: "Worst case", cart: [{ productId: PRODUCT.id, qty: 99 }], form: WORST_FORM, stock: null },
  { id: "edge", label: "Borde / i18n", cart: [{ productId: PRODUCT.id, qty: 99 }], form: EDGE_FORM, stock: null },
  { id: "empty", label: "Vacío", cart: [], form: EMPTY_FORM, stock: null },
  { id: "stockout", label: "Sin stock", cart: [{ productId: PRODUCT.id, qty: 3 }], form: DEMO_FORM, stock: 1 },
];

// En producción la condición se resuelve en el build: queda `() => null` y los datos salen del bundle.
export const loadScenario: (search: string) => ScenarioData | null =
  process.env.NODE_ENV === "development"
    ? (search) => SCENARIOS.find((s) => s.id === new URLSearchParams(search).get("data")) ?? null
    : () => null;
