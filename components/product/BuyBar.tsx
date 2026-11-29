"use client";

import { useEffect, useState } from "react";
import styles from "./product.module.css";
import store from "../store/store.module.css";
import AddToCart from "../store/AddToCart";
import { useCart } from "../store/CartProvider";

// El botón cuenta como visible recién cuando queda sobre la zona de la barra, no cuando asoma 1px.
const BAR_ZONE = "0px 0px -96px 0px";

// En una columna el botón de la ficha queda bajo la galería y el selector. Esta barra lo deja al alcance
// del pulgar solo mientras ese botón no está en pantalla, así nunca se ven dos botones principales.
export default function BuyBar({ targetId }: { targetId: string }) {
  const { count, setOpen } = useCart();
  const [shown, setShown] = useState(true);

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target) return;
    const io = new IntersectionObserver(([entry]) => setShown(!entry.isIntersecting), { rootMargin: BAR_ZONE });
    io.observe(target);
    return () => io.disconnect();
  }, [targetId]);

  return (
    <aside
      data-buybar=""
      className={styles.buyBar}
      aria-label="Comprar el hub"
      data-shown={shown || undefined}
      inert={!shown}
    >
      {/* Una sola pieza a la izquierda: la barra no pasa del alto del botón. */}
      <div className={styles.buyBarInfo}>
        {count === 0 ? (
          <p className={`${store.muted} caption-2`}>IVA incluido. Despacho aparte.</p>
        ) : (
          <button type="button" className={store.textAction} onClick={() => setOpen(true)}>
            Ver el carro ({count})
          </button>
        )}
      </div>
      <AddToCart compact />
    </aside>
  );
}
