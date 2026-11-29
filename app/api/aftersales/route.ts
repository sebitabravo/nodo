import { NextRequest, NextResponse } from "next/server";
import { getOrderAccess, isAdminRequest } from "@/lib/auth";
import { type AftersalesCase, type AftersalesStatus } from "@/lib/aftersales";
import { ensureSchema, getSql, isDatabaseConfigured } from "@/lib/db";
import { getOrderFromDb } from "@/lib/order-service";

export const dynamic = "force-dynamic";

const globalCases = globalThis as typeof globalThis & { __nodoAftersales?: AftersalesCase[] };

function localCases(): AftersalesCase[] {
  if (!globalCases.__nodoAftersales) globalCases.__nodoAftersales = [];
  return globalCases.__nodoAftersales;
}

export async function GET(request: NextRequest) {
  const orderId = request.nextUrl.searchParams.get("orderId")?.trim();
  const isAdmin = await isAdminRequest(request);

  if (!orderId && !isAdmin) {
    return NextResponse.json({ error: "Indica un número de pedido o ingresa como administrador." }, { status: 403 });
  }

  if (isDatabaseConfigured()) {
    if (orderId && !isAdmin && !(await getOrderFromDb(orderId, await getOrderAccess()))) {
      return NextResponse.json({ error: "Pedido no encontrado." }, { status: 404 });
    }
    await ensureSchema();
    const sql = getSql();
    const rows = (orderId
      ? await sql`
          SELECT id, order_id, kind, remedy, reason, status, created_at
          FROM aftersales_cases
          WHERE order_id = ${orderId}
          ORDER BY created_at DESC
        `
      : await sql`
          SELECT id, order_id, kind, remedy, reason, status, created_at
          FROM aftersales_cases
          ORDER BY created_at DESC
          LIMIT 200
        `) as {
      id: string;
      order_id: string;
      kind: AftersalesCase["kind"];
      remedy: AftersalesCase["remedy"];
      reason: string;
      status: AftersalesStatus;
      created_at: string | Date;
    }[];

    return NextResponse.json({
      mode: "neon",
      cases: rows.map((r) => ({
        id: r.id,
        orderId: r.order_id,
        kind: r.kind,
        remedy: r.remedy,
        reason: r.reason,
        status: r.status,
        createdAt: new Date(r.created_at).getTime(),
      })),
    });
  }

  const list = localCases();
  const filtered = orderId ? list.filter((c) => c.orderId === orderId) : list;
  return NextResponse.json({ mode: "local", cases: filtered });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }

  const raw = (body ?? {}) as Record<string, unknown>;
  const orderId = typeof raw.orderId === "string" ? raw.orderId.trim() : "";
  const kind = raw.kind === "garantia" ? "garantia" : "retracto";
  const remedy =
    kind === "retracto"
      ? "devolucion"
      : raw.remedy === "cambio" || raw.remedy === "reparacion"
        ? raw.remedy
        : "devolucion";
  const reason = typeof raw.reason === "string" ? raw.reason.trim().slice(0, 300) : "";

  if (!orderId || reason.length < 5) {
    return NextResponse.json({ error: "Describe brevemente el motivo de tu solicitud (mínimo 5 caracteres)." }, { status: 400 });
  }

  const entry: AftersalesCase = {
    id: `CASO-${Date.now().toString(36).toUpperCase().slice(-6)}`,
    orderId,
    kind,
    remedy,
    reason,
    status: "Recibida",
    createdAt: Date.now(),
  };

  if (isDatabaseConfigured()) {
    const access = (await isAdminRequest(request)) ? undefined : await getOrderAccess();
    if (!(await getOrderFromDb(orderId, access))) {
      return NextResponse.json({ error: "Pedido no encontrado." }, { status: 404 });
    }
    await ensureSchema();
    const sql = getSql();
    await sql`
      INSERT INTO aftersales_cases (id, order_id, kind, remedy, reason, status, created_at)
      VALUES (${entry.id}, ${entry.orderId}, ${entry.kind}, ${entry.remedy}, ${entry.reason}, ${entry.status}, ${new Date(entry.createdAt).toISOString()})
    `;
    return NextResponse.json({ mode: "neon", case: entry }, { status: 201 });
  }

  localCases().unshift(entry);
  return NextResponse.json({ mode: "local", case: entry }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Requiere permisos de administrador." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }

  const { id, status } = (body ?? {}) as Record<string, unknown>;
  if (typeof id !== "string" || (status !== "Recibida" && status !== "En revisión" && status !== "Resuelta")) {
    return NextResponse.json({ error: "ID o estado inválido." }, { status: 400 });
  }

  if (isDatabaseConfigured()) {
    await ensureSchema();
    const sql = getSql();
    await sql`UPDATE aftersales_cases SET status = ${status} WHERE id = ${id}`;
    return NextResponse.json({ mode: "neon", id, status });
  }

  const found = localCases().find((c) => c.id === id);
  if (found) found.status = status;
  return NextResponse.json({ mode: "local", id, status });
}
