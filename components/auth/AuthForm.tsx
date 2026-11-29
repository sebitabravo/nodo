"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/components/store/AuthProvider";
import styles from "@/components/store/demo.module.css";
import store from "@/components/store/store.module.css";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { login, register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    const res =
      mode === "login"
        ? await login(email, password)
        : await register(name, email, password);

    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }

    router.push(res.user.role === "ADMIN" ? "/admin" : "/cuenta");
    router.refresh();
  }

  async function quickDemoLogin(demoEmail: string, demoPassword: string, target: string) {
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    const res = await login(demoEmail, demoPassword);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.push(target);
    router.refresh();
  }

  return (
    <section className={styles.page} aria-labelledby="auth-title">
      <nav aria-label="Ruta" className={`${store.crumbs} caption-2`}>
        <Link href="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{mode === "login" ? "Ingresar" : "Crear cuenta"}</span>
      </nav>

      <header className={styles.pageHeader}>
        <h1 id="auth-title" className="heading-2">
          {mode === "login" ? "Ingresar a NODO" : "Crear cuenta"}
        </h1>
        <p className={`${styles.lead} body-3`}>
          {mode === "login"
            ? "Accede a tus pedidos, direcciones guardadas o al panel de administración."
            : "Registra tu cuenta para guardar tus datos y seguir tus compras."}
        </p>
      </header>

      <div className={styles.authGrid}>
        <form className={styles.addressForm} onSubmit={onSubmit} noValidate>
          {error && (
            <div className={styles.alert} role="alert">
              {error}
            </div>
          )}

          {mode === "register" && (
            <label className={styles.formField}>
              <span className="body-4">Nombre completo</span>
              <input
                type="text"
                autoComplete="name"
                enterKeyHint="next"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Camila Soto"
                required
              />
            </label>
          )}

          <label className={styles.formField}>
            <span className="body-4">Correo electrónico</span>
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.cl"
              required
            />
          </label>

          <label className={styles.formField}>
            <span className="body-4">Contraseña</span>
            <input
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              enterKeyHint="done"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "register" ? "Mínimo 8 caracteres" : "••••••••"}
              required
            />
          </label>

          <button type="submit" className={`${store.button} button-md`} disabled={submitting} aria-busy={submitting}>
            {submitting
              ? mode === "login"
                ? "Ingresando…"
                : "Creando cuenta…"
              : mode === "login"
                ? "Ingresar"
                : "Crear cuenta"}
          </button>

          <p className="body-6">
            {mode === "login" ? (
              <>
                ¿No tienes cuenta?{" "}
                <Link href="/registro" className={store.inlineLink}>
                  Crear cuenta
                </Link>
              </>
            ) : (
              <>
                ¿Ya tienes cuenta?{" "}
                <Link href="/ingresar" className={store.inlineLink}>
                  Ingresar
                </Link>
              </>
            )}
          </p>
        </form>

        {process.env.NEXT_PUBLIC_NODO_LOCAL_ACCOUNTS === "1" && (
          <aside className={styles.summaryCard} aria-labelledby="demo-accounts-title">
            <h2 id="demo-accounts-title" className="heading-6">
              Accesos rápidos de demostración
            </h2>
            <p className={`${store.muted} body-6`}>
              Usa cualquiera de los dos perfiles para probar autorización por roles (RBAC) en un clic:
            </p>
            <div className={styles.demoAccountList}>
              <div className={styles.demoAccountRow}>
                <div>
                  <p className="body-4">Administrador</p>
                  <p className={`${store.muted} caption-2`}>admin@nodo.cl · Admin123!</p>
                </div>
                <button
                  type="button"
                  className={store.textAction}
                  disabled={submitting}
                  onClick={() => quickDemoLogin("admin@nodo.cl", "Admin123!", "/admin")}
                >
                  Entrar como Admin
                </button>
              </div>
              <div className={styles.demoAccountRow}>
                <div>
                  <p className="body-4">Cliente</p>
                  <p className={`${store.muted} caption-2`}>cliente@nodo.cl · Cliente123!</p>
                </div>
                <button
                  type="button"
                  className={store.textAction}
                  disabled={submitting}
                  onClick={() => quickDemoLogin("cliente@nodo.cl", "Cliente123!", "/cuenta")}
                >
                  Entrar como Cliente
                </button>
              </div>
            </div>
            <p className={`${store.muted} caption-2`}>
              Las contraseñas se almacenan con hash scrypt y la sesión viaja en cookie HttpOnly firmada con HMAC-SHA256.
            </p>
          </aside>
        )}
      </div>
    </section>
  );
}
