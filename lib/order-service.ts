import { clampQty, productInfo, type CartLine } from "./cart";
import { listProducts } from "./catalog-service";
import { PLAN } from "./economics";
import { shippingQuoteForRegion } from "./shipping";
import {
  DEFAULT_DEMO_STOCK,
  ORDER_STATES,
  PAYMENT_METHODS,
  demoInventory,
  type DemoOrder,
  type PaymentMethodId,
  type PaymentEnvironment,
  type PaymentStatus,
} from "./demo-orders";
import { flowPaymentStatus, type CreateFlowPaymentResult, type FlowPaymentStatus } from "./flow";
import { ensureSchema, getSql, isDatabaseConfigured } from "./db";

// Reglas puras y capa de persistencia dual (Neon Postgres + memoria local para Flow) para pedidos e inventario.
// Los precios siempre se calculan desde el catálogo del servidor, nunca desde el cuerpo de la petición.

export interface CreateOrderPayload {
  lines: CartLine[];
  paymentMethod?: PaymentMethodId;
  region?: string;
  destination?: string;
  notes?: string;
  customerEmail?: string;
  userId?: string | null;
  initialPaymentStatus?: PaymentStatus;
  flowToken?: string;
  flowOrder?: string;
}

const globalOrders = globalThis as typeof globalThis & {
  __nodoFlowOrders?: Map<string, DemoOrder & { flowToken?: string }>;
};

export function getLocalFlowOrderStore(): Map<string, DemoOrder & { flowToken?: string }> {
  if (!globalOrders.__nodoFlowOrders) {
    globalOrders.__nodoFlowOrders = new Map();
  }
  return globalOrders.__nodoFlowOrders;
}

export function isValidTransition(from: DemoOrder["state"], to: DemoOrder["state"]): boolean {
  if (from === "Cancelado" || from === "Entregado") return false;
  if (to === "Cancelado") return from === "Confirmado" || from === "Preparando";
  const fromIdx = ORDER_STATES.indexOf(from);
  const toIdx = ORDER_STATES.indexOf(to);
  return fromIdx >= 0 && toIdx === fromIdx + 1;
}

export function normalizeOrderLines(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];
  const totals = new Map<string, number>();
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const { productId, qty } = entry as { productId?: unknown; qty?: unknown };
    if (typeof productId !== "string" || !productInfo(productId)) continue;
    const numericQty = typeof qty === "number" ? qty : Number(qty);
    if (!Number.isFinite(numericQty) || numericQty < 1) continue;
    totals.set(productId, clampQty((totals.get(productId) ?? 0) + clampQty(numericQty)));
  }
  return Array.from(totals, ([productId, qty]) => ({ productId, qty }));
}

export function normalizePaymentMethod(value: unknown): PaymentMethodId {
  return PAYMENT_METHODS.some((m) => m.id === value) ? (value as PaymentMethodId) : "card";
}

export async function getStockOverridesFromDb(): Promise<Record<string, number>> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`SELECT product_id, base_stock FROM inventory`) as {
    product_id: string;
    base_stock: number;
  }[];
  const overrides: Record<string, number> = {};
  for (const row of rows) {
    overrides[row.product_id] = Number(row.base_stock);
  }
  return overrides;
}

export interface OrderAccess {
  userId?: string;
  guestIds: string[];
}

export async function listOrdersFromDb(access?: OrderAccess): Promise<DemoOrder[]> {
  await ensureSchema();
  const sql = getSql();
  const orderRows = (await sql`
    SELECT id, created_at, subtotal, shipping, state, payment_method, payment_status, payment_environment, flow_order, customer_email, destination, notes,
           supplier_status, supplier_channel, supplier_ref, supplier_dispatched_at
    FROM orders
    WHERE ${!access} OR user_id = ${access?.userId ?? null}
       OR (user_id IS NULL AND id = ANY(${access?.guestIds ?? []}::text[]))
    ORDER BY created_at DESC
    LIMIT 200
  `) as {
    id: string;
    created_at: string | Date;
    subtotal: number;
    shipping: number;
    state: DemoOrder["state"];
    payment_method: PaymentMethodId;
    payment_status: PaymentStatus;
    payment_environment: PaymentEnvironment | null;
    flow_order: string | null;
    customer_email: string | null;
    destination: string | null;
    notes: string | null;
    supplier_status: DemoOrder["supplierStatus"] | null;
    supplier_channel: string | null;
    supplier_ref: string | null;
    supplier_dispatched_at: string | Date | null;
  }[];

  if (orderRows.length === 0) return [];

  const itemRows = (await sql`
    SELECT order_id, title, qty, price
    FROM order_items
    WHERE order_id = ANY(${orderRows.map(({ id }) => id)}::text[])
    ORDER BY id ASC
  `) as {
    order_id: string;
    title: string;
    qty: number;
    price: number;
  }[];

  const byOrder = new Map<string, DemoOrder["items"]>();
  for (const item of itemRows) {
    const list = byOrder.get(item.order_id) ?? [];
    list.push({ title: item.title, qty: Number(item.qty), price: Number(item.price) });
    byOrder.set(item.order_id, list);
  }

  return orderRows.map((row) => ({
    id: row.id,
    createdAt: new Date(row.created_at).getTime(),
    items: byOrder.get(row.id) ?? [],
    subtotal: Number(row.subtotal),
    shipping: Number(row.shipping),
    state: row.state,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    paymentEnvironment: row.payment_environment ?? undefined,
    flowOrder: row.flow_order ?? undefined,
    customerEmail: row.customer_email ?? undefined,
    destination: row.destination ?? undefined,
    notes: row.notes ?? undefined,
    supplierStatus: row.supplier_status ?? "pending",
    supplierChannel: row.supplier_channel ?? undefined,
    supplierRef: row.supplier_ref ?? undefined,
    supplierDispatchedAt: row.supplier_dispatched_at ? new Date(row.supplier_dispatched_at).getTime() : undefined,
  }));
}

export async function getOrderFromDb(orderId: string, access?: OrderAccess): Promise<DemoOrder | null> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT id, created_at, subtotal, shipping, state, payment_method, payment_status, payment_environment, flow_order, customer_email, destination, notes,
           supplier_status, supplier_channel, supplier_ref, supplier_dispatched_at
    FROM orders
    WHERE id = ${orderId}
      AND (${!access} OR user_id = ${access?.userId ?? null}
        OR (user_id IS NULL AND id = ANY(${access?.guestIds ?? []}::text[])))
    LIMIT 1
  `) as {
    id: string;
    created_at: string | Date;
    subtotal: number;
    shipping: number;
    state: DemoOrder["state"];
    payment_method: PaymentMethodId;
    payment_status: PaymentStatus;
    payment_environment: PaymentEnvironment | null;
    flow_order: string | null;
    customer_email: string | null;
    destination: string | null;
    notes: string | null;
    supplier_status: DemoOrder["supplierStatus"] | null;
    supplier_channel: string | null;
    supplier_ref: string | null;
    supplier_dispatched_at: string | Date | null;
  }[];

  const row = rows[0];
  if (!row) return null;

  const itemRows = (await sql`
    SELECT title, qty, price
    FROM order_items
    WHERE order_id = ${orderId}
    ORDER BY id ASC
  `) as { title: string; qty: number; price: number }[];

  return {
    id: row.id,
    createdAt: new Date(row.created_at).getTime(),
    items: itemRows.map((i) => ({ title: i.title, qty: Number(i.qty), price: Number(i.price) })),
    subtotal: Number(row.subtotal),
    shipping: Number(row.shipping),
    state: row.state,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    paymentEnvironment: row.payment_environment ?? undefined,
    flowOrder: row.flow_order ?? undefined,
    customerEmail: row.customer_email ?? undefined,
    destination: row.destination ?? undefined,
    notes: row.notes ?? undefined,
    supplierStatus: row.supplier_status ?? "pending",
    supplierChannel: row.supplier_channel ?? undefined,
    supplierRef: row.supplier_ref ?? undefined,
    supplierDispatchedAt: row.supplier_dispatched_at ? new Date(row.supplier_dispatched_at).getTime() : undefined,
  };
}

export async function createOrderInDb(payload: CreateOrderPayload): Promise<
  | { ok: true; order: DemoOrder; inventory: Record<string, number> }
  | { ok: false; status: number; error: string; productId?: string; available?: number }
> {
  const lines = normalizeOrderLines(payload.lines);
  if (lines.length === 0) {
    return { ok: false, status: 400, error: "El carro está vacío o contiene productos inválidos." };
  }

  await ensureSchema();
  const [existingOrders, overrides] = await Promise.all([listOrdersFromDb(), getStockOverridesFromDb()]);
  const inventory = demoInventory(existingOrders, overrides);

  const unavailable = lines.find((line) => line.qty > (inventory[line.productId] ?? 0));
  if (unavailable) {
    return {
      ok: false,
      status: 409,
      error: "Stock insuficiente para completar el pedido.",
      productId: unavailable.productId,
      available: inventory[unavailable.productId] ?? 0,
    };
  }

  const items = lines.flatMap(({ productId, qty }) => {
    const info = productInfo(productId);
    return info ? [{ productId, title: info.title, qty, price: info.price }] : [];
  });
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const shipping = shippingQuoteForRegion(payload.region).cost;
  const now = Date.now();
  const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase();
  const id = `NODO-${now.toString(36).toUpperCase().slice(-6)}-${suffix}`;
  const paymentMethod = normalizePaymentMethod(payload.paymentMethod);
  const destination = payload.destination?.trim().slice(0, 120) || null;
  const notes = payload.notes?.trim().slice(0, 140) || null;

  const sql = getSql();
  await sql`
    INSERT INTO orders (id, created_at, subtotal, shipping, state, payment_method, destination, notes)
    VALUES (${id}, ${new Date(now).toISOString()}, ${subtotal}, ${shipping}, 'Confirmado', ${paymentMethod}, ${destination}, ${notes})
  `;

  for (const item of items) {
    await sql`
      INSERT INTO order_items (order_id, product_id, title, qty, price)
      VALUES (${id}, ${item.productId}, ${item.title}, ${item.qty}, ${item.price})
    `;
  }

  const order: DemoOrder = {
    id,
    createdAt: now,
    items: items.map(({ title, qty, price }) => ({ title, qty, price })),
    subtotal,
    shipping,
    state: "Confirmado",
    paymentMethod,
    destination: destination ?? undefined,
    notes: notes ?? undefined,
  };

  const nextInventory = demoInventory([order, ...existingOrders], overrides);
  return { ok: true, order, inventory: nextInventory };
}

export async function updateOrderStateInDb(
  orderId: string,
  nextState: DemoOrder["state"],
): Promise<{ ok: true; order: DemoOrder } | { ok: false; status: number; error: string }> {
  await ensureSchema();
  const existing = await getOrderFromDb(orderId);
  if (!existing) {
    return { ok: false, status: 404, error: "Pedido no encontrado." };
  }
  if (!isValidTransition(existing.state, nextState)) {
    return {
      ok: false,
      status: 400,
      error: `No se puede pasar un pedido de "${existing.state}" a "${nextState}".`,
    };
  }
  const sql = getSql();
  const updated = await sql`
    UPDATE orders SET state = ${nextState}
    WHERE id = ${orderId} AND state = ${existing.state}
    RETURNING id
  `;
  if (!updated.length) {
    return { ok: false, status: 409, error: "El estado del pedido cambió. Actualiza la página e inténtalo de nuevo." };
  }
  return { ok: true, order: { ...existing, state: nextState } };
}

export async function setStockOverrideInDb(productId: string, baseStock: number): Promise<void> {
  await ensureSchema();
  const safe = Math.max(0, Math.min(999, Math.trunc(baseStock)));
  const sql = getSql();
  await sql`
    INSERT INTO inventory (product_id, base_stock, updated_at)
    VALUES (${productId}, ${safe}, now())
    ON CONFLICT (product_id) DO UPDATE SET base_stock = ${safe}, updated_at = now()
  `;
}

export async function createFlowAwareOrder(payload: CreateOrderPayload): Promise<
  | { ok: true; order: DemoOrder }
  | { ok: false; status: number; error: string; productId?: string; available?: number }
> {
  const catalog = await listProducts({ includeInactive: false });
  const byId = new Map(catalog.map((p) => [p.id, p]));
  const rawLines = Array.isArray(payload.lines) ? payload.lines : [];
  const merged = new Map<string, number>();
  for (const entry of rawLines) {
    if (!entry || typeof entry !== "object") continue;
    const { productId, qty } = entry as { productId?: unknown; qty?: unknown };
    if (typeof productId !== "string" || !byId.has(productId)) continue;
    const n = typeof qty === "number" ? qty : Number(qty);
    if (!Number.isFinite(n) || n < 1) continue;
    merged.set(productId, clampQty((merged.get(productId) ?? 0) + clampQty(n)));
  }

  const lines = Array.from(merged, ([productId, qty]) => ({ productId, qty }));
  if (lines.length === 0) {
    return { ok: false, status: 400, error: "El carro está vacío o contiene productos inválidos." };
  }

  const items = lines.map(({ productId, qty }) => {
    const p = byId.get(productId)!;
    return { productId, title: p.title, qty, price: p.price };
  });
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const shipping = shippingQuoteForRegion(payload.region).cost;
  const now = Date.now();
  const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase();
  const id = `NODO-${now.toString(36).toUpperCase().slice(-6)}-${suffix}`;
  const paymentMethod = normalizePaymentMethod(payload.paymentMethod);
  const paymentStatus: PaymentStatus = payload.initialPaymentStatus ?? "pending";
  const destination = payload.destination?.trim().slice(0, 120) || undefined;
  const notes = payload.notes?.trim().slice(0, 140) || undefined;
  const customerEmail = payload.customerEmail?.trim().slice(0, 120) || undefined;

  if (isDatabaseConfigured()) {
    await ensureSchema();
    const [existingOrders, overrides] = await Promise.all([listOrdersFromDb(), getStockOverridesFromDb()]);
    const inventory = demoInventory(existingOrders, overrides);
    for (const p of catalog) {
      if (inventory[p.id] === undefined) inventory[p.id] = p.stock;
    }
    const unavailable = lines.find((line) => line.qty > (inventory[line.productId] ?? 0));
    if (unavailable) {
      return {
        ok: false,
        status: 409,
        error: "Stock insuficiente para completar el pedido.",
        productId: unavailable.productId,
        available: inventory[unavailable.productId] ?? 0,
      };
    }

    const sql = getSql();
    await sql`
      INSERT INTO orders (
        id, user_id, created_at, subtotal, shipping, state, payment_method,
        payment_status, flow_token, flow_order, customer_email, destination, notes
      )
      VALUES (
        ${id}, ${payload.userId ?? null}, ${new Date(now).toISOString()}, ${subtotal}, ${shipping},
        'Confirmado', ${paymentMethod}, ${paymentStatus}, ${payload.flowToken ?? null},
        ${payload.flowOrder ?? null}, ${customerEmail ?? null}, ${destination ?? null}, ${notes ?? null}
      )
    `;
    for (const item of items) {
      await sql`
        INSERT INTO order_items (order_id, product_id, title, qty, price)
        VALUES (${id}, ${item.productId}, ${item.title}, ${item.qty}, ${item.price})
      `;
    }
  }

  const order: DemoOrder = {
    id,
    createdAt: now,
    items: items.map(({ title, qty, price }) => ({ title, qty, price })),
    subtotal,
    shipping,
    state: "Confirmado",
    paymentMethod,
    paymentStatus,
    flowOrder: payload.flowOrder,
    customerEmail,
    destination,
    notes,
  };

  if (!isDatabaseConfigured()) {
    getLocalFlowOrderStore().set(id, { ...order, flowToken: payload.flowToken });
  }

  return { ok: true, order };
}

export async function attachFlowDataToOrder(orderId: string, flow: CreateFlowPaymentResult): Promise<void> {
  if (isDatabaseConfigured()) {
    await ensureSchema();
    const sql = getSql();
    await sql`
      UPDATE orders SET flow_token = ${flow.token}, flow_order = ${flow.flowOrder}, payment_environment = ${flow.environment}
      WHERE id = ${orderId}
    `;
    return;
  }
  const existing = getLocalFlowOrderStore().get(orderId);
  if (existing) {
    existing.flowToken = flow.token;
    existing.flowOrder = flow.flowOrder;
    existing.paymentEnvironment = flow.environment;
  }
}

export async function cancelUnstartedPayment(orderId: string): Promise<void> {
  if (isDatabaseConfigured()) {
    const sql = getSql();
    await sql`
      UPDATE orders SET state = 'Cancelado', payment_status = 'annulled'
      WHERE id = ${orderId} AND flow_token IS NULL AND payment_status = 'pending'
    `;
    return;
  }
  const order = getLocalFlowOrderStore().get(orderId);
  if (order && !order.flowToken && order.paymentStatus === "pending") {
    order.state = "Cancelado";
    order.paymentStatus = "annulled";
  }
}

export async function finalizeFlowOrderStatus(status: FlowPaymentStatus, token: string): Promise<DemoOrder | null> {
  const { commerceOrder: orderId, flowOrder, amount, environment } = status;
  const paymentStatus = flowPaymentStatus(status.status);
  const nextState = paymentStatus === "rejected" || paymentStatus === "annulled" ? "Cancelado" : "Confirmado";

  if (isDatabaseConfigured()) {
    await ensureSchema();
    const sql = getSql();
    const updated = await sql`
      UPDATE orders
      SET payment_status = ${paymentStatus},
          state = CASE WHEN state = 'Confirmado' THEN ${nextState} ELSE state END
      WHERE id = ${orderId} AND flow_token = ${token} AND flow_order = ${flowOrder}
        AND subtotal + shipping = ${amount}
        AND (payment_environment IS NULL OR payment_environment = ${environment})
        AND (payment_status = 'pending' OR payment_status = ${paymentStatus})
        AND (state <> 'Cancelado' OR payment_status = ${paymentStatus})
      RETURNING id
    `;
    return updated.length ? getOrderFromDb(orderId) : null;
  }

  const order = getLocalFlowOrderStore().get(orderId);
  if (!order || order.flowToken !== token || order.flowOrder !== flowOrder
      || order.subtotal + order.shipping !== amount
      || (order.paymentEnvironment && order.paymentEnvironment !== environment)) return null;
  if (order.paymentStatus !== "pending" && order.paymentStatus !== paymentStatus) return null;
  if (order.state === "Cancelado" && order.paymentStatus !== paymentStatus) return null;
  order.paymentStatus = paymentStatus;
  if (order.state === "Confirmado") order.state = nextState;
  return order;
}

export async function resetStockOverridesInDb(): Promise<void> {
  await ensureSchema();
  const sql = getSql();
  for (const [productId, baseStock] of Object.entries(DEFAULT_DEMO_STOCK)) {
    await sql`
      INSERT INTO inventory (product_id, base_stock, updated_at)
      VALUES (${productId}, ${baseStock}, now())
      ON CONFLICT (product_id) DO UPDATE SET base_stock = ${baseStock}, updated_at = now()
    `;
  }
}
