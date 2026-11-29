import { NextRequest, NextResponse } from "next/server";
import { validateAddress, type SavedAddress } from "@/lib/addresses";
import { ensureSchema, getSql, isDatabaseConfigured } from "@/lib/db";
import { attachSessionCookie, getOrCreateSessionId } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local", addresses: [] });
  }

  const { sid, isNew } = getOrCreateSessionId(request);
  try {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`
      SELECT id, label, region, comuna, street, unit, is_default
      FROM addresses
      WHERE session_id = ${sid}
      ORDER BY is_default DESC, created_at DESC
    `) as {
      id: string;
      label: string;
      region: string;
      comuna: string;
      street: string;
      unit: string;
      is_default: boolean;
    }[];

    const addresses: SavedAddress[] = rows.map((r) => ({
      id: r.id,
      label: r.label,
      region: r.region,
      comuna: r.comuna,
      street: r.street,
      unit: r.unit,
      isDefault: Boolean(r.is_default),
    }));

    return attachSessionCookie(NextResponse.json({ mode: "neon", addresses }), sid, isNew);
  } catch {
    return NextResponse.json({ error: "No pudimos cargar las direcciones." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local" });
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

  const { sid, isNew } = getOrCreateSessionId(request);
  const id = typeof raw.id === "string" && raw.id.length <= 64 ? raw.id : `addr-${crypto.randomUUID().slice(0, 8)}`;

  try {
    await ensureSchema();
    const sql = getSql();
    const countRows = (await sql`SELECT COUNT(*)::int AS total FROM addresses WHERE session_id = ${sid}`) as {
      total: number;
    }[];
    const makeDefault = draft.isDefault || (countRows[0]?.total ?? 0) === 0;

    if (makeDefault) {
      await sql`UPDATE addresses SET is_default = false WHERE session_id = ${sid}`;
    }

    await sql`
      INSERT INTO addresses (id, session_id, label, region, comuna, street, unit, is_default)
      VALUES (${id}, ${sid}, ${draft.label}, ${draft.region}, ${draft.comuna}, ${draft.street}, ${draft.unit}, ${makeDefault})
      ON CONFLICT (id) DO UPDATE SET
        label = EXCLUDED.label,
        region = EXCLUDED.region,
        comuna = EXCLUDED.comuna,
        street = EXCLUDED.street,
        unit = EXCLUDED.unit,
        is_default = EXCLUDED.is_default
      WHERE addresses.session_id = ${sid}
    `;

    const saved: SavedAddress = { id, ...draft, isDefault: makeDefault };
    return attachSessionCookie(NextResponse.json({ mode: "neon", address: saved }, { status: 201 }), sid, isNew);
  } catch {
    return NextResponse.json({ error: "No pudimos guardar la dirección." }, { status: 500 });
  }
}
