"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./AuthProvider";
import styles from "./store.module.css";

const LINKS = [
  { href: "/productos", label: "Catálogo", mobileLabel: "Tienda" },
  { href: "/compatibilidad", label: "Compatibilidad", mobileLabel: "Mi Mac" },
] as const;

export function HeaderNav() {
  const pathname = usePathname();
  const { user, ready } = useAuth();
  const firstName = user?.name.split(/\s+/)[0] ?? "Cuenta";

  return (
    <>
      <Link className={styles.wordmark} href="/" aria-current={pathname === "/" ? "page" : undefined}>
        NODO
      </Link>
      <nav aria-label="Principal" className={styles.nav}>
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="body-5"
            data-mobile=""
            aria-current={pathname === link.href ? "page" : undefined}
          >
            <span className={styles.navDesktop}>{link.label}</span>
            <span className={styles.navMobile}>{link.mobileLabel}</span>
          </Link>
        ))}
        {user?.role === "ADMIN" && (
          <Link
            href="/admin"
            className="body-5"
            aria-current={pathname.startsWith("/admin") ? "page" : undefined}
          >
            <span className={styles.navDesktop}>Admin</span>
          </Link>
        )}
        <Link
          href={user ? "/cuenta" : "/ingresar"}
          className="body-5"
          data-mobile=""
          aria-current={
            pathname === "/cuenta" || pathname === "/ingresar" || pathname === "/registro" ? "page" : undefined
          }
        >
          <span className={styles.navDesktop}>{ready && user ? firstName : "Ingresar"}</span>
          <span className={styles.navMobile}>{ready && user ? "Cuenta" : "Entrar"}</span>
        </Link>
      </nav>
    </>
  );
}
