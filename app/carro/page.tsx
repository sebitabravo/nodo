import type { Metadata } from "next";
import CartPageView from "@/components/store/CartPageView";
import store from "@/components/store/store.module.css";

export const metadata: Metadata = {
  title: "Tu carro",
  description: "Revisa los productos de tu carro, ajusta cantidades y pasa a finalizar la compra en NODO.",
};

export default function CartPage() {
  return (
    <main id="contenido" className={store.wrap}>
      <CartPageView />
    </main>
  );
}
