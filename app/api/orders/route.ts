import { NextRequest, NextResponse } from "next/server";
import { getOrderAccess, isAdminRequest } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { demoInventory } from "@/lib/demo-orders";
import { createOrderInDb, getStockOverridesFromDb, listOrdersFromDb } from "@/lib/order-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local", orders: [], inventory: null, overrides: {} });
  }

  try {
    if (!(await isAdminRequest(request))) {
      const orders = await listOrdersFromDb(await getOrderAccess());
      return NextResponse.json({ mode: "neon", orders }, { headers: { "Cache-Control": "private, no-store" } });
    }

    const [orders, overrides] = await Promise.all([listOrdersFromDb(), getStockOverridesFromDb()]);
    return NextResponse.json({
      mode: "neon",
      orders,
      overrides,
      inventory: demoInventory(orders, overrides),
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "No pudimos consultar los pedidos en la base de datos." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local" }, { status: 200 });
  }

  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Inicia el pedido desde el pago de la tienda." }, { status: 403 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Faltan los datos del pedido." }, { status: 400 });
  }

  const { lines, paymentMethod, destination, notes } = body as Record<string, unknown>;

  try {
    const result = await createOrderInDb({
      lines: Array.isArray(lines) ? lines : [],
      paymentMethod: typeof paymentMethod === "string" ? (paymentMethod as "card" | "transfer") : undefined,
      destination: typeof destination === "string" ? destination : undefined,
      notes: typeof notes === "string" ? notes : undefined,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, productId: result.productId, available: result.available },
        { status: result.status },
      );
    }

    return NextResponse.json({ mode: "neon", order: result.order, inventory: result.inventory }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "No pudimos registrar el pedido en la base de datos." }, { status: 500 });
  }
}
