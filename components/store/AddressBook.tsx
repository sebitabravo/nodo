"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import {
  ADDRESS_CHANGE,
  addressSnapshot,
  parseAddresses,
  removeAddress,
  saveAddresses,
  upsertAddress,
  validateAddress,
  type AddressDraft,
  type SavedAddress,
} from "@/lib/addresses";
import { REGIONS } from "@/lib/checkout";
import { Tag } from "./ui";
import styles from "./demo.module.css";
import store from "./store.module.css";

const EMPTY_DRAFT: AddressDraft = {
  label: "",
  region: "La Araucanía",
  comuna: "",
  street: "",
  unit: "",
  isDefault: true,
};

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(ADDRESS_CHANGE, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(ADDRESS_CHANGE, callback);
  };
}

export default function AddressBook() {
  const localAddresses = parseAddresses(useSyncExternalStore(subscribe, addressSnapshot, () => "[]"));
  const [backendMode, setBackendMode] = useState<"local" | "neon">("local");
  const [remoteAddresses, setRemoteAddresses] = useState<SavedAddress[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<AddressDraft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<Partial<Record<"label" | "region" | "comuna" | "street", string>>>({});
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    fetch("/api/addresses")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.mode === "neon" && Array.isArray(data.addresses)) {
          setBackendMode("neon");
          setRemoteAddresses(data.addresses);
        }
      })
      .catch(() => {});
  }, []);

  const addresses = backendMode === "neon" ? remoteAddresses : localAddresses;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const found = validateAddress(draft);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const item: SavedAddress = {
      id: editingId ?? `addr-${Date.now().toString(36)}`,
      label: draft.label.trim(),
      region: draft.region,
      comuna: draft.comuna.trim(),
      street: draft.street.trim(),
      unit: draft.unit.trim(),
      isDefault: draft.isDefault,
    };

    if (backendMode === "neon") {
      try {
        const res = await fetch("/api/addresses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(item),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.address) {
          setStorageError(true);
          return;
        }
        setRemoteAddresses((prev) => upsertAddress(prev, data.address));
        setDraft(EMPTY_DRAFT);
        setEditingId(null);
        setErrors({});
        setStorageError(false);
      } catch {
        setStorageError(true);
      }
      return;
    }

    try {
      saveAddresses(upsertAddress(addresses, item));
      setDraft(EMPTY_DRAFT);
      setEditingId(null);
      setErrors({});
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }

  function startEdit(address: SavedAddress) {
    setEditingId(address.id);
    setDraft({
      label: address.label,
      region: address.region,
      comuna: address.comuna,
      street: address.street,
      unit: address.unit,
      isDefault: address.isDefault,
    });
    setErrors({});
  }

  async function setAsDefault(address: SavedAddress) {
    if (backendMode === "neon") {
      try {
        const res = await fetch("/api/addresses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...address, isDefault: true }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.address) {
          setStorageError(true);
          return;
        }
        setRemoteAddresses((prev) => upsertAddress(prev, data.address));
        setStorageError(false);
      } catch {
        setStorageError(true);
      }
      return;
    }

    try {
      saveAddresses(upsertAddress(addresses, { ...address, isDefault: true }));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }

  async function onRemove(id: string) {
    if (backendMode === "neon") {
      try {
        const res = await fetch(`/api/addresses/${encodeURIComponent(id)}`, { method: "DELETE" });
        if (!res.ok) {
          setStorageError(true);
          return;
        }
        setRemoteAddresses((prev) => removeAddress(prev, id));
        if (editingId === id) {
          setEditingId(null);
          setDraft(EMPTY_DRAFT);
        }
        setStorageError(false);
      } catch {
        setStorageError(true);
      }
      return;
    }

    try {
      saveAddresses(removeAddress(addresses, id));
      if (editingId === id) {
        setEditingId(null);
        setDraft(EMPTY_DRAFT);
      }
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }

  return (
    <section className={styles.page} aria-labelledby="addresses-title">
      <nav aria-label="Ruta" className={`${store.crumbs} caption-2`}>
        <Link href="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <Link href="/pedidos">Mis pedidos</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Direcciones</span>
      </nav>

      <header className={styles.pageHeader}>
        <h1 id="addresses-title" className="heading-2">
          Direcciones de despacho
        </h1>
        <p className={`${styles.lead} body-3`}>
          Guarda tus direcciones frecuentes en este navegador para rellenar el checkout en un clic.
        </p>
      </header>

      {storageError && (
        <div className={styles.alert} role="alert">
          El navegador bloqueó el almacenamiento local. Habilítalo para guardar direcciones.
        </div>
      )}

      <div className={styles.addressLayout}>
        <form className={styles.addressForm} onSubmit={onSubmit} noValidate>
          <h2 className="heading-6">{editingId ? "Editar dirección" : "Nueva dirección"}</h2>

          <label className={styles.formField}>
            <span className="body-4">Nombre (ej. Casa, Oficina)</span>
            <input
              value={draft.label}
              enterKeyHint="next"
              onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))}
              placeholder="Casa"
            />
            {errors.label && <span className={`${styles.fieldError} caption-2`}>{errors.label}</span>}
          </label>

          <label className={styles.formField}>
            <span className="body-4">Región</span>
            <select value={draft.region} onChange={(e) => setDraft((d) => ({ ...d, region: e.target.value }))}>
              {REGIONS.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>
            {errors.region && <span className={`${styles.fieldError} caption-2`}>{errors.region}</span>}
          </label>

          <label className={styles.formField}>
            <span className="body-4">Comuna</span>
            <input
              value={draft.comuna}
              enterKeyHint="next"
              onChange={(e) => setDraft((d) => ({ ...d, comuna: e.target.value }))}
              placeholder="Temuco"
            />
            {errors.comuna && <span className={`${styles.fieldError} caption-2`}>{errors.comuna}</span>}
          </label>

          <label className={styles.formField}>
            <span className="body-4">Calle y número</span>
            <input
              value={draft.street}
              enterKeyHint="next"
              onChange={(e) => setDraft((d) => ({ ...d, street: e.target.value }))}
              placeholder="Av. Alemania 0671"
            />
            {errors.street && <span className={`${styles.fieldError} caption-2`}>{errors.street}</span>}
          </label>

          <label className={styles.formField}>
            <span className="body-4">Depto, casa u oficina (opcional)</span>
            <input
              value={draft.unit}
              enterKeyHint="done"
              onChange={(e) => setDraft((d) => ({ ...d, unit: e.target.value }))}
              placeholder="Depto 402"
            />
          </label>

          <label className={styles.checkRow}>
            <input
              type="checkbox"
              checked={draft.isDefault}
              onChange={(e) => setDraft((d) => ({ ...d, isDefault: e.target.checked }))}
            />
            <span className="body-5">Usar como dirección principal</span>
          </label>

          <div className={styles.orderActions}>
            <button type="submit" className={`${store.button} button-md`}>
              {editingId ? "Guardar cambios" : "Guardar dirección"}
            </button>
            {editingId && (
              <button
                type="button"
                className={store.textAction}
                onClick={() => {
                  setEditingId(null);
                  setDraft(EMPTY_DRAFT);
                  setErrors({});
                }}
              >
                Cancelar edición
              </button>
            )}
          </div>
        </form>

        <div className={styles.addressListWrap}>
          <h2 className="heading-6">Guardadas ({addresses.length})</h2>
          {addresses.length === 0 ? (
            <div className={styles.emptyBox}>
              <p className="body-3">Todavía no guardas direcciones.</p>
              <p className="body-6">Agrega una con el formulario y aparecerá disponible al finalizar tu compra.</p>
            </div>
          ) : (
            <ul className={styles.orderGrid}>
              {addresses.map((address) => (
                <li key={address.id} className={styles.order}>
                  <div className={styles.orderHead}>
                    <strong className="body-1">{address.label}</strong>
                    {address.isDefault && <Tag state="spec">Principal</Tag>}
                  </div>
                  <p className="body-6">
                    {address.street}
                    {address.unit ? `, ${address.unit}` : ""} · {address.comuna}, {address.region}
                  </p>
                  <div className={styles.orderActions}>
                    <button type="button" className={store.textAction} onClick={() => startEdit(address)}>
                      Editar
                    </button>
                    {!address.isDefault && (
                      <button type="button" className={store.textAction} onClick={() => setAsDefault(address)}>
                        Dejar principal
                      </button>
                    )}
                    <button type="button" className={store.textAction} onClick={() => onRemove(address.id)}>
                      Eliminar
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className={styles.orderActions}>
            <Link href="/checkout" className={store.inlineLink}>
              Ir a finalizar compra
            </Link>
            <Link href="/pedidos" className={store.inlineLink}>
              Volver a mis pedidos
            </Link>
            <Link href="/guardados" className={store.inlineLink}>
              Productos guardados
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
