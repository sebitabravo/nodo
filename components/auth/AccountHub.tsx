"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/store/AuthProvider";
import { Tag } from "@/components/store/ui";
import styles from "@/components/store/demo.module.css";
import store from "@/components/store/store.module.css";

export default function AccountHub() {
  const router = useRouter();
  const { user, ready, logout } = useAuth();

  if (!ready) {
    return (
      <section className={styles.page}>
        <p className={`${store.muted} body-3`} aria-busy="true">
          Verificando sesión…
        </p>
      </section>
    );
  }

  if (!user) {
    return (
      <section className={styles.page} aria-labelledby="account-title">
        <nav aria-label="Ruta" className={`${store.crumbs} caption-2`}>
          <Link href="/">Inicio</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Mi cuenta</span>
        </nav>

        <header className={styles.pageHeader}>
          <h1 id="account-title" className="heading-2">
            Mi cuenta
          </h1>
          <p className={`${styles.lead} body-3`}>
            Inicia sesión o crea una cuenta para gestionar tus pedidos, direcciones y guardados.
          </p>
        </header>

        <div className={styles.orderActions}>
          <Link href="/ingresar" className={`${store.button} button-md`}>
            Ingresar
          </Link>
          <Link href="/registro" className={store.inlineLink}>
            Crear cuenta nueva
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className={styles.page} aria-labelledby="account-title">
      <nav aria-label="Ruta" className={`${store.crumbs} caption-2`}>
        <Link href="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Mi cuenta</span>
      </nav>

      <header className={styles.receiptHead}>
        <div className={styles.pageHeader}>
          <h1 id="account-title" className="heading-2">
            Hola, {user.name}
          </h1>
          <p className={`${styles.lead} body-3`}>{user.email}</p>
        </div>
        <Tag state={user.role === "ADMIN" ? "tested" : "spec"}>
          {user.role === "ADMIN" ? "Administrador" : "Cliente"}
        </Tag>
      </header>

      <div className={styles.kpiGrid}>
        <Link href="/pedidos" className={styles.accountTile}>
          <strong className="heading-6">Mis pedidos</strong>
          <span className={`${store.muted} body-6`}>Seguimiento en 4 pasos y comprobantes imprimibles.</span>
        </Link>
        <Link href="/direcciones" className={styles.accountTile}>
          <strong className="heading-6">Direcciones</strong>
          <span className={`${store.muted} body-6`}>Guarda y edita destinos para rellenar el checkout en un clic.</span>
        </Link>
        <Link href="/guardados" className={styles.accountTile}>
          <strong className="heading-6">Guardados</strong>
          <span className={`${store.muted} body-6`}>Productos marcados para revisar o agregar al carro.</span>
        </Link>
        {user.role === "ADMIN" && (
          <Link href="/admin" className={styles.accountTile}>
            <strong className="heading-6">Panel de Administración</strong>
            <span className={`${store.muted} body-6`}>Dashboard, CRUD de productos, categorías, pedidos y usuarios.</span>
          </Link>
        )}
      </div>

      <div className={styles.orderActions}>
        <Link href="/productos" className={store.inlineLink}>
          Ir al catálogo
        </Link>
        <button
          type="button"
          className={store.textAction}
          onClick={async () => {
            await logout();
            router.push("/");
            router.refresh();
          }}
        >
          Cerrar sesión
        </button>
      </div>
    </section>
  );
}
