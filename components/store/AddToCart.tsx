"use client";

import { useEffect, useState } from "react";
import styles from "./store.module.css";
import { useCart } from "./CartProvider";
import QtyStepper from "./QtyStepper";
import FavoriteButton from "./FavoriteButton";
import { PRODUCT, formatCLP } from "@/lib/catalog";
import { productInfo, unitsLabel } from "@/lib/cart";

// El único botón principal de compra (punto 6 del Informe). El pago de la maqueta es simulado.
// La versión compacta (barra fija de la ficha) mantiene un solo control sin stepper ni guardado.
export default function AddToCart({
  compact = false,
  productId = PRODUCT.id,
  showQty = false,
  showFavorite = false,
}: {
  compact?: boolean;
  productId?: string;
  showQty?: boolean;
  showFavorite?: boolean;
}) {
  const { count, add, setOpen } = useCart();
  const [qty, setQty] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!justAdded) return;
    const timer = setTimeout(() => setJustAdded(false), 1600);
    return () => clearTimeout(timer);
  }, [justAdded, count]);

  const product = productInfo(productId);
  if (!product) return null;

  const effectiveQty = !compact && showQty ? qty : 1;

  return (
    <div className={styles.buy}>
      <div className={styles.buyRow}>
        {!compact && showQty && (
          <QtyStepper label={product.title} value={qty} onChange={setQty} />
        )}
        <button
          type="button"
          className={`${styles.button} button-md`}
          data-done={justAdded || undefined}
          onClick={() => {
            add(product.id, effectiveQty);
            if (!compact && showQty) setQty(1);
            setJustAdded(true);
            setOpen(true);
          }}
        >
          <span className={styles.labels}>
            <span aria-hidden={justAdded}>Agregar al carro · {formatCLP(product.price * effectiveQty)}</span>
            <span aria-hidden={!justAdded}>Agregado al carro</span>
          </span>
        </button>
        {!compact && showFavorite && <FavoriteButton productId={product.id} productTitle={product.title} />}
      </div>
      {!compact && count > 0 && (
        <p className={`${styles.buyNote} caption-2`} aria-live="polite">
          Tienes {unitsLabel(count)} en el carro.{" "}
          <button type="button" className={styles.textButton} onClick={() => setOpen(true)}>
            Ver el carro
          </button>
        </p>
      )}
    </div>
  );
}
