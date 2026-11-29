import { NextRequest, NextResponse } from "next/server";
import { isSellable } from "@/lib/cart";
import { isDatabaseConfigured } from "@/lib/db";
import { demoInventory } from "@/lib/demo-orders";
import {
  getStockOverridesFromDb,
  listOrdersFromDb,
  resetStockOverridesInDb,
  setStockOverrideInDb,
} from "@/lib/order-service";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local", inventory: null, overrides: {} });
  }

  try {
    const [orders, overrides] = await Promise.all([listOrdersFromDb(), getStockOverridesFromDb()]);
    return NextResponse.json({
      mode: "neon",
      overrides,
      inventory: demoInventory(orders, overrides),
    });
  } catch {
    return NextResponse.json({ error: "No pudimos consultar el inventario." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local" });
  }

  const adminToken = process.env.ADMIN_TOKEN?.trim();
  if (adminToken && request.headers.get("x-admin-token") !== adminToken) {
    return NextResponse.json({ error: "No autorizado para editar inventario." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }

  const { reset, productId, baseStock } = (body ?? {}) as {
    reset?: unknown;
    productId?: unknown;
    baseStock?: unknown;
  };

  try {
    if (reset === true) {
      await resetStockOverridesInDb();
    } else if (typeof productId === "string" && isSellable(productId) && typeof baseStock === "number" && Number.isFinite(baseStock)) {
      await setStockOverrideInDb(productId, baseStock);
    } else {
      return NextResponse.json({ error: "Parámetros de inventario inválidos." }, { status: 400 });
    }

    const [orders, overrides] = await Promise.all([listOrdersFromDb(), getStockOverridesFromDb()]);
    return NextResponse.json({
      mode: "neon",
      overrides,
      inventory: demoInventory(orders, overrides),
    });
  } catch {
    return NextResponse.json({ error: "No pudimos actualizar el inventario." }, { status: 500 });
  }
}
