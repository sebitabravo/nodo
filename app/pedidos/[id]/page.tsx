import type { Metadata } from "next";
import OrderDetailView from "@/components/store/OrderDetailView";
import store from "@/components/store/store.module.css";

export const metadata: Metadata = {
  title: "Detalle de pedido",
  description: "Comprobante y estado de seguimiento de tu pedido en NODO.",
};

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <main id="contenido" className={store.wrap}>
      <OrderDetailView orderId={decodeURIComponent(id)} />
    </main>
  );
}
