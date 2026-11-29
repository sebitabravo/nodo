import { PRODUCT } from "./catalog";
import { isValidRut } from "./rut";
import { cartCount, type CartLine } from "./cart";

// Checkout chileno de la maqueta. El pago real va por Flow (pendiente de conexión): NODO nunca ve la tarjeta.

export const REGIONS = [
  "Arica y Parinacota",
  "Tarapacá",
  "Antofagasta",
  "Atacama",
  "Coquimbo",
  "Valparaíso",
  "Metropolitana de Santiago",
  "Libertador General Bernardo O'Higgins",
  "Maule",
  "Ñuble",
  "Biobío",
  "La Araucanía",
  "Los Ríos",
  "Los Lagos",
  "Aysén del General Carlos Ibáñez del Campo",
  "Magallanes y de la Antártica Chilena",
] as const;

export interface CheckoutForm {
  name: string;
  email: string;
  phone: string;
  rut: string;
  region: string;
  comuna: string;
  street: string;
  unit: string;
}

export type CheckoutField = keyof CheckoutForm;
export type CheckoutErrors = Partial<Record<CheckoutField, string>>;

export const FIELD_LABELS: Record<CheckoutField, string> = {
  name: "Nombre y apellido",
  email: "Correo",
  phone: "Teléfono",
  rut: "RUT",
  region: "Región",
  comuna: "Comuna",
  street: "Calle y número",
  unit: "Departamento, casa u oficina",
};

export const EMPTY_FORM: CheckoutForm = {
  name: "",
  email: "",
  phone: "",
  rut: "",
  region: "",
  comuna: "",
  street: "",
  unit: "",
};

export const LIMITS: Record<CheckoutField, number> = {
  name: 100,
  email: 254,
  phone: 16,
  rut: 12,
  region: 60,
  comuna: 60,
  street: 120,
  // Condominios y torres generan direcciones largas reales: «Departamento 1502, torre B, condominio …».
  unit: 100,
};

// Una arroba, algo antes, un dominio con punto y sin espacios: deja pasar "+", subdominios y dominios largos.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Celular o fijo chileno: +56 opcional y 9 dígitos.
const PHONE = /^(\+?56)?\d{9}$/;
const COMUNA = /^[\p{L}][\p{L}\s'.-]*$/u;

export function validateCheckout(form: CheckoutForm): CheckoutErrors {
  const errors: CheckoutErrors = {};
  const name = form.name.trim();
  const email = form.email.trim();
  const comuna = form.comuna.trim();
  const phone = form.phone.replace(/[\s()-]/g, "");

  if (name.length < 2) errors.name = "Escribe tu nombre y apellido para el despacho.";
  if (!email) errors.email = "Escribe tu correo: ahí te llega la confirmación con el contrato.";
  else if (!EMAIL.test(email)) errors.email = "Revisa el correo: le falta la @ o el dominio, como nombre@correo.cl.";
  if (phone && !PHONE.test(phone)) errors.phone = "Revisa el teléfono: deben ser 9 dígitos, con o sin +56.";
  if (!form.rut.trim()) errors.rut = "Escribe tu RUT para la boleta.";
  else if (!isValidRut(form.rut)) errors.rut = "Ese RUT no es válido. Revisa el dígito verificador.";
  if (!REGIONS.includes(form.region as (typeof REGIONS)[number])) errors.region = "Elige la región de despacho.";
  if (!comuna) errors.comuna = "Escribe la comuna de despacho.";
  else if (!COMUNA.test(comuna)) errors.comuna = "La comuna solo lleva letras, como Padre Las Casas.";
  if (!/\d/.test(form.street)) errors.street = "Escribe la calle y el número, como Av. Alemania 0671.";

  for (const field of Object.keys(LIMITS) as CheckoutField[]) {
    if (!errors[field] && form[field].length > LIMITS[field]) {
      errors[field] = `Es demasiado largo: máximo ${LIMITS[field]} caracteres.`;
    }
  }
  return errors;
}

export type PaymentResult =
  | { ok: true; orderId: string }
  | { ok: false; reason: "empty" | "stock"; available?: number };

// Paso final simulado mientras Flow no está conectado. `available` es el stock que reporta la guardia de caja
// al momento de pagar; null significa que la guardia no respondió y la maqueta sigue.
export function simulatePayment(lines: readonly CartLine[], available: number | null, now: number): PaymentResult {
  const units = cartCount(lines);
  if (units === 0) return { ok: false, reason: "empty" };
  if (available !== null && lines.some((line) => line.productId === PRODUCT.id && line.qty > available)) return { ok: false, reason: "stock", available };
  return { ok: true, orderId: `NODO-${now.toString(36).toUpperCase().slice(-6)}` };
}
