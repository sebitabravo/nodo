"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useAuth } from "@/components/store/AuthProvider";
import { Tag, type TagState } from "@/components/store/ui";
import {
  AFTERSALES_CHANGE,
  aftersalesKindLabel,
  aftersalesSnapshot,
  parseAftersales,
  remedyLabel,
  saveAftersales,
  type AftersalesCase,
  type AftersalesStatus,
} from "@/lib/aftersales";
import { demoOrderDate } from "@/lib/demo-orders";
import styles from "@/components/store/demo.module.css";
import store from "@/components/store/store.module.css";

const STATUS_OPTIONS: readonly AftersalesStatus[] = ["Recibida", "En revisión", "Resuelta"];

function subscribeAftersales(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(AFTERSALES_CHANGE, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(AFTERSALES_CHANGE, callback);
  };
}

function statusTag(status: AftersalesStatus): TagState {
  if (status === "Resuelta") return "tested";
  if (status === "En revisión") return "pending";
  return "spec";
}

export default function AdminAftersalesPanel() {
  const { user } = useAuth();
  const localCases = parseAftersales(useSyncExternalStore(subscribeAftersales, aftersalesSnapshot, () => "[]"));
  const [remoteCases, setRemoteCases] = useState<AftersalesCase[]>([]);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (user?.role !== "ADMIN") return;
    let active = true;
    fetch("/api/aftersales")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.cases)) {
          setRemoteCases(data.cases);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.role]);

  const remoteIds = new Set(remoteCases.map((remote) => remote.id));
  const mergedCases = [
    ...remoteCases,
    ...localCases.filter((entry) => !remoteIds.has(entry.id)),
  ].toSorted((a, b) => b.createdAt - a.createdAt);

  async function updateStatus(caseId: string, nextStatus: AftersalesStatus) {
    setUpdatingId(caseId);
    setNotice(null);
    try {
      const res = await fetch("/api/aftersales", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: caseId, status: nextStatus }),
      });
      if (res.ok) {
        setRemoteCases((prev) => prev.map((c) => (c.id === caseId ? { ...c, status: nextStatus } : c)));
      }
    } catch {
      // Sigue actualizando el almacenamiento local si el entorno es offline.
    }

    try {
      const updatedLocal = parseAftersales(aftersalesSnapshot()).map((c) =>
        c.id === caseId ? { ...c, status: nextStatus } : c,
      );
      if (updatedLocal.some((c) => c.id === caseId)) {
        saveAftersales(updatedLocal);
      }
    } catch {
      // Ignora bloqueo localStorage.
    }

    setNotice(`Solicitud ${caseId} actualizada a "${nextStatus}".`);
    setUpdatingId(null);
  }

  return (
    <section className={styles.embeddedBoard} aria-labelledby="admin-aftersales-title">
      <div className={styles.orderHead}>
        <div>
          <h2 id="admin-aftersales-title" className="heading-5">
            Solicitudes de posventa (Retracto y Garantía)
          </h2>
          <p className={`${store.muted} body-6`}>
            Gestiona casos de retracto legal (10 días) y garantía legal (6 meses) enviados desde el comprobante de pedido.
          </p>
        </div>
        <Tag state={mergedCases.length > 0 ? "spec" : "tested"}>
          {mergedCases.length === 1 ? "1 caso" : `${mergedCases.length} casos`}
        </Tag>
      </div>

      {notice && (
        <p className={`${styles.lowStockNote} body-6`} role="status">
          {notice}
        </p>
      )}

      {mergedCases.length === 0 ? (
        <div className={styles.emptyBox}>
          <p className="body-5">
            Sin solicitudes de posventa registradas todavía. Cuando un cliente abra un caso desde su comprobante aparecerá aquí.
          </p>
        </div>
      ) : (
        <ul className={styles.orderGrid}>
          {mergedCases.map((entry) => (
            <li key={entry.id} className={styles.order}>
              <div className={styles.orderHead}>
                <div>
                  <strong className="body-4">{entry.id}</strong>
                  <p className={`${store.muted} caption-2`}>
                    Pedido{" "}
                    <Link href={`/pedidos/${encodeURIComponent(entry.orderId)}`} className={store.inlineLink}>
                      {entry.orderId}
                    </Link>{" "}
                    · {demoOrderDate.format(entry.createdAt)}
                  </p>
                </div>
                <Tag state={statusTag(entry.status)}>{entry.status}</Tag>
              </div>
              <p className="body-5">
                <strong>{aftersalesKindLabel(entry.kind)}</strong> · {remedyLabel(entry.remedy)}
              </p>
              <p className={`${store.muted} body-6`}>{entry.reason}</p>
              <div className={styles.orderActions}>
                {STATUS_OPTIONS.filter((opt) => opt !== entry.status).map((nextStatus) => (
                  <button
                    key={nextStatus}
                    type="button"
                    className={store.textAction}
                    disabled={updatingId === entry.id}
                    onClick={() => updateStatus(entry.id, nextStatus)}
                  >
                    Marcar como {nextStatus.toLowerCase()}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
