import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

// Endpoint de verificación para Vercel + Neon: confirma si DATABASE_URL responde.
export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      ok: true,
      mode: "local",
      database: "not-configured",
      dbConnected: false,
      runtime: "vercel-nextjs-route-handler",
    });
  }

  try {
    const sql = getSql();
    await sql`SELECT 1 AS alive`;
    return NextResponse.json({
      ok: true,
      mode: "neon",
      database: "neon-postgres",
      dbConnected: true,
      runtime: "vercel-nextjs-route-handler",
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        mode: "neon",
        database: "neon-postgres",
        dbConnected: false,
        error: error instanceof Error ? error.message : "Error de conexión a Neon",
      },
      { status: 503 },
    );
  }
}
