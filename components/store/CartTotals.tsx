import store from "./store.module.css";
import { PendingTag } from "./ui";
import { formatCLP } from "@/lib/catalog";
import { unitsLabel } from "@/lib/cart";

// Totales del carro: el despacho nunca aparece como $0 mientras la tarifa del courier esté pendiente.
export default function CartTotals({ subtotal, count, shipping }: { subtotal: number; count?: number; shipping?: number }) {
  return (
    <dl className={`${store.totals} body-6`}>
      <div>
        <dt>Productos{count !== undefined && ` (${unitsLabel(count)})`}</dt>
        <dd className={store.amount}>{formatCLP(subtotal)}</dd>
      </div>
      <div>
        <dt>Despacho</dt>
        <dd>
          {shipping === undefined ? <PendingTag>Se calcula al finalizar la compra</PendingTag> : formatCLP(shipping)}
        </dd>
      </div>
      {shipping !== undefined && (
        <div className={store.grand}>
          <dt className="body-4">Total</dt>
          <dd className={`${store.amount} body-1`}>{formatCLP(subtotal + shipping)}</dd>
        </div>
      )}
    </dl>
  );
}
