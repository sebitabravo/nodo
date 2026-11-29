import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest, listUsers, registerUser, updateUserRole, type UserRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Requiere permisos de administrador." }, { status: 403 });
  }
  const users = await listUsers();
  return NextResponse.json({ users });
}

export async function POST(request: NextRequest) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Requiere permisos de administrador." }, { status: 403 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }
  const { name, email, password, role } = (body ?? {}) as Record<string, unknown>;
  const result = await registerUser({
    name: typeof name === "string" ? name : "",
    email: typeof email === "string" ? email : "",
    password: typeof password === "string" ? password : "",
    role: role === "ADMIN" ? "ADMIN" : "CUSTOMER",
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ user: result.user }, { status: 201 });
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
  const { id, role } = (body ?? {}) as Record<string, unknown>;
  if (typeof id !== "string" || (role !== "ADMIN" && role !== "CUSTOMER")) {
    return NextResponse.json({ error: "ID o rol inválido." }, { status: 400 });
  }
  const result = await updateUserRole(id, role as UserRole);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ user: result.user });
}
