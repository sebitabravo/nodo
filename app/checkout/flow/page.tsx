import type { Metadata } from "next";
import Link from "next/link";
import { decodeDemoFlowToken, FLOW_STATUS } from "@/lib/flow";
import { formatCLP } from "@/lib/catalog";
import { Tag } from "@/components/store/ui";
import styles from "@/components/store/demo.module.css";
import store from "@/components/store/store.module.css";

export const metadata: Metadata = {
  title: "Pasarela Flow (Sandbox Demo)",
  description: "Simulador interactivo de la pasarela Flow.cl para aprobar, rechazar o anular el pago de prueba.",
};

export default async function FlowGatewayPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const decoded = token ? decodeDemoFlowToken(token) : null;

  if (!token || !decoded) {
    return (
      <main id="contenido" className={store.wrap}>
        <section className={styles.page}>
          <h1 className="heading-3">Sesión de pago Flow inválida</h1>
          <p className={`${styles.lead} body-3`}>
            El token de transacción expiró o no es válido. Vuelve al checkout para iniciar el pago nuevamente.
          </p>
          <div className={styles.orderActions}>
            <Link href="/checkout" className={`${store.button} button-md`}>
              Volver al checkout
            </Link>
            <Link href="/carro" className={store.inlineLink}>
              Ver mi carro
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main id="contenido" className={store.wrap}>
      <section className={styles.page} aria-labelledby="flow-title">
        <header className={styles.receiptHead}>
          <div className={styles.pageHeader}>
            <p className="caption-2">Flow.cl · Pasarela de pago (Modo Sandbox Demo)</p>
            <h1 id="flow-title" className="heading-2">
              Confirmar pago en Flow
            </h1>
            <p className={`${styles.lead} body-3`}>
              Este simulador replica el callback oficial <code>POST /api/flow/return</code> de Flow Chile. Al configurar{" "}
              <code>FLOW_API_KEY</code> y <code>FLOW_SECRET_KEY</code> en Vercel, redirige directo a Flow.cl.
            </p>
          </div>
          <Tag state="spec">Sandbox Flow</Tag>
        </header>

        <article className={styles.receiptCard}>
          <dl className={styles.receiptMeta}>
            <div>
              <dt className="caption-2">Comercio</dt>
              <dd className="body-4">NODO Chile</dd>
            </div>
            <div>
              <dt className="caption-2">Orden comercio</dt>
              <dd className={`${styles.receiptCode} body-5`}>{decoded.commerceOrder}</dd>
            </div>
            <div>
              <dt className="caption-2">Orden Flow</dt>
              <dd className={`${styles.receiptCode} body-5`}>{decoded.flowOrder}</dd>
            </div>
            <div>
              <dt className="caption-2">Medio seleccionado</dt>
              <dd className="body-5">
                {decoded.method === "transfer" ? "Transferencia bancaria (Flow)" : "Webpay Débito / Crédito (Flow)"}
              </dd>
            </div>
            <div>
              <dt className="caption-2">Pagador</dt>
              <dd className="body-5">{decoded.payer}</dd>
            </div>
            <div>
              <dt className="caption-2">Monto total (CLP)</dt>
              <dd className={`${store.amount} heading-5`}>{formatCLP(decoded.amount)}</dd>
            </div>
          </dl>

          <p className="body-6">
            <strong>Concepto:</strong> {decoded.subject}
          </p>

          <div className={styles.flowActions}>
            <form method="POST" action="/api/flow/return">
              <input type="hidden" name="token" value={token} />
              <input type="hidden" name="outcome" value={String(FLOW_STATUS.PAID)} />
              <button type="submit" className={`${store.button} button-md`}>
                Aprobar pago · {formatCLP(decoded.amount)}
              </button>
            </form>

            <form method="POST" action="/api/flow/return">
              <input type="hidden" name="token" value={token} />
              <input type="hidden" name="outcome" value={String(FLOW_STATUS.REJECTED)} />
              <button type="submit" className={`${store.button} button-md`} data-tone="secondary">
                Simular rechazo bancario
              </button>
            </form>

            <form method="POST" action="/api/flow/return">
              <input type="hidden" name="token" value={token} />
              <input type="hidden" name="outcome" value={String(FLOW_STATUS.ANNULLED)} />
              <button type="submit" className={store.textAction}>
                Anular y volver al carro
              </button>
            </form>
          </div>
        </article>
      </section>
    </main>
  );
}
