import { NextRequest, NextResponse } from "next/server";

export const SESSION_COOKIE = "nodo_sid";

export function getOrCreateSessionId(request: NextRequest): { sid: string; isNew: boolean } {
  const existing = request.cookies.get(SESSION_COOKIE)?.value?.trim();
  if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
    return { sid: existing, isNew: false };
  }
  return { sid: crypto.randomUUID(), isNew: true };
}

export function attachSessionCookie(response: NextResponse, sid: string, isNew: boolean): NextResponse {
  if (!isNew) return response;
  response.cookies.set(SESSION_COOKIE, sid, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });
  return response;
}
