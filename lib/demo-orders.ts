import { STORE_PRODUCTS } from "./catalog";

export const ORDER_STORAGE_KEY = "nodo-demo-orders-v1";
export const STOCK_OVERRIDE_KEY = "nodo-demo-stock-v1";
export const ORDER_CHANGE = "nodo:orders";

export const ORDER_STATES = ["Confirmado", "Preparando", "Despachado", "Entregado"] as const;
export type OrderState = (typeof ORDER_STATES)[number];

export const PAYMENT_METHODS = [
  { id: "card", label: "Tarjeta de débito o crédito (Flow)" },
  { id: "transfer", label: "Otros medios de pago en Flow" },
] as const;

export type PaymentMethodId = (typeof PAYMENT_METHODS)[number]["id"];

export function paymentMethodLabel(id?: PaymentMethodId): string {
  return PAYMENT_METHODS.find((m) => m.id === id)?.label ?? PAYMENT_METHODS[0].label;
}

export type PaymentEnvironment = "demo" | "sandbox" | "production";

export type PaymentStatus = "pending" | "paid" | "rejected" | "annulled";

export function paymentStatusLabel(status?: PaymentStatus): string {
  switch (status) {
    case "pending":
      return "Pago pendiente";
    case "rejected":
      return "Pago rechazado";
    case "annulled":
      return "Pago anulado";
    default:
      return "Pagado (Flow)";
  }
}

export type SupplierDispatchStatus = "pending" | "sent" | "failed" | "manual";

export function supplierStatusLabel(status?: SupplierDispatchStatus): string {
  switch (status) {
    case "sent":
      return "OC enviada al proveedor";
    case "failed":
      return "Error al enviar OC";
    case "manual":
      return "Envío manual";
    default:
      return "Pendiente de envío";
  }
}

export interface DemoOrder {
  id: string;
  createdAt: number;
  items: { title: string; qty: number; price: number }[];
  subtotal: number;
  shipping: number;
  state: OrderState | "Cancelado";
  paymentMethod?: PaymentMethodId;
  paymentStatus?: PaymentStatus;
  paymentEnvironment?: PaymentEnvironment;
  flowOrder?: string;
  customerEmail?: string;
  destination?: string;
  notes?: string;
  supplierStatus?: SupplierDispatchStatus;
  supplierChannel?: string;
  supplierRef?: string;
  supplierDispatchedAt?: number;
}

export function parseOrders(raw: string): DemoOrder[] {
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data)
      ? data.filter(
          (order): order is DemoOrder =>
            Boolean(order) &&
            typeof order.id === "string" &&
            Number.isFinite(order.createdAt) &&
            Number.isFinite(order.subtotal) &&
            Number.isFinite(order.shipping) &&
            (order.state === "Cancelado" || ORDER_STATES.includes(order.state)) &&
            Array.isArray(order.items) &&
            order.items.every(
              (item: DemoOrder["items"][number]) =>
                Boolean(item) &&
                typeof item.title === "string" &&
                Number.isFinite(item.qty) &&
                Number.isFinite(item.price),
            ),
        )
      : [];
  } catch {
    return [];
  }
}

export function orderSnapshot(): string {
  try {
    return window.localStorage.getItem(ORDER_STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

export function saveOrders(orders: DemoOrder[]) {
  window.localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(orders));
  window.dispatchEvent(new Event(ORDER_CHANGE));
}

export const demoOrderDate = new Intl.DateTimeFormat("es-CL", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Santiago",
});

export const DEFAULT_DEMO_STOCK: Readonly<Record<string, number>> = {
  "tp-link-uh6120c": 8,
  "soporte-aluminio": 6,
  "cable-hdmi": 12,
};

export function stockOverrideSnapshot(): string {
  try {
    return window.localStorage.getItem(STOCK_OVERRIDE_KEY) ?? "{}";
  } catch {
    return "{}";
  }
}

export function parseStockOverrides(raw: string): Record<string, number> {
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(data)) {
      if (typeof v === "number" && Number.isFinite(v)) {
        out[k] = Math.max(0, Math.min(999, Math.trunc(v)));
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveStockOverrides(overrides: Record<string, number>) {
  window.localStorage.setItem(STOCK_OVERRIDE_KEY, JSON.stringify(overrides));
  window.dispatchEvent(new Event(ORDER_CHANGE));
}

export function demoInventory(orders: readonly DemoOrder[], overrides: Readonly<Record<string, number>> = {}) {
  const stock: Record<string, number> = { ...DEFAULT_DEMO_STOCK, ...overrides };
  for (const order of orders) {
    if (order.state === "Cancelado") continue;
    for (const item of order.items) {
      const sku = STORE_PRODUCTS.find((product) => product.title === item.title);
      if (sku) stock[sku.id] = Math.max(0, (stock[sku.id] ?? 0) - item.qty);
    }
  }
  return stock;
}

export interface OrderStats {
  totalOrders: number;
  activeOrders: number;
  deliveredOrders: number;
  canceledOrders: number;
  confirmedRevenue: number;
}

export function summarizeOrders(orders: readonly DemoOrder[]): OrderStats {
  let activeOrders = 0;
  let deliveredOrders = 0;
  let canceledOrders = 0;
  let confirmedRevenue = 0;

  for (const order of orders) {
    if (order.state === "Cancelado") {
      canceledOrders += 1;
      continue;
    }
    confirmedRevenue += order.subtotal + order.shipping;
    if (order.state === "Entregado") deliveredOrders += 1;
    else activeOrders += 1;
  }

  return {
    totalOrders: orders.length,
    activeOrders,
    deliveredOrders,
    canceledOrders,
    confirmedRevenue,
  };
}

export const LOW_STOCK_THRESHOLD = 2;

export interface LowStockAlert {
  productId: string;
  title: string;
  available: number;
}

export function lowStockItems(inventory: Readonly<Record<string, number>>): LowStockAlert[] {
  return STORE_PRODUCTS.map((product) => ({
    productId: product.id,
    title: product.title,
    available: inventory[product.id] ?? 0,
  }))
    .filter((entry) => entry.available <= LOW_STOCK_THRESHOLD)
    .sort((a, b) => a.available - b.available);
}

export interface ProductSalesRow {
  productId: string | null;
  title: string;
  units: number;
  revenue: number;
}

export function productBreakdown(orders: readonly DemoOrder[]): ProductSalesRow[] {
  const map = new Map<string, ProductSalesRow>();
  for (const order of orders) {
    if (order.state === "Cancelado") continue;
    for (const item of order.items) {
      const current = map.get(item.title);
      if (current) {
        current.units += item.qty;
        current.revenue += item.price * item.qty;
      } else {
        const sku = STORE_PRODUCTS.find((p) => p.title === item.title);
        map.set(item.title, {
          productId: sku?.id ?? null,
          title: item.title,
          units: item.qty,
          revenue: item.price * item.qty,
        });
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => b.units - a.units || b.revenue - a.revenue);
}

export interface StateCountRow {
  state: DemoOrder["state"];
  count: number;
}

export function ordersByState(orders: readonly DemoOrder[]): StateCountRow[] {
  const states: DemoOrder["state"][] = [...ORDER_STATES, "Cancelado"];
  const counts = new Map<DemoOrder["state"], number>(states.map((s) => [s, 0]));
  for (const order of orders) {
    counts.set(order.state, (counts.get(order.state) ?? 0) + 1);
  }
  return states.map((state) => ({ state, count: counts.get(state) ?? 0 }));
}

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function ordersToCsv(orders: readonly DemoOrder[]): string {
  const header = ["ID", "Fecha", "Estado", "Medio de pago", "Destino", "Productos", "Subtotal", "Despacho", "Total"];
  const rows = orders.map((order) => [
    order.id,
    demoOrderDate.format(order.createdAt),
    order.state,
    paymentMethodLabel(order.paymentMethod),
    order.destination ?? "",
    order.items.map((i) => `${i.qty}x ${i.title}`).join(" | "),
    order.subtotal,
    order.shipping,
    order.subtotal + order.shipping,
  ]);
  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
}
