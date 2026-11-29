import { NextRequest, NextResponse } from "next/server";
import { attachAuthCookie, registerUser } from "@/lib/auth";
import { checkRateLimit, clientIpFromRequest } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const limit = checkRateLimit(`register:${clientIpFromRequest(request)}`, 6, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Demasiados registros recientes desde esta conexión. Intenta más tarde." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }

  const { name, email, password } = (body ?? {}) as Record<string, unknown>;
  const result = await registerUser({
    name: typeof name === "string" ? name : "",
    email: typeof email === "string" ? email : "",
    password: typeof password === "string" ? password : "",
    role: "CUSTOMER",
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return attachAuthCookie(NextResponse.json({ user: result.user }, { status: 201 }), result.user);
}
