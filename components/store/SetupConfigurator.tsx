"use client";

import Link from "next/link";
import { useState } from "react";
import { COMPAT_ROWS } from "@/lib/compat-data";
import { evaluateSetup, type DesiredMonitors } from "@/lib/configurator";
import { formatCLP } from "@/lib/catalog";
import { useCart } from "./CartProvider";
import { Tag } from "./ui";
import styles from "./demo.module.css";
import store from "./store.module.css";

export default function SetupConfigurator() {
  const { add, setOpen } = useCart();
  const [macId, setMacId] = useState("air-m1");
  const [monitors, setMonitors] = useState<DesiredMonitors>(1);
  const [needsEthernet, setNeedsEthernet] = useState(true);
  const [needsUsb, setNeedsUsb] = useState(true);
  const [wantsStand, setWantsStand] = useState(false);
  const [hasHdmiCable, setHasHdmiCable] = useState(false);
  const [excludedOptional, setExcludedOptional] = useState<string[]>([]);

  const result = evaluateSetup({
    macId,
    monitors,
    needsEthernet,
    needsUsb,
    wantsStand,
    hasHdmiCable,
  });

  const selectedItems = result.items.filter((item) => !item.optional || !excludedOptional.includes(item.id));
  const selectedTotal = selectedItems.reduce((sum, item) => sum + item.price, 0);

  function toggleOptional(id: string) {
    setExcludedOptional((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  function addConfigurationToCart() {
    if (selectedItems.length === 0) return;
    for (const item of selectedItems) {
      add(item.id, 1);
    }
    setOpen(true);
  }

  const tagState =
    result.status === "blocked"
      ? "limit"
      : result.status === "limit"
        ? "pending"
        : result.status === "recommended"
          ? "spec"
          : "pending";

  const tagLabel =
    result.status === "blocked"
      ? "Descartado por regla dura"
      : result.status === "limit"
        ? "Compatible con límites"
        : result.status === "recommended"
          ? `Puntaje ${result.score}/100`
          : "Por confirmar";

  return (
    <section className={store.section} aria-labelledby="configurator-title">
      <header className={styles.pageHeader}>
        <h2 id="configurator-title" className="heading-4">
          Configurador de escritorio NODO
        </h2>
        <p className={`${styles.lead} body-6`}>
          Indica tu Mac, cuántas pantallas quieres conectar y qué accesorios ya tienes. Aplicamos reglas duras de
          compatibilidad (sin recomendar dos monitores en el mismo hub) y puntaje 70% cobertura + 30% complemento.
        </p>
      </header>

      <div className={styles.addressLayout} style={{ marginTop: "var(--s-5)" }}>
        <div className={styles.addressForm}>
          <label className={styles.formField}>
            <span className="body-4">1. Tu modelo y chip de Mac</span>
            <select value={macId} onChange={(e) => setMacId(e.target.value)}>
              {COMPAT_ROWS.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.model} ({row.chip})
                </option>
              ))}
            </select>
          </label>

          <fieldset className={styles.configFieldset}>
            <legend className="body-4">2. ¿Cuántas pantallas externas conectarás al hub?</legend>
            <div className={styles.categoryChips}>
              {[
                { value: 0 as DesiredMonitors, label: "Ninguna" },
                { value: 1 as DesiredMonitors, label: "1 monitor HDMI" },
                { value: 2 as DesiredMonitors, label: "2 monitores al mismo hub" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={styles.categoryChip}
                  aria-pressed={monitors === opt.value}
                  data-active={monitors === opt.value ? "" : undefined}
                  onClick={() => setMonitors(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className={styles.configFieldset}>
            <legend className="body-4">3. Uso y accesorios que ya tienes</legend>
            <label className={styles.checkRow}>
              <input
                type="checkbox"
                checked={needsEthernet}
                onChange={(e) => setNeedsEthernet(e.target.checked)}
              />
              <span className="body-5">Necesito red cableada Ethernet</span>
            </label>
            <label className={styles.checkRow}>
              <input type="checkbox" checked={needsUsb} onChange={(e) => setNeedsUsb(e.target.checked)} />
              <span className="body-5">Conectaré teclado, mouse o discos USB</span>
            </label>
            <label className={styles.checkRow}>
              <input type="checkbox" checked={wantsStand} onChange={(e) => setWantsStand(e.target.checked)} />
              <span className="body-5">Quiero elevar el MacBook con soporte de aluminio</span>
            </label>
            {monitors === 1 && (
              <label className={styles.checkRow}>
                <input
                  type="checkbox"
                  checked={hasHdmiCable}
                  onChange={(e) => setHasHdmiCable(e.target.checked)}
                />
                <span className="body-5">Ya tengo cable HDMI propio (no agregar cable)</span>
              </label>
            )}
          </fieldset>
        </div>

        <article className={styles.receiptCard} aria-live="polite">
          <div className={styles.orderHead}>
            <h3 className="heading-6">{result.headline}</h3>
            <Tag state={tagState}>{tagLabel}</Tag>
          </div>
          <p className={`${store.muted} body-6`}>{result.explanation}</p>

          {result.score > 0 && (
            <p className="caption-2">
              Desglose del puntaje: {result.coverageScore}/70 cobertura del uso declarado · {result.complementScore}/30
              utilidad del complemento.
            </p>
          )}

          {result.items.length > 0 && (
            <ul className={`${styles.orderItems} body-6`}>
              {result.items.map((item) => {
                const included = !item.optional || !excludedOptional.includes(item.id);
                return (
                  <li key={item.id}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      {item.optional ? (
                        <label className={styles.checkRow} style={{ minHeight: 36 }}>
                          <input type="checkbox" checked={included} onChange={() => toggleOptional(item.id)} />
                          <strong className="body-5">{item.title}</strong>
                        </label>
                      ) : (
                        <strong className="body-5">{item.title}</strong>
                      )}
                      <p className={`${store.muted} caption-2`}>{item.reason}</p>
                    </div>
                    <span className={store.amount}>{formatCLP(item.price)}</span>
                  </li>
                );
              })}
            </ul>
          )}

          {result.omitted.length > 0 && (
            <ul className={`${styles.specBullets} caption-2`}>
              {result.omitted.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          )}

          {selectedItems.length > 0 ? (
            <div className={styles.orderActions}>
              <button
                type="button"
                className={`${store.button} button-md`}
                onClick={addConfigurationToCart}
              >
                Agregar selección ({selectedItems.length}) · {formatCLP(selectedTotal)}
              </button>
              <Link href="/carro" className={store.inlineLink}>
                Ir al carro
              </Link>
            </div>
          ) : (
            <div className={styles.orderActions}>
              <Link href="/guias/3-errores-al-comprar-un-hub-usb-c" className={store.inlineLink}>
                Leer guía: 3 errores al comprar un hub USB-C
              </Link>
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
