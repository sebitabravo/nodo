"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "./AuthProvider";
import styles from "./store.module.css";

const LINKS = [
  { href: "/productos", label: "Catálogo", mobileLabel: "Tienda" },
  { href: "/compatibilidad", label: "Compatibilidad", mobileLabel: "Mi Mac" },
] as const;

export function HeaderBar({ cartSlot }: { cartSlot: ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [overDark, setOverDark] = useState(isHome);
  const { user, ready } = useAuth();
  const firstName = user?.name.split(/\s+/)[0] ?? "Cuenta";

  useEffect(() => {
    if (!isHome) {
      setOverDark(false);
      return;
    }

    const hero = document.getElementById("recorrido");
    if (!hero || typeof IntersectionObserver === "undefined") {
      setOverDark(false);
      return;
    }

    // Observa el Scroll-World sin listeners por frame: al salir de pantalla el header pasa a superficie clara.
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setOverDark(entry.isIntersecting && entry.boundingClientRect.bottom > 72);
      },
      { threshold: 0, rootMargin: "-64px 0px 0px 0px" },
    );

    observer.observe(hero);
    return () => observer.disconnect();
  }, [isHome]);

  const variant = isHome ? "overlay" : "solid";
  const surface = isHome && overDark ? "dark" : "light";

  return (
    <header className={styles.header} data-variant={variant} data-surface={surface}>
      <div className={`${styles.wrap} ${styles.headerInner}`}>
        <nav aria-label="Principal" className={styles.navLeft}>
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
        </nav>

        <Link className={styles.wordmark} href="/" aria-current={isHome ? "page" : undefined}>
          NODO
        </Link>

        <div className={styles.headerRight}>
          <Link
            href={user ? "/cuenta" : "/ingresar"}
            className={`${styles.accountLink} body-5`}
            data-mobile=""
            aria-current={
              pathname === "/cuenta" || pathname === "/ingresar" || pathname === "/registro" ? "page" : undefined
            }
          >
            <span className={styles.navDesktop}>{ready && user ? firstName : "Ingresar"}</span>
            <span className={styles.navMobile}>{ready && user ? "Cuenta" : "Entrar"}</span>
          </Link>
          {cartSlot}
        </div>
      </div>
    </header>
  );
}

export function HeaderNav() {
  return null;
}
