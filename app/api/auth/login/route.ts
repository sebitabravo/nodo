import { NextRequest, NextResponse } from "next/server";
import { attachAuthCookie, authenticateUser, normalizeEmail } from "@/lib/auth";
import { checkRateLimit, clientIpFromRequest, resetRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }

  const { email, password } = (body ?? {}) as Record<string, unknown>;
  const cleanEmail = typeof email === "string" ? normalizeEmail(email) : "";
  const key = `login:${clientIpFromRequest(request)}:${cleanEmail}`;

  // 8 intentos cada 10 minutos por IP + correo (account-security)
  const limit = checkRateLimit(key, 8, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Demasiados intentos fallidos. Espera unos minutos antes de volver a intentar." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const user = await authenticateUser(
    cleanEmail,
    typeof password === "string" ? password : "",
  );

  if (!user) {
    return NextResponse.json({ error: "Correo o contraseña incorrectos." }, { status: 401 });
  }

  resetRateLimit(key);
  return attachAuthCookie(NextResponse.json({ user }), user);
}
