"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useAuth } from "@/components/store/AuthProvider";
import { Tag } from "@/components/store/ui";
import styles from "@/components/store/demo.module.css";
import store from "@/components/store/store.module.css";

const ADMIN_TABS = [
  { href: "/admin", label: "Resumen" },
  { href: "/admin/productos", label: "Productos" },
  { href: "/admin/categorias", label: "Categorías" },
  { href: "/admin/pedidos", label: "Pedidos y Flow" },
  { href: "/admin/economia", label: "Economía y KPIs" },
  { href: "/admin/usuarios", label: "Usuarios" },
] as const;

export default function AdminShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, ready, login, logout } = useAuth();
  const [demoLoading, setDemoLoading] = useState(false);

  if (!ready) {
    return (
      <section className={styles.page}>
        <p className={`${store.muted} body-3`} aria-busy="true">
          Verificando permisos de administrador…
        </p>
      </section>
    );
  }

  if (!user || user.role !== "ADMIN") {
    return (
      <section className={styles.page} aria-labelledby="admin-guard-title">
        <nav aria-label="Ruta" className={`${store.crumbs} caption-2`}>
          <Link href="/">Inicio</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Administración</span>
        </nav>

        <header className={styles.pageHeader}>
          <h1 id="admin-guard-title" className="heading-2">
            Acceso restringido a administradores
          </h1>
          <p className={`${styles.lead} body-3`}>
            {user
              ? `Tu cuenta (${user.email}) tiene rol Cliente. Inicia sesión con una cuenta de administrador para gestionar catálogo, pedidos y usuarios.`
              : "Inicia sesión como administrador para acceder al panel de administración de NODO."}
          </p>
        </header>

        <div className={styles.orderActions}>
          {process.env.NEXT_PUBLIC_NODO_LOCAL_ACCOUNTS === "1" && (
            <button
              type="button"
              className={`${store.button} button-md`}
              disabled={demoLoading}
              onClick={async () => {
                setDemoLoading(true);
                await login("admin@nodo.cl", "Admin123!");
                setDemoLoading(false);
                router.refresh();
              }}
            >
              {demoLoading ? "Ingresando…" : "Entrar como Administrador demo"}
            </button>
          )}
          <Link href="/ingresar" className={store.inlineLink}>
            Ir a iniciar sesión
          </Link>
          <Link href="/" className={store.inlineLink}>
            Volver a la tienda
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className={styles.page} aria-labelledby="admin-page-title">
      <nav aria-label="Ruta" className={`${store.crumbs} caption-2`}>
        <Link href="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <Link href="/admin">Admin</Link>
        {pathname !== "/admin" && (
          <>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{title}</span>
          </>
        )}
      </nav>

      <header className={styles.receiptHead}>
        <div className={styles.pageHeader}>
          <h1 id="admin-page-title" className="heading-2">
            {title}
          </h1>
          <p className={`${styles.lead} body-3`}>{description}</p>
        </div>
        <div className={styles.orderActions}>
          <Tag state="tested">Admin · {user.email}</Tag>
          <button
            type="button"
            className={store.textAction}
            onClick={async () => {
              await logout();
              router.push("/");
              router.refresh();
            }}
          >
            Salir
          </button>
        </div>
      </header>

      <nav aria-label="Secciones de administración" className={styles.adminTabs}>
        {ADMIN_TABS.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={styles.categoryChip}
              data-active={active ? "" : undefined}
              aria-current={active ? "page" : undefined}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {children}
    </section>
  );
}
