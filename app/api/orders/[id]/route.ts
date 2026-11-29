import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { ORDER_STATES, type DemoOrder } from "@/lib/demo-orders";
import { getLocalFlowOrderStore, getOrderFromDb, updateOrderStateInDb } from "@/lib/order-service";

export const dynamic = "force-dynamic";

const ALLOWED_STATES: readonly string[] = [...ORDER_STATES, "Cancelado"];

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isDatabaseConfigured()) {
    const localOrder = getLocalFlowOrderStore().get(id) ?? null;
    return NextResponse.json({ mode: "local", order: localOrder });
  }

  try {
    const order = await getOrderFromDb(id);
    if (!order) {
      return NextResponse.json({ error: "Pedido no encontrado." }, { status: 404 });
    }
    return NextResponse.json({ mode: "neon", order });
  } catch {
    return NextResponse.json({ error: "No pudimos consultar el pedido." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local" });
  }

  const adminToken = process.env.ADMIN_TOKEN?.trim();
  const isAdmin = await isAdminRequest(request);
  if (adminToken && !isAdmin) {
    return NextResponse.json({ error: "No autorizado para gestionar pedidos." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }

  const state = (body as { state?: unknown })?.state;
  if (typeof state !== "string" || !ALLOWED_STATES.includes(state)) {
    return NextResponse.json({ error: "Estado de pedido inválido." }, { status: 400 });
  }

  const { id } = await params;

  try {
    const result = await updateOrderStateInDb(id, state as DemoOrder["state"]);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ mode: "neon", order: result.order });
  } catch {
    return NextResponse.json({ error: "No pudimos actualizar el pedido en la base de datos." }, { status: 500 });
  }
}
