"use client";

import { useEffect, useState, type FormEvent } from "react";
import AdminShell from "./AdminShell";
import { useAuth, type AuthUser } from "@/components/store/AuthProvider";
import { Tag } from "@/components/store/ui";
import styles from "@/components/store/demo.module.css";
import store from "@/components/store/store.module.css";

export default function AdminUsersManager() {
  const { user } = useAuth();
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"CUSTOMER" | "ADMIN">("CUSTOMER");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function loadUsers() {
    const res = await fetch("/api/admin/users");
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users ?? []);
    }
  }

  useEffect(() => {
    if (user?.role !== "ADMIN") return;
    void loadUsers();
  }, [user]);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "No pudimos crear el usuario.");
        setSaving(false);
        return;
      }
      setName("");
      setEmail("");
      setPassword("");
      setRole("CUSTOMER");
      setNotice("Usuario creado correctamente.");
      await loadUsers();
    } catch {
      setError("Error de red al crear el usuario.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleRole(user: AuthUser) {
    setError(null);
    setNotice(null);
    const nextRole = user.role === "ADMIN" ? "CUSTOMER" : "ADMIN";
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: user.id, role: nextRole }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setError(data?.error ?? "No pudimos actualizar el rol.");
      return;
    }
    setNotice(`Rol de ${user.name} actualizado a ${nextRole === "ADMIN" ? "Administrador" : "Cliente"}.`);
    await loadUsers();
  }

  return (
    <AdminShell
      title="Gestión de Usuarios"
      description="Control de cuentas registradas y asignación de roles (Cliente / Administrador)."
    >
      {error && (
        <div className={styles.alert} role="alert">
          {error}
        </div>
      )}
      {notice && (
        <p className={`${styles.lowStockNote} body-6`} role="status">
          {notice}
        </p>
      )}

      <div className={styles.addressLayout}>
        <form className={styles.addressForm} onSubmit={onCreate} noValidate>
          <h2 className="heading-6">Nuevo usuario</h2>
          <label className={styles.formField}>
            <span className="body-4">Nombre</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Diego Rojas" required />
          </label>
          <label className={styles.formField}>
            <span className="body-4">Correo</span>
            <input
              type="email"
              inputMode="email"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="diego@nodo.cl"
              required
            />
          </label>
          <label className={styles.formField}>
            <span className="body-4">Contraseña inicial</span>
            <input
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              required
            />
          </label>
          <label className={styles.formField}>
            <span className="body-4">Rol</span>
            <select value={role} onChange={(e) => setRole(e.target.value as "CUSTOMER" | "ADMIN")}>
              <option value="CUSTOMER">Cliente</option>
              <option value="ADMIN">Administrador</option>
            </select>
          </label>
          <button type="submit" className={`${store.button} button-md`} disabled={saving}>
            {saving ? "Creando…" : "Crear usuario"}
          </button>
        </form>

        <div className={styles.addressListWrap}>
          <h2 className="heading-6">Cuentas registradas ({users.length})</h2>
          <ul className={styles.orderGrid}>
            {users.map((user) => (
              <li key={user.id} className={styles.order}>
                <div className={styles.orderHead}>
                  <strong className="body-4">{user.name}</strong>
                  <Tag state={user.role === "ADMIN" ? "tested" : "spec"}>
                    {user.role === "ADMIN" ? "Administrador" : "Cliente"}
                  </Tag>
                </div>
                <p className={`${store.muted} caption-2`}>{user.email}</p>
                <div className={styles.orderActions}>
                  <button type="button" className={store.textAction} onClick={() => toggleRole(user)}>
                    Cambiar a {user.role === "ADMIN" ? "Cliente" : "Administrador"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </AdminShell>
  );
}
