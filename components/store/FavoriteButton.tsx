"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  FAVORITES_CHANGE,
  favoritesSnapshot,
  parseFavorites,
  saveFavorites,
  toggleFavoriteId,
} from "@/lib/favorites";
import {
  fetchFavoritesDedup,
  setRemoteFavoritesState,
  subscribeRemoteFavorites,
  type FavoritesRemoteState,
} from "@/lib/client-cache";
import store from "./store.module.css";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(FAVORITES_CHANGE, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(FAVORITES_CHANGE, callback);
  };
}

export function useFavorites() {
  const localIds = parseFavorites(useSyncExternalStore(subscribe, favoritesSnapshot, () => "[]"));
  const [remote, setRemote] = useState<FavoritesRemoteState>({ mode: "local", ids: [] });

  useEffect(() => {
    const unsub = subscribeRemoteFavorites(setRemote);
    void fetchFavoritesDedup();
    return unsub;
  }, []);

  const ids = remote.mode === "neon" ? remote.ids : localIds;

  const toggle = useCallback(
    async (productId: string) => {
      if (remote.mode === "neon") {
        const optimistic = toggleFavoriteId(remote.ids, productId);
        setRemoteFavoritesState({ mode: "neon", ids: optimistic });
        try {
          const res = await fetch("/api/favorites", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId }),
          });
          const data = await res.json().catch(() => null);
          if (res.ok && Array.isArray(data?.ids)) {
            setRemoteFavoritesState({ mode: "neon", ids: data.ids });
          }
        } catch {
          // Mantiene estado optimista si falla la red.
        }
        return;
      }

      try {
        saveFavorites(toggleFavoriteId(localIds, productId));
      } catch {
        // Sin almacenamiento local el botón no rompe la página.
      }
    },
    [remote.mode, remote.ids, localIds],
  );

  return { ids, toggle, backendMode: remote.mode };
}

export default function FavoriteButton({
  productId,
  productTitle,
}: {
  productId: string;
  productTitle: string;
}) {
  const { ids, toggle } = useFavorites();
  const saved = ids.includes(productId);

  return (
    <button
      type="button"
      className={store.favButton}
      aria-pressed={saved}
      aria-label={saved ? `Quitar ${productTitle} de guardados` : `Guardar ${productTitle}`}
      data-saved={saved ? "" : undefined}
      onClick={() => toggle(productId)}
    >
      <svg className={store.icon} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 4h12v16l-6-4-6 4V4z" fill={saved ? "currentColor" : "none"} />
      </svg>
      <span className="caption-2">{saved ? "Guardado" : "Guardar"}</span>
    </button>
  );
}
