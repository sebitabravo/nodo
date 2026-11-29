import { NextRequest, NextResponse } from "next/server";
import { validateAddress, type SavedAddress } from "@/lib/addresses";
import { ensureSchema, getSql, isDatabaseConfigured } from "@/lib/db";
import { SESSION_COOKIE } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local" });
  }

  const sid = request.cookies.get(SESSION_COOKIE)?.value?.trim();
  if (!sid) {
    return NextResponse.json({ error: "Sesión no encontrada." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }

  const raw = (body ?? {}) as Partial<SavedAddress>;
  const draft = {
    label: typeof raw.label === "string" ? raw.label.trim() : "",
    region: typeof raw.region === "string" ? raw.region.trim() : "",
    comuna: typeof raw.comuna === "string" ? raw.comuna.trim() : "",
    street: typeof raw.street === "string" ? raw.street.trim() : "",
    unit: typeof raw.unit === "string" ? raw.unit.trim() : "",
    isDefault: Boolean(raw.isDefault),
  };

  const errors = validateAddress(draft);
  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ error: "Revisa los campos de la dirección.", errors }, { status: 400 });
  }

  const { id } = await params;

  try {
    await ensureSchema();
    const sql = getSql();
    if (draft.isDefault) {
      await sql`UPDATE addresses SET is_default = false WHERE session_id = ${sid}`;
    }
    const updated = (await sql`
      UPDATE addresses
      SET label = ${draft.label},
          region = ${draft.region},
          comuna = ${draft.comuna},
          street = ${draft.street},
          unit = ${draft.unit},
          is_default = ${draft.isDefault}
      WHERE id = ${id} AND session_id = ${sid}
      RETURNING id
    `) as { id: string }[];

    if (updated.length === 0) {
      return NextResponse.json({ error: "Dirección no encontrada." }, { status: 404 });
    }

    const address: SavedAddress = { id, ...draft };
    return NextResponse.json({ mode: "neon", address });
  } catch {
    return NextResponse.json({ error: "No pudimos actualizar la dirección." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local" });
  }

  const sid = request.cookies.get(SESSION_COOKIE)?.value?.trim();
  if (!sid) {
    return NextResponse.json({ error: "Sesión no encontrada." }, { status: 404 });
  }

  const { id } = await params;

  try {
    await ensureSchema();
    const sql = getSql();
    await sql`DELETE FROM addresses WHERE id = ${id} AND session_id = ${sid}`;
    return NextResponse.json({ mode: "neon", deleted: id });
  } catch {
    return NextResponse.json({ error: "No pudimos eliminar la dirección." }, { status: 500 });
  }
}
