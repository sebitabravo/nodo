"use client";

import { PLAN } from "@/lib/economics";
import { Drawer } from "@base-ui/react/drawer";
import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./cart.module.css";
import store from "./store.module.css";
import { useCart } from "./CartProvider";
import QtyStepper from "./QtyStepper";
import CartTotals from "./CartTotals";
import { CrossIcon } from "./ui";
import { PRODUCT, formatCLP, productThumb } from "@/lib/catalog";
import { productInfo, unitsLabel } from "@/lib/cart";

// En pantallas chicas el carro sube desde abajo; en escritorio entra por la derecha.
function useIsNarrow(): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 640px)");
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return narrow;
}

export default function CartDrawerSheet() {
  const { lines, count, subtotal, setQty, remove, open, setOpen } = useCart();
  const narrow = useIsNarrow();

  return (
    <Drawer.Root open={open} onOpenChange={setOpen} swipeDirection={narrow ? "down" : "right"}>
      <Drawer.Portal>
        <Drawer.Backdrop className={styles.backdrop} />
        <Drawer.Viewport className={styles.viewport} data-side={narrow ? "bottom" : "right"}>
          <Drawer.Popup className={styles.popup}>
            {narrow && <div className={styles.grabber} aria-hidden="true" />}
            <Drawer.Content className={styles.content}>
              <div className={styles.head}>
                <Drawer.Title className="heading-6">Tu carro</Drawer.Title>
                <Drawer.Close className={store.iconButton} aria-label="Cerrar el carro">
                  <CrossIcon />
                </Drawer.Close>
              </div>

              {lines.length === 0 ? (
                <div className={styles.empty}>
                  <Drawer.Description className="body-3">
                    Tu carro está vacío. Antes de agregar el hub, revisa si funciona con tu Mac.
                  </Drawer.Description>
                  <Link className={store.inlineLink} href="/compatibilidad" onClick={() => setOpen(false)}>
                    ¿Funciona con mi Mac?
                  </Link>
                  <Link className={store.inlineLink} href={PRODUCT.path} onClick={() => setOpen(false)}>
                    Ver el hub
                  </Link>
                </div>
              ) : (
                <>
                  <Drawer.Description className={`${styles.summary} caption-2`}>
                    {unitsLabel(count)} · IVA incluido · despacho aparte
                  </Drawer.Description>
                  <ul className={styles.lines}>
                    {lines.map((line) => {
                      const info = productInfo(line.productId);
                      if (!info) return null;
                      const thumbSrc = info.imageUrl ?? productThumb(line.productId).src;
                      return (
                        <li key={line.productId} className={styles.line}>
                          <img
                            className={`${styles.thumb} ${store.photo}`}
                            src={thumbSrc}
                            alt=""
                            width={64}
                            height={64}
                            referrerPolicy="no-referrer"
                          />
                          <div className={styles.lineBody}>
                            <p className="body-4">{info.title}</p>
                            <p className={`${styles.unit} caption-2`}>{formatCLP(info.price)} c/u</p>
                            <div className={styles.lineActions}>
                              <QtyStepper
                                label={info.title}
                                value={line.qty}
                                onChange={(qty) => setQty(line.productId, qty)}
                              />
                              <button
                                type="button"
                                className={store.textAction}
                                onClick={() => remove(line.productId)}
                              >
                                Quitar
                              </button>
                            </div>
                          </div>
                          <p className={`${styles.lineTotal} body-4`}>{formatCLP(info.price * line.qty)}</p>
                        </li>
                      );
                    })}
                  </ul>

                  <CartTotals subtotal={subtotal} shipping={PLAN.shippingReference} />

                  <Link
                    className={`${store.button} ${styles.checkout} button-md`}
                    href="/checkout"
                    onClick={() => setOpen(false)}
                  >
                    Finalizar compra
                  </Link>
                  <Link className={store.inlineLink} href="/carro" onClick={() => setOpen(false)}>
                    Ver carro completo
                  </Link>
                </>
              )}
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
