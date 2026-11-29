"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import styles from "./checkout.module.css";
import store from "../store/store.module.css";
import { useAuth } from "../store/AuthProvider";
import { useCart } from "../store/CartProvider";
import CartTotals from "../store/CartTotals";
import { PRODUCT, formatCLP } from "@/lib/catalog";
import { productInfo, unitsLabel } from "@/lib/cart";
import {
  EMPTY_FORM,
  FIELD_LABELS,
  LIMITS,
  REGIONS,
  simulatePayment,
  validateCheckout,
  type CheckoutErrors,
  type CheckoutField,
  type CheckoutForm,
} from "@/lib/checkout";
import { DEMO_FORM, loadScenario } from "@/lib/fixtures";
import { buildOrderConfirmationEmail, type EmailTemplate } from "@/lib/emails";
import {
  PAYMENT_METHODS,
  demoInventory,
  demoOrderDate,
  orderSnapshot,
  parseOrders,
  parseStockOverrides,
  paymentMethodLabel,
  saveOrders,
  stockOverrideSnapshot,
  type DemoOrder,
  type PaymentMethodId,
} from "@/lib/demo-orders";
import { ADDRESS_CHANGE, addressSnapshot, parseAddresses, type SavedAddress } from "@/lib/addresses";
import { formatRut } from "@/lib/rut";
import { shippingQuoteForRegion } from "@/lib/shipping";

type Status =
  | { kind: "idle" }
  | { kind: "done"; orderId: string; emailPreview: EmailTemplate }
  | { kind: "stock"; available: number; productId: string }
  | { kind: "storage" };

const FIELD_ORDER: readonly CheckoutField[] = ["name", "email", "phone", "rut", "region", "comuna", "street", "unit"];

function subscribeAddresses(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(ADDRESS_CHANGE, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(ADDRESS_CHANGE, callback);
  };
}

function Field({
  id,
  hint,
  error,
  optional = false,
  children,
}: {
  id: CheckoutField;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={styles.field} data-invalid={error ? "" : undefined}>
      <label htmlFor={id} className="body-4">
        {FIELD_LABELS[id]} {optional && <span className={styles.optional}>(opcional)</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className={`${styles.hint} caption-2`}>
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className={`${styles.error} caption-2`}>
          {error}
        </p>
      )}
    </div>
  );
}

export default function CheckoutFlow() {
  const { user } = useAuth();
  const { lines, subtotal, count, ready, setOpen, setQty, remove, clear } = useCart();
  const savedAddresses = parseAddresses(useSyncExternalStore(subscribeAddresses, addressSnapshot, () => "[]"));
  const [form, setForm] = useState<CheckoutForm>(EMPTY_FORM);
  const [entryMode, setEntryMode] = useState<"choose" | "demo" | "manual">("choose");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>("card");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [submitting, setSubmitting] = useState(false);
  const [available, setAvailable] = useState<number | null>(null);
  const [neonAddresses, setNeonAddresses] = useState<SavedAddress[] | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      name: prev.name || user.name,
      email: prev.email || user.email,
    }));
  }, [user]);

  useEffect(() => {
    const scenario = loadScenario(window.location.search);
    if (scenario) {
      setForm(scenario.form);
      setEntryMode("manual");
      setAvailable(scenario.stock);
    }
    fetch("/api/addresses")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.mode === "neon" && Array.isArray(data.addresses)) {
          setNeonAddresses(data.addresses);
        }
      })
      .catch(() => {});
  }, []);

  const addresses = neonAddresses ?? savedAddresses;
  const shippingQuote = shippingQuoteForRegion(form.region);

  function applySavedAddress(address: SavedAddress) {
    setForm((prev) => ({
      ...prev,
      region: address.region,
      comuna: address.comuna,
      street: address.street,
      unit: address.unit,
    }));
    setEntryMode("manual");
    setErrors((errs) => ({ ...errs, region: undefined, comuna: undefined, street: undefined, unit: undefined }));
  }

  const describedBy = (id: CheckoutField) => (errors[id] ? `${id}-error` : `${id}-hint`);
  const bind = (id: CheckoutField) => ({
    id,
    name: id,
    value: form[id],
    maxLength: LIMITS[id],
    "aria-invalid": errors[id] ? true : undefined,
    "aria-describedby": describedBy(id),
    onChange: (e: { target: { value: string } }) => {
      setForm((f) => ({ ...f, [id]: e.target.value }));
      if (errors[id]) setErrors((errs) => ({ ...errs, [id]: undefined }));
    },
  });

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    const normalized = { ...form, rut: formatRut(form.rut) };
    setForm(normalized);
    const found = validateCheckout(normalized);
    setErrors(found);
    const first = FIELD_ORDER.find((field) => found[field]);
    if (first) {
      setEntryMode("manual");
      summaryRef.current?.focus();
      return;
    }
    const now = Date.now();
    const result = simulatePayment(lines, available, now);
    if (!result.ok) {
      if (result.reason === "stock") setStatus({ kind: "stock", available: result.available ?? 0, productId: PRODUCT.id });
      return;
    }

    const destination = [normalized.comuna.trim(), normalized.region.trim()].filter(Boolean).join(", ");
    const resolvedShipping = shippingQuoteForRegion(normalized.region);
    setSubmitting(true);

    // Inicia orden de pago con Flow.cl (/api/flow/create -> Flow Sandbox/Prod o pasarela demo firmada).
    try {
      const flowRes = await fetch("/api/flow/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines,
          email: normalized.email,
          paymentMethod,
          region: normalized.region,
          destination,
          notes: notes.trim() || undefined,
        }),
      });
      const flowData = await flowRes.json().catch(() => null);

      if (flowRes.status === 409 && flowData) {
        setStatus({
          kind: "stock",
          available: typeof flowData.available === "number" ? flowData.available : 0,
          productId: typeof flowData.productId === "string" ? flowData.productId : PRODUCT.id,
        });
        setSubmitting(false);
        return;
      }

      if (flowRes.ok && flowData?.redirectUrl && flowData?.order) {
        const createdOrder: DemoOrder = flowData.order;
        const emailPreview = buildOrderConfirmationEmail({
          orderId: createdOrder.id,
          dateLabel: demoOrderDate.format(createdOrder.createdAt),
          items: createdOrder.items,
          subtotal: createdOrder.subtotal,
          shipping: createdOrder.shipping,
          customer: normalized,
        });
        try {
          const existingLocal = parseOrders(orderSnapshot()).filter((o) => o.id !== createdOrder.id);
          saveOrders([createdOrder, ...existingLocal]);
          window.sessionStorage.setItem(`nodo-email-${createdOrder.id}`, JSON.stringify(emailPreview));
        } catch {
          // Si localStorage está bloqueado, Flow igualmente sigue con la orden del servidor.
        }
        window.location.assign(flowData.redirectUrl);
        return;
      }
    } catch {
      // Sin conectividad API: sigue con el respaldo local del navegador.
    }

    const orders = parseOrders(orderSnapshot());
    const overrides = parseStockOverrides(stockOverrideSnapshot());
    const inventory = demoInventory(orders, overrides);
    const unavailableLine = lines.find((line) => line.qty > (inventory[line.productId] ?? 0));
    if (unavailableLine) {
      setStatus({ kind: "stock", available: inventory[unavailableLine.productId] ?? 0, productId: unavailableLine.productId });
      setSubmitting(false);
      return;
    }

    const items = lines.flatMap(({ productId, qty }) => {
      const info = productInfo(productId);
      return info ? [{ title: info.title, qty, price: info.price }] : [];
    });
    const order: DemoOrder = {
      id: `${result.orderId}-${crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase()}`,
      createdAt: now,
      items,
      subtotal,
      shipping: resolvedShipping.cost,
      state: "Confirmado",
      paymentMethod,
      destination,
      notes: notes.trim() || undefined,
    };
    try {
      saveOrders([order, ...orders]);
    } catch {
      setStatus({ kind: "storage" });
      setSubmitting(false);
      return;
    }
    const emailPreview = buildOrderConfirmationEmail({
      orderId: order.id,
      dateLabel: demoOrderDate.format(now),
      items,
      subtotal,
      shipping: order.shipping,
      customer: normalized,
    });
    clear();
    setStatus({ kind: "done", orderId: order.id, emailPreview });
    setSubmitting(false);
    window.scrollTo({ top: 0 });
  }

  if (!ready) {
    return (
      <main id="contenido" className={store.wrap}>
        <p className={`${styles.loading} body-3`} aria-busy="true">
          Cargando tu carro…
        </p>
      </main>
    );
  }

  if (status.kind === "done") {
    return (
      <main id="contenido" className={`${store.wrap} ${styles.done}`}>
        <ol className={`${styles.stepper} caption-2`} aria-label="Pasos de compra">
          <li data-state="done">1. Entrega</li>
          <li data-state="done">2. Pago</li>
          <li data-state="current">3. Confirmación</li>
        </ol>
        <h1 className={`${styles.orderTitle} ${store.reveal} heading-3`}>Pedido registrado</h1>
        <p className={`${styles.notice} ${store.rise} body-3`}>
          Tu número de pedido es <span className={styles.orderCode}>{status.orderId}</span> ({paymentMethodLabel(paymentMethod)}). No se realizó ningún cobro ni se generó un despacho.
        </p>
        <Link
          className={`${store.button} ${store.rise} ${styles.doneCta} button-md`}
          href={`/pedidos/${encodeURIComponent(status.orderId)}`}
        >
          Ver comprobante del pedido
        </Link>
        <Link className={`${store.inlineLink} ${store.rise}`} href="/pedidos">
          Ver todos mis pedidos
        </Link>
        <details className={`${styles.emailPreview} ${store.rise}`}>
          <summary className="body-4">Vista previa del correo de confirmación</summary>
          <p className={`${styles.emailSubject} caption-2`}>
            <strong>Asunto:</strong> {status.emailPreview.subject}
          </p>
          <pre className={styles.emailBody}>{status.emailPreview.body}</pre>
        </details>
        <Link className={`${store.inlineLink} ${store.rise} ${styles.doneLink}`} href="/">
          Volver al inicio
        </Link>
      </main>
    );
  }

  if (lines.length === 0) {
    return (
      <main id="contenido" className={`${store.wrap} ${styles.done}`}>
        <h1 className="heading-3">Tu carro está vacío</h1>
        <p className="body-3">No hay nada que pagar todavía. Revisa si el hub funciona con tu Mac y agrégalo desde su ficha.</p>
        <Link className={store.inlineLink} href="/compatibilidad">
          ¿Funciona con mi Mac?
        </Link>
        <Link className={store.inlineLink} href={PRODUCT.path}>
          Ver el hub
        </Link>
        <Link className={store.inlineLink} href="/pedidos">
          Ver mis pedidos
        </Link>
      </main>
    );
  }

  const errorList = FIELD_ORDER.filter((field) => errors[field]);
  const stepTwoActive = entryMode !== "choose";

  return (
    <main id="contenido" className={store.wrap}>
      <nav aria-label="Ruta" className={`${store.crumbs} caption-2`}>
        <Link href="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <Link href="/carro">Carro</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Finalizar compra</span>
      </nav>

      <h1 className={`${styles.title} heading-3`}>Finalizar compra</h1>
      <p className="body-5">Ingresa datos de entrega o usa los datos de prueba para recorrer la compra.</p>

      <ol className={`${styles.stepper} caption-2`} aria-label="Pasos de compra">
        <li data-state={stepTwoActive ? "done" : "current"}>1. Entrega</li>
        <li data-state={stepTwoActive ? "current" : "upcoming"}>2. Pago (Flow)</li>
        <li data-state="upcoming">3. Confirmación</li>
      </ol>

      <div className={styles.layout}>
        <form className={styles.form} onSubmit={onSubmit} noValidate>
          <div className={styles.entryActions}>
            {entryMode === "choose" ? (
              <>
                <button
                  type="button"
                  className={store.textAction}
                  onClick={() => {
                    setForm(DEMO_FORM);
                    setErrors({});
                    setEntryMode("demo");
                  }}
                >
                  Usar datos de prueba
                </button>
                <button type="button" className={`${store.button} button-md`} onClick={() => setEntryMode("manual")}>
                  Ingresar datos de entrega
                </button>
              </>
            ) : entryMode === "demo" ? (
              <>
                <p className="body-4">
                  Despacho de ejemplo a {form.comuna}, {form.region}.
                </p>
                <button type="button" className={store.textAction} onClick={() => setEntryMode("manual")}>
                  Revisar o editar datos
                </button>
              </>
            ) : (
              <button
                type="button"
                className={store.textAction}
                onClick={() => {
                  setForm(DEMO_FORM);
                  setErrors({});
                  setEntryMode("demo");
                }}
              >
                Usar datos de prueba
              </button>
            )}
          </div>

          {addresses.length > 0 && (
            <div className={styles.savedAddresses}>
              <p className="body-4">Usar una dirección guardada</p>
              <div className={styles.savedAddressChips}>
                {addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    className={styles.addressChip}
                    onClick={() => applySavedAddress(addr)}
                  >
                    <strong>{addr.label}</strong> · {addr.comuna}
                  </button>
                ))}
                <Link href="/direcciones" className={store.inlineLink}>
                  Administrar direcciones
                </Link>
              </div>
            </div>
          )}

          <div ref={summaryRef} tabIndex={-1} aria-live="assertive" className={styles.alerts}>
            {status.kind === "storage" && (
              <div className={styles.alert} role="alert">
                <p className="body-4">No pudimos guardar el pedido en este navegador.</p>
                <p className="body-6">Activa el almacenamiento local y vuelve a intentar.</p>
              </div>
            )}
            {errorList.length > 0 && (
              <div className={styles.alert} role="alert">
                <p className="body-4">
                  Revisa {errorList.length === 1 ? "1 dato" : `${errorList.length} datos`} antes de pagar:
                </p>
                <ul className="body-6">
                  {errorList.map((field) => (
                    <li key={field}>
                      <a href={`#${field}`}>{FIELD_LABELS[field]}</a>: {errors[field]}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {status.kind === "stock" && (
              <div className={styles.alert} role="alert">
                <p className="body-4">Stock insuficiente para {productInfo(status.productId)?.title}.</p>
                <p className="body-6">Disponibles: {unitsLabel(status.available)}.</p>
                <button
                  type="button"
                  className={store.textAction}
                  onClick={() => {
                    if (status.available) setQty(status.productId, status.available);
                    else remove(status.productId);
                    setStatus({ kind: "idle" });
                  }}
                >
                  {status.available ? `Dejar ${unitsLabel(status.available)} en el carro` : "Quitar producto agotado"}
                </button>
              </div>
            )}
          </div>

          {entryMode === "manual" && (
            <>
              <fieldset className={styles.group}>
                <legend className="heading-6">Contacto</legend>
                <Field id="name" error={errors.name}>
                  <input className={styles.input} autoComplete="name" enterKeyHint="next" {...bind("name")} />
                </Field>
                <Field id="email" hint="Usa un correo ficticio para esta compra de prueba." error={errors.email}>
                  <input
                    className={styles.input}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    enterKeyHint="next"
                    {...bind("email")}
                  />
                </Field>
                <Field id="phone" hint="Para que el courier te ubique." error={errors.phone} optional>
                  <input
                    className={styles.input}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    enterKeyHint="next"
                    {...bind("phone")}
                  />
                </Field>
              </fieldset>

              <fieldset className={styles.group}>
                <legend className="heading-6">Boleta</legend>
                <Field id="rut" hint="Usa un RUT ficticio para esta compra de prueba." error={errors.rut}>
                  <input
                    className={styles.input}
                    inputMode="text"
                    autoComplete="off"
                    autoCapitalize="characters"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="next"
                    {...bind("rut")}
                    onBlur={() => setForm((f) => ({ ...f, rut: formatRut(f.rut) }))}
                  />
                </Field>
              </fieldset>

              <fieldset className={styles.group}>
                <legend className="heading-6">Despacho</legend>
                <Field id="region" error={errors.region}>
                  <select className={styles.input} autoComplete="address-level1" {...bind("region")}>
                    <option value="">Elige tu región</option>
                    {REGIONS.map((region) => (
                      <option key={region} value={region}>
                        {region}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field
                  id="comuna"
                  hint={`${shippingQuote.zoneLabel}: ${formatCLP(shippingQuote.cost)} (${shippingQuote.etaLabel}).`}
                  error={errors.comuna}
                >
                  <input className={styles.input} autoComplete="address-level2" enterKeyHint="next" {...bind("comuna")} />
                </Field>
                <Field id="street" error={errors.street}>
                  <input className={styles.input} autoComplete="address-line1" enterKeyHint="next" {...bind("street")} />
                </Field>
                <Field id="unit" error={errors.unit} optional>
                  <input className={styles.input} autoComplete="address-line2" enterKeyHint="done" {...bind("unit")} />
                </Field>
                <div className={styles.field}>
                  <label htmlFor="notes" className="body-4">
                    Instrucciones de entrega <span className={styles.optional}>(opcional)</span>
                  </label>
                  <input
                    id="notes"
                    name="notes"
                    className={styles.input}
                    maxLength={140}
                    enterKeyHint="done"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ej. Dejar en conserjería o llamar antes de entregar"
                  />
                </div>
              </fieldset>
            </>
          )}

          {entryMode !== "choose" && (
            <fieldset className={styles.group}>
              <legend className="heading-6">Medio de pago</legend>
              <div className={styles.radioList}>
                {PAYMENT_METHODS.map((method) => (
                  <label key={method.id} className={styles.radioOption}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={method.id}
                      checked={paymentMethod === method.id}
                      onChange={() => setPaymentMethod(method.id)}
                    />
                    <span className="body-5">{method.label}</span>
                  </label>
                ))}
              </div>
              <p className={`${styles.hint} caption-2`}>
                Precio único con IVA en todos los medios de pago. NODO nunca ve ni guarda los datos de tu tarjeta.
              </p>
            </fieldset>
          )}

          <p className="body-5">
            Puedes consultar{" "}
            <Link href="/envios" className={store.inlineLink}>
              envíos
            </Link>
            ,{" "}
            <Link href="/cambios-y-garantia" className={store.inlineLink}>
              cambios y garantía
            </Link>{" "}
            y{" "}
            <Link href="/terminos-y-privacidad" className={store.inlineLink}>
              términos y privacidad
            </Link>
            .
          </p>

          {entryMode !== "choose" && (
            <div className={styles.submitWrap}>
              <p className="caption-2">Serás redirigido a la pasarela Flow (modo sandbox demo, sin cobro real).</p>
              <button type="submit" className={`${store.button} ${styles.pay} button-md`} disabled={submitting} aria-busy={submitting}>
                {submitting ? "Conectando con Flow…" : `Pagar con Flow · ${formatCLP(subtotal + shippingQuote.cost)}`}
              </button>
              <Link href="/checkout/cancelado" className={store.inlineLink}>
                Cancelar y volver al carro
              </Link>
            </div>
          )}
        </form>

        <aside className={styles.summary} aria-labelledby="summary-title">
          <h2 id="summary-title" className="heading-6">
            Tu pedido
          </h2>
          <ul className={styles.lines}>
            {lines.map((line) => {
              const info = productInfo(line.productId);
              if (!info) return null;
              return (
                <li key={line.productId}>
                  <span className="body-5">
                    {info.title} <span className={store.muted}>× {line.qty}</span>
                  </span>
                  <span className={`${store.amount} body-5`}>{formatCLP(info.price * line.qty)}</span>
                </li>
              );
            })}
          </ul>
          <CartTotals subtotal={subtotal} count={count} shipping={shippingQuote.cost} />
          <p className={`${store.muted} caption-2`}>
            IVA incluido. {shippingQuote.zoneLabel} · {shippingQuote.etaLabel} (tarifa referencial).
          </p>
          <div className={styles.summaryActions}>
            <button type="button" className={store.textAction} onClick={() => setOpen(true)}>
              Editar el carro
            </button>
            <Link href="/direcciones" className={store.inlineLink}>
              Mis direcciones
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
