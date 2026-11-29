import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ensureSchema, getSql, isDatabaseConfigured } from "./db";

export type UserRole = "CUSTOMER" | "ADMIN";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: number;
}

interface StoredUser extends PublicUser {
  passwordHash: string;
}

export const AUTH_COOKIE = "nodo_auth";
export const AUTH_HINT_COOKIE = "nodo_auth_hint";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;
const DEMO_USER_IDS = ["usr-admin-nodo", "usr-cliente-nodo"];

function localDemoAccountsEnabled(): boolean {
  return process.env.VERCEL !== "1" && !isDatabaseConfigured();
}

// Secreto HMAC para firmar cookies de sesión. En producción define AUTH_SECRET en Vercel.
function authSecret(): string {
  const secret = process.env.AUTH_SECRET?.trim();
  if (!secret && process.env.VERCEL === "1") throw new Error("AUTH_SECRET no está configurado.");
  return secret || "nodo-local-dev-auth-secret-change-in-vercel";
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

interface TokenPayload {
  sub: string;
  email: string;
  name: string;
  role: UserRole;
  exp: number;
}

export function createSessionToken(user: PublicUser): string {
  const payload: TokenPayload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", authSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): PublicUser | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = createHmac("sha256", authSecret()).update(encoded).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as TokenPayload;
    if (!parsed || typeof parsed.sub !== "string" || typeof parsed.exp !== "number") return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    if (!localDemoAccountsEnabled() && DEMO_USER_IDS.includes(parsed.sub)) return null;
    if (parsed.role !== "ADMIN" && parsed.role !== "CUSTOMER") return null;
    return {
      id: parsed.sub,
      name: parsed.name,
      email: parsed.email,
      role: parsed.role,
      createdAt: 0,
    };
  } catch {
    return null;
  }
}

export function attachAuthCookie(response: NextResponse, user: PublicUser): NextResponse {
  response.cookies.set(AUTH_COOKIE, createSessionToken(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  // Bandera ligera no sensible para evitar GET /api/auth/me innecesario en visitantes sin sesión.
  response.cookies.set(AUTH_HINT_COOKIE, "1", {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return response;
}

export function clearAuthCookie(response: NextResponse): NextResponse {
  response.cookies.set(AUTH_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  response.cookies.set(AUTH_HINT_COOKIE, "", {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

// Almacén en memoria para modo local sin DATABASE_URL (mantiene cuentas demo y registros en sesión dev).
const globalStore = globalThis as typeof globalThis & { __nodoUsers?: StoredUser[] };

function getLocalUsers(): StoredUser[] {
  if (!globalStore.__nodoUsers) {
    const now = Date.now();
    globalStore.__nodoUsers = localDemoAccountsEnabled() ? [
      {
        id: "usr-admin-nodo",
        name: "Administrador NODO",
        email: "admin@nodo.cl",
        role: "ADMIN",
        passwordHash: hashPassword("Admin123!"),
        createdAt: now - 86_400_000 * 10,
      },
      {
        id: "usr-cliente-nodo",
        name: "Camila Demo",
        email: "cliente@nodo.cl",
        role: "CUSTOMER",
        passwordHash: hashPassword("Cliente123!"),
        createdAt: now - 86_400_000 * 3,
      },
    ] : [];
  }
  return globalStore.__nodoUsers;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function authenticateUser(email: string, password: string): Promise<PublicUser | null> {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail || !password) return null;

  if (isDatabaseConfigured()) {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`
      SELECT id, name, email, password_hash, role, created_at
      FROM users WHERE email = ${cleanEmail} LIMIT 1
    `) as {
      id: string;
      name: string;
      email: string;
      password_hash: string;
      role: UserRole;
      created_at: string | Date;
    }[];
    const row = rows[0];
    if (!row || DEMO_USER_IDS.includes(row.id) || !verifyPassword(password, row.password_hash)) return null;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      createdAt: new Date(row.created_at).getTime(),
    };
  }

  const user = getLocalUsers().find((u) => u.email === cleanEmail);
  if (!user || !verifyPassword(password, user.passwordHash)) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt };
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}): Promise<{ ok: true; user: PublicUser } | { ok: false; status: number; error: string }> {
  const name = input.name.trim();
  const email = normalizeEmail(input.email);
  const password = input.password;
  const role: UserRole = input.role === "ADMIN" ? "ADMIN" : "CUSTOMER";

  if (name.length < 2 || name.length > 80) {
    return { ok: false, status: 400, error: "Ingresa tu nombre completo (mínimo 2 caracteres)." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, status: 400, error: "Ingresa un correo electrónico válido." };
  }
  if (password.length < 8) {
    return { ok: false, status: 400, error: "La contraseña debe tener al menos 8 caracteres." };
  }

  const id = `usr-${randomBytes(6).toString("hex")}`;
  const passwordHash = hashPassword(password);
  const createdAt = Date.now();

  if (isDatabaseConfigured()) {
    await ensureSchema();
    const sql = getSql();
    const dup = (await sql`SELECT id FROM users WHERE email = ${email} LIMIT 1`) as { id: string }[];
    if (dup.length > 0) {
      return { ok: false, status: 409, error: "Ya existe una cuenta registrada con ese correo." };
    }
    await sql`
      INSERT INTO users (id, name, email, password_hash, role, created_at)
      VALUES (${id}, ${name}, ${email}, ${passwordHash}, ${role}, ${new Date(createdAt).toISOString()})
    `;
    return { ok: true, user: { id, name, email, role, createdAt } };
  }

  const list = getLocalUsers();
  if (list.some((u) => u.email === email)) {
    return { ok: false, status: 409, error: "Ya existe una cuenta registrada con ese correo." };
  }
  const created: StoredUser = { id, name, email, role, passwordHash, createdAt };
  list.unshift(created);
  return { ok: true, user: { id, name, email, role, createdAt } };
}

export async function listUsers(): Promise<PublicUser[]> {
  if (isDatabaseConfigured()) {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`
      SELECT id, name, email, role, created_at
      FROM users ORDER BY created_at DESC LIMIT 200
    `) as { id: string; name: string; email: string; role: UserRole; created_at: string | Date }[];
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      role: r.role,
      createdAt: new Date(r.created_at).getTime(),
    }));
  }

  return getLocalUsers().map(({ id, name, email, role, createdAt }) => ({ id, name, email, role, createdAt }));
}

export async function updateUserRole(
  userId: string,
  role: UserRole,
): Promise<{ ok: true; user: PublicUser } | { ok: false; status: number; error: string }> {
  if (isDatabaseConfigured()) {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`
      UPDATE users SET role = ${role} WHERE id = ${userId}
      RETURNING id, name, email, role, created_at
    `) as { id: string; name: string; email: string; role: UserRole; created_at: string | Date }[];
    const row = rows[0];
    if (!row) return { ok: false, status: 404, error: "Usuario no encontrado." };
    return {
      ok: true,
      user: {
        id: row.id,
        name: row.name,
        email: row.email,
        role: row.role,
        createdAt: new Date(row.created_at).getTime(),
      },
    };
  }

  const user = getLocalUsers().find((u) => u.id === userId);
  if (!user) return { ok: false, status: 404, error: "Usuario no encontrado." };
  user.role = role;
  return {
    ok: true,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt },
  };
}

const ORDER_COOKIE_PREFIX = "nodo_order_";

function orderCookieSignature(orderId: string): string {
  return createHmac("sha256", authSecret()).update(`guest-order:${orderId}`).digest("base64url");
}

export function attachGuestOrderCookie(response: NextResponse, orderId: string): NextResponse {
  response.cookies.set(`${ORDER_COOKIE_PREFIX}${orderId}`, orderCookieSignature(orderId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}

export async function guestOrderIds(): Promise<string[]> {
  const store = await cookies();
  return store.getAll().flatMap(({ name, value }) => {
    if (!name.startsWith(ORDER_COOKIE_PREFIX)) return [];
    const orderId = name.slice(ORDER_COOKIE_PREFIX.length);
    if (!/^NODO-[A-Z0-9]{6}-[A-F0-9]{6}$/.test(orderId)) return [];
    const actual = Buffer.from(value);
    const expected = Buffer.from(orderCookieSignature(orderId));
    return actual.length === expected.length && timingSafeEqual(actual, expected) ? [orderId] : [];
  });
}

export async function getOrderAccess() {
  const [user, guestIds] = await Promise.all([getCurrentUser(), guestOrderIds()]);
  return { userId: user?.id, guestIds };
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  const store = await cookies();
  return verifySessionToken(store.get(AUTH_COOKIE)?.value);
}

export async function isAdminRequest(request?: Request): Promise<boolean> {
  const user = await getCurrentUser();
  if (user?.role === "ADMIN") return true;
  const adminToken = process.env.ADMIN_TOKEN?.trim();
  if (adminToken && request?.headers.get("x-admin-token") === adminToken) return true;
  return false;
}
