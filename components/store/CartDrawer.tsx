"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import styles from "./cart.module.css";
import { useCart } from "./CartProvider";

// Carga diferida del Drawer (@base-ui/react) para mantener liviano el bundle inicial en todas las rutas.
const loadSheet = () => import("./CartDrawerSheet");
const CartDrawerSheet = dynamic(loadSheet, { ssr: false });

// Animación WAAPI interrumpible para el contador del carro sin desmontar el nodo.
function CartCount({ count, ready }: { count: number; ready: boolean }) {
  const spanRef = useRef<HTMLSpanElement>(null);
  const prevRef = useRef({ count, ready });
  const animRef = useRef<Animation | null>(null);

  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = { count, ready };
    if (!prev.ready || !ready || count <= prev.count) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = spanRef.current;
    if (!el || typeof el.animate !== "function") return;
    animRef.current?.cancel();
    animRef.current = el.animate(
      [
        { opacity: 0, transform: "translateY(-30%)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { duration: 180, easing: "cubic-bezier(0.23, 1, 0.32, 1)", composite: "replace" },
    );
  }, [count, ready]);

  return (
    <span ref={spanRef} className={styles.countNum}>
      {count}
    </span>
  );
}

export default function CartDrawer() {
  const { count, open, setOpen, ready } = useCart();
  const [mountedSheet, setMountedSheet] = useState(false);

  useEffect(() => {
    if (open) setMountedSheet(true);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className={`${styles.trigger} body-5`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onPointerEnter={() => {
          void loadSheet();
        }}
        onFocus={() => {
          void loadSheet();
        }}
        onClick={() => {
          setMountedSheet(true);
          setOpen(true);
        }}
      >
        Carro <span className={styles.count}>(<CartCount count={count} ready={ready} />)</span>
      </button>
      {mountedSheet && <CartDrawerSheet />}
    </>
  );
}
