"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/store/AuthProvider";
import { Tag } from "@/components/store/ui";
import styles from "@/components/store/demo.module.css";
import store from "@/components/store/store.module.css";

interface SupplierConfigState {
  supplierName: string;
  supplierEmail: string;
  supplierWebhookUrl: string;
  autoDispatch: boolean;
  resendConfigured: boolean;
  webhookSecretConfigured: boolean;
}

const DEFAULT_CONFIG: SupplierConfigState = {
  supplierName: "Proveedor nacional Chile",
  supplierEmail: "",
  supplierWebhookUrl: "",
  autoDispatch: true,
  resendConfigured: false,
  webhookSecretConfigured: false,
};

export default function AdminSupplierPanel() {
  const { user } = useAuth();
  const [config, setConfig] = useState<SupplierConfigState>(DEFAULT_CONFIG);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.role !== "ADMIN") return;
    let active = true;
    fetch("/api/admin/supplier")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.config) {
          setConfig(data.config);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.role]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/supplier", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplierName: config.supplierName,
          supplierEmail: config.supplierEmail,
          supplierWebhookUrl: config.supplierWebhookUrl,
          autoDispatch: config.autoDispatch,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "No pudimos guardar la configuración del proveedor.");
      } else {
        if (data?.config) setConfig(data.config);
        setNotice("Configuración de despacho automático al proveedor guardada en Neon.");
      }
    } catch {
      setError("Error de red al guardar la configuración.");
    } finally {
      setSaving(false);
    }
  }

  const emailReady = Boolean(config.supplierEmail.trim() && config.resendConfigured);
  const webhookReady = Boolean(config.supplierWebhookUrl.trim());
  const autoReady = config.autoDispatch && (emailReady || webhookReady);

  return (
    <section className={styles.inventoryBox} aria-labelledby="supplier-dispatch-title">
      <div className={styles.orderHead}>
        <div>
          <h2 id="supplier-dispatch-title" className="heading-5">
            Automatización Dropshipping · Proveedor Nacional
          </h2>
          <p className={`${store.muted} body-6`}>
            Al acreditarse un pago en Flow (<code>/api/flow/confirmation</code>), NODO genera y envía la Orden de
            Compra directo al proveedor nacional por correo o webhook firmado HMAC-SHA256 (compatible con n8n, Make o
            API mayorista).
          </p>
        </div>
        <Tag state={autoReady ? "tested" : "spec"}>
          {autoReady ? "Envío automático activo" : "Modo manual / sin canal"}
        </Tag>
      </div>

      <form onSubmit={onSubmit} className={styles.formStack}>
        <div className={styles.filters}>
          <label className="body-4">
            Nombre del proveedor
            <input
              type="text"
              value={config.supplierName}
              onChange={(e) => setConfig((c) => ({ ...c, supplierName: e.target.value }))}
              placeholder="Ej. Distribuidor Mayorista Chile"
              maxLength={80}
            />
          </label>

          <label className="body-4">
            Correo de órdenes del proveedor
            <input
              type="email"
              inputMode="email"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={config.supplierEmail}
              onChange={(e) => setConfig((c) => ({ ...c, supplierEmail: e.target.value }))}
              placeholder="pedidos@proveedor.cl"
              maxLength={120}
            />
          </label>

          <label className="body-4">
            Webhook HTTPS (n8n / API proveedor)
            <input
              type="url"
              inputMode="url"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={config.supplierWebhookUrl}
              onChange={(e) => setConfig((c) => ({ ...c, supplierWebhookUrl: e.target.value }))}
              placeholder="https://n8n.tudominio.cl/webhook/nodo"
              maxLength={300}
            />
          </label>
        </div>

        <label className="body-5" style={{ display: "inline-flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={config.autoDispatch}
            onChange={(e) => setConfig((c) => ({ ...c, autoDispatch: e.target.checked }))}
          />
          Enviar orden de despacho automáticamente al confirmarse cada pago en Flow
        </label>

        <p className={`${store.muted} caption-2`}>
          Estado de canales: Correo Resend ({config.resendConfigured ? "API configurada" : "falta RESEND_API_KEY en Vercel"}) ·
          Firma webhook HMAC-SHA256 ({config.webhookSecretConfigured ? "activa" : "sin secreto"}). Sin canales activos,
          puedes copiar la OC lista en 1 clic desde cada pedido.
        </p>

        {error && (
          <p role="alert" className="body-6">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="body-6">
            {notice}
          </p>
        )}

        <div>
          <button type="submit" className={`${store.button} button-md`} disabled={saving} aria-busy={saving}>
            {saving ? "Guardando…" : "Guardar configuración de proveedor"}
          </button>
        </div>
      </form>
    </section>
  );
}
