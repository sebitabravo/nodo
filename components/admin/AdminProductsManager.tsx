"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import AdminShell from "./AdminShell";
import { formatCLP, PHOTOS } from "@/lib/catalog";
import { invalidateProductsCache } from "@/lib/client-cache";
import type { StoreCategory, StoreProductRecord } from "@/lib/catalog-service";
import { Tag } from "@/components/store/ui";
import styles from "@/components/store/demo.module.css";
import store from "@/components/store/store.module.css";

const PRESET_IMAGES = [
  { label: "Soporte aluminio (estudio)", url: "/images/products/soporte-aluminio-1.webp" },
  { label: "Cable HDMI trenzado (estudio)", url: "/images/products/cable-hdmi-1.webp" },
  { label: "Hub TP-Link UH6120C", url: PHOTOS.hero.src },
] as const;

interface ProductFormState {
  title: string;
  summary: string;
  description: string;
  price: string;
  stock: string;
  categoryId: string;
  imageUrl: string;
  active: boolean;
}

const EMPTY_PRODUCT: ProductFormState = {
  title: "",
  summary: "",
  description: "",
  price: "14990",
  stock: "5",
  categoryId: "cat-escritorio",
  imageUrl: "/images/products/soporte-aluminio-1.webp",
  active: true,
};

export default function AdminProductsManager() {
  const [products, setProducts] = useState<StoreProductRecord[]>([]);
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_PRODUCT);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function loadAll() {
    const [pRes, cRes] = await Promise.all([fetch("/api/products?all=1"), fetch("/api/categories")]);
    if (pRes.ok) {
      const pData = await pRes.json();
      setProducts(pData.products ?? []);
    }
    if (cRes.ok) {
      const cData = await cRes.json();
      setCategories(cData.categories ?? []);
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setSaving(true);

    const payload = {
      title: form.title,
      summary: form.summary,
      description: form.description || form.summary,
      price: Number(form.price),
      stock: Number(form.stock),
      categoryId: form.categoryId,
      imageUrl: form.imageUrl,
      active: form.active,
    };

    try {
      const res = await fetch(editingId ? `/api/products/${encodeURIComponent(editingId)}` : "/api/products", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "No pudimos guardar el producto.");
        setSaving(false);
        return;
      }
      invalidateProductsCache();
      await loadAll();
      setForm(EMPTY_PRODUCT);
      setEditingId(null);
      setNotice(editingId ? "Producto actualizado en el catálogo." : "Producto publicado en el catálogo.");
    } catch {
      setError("Error de red al guardar el producto.");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(product: StoreProductRecord) {
    setEditingId(product.id);
    setForm({
      title: product.title,
      summary: product.summary,
      description: product.description,
      price: String(product.price),
      stock: String(product.stock),
      categoryId: product.categoryId,
      imageUrl: product.imageUrl,
      active: product.active,
    });
    setError(null);
    setNotice(null);
  }

  async function onDelete(id: string) {
    setError(null);
    setNotice(null);
    const res = await fetch(`/api/products/${encodeURIComponent(id)}`, { method: "DELETE" });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setError(data?.error ?? "No pudimos eliminar el producto.");
      return;
    }
    invalidateProductsCache();
    await loadAll();
    if (editingId === id) {
      setEditingId(null);
      setForm(EMPTY_PRODUCT);
    }
    setNotice("Producto eliminado del catálogo.");
  }

  return (
    <AdminShell
      title="Gestión de Productos"
      description="Crea, edita o desactiva productos. Los cambios se reflejan de inmediato en el catálogo y el checkout."
    >
      {error && (
        <div className={styles.alert} role="alert">
          {error}
        </div>
      )}
      {notice && (
        <p className={`${styles.lowStockNote} body-6`} role="status">
          {notice}
        </p>
      )}

      <div className={styles.addressLayout}>
        <form className={styles.addressForm} onSubmit={onSubmit} noValidate>
          <h2 className="heading-6">{editingId ? "Editar producto" : "Nuevo producto"}</h2>

          <label className={styles.formField}>
            <span className="body-4">Nombre del producto</span>
            <input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Ej. Cable USB-C a USB-C 100 W"
              required
            />
          </label>

          <label className={styles.formField}>
            <span className="body-4">Resumen breve</span>
            <input
              value={form.summary}
              onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
              placeholder="Carga rápida hasta 100 W con malla trenzada."
              required
            />
          </label>

          <label className={styles.formField}>
            <span className="body-4">Descripción detallada</span>
            <input
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Detalles de materiales, largo y compatibilidad."
            />
          </label>

          <div className={styles.twoCol}>
            <label className={styles.formField}>
              <span className="body-4">Precio CLP (IVA incl.)</span>
              <input
                type="number"
                inputMode="numeric"
                min={500}
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                required
              />
            </label>

            <label className={styles.formField}>
              <span className="body-4">Stock disponible</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={999}
                value={form.stock}
                onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                required
              />
            </label>
          </div>

          <label className={styles.formField}>
            <span className="body-4">Categoría</span>
            <select
              value={form.categoryId}
              onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </label>

          <label className={styles.formField}>
            <span className="body-4">Imagen (ruta local /images/... o https://)</span>
            <input
              value={form.imageUrl}
              onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
              placeholder="/images/products/soporte-aluminio-1.webp"
              required
            />
          </label>

          <div className={styles.categoryChips} aria-label="Fotos de estudio rápidas">
            {PRESET_IMAGES.map((preset) => (
              <button
                key={preset.url}
                type="button"
                className={styles.categoryChip}
                data-active={form.imageUrl === preset.url ? "" : undefined}
                onClick={() => setForm((f) => ({ ...f, imageUrl: preset.url }))}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <label className={styles.checkRow}>
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
            />
            <span className="body-5">Visible en la tienda</span>
          </label>

          <div className={styles.orderActions}>
            <button type="submit" className={`${store.button} button-md`} disabled={saving}>
              {saving ? "Guardando…" : editingId ? "Guardar cambios" : "Crear producto"}
            </button>
            {editingId && (
              <button
                type="button"
                className={store.textAction}
                onClick={() => {
                  setEditingId(null);
                  setForm(EMPTY_PRODUCT);
                }}
              >
                Cancelar edición
              </button>
            )}
          </div>
        </form>

        <div className={styles.addressListWrap}>
          <h2 className="heading-6">Catálogo actual ({products.length})</h2>
          <ul className={styles.orderGrid}>
            {products.map((product) => (
              <li key={product.id} className={styles.order}>
                <div className={styles.suggestionInfo}>
                  <img
                    className={`${styles.suggestionThumb} ${store.photo}`}
                    src={product.imageUrl}
                    alt=""
                    width={56}
                    height={56}
                    referrerPolicy="no-referrer"
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className={styles.orderHead}>
                      <strong className="body-4">{product.title}</strong>
                      <Tag state={product.active ? (product.stock <= 2 ? "pending" : "spec") : "limit"}>
                        {product.active ? `Stock: ${product.stock}` : "Inactivo"}
                      </Tag>
                    </div>
                    <p className={`${store.muted} caption-2`}>
                      {product.categoryName} · {formatCLP(product.price)}
                    </p>
                  </div>
                </div>
                <div className={styles.orderActions}>
                  <Link href={product.path} prefetch={false} className={store.inlineLink}>
                    Ver ficha
                  </Link>
                  <button type="button" className={store.textAction} onClick={() => startEdit(product)}>
                    Editar
                  </button>
                  {!product.isCore && (
                    <button type="button" className={store.textAction} onClick={() => onDelete(product.id)}>
                      Eliminar
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </AdminShell>
  );
}
