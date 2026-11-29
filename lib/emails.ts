import { PRODUCT, formatCLP } from "./catalog";
import { APPLE_DISCLAIMER } from "./legal";
import type { CheckoutForm } from "./checkout";

// Plantillas de correo de NODO (§9).
// La confirmación de compra incluye la copia íntegra del contrato para fijar el derecho a retracto
// en 10 días desde la recepción (en vez de 90 días cuando no se envía confirmación escrita).

export interface OrderEmailInput {
  orderId: string;
  dateLabel: string;
  items: { title: string; qty: number; price: number }[];
  shipping: number;
  subtotal: number;
  customer: CheckoutForm;
  mode?: "demo" | "live";
}

export interface EmailTemplate {
  id: "order-confirmation" | "dispatch-notice" | "stockout-refund";
  subject: string;
  body: string;
}

export function buildOrderConfirmationEmail(input: OrderEmailInput): EmailTemplate {
  const { orderId, dateLabel, items, shipping, subtotal, customer, mode = "demo" } = input;
  const isLive = mode === "live";
  const address = [customer.street, customer.unit, customer.comuna, customer.region]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");

  const lines = [
    `Hola ${customer.name.trim() || "cliente"},`,
    "",
    isLive
      ? `Confirmación de compra del pedido ${orderId} del ${dateLabel}. Este correo incluye la copia íntegra del contrato de tu compra en NODO.`
      : `Ejemplo de confirmación del pedido simulado ${orderId} del ${dateLabel}. Modelo de copia íntegra del contrato. Esta vista previa no se envía ni genera cobro.`,
    "",
    "1. DETALLE DEL PEDIDO",
    ...items.map((item) => `- ${item.qty} × ${item.title} a ${formatCLP(item.price)} por unidad`),
    `- Subtotal productos: ${formatCLP(subtotal)} (IVA incluido)`,
    `- Despacho estimado: ${formatCLP(shipping)}`,
    `- Total: ${formatCLP(subtotal + shipping)}`,
    isLive
      ? "- Medio de pago: Flow (NODO nunca ve ni guarda los datos de tu tarjeta)."
      : "- Medio de pago previsto: Flow (NODO nunca ve ni guarda los datos de tu tarjeta). Esta demostración no genera cobro ni boleta.",
    "",
    "2. DESPACHO",
    ...(address ? [`- Dirección de entrega: ${address}`] : []),
    "- Operación: solo despachamos pedidos pagados; el pedido al proveedor nacional se genera una vez confirmado el pago.",
    "",
    "3. DERECHO A RETRACTO (10 DÍAS)",
    "- Tienes 10 días corridos desde la recepción del producto para arrepentirte de la compra, sin expresión de causa.",
    "- Enviarte esta copia íntegra del contrato es requisito legal para mantener ese plazo en 10 días (sin ella se extiende a 90 días).",
    "",
    "4. GARANTÍA LEGAL (6 MESES)",
    "- Si el producto presenta falla de fábrica dentro de los 6 meses desde la recepción, eliges libremente entre devolución del dinero, cambio del producto o reparación gratuita.",
    "- NODO responde directamente frente a ti aunque el proveedor no lo haga.",
    "",
    "5. IDENTIFICACIÓN Y PRIVACIDAD",
    "- Tienda: NODO · Operación desde Temuco, Región de La Araucanía.",
    `- ${APPLE_DISCLAIMER}`,
    "- Privacidad (estándar Ley 21.719 / Ley 21.855): usamos solo los datos mínimos de este pedido para despachar, emitir tu boleta y enviarte el contrato. Sin marketing salvo consentimiento expreso.",
    "",
    "Guarda este correo como respaldo de tu compra.",
    "Equipo NODO · Temuco",
  ];

  return {
    id: "order-confirmation",
    subject: `Confirmación y contrato de tu pedido ${orderId} · NODO`,
    body: lines.join("\n"),
  };
}

export function buildDispatchEmail(orderId: string, customerName: string): EmailTemplate {
  return {
    id: "dispatch-notice",
    subject: `Tu pedido ${orderId} fue despachado · NODO`,
    body: [
      `Hola ${customerName.trim() || "cliente"},`,
      "",
      `El proveedor ya despachó tu pedido ${orderId} (${PRODUCT.title}).`,
      "",
      "Recuerda que al recibirlo cuentas con 10 días corridos de retracto y 6 meses de garantía legal.",
      "Si el paquete llega dañado o tienes dudas de compatibilidad con tu Mac, contáctanos por nuestro canal de atención.",
      "",
      "Equipo NODO · Temuco",
    ].join("\n"),
  };
}

export function buildStockoutRefundEmail(orderId: string, customerName: string): EmailTemplate {
  return {
    id: "stockout-refund",
    subject: `Sin stock en proveedor para pedido ${orderId} · NODO`,
    body: [
      `Hola ${customerName.trim() || "cliente"},`,
      "",
      `Al validar el stock real del proveedor para tu pedido ${orderId}, no quedaron unidades disponibles del ${PRODUCT.title}.`,
      "- No despacharemos un producto sustituto sin tu autorización.",
      "- Si el pago alcanzó a cursarse en Flow, iniciamos la devolución íntegra del monto pagado.",
      "",
      "Disculpa las molestias. Preferimos avisarte de inmediato antes que prometer un plazo que no podemos cumplir.",
      "",
      "Equipo NODO · Temuco",
    ].join("\n"),
  };
}
