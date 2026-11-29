"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import MacPicker from "./MacPicker";
import { MAC_PARAM, PRODUCT, formatCLP } from "@/lib/catalog";
import { bundleFor } from "@/lib/bundles";
import { productInfo } from "@/lib/cart";
import styles from "./demo.module.css";
import store from "./store.module.css";
import { useCart } from "./CartProvider";

export default function PreselectedMacPicker({ id }: { id: string }) {
  const mac = useSearchParams().get(MAC_PARAM);
  return <ProductConfiguration key={mac ?? "none"} id={id} initialMac={mac} />;
}

function ProductConfiguration({ id, initialMac }: { id: string; initialMac: string | null }) {
  const { add, setOpen } = useCart();
  const [mac, setMac] = useState(initialMac);
  const [needsCable, setNeedsCable] = useState(false);
  const cable = needsCable ? productInfo("cable-hdmi") : undefined;
  const suggestions = mac ? bundleFor(PRODUCT.id, mac) : [];

  return (
    <>
      <MacPicker id={id} detail="full" initialId={initialMac} onSelectMac={setMac} />
      {mac && (
        <section className={styles.complements} aria-label="Complementos sugeridos">
          <label className="body-5">
            <input type="checkbox" checked={needsCable} onChange={(event) => setNeedsCable(event.target.checked)} /> Necesito un cable HDMI
          </label>
          <ul className="body-5">
            {suggestions.map((item) => (
              <li key={item.id}><Link href={`/productos/${item.id}`}>{item.name}</Link> · {formatCLP(item.price)}</li>
            ))}
            {cable && <li><Link href={cable.path}>{cable.title}</Link> · {formatCLP(cable.price)}</li>}
          </ul>
          {cable && <button type="button" className={store.textAction} onClick={() => {
            add(PRODUCT.id);
            add(cable.id);
            setOpen(true);
          }}>Agregar hub y cable · {formatCLP(PRODUCT.price + cable.price)}</button>}
        </section>
      )}
    </>
  );
}
