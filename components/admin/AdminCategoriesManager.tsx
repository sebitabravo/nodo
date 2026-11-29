"use client";

import { useEffect, useState, type FormEvent } from "react";
import AdminShell from "./AdminShell";
import type { StoreCategory } from "@/lib/catalog-service";
import { Tag } from "@/components/store/ui";
import styles from "@/components/store/demo.module.css";
import store from "@/components/store/store.module.css";

export default function AdminCategoriesManager() {
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function loadCategories() {
    const res = await fetch("/api/categories");
    if (res.ok) {
      const data = await res.json();
      setCategories(data.categories ?? []);
    }
  }

  useEffect(() => {
    void loadCategories();
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "No pudimos crear la categoría.");
        setSaving(false);
        return;
      }
      setName("");
      setDescription("");
      setNotice("Categoría creada.");
      await loadCategories();
    } catch {
      setError("Error de red al crear la categoría.");
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(id: string) {
    setError(null);
    setNotice(null);
    const res = await fetch(`/api/categories/${encodeURIComponent(id)}`, { method: "DELETE" });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setError(data?.error ?? "No pudimos eliminar la categoría.");
      return;
    }
    setNotice("Categoría eliminada.");
    await loadCategories();
  }

  return (
    <AdminShell
      title="Gestión de Categorías"
      description="Agrega nuevas categorías para clasificar el catálogo y habilitar filtros en la tienda."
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
          <h2 className="heading-6">Nueva categoría</h2>
          <label className={styles.formField}>
            <span className="body-4">Nombre</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Carga rápida"
              required
            />
          </label>
          <label className={styles.formField}>
            <span className="body-4">Descripción (opcional)</span>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Cargadores GaN y cables USB-C certificados."
            />
          </label>
          <button type="submit" className={`${store.button} button-md`} disabled={saving}>
            {saving ? "Creando…" : "Crear categoría"}
          </button>
        </form>

        <div className={styles.addressListWrap}>
          <h2 className="heading-6">Categorías activas ({categories.length})</h2>
          <ul className={styles.orderGrid}>
            {categories.map((cat) => (
              <li key={cat.id} className={styles.order}>
                <div className={styles.orderHead}>
                  <strong className="body-4">{cat.name}</strong>
                  <Tag state="spec">{cat.productCount ?? 0} productos</Tag>
                </div>
                {cat.description && <p className={`${store.muted} body-6`}>{cat.description}</p>}
                <div className={styles.orderActions}>
                  <span className={`${store.muted} caption-2`}>Slug: /{cat.slug}</span>
                  {(cat.productCount ?? 0) === 0 && (
                    <button type="button" className={store.textAction} onClick={() => onDelete(cat.id)}>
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
