"use client";

// Caché y deduplicación en memoria para evitar peticiones GET repetidas en el cliente.

export interface ApiProductItem {
  id: string;
  path: string;
  title: string;
  summary: string;
  price: number;
  categoryName: string;
  imageUrl: string;
  stock: number;
}

const PRODUCTS_TTL_MS = 3000;
let productsCache: { at: number; products: ApiProductItem[] } | null = null;
let productsInflight: Promise<ApiProductItem[] | null> | null = null;

export function invalidateProductsCache() {
  productsCache = null;
  productsInflight = null;
}

export function fetchProductsDedup(force = false): Promise<ApiProductItem[] | null> {
  if (!force && productsCache && Date.now() - productsCache.at < PRODUCTS_TTL_MS) {
    return Promise.resolve(productsCache.products);
  }
  if (!force && productsInflight) {
    return productsInflight;
  }

  const req = fetch("/api/products")
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      const list = Array.isArray(data?.products) ? (data.products as ApiProductItem[]) : null;
      if (list) {
        productsCache = { at: Date.now(), products: list };
      }
      return list;
    })
    .catch(() => null)
    .finally(() => {
      if (productsInflight === req) productsInflight = null;
    });

  productsInflight = req;
  return req;
}

let dbEnabledFlag = false;

export function setDatabaseEnabled(enabled: boolean) {
  dbEnabledFlag = enabled;
}

export function isClientDbEnabled(): boolean {
  return dbEnabledFlag;
}

export interface FavoritesRemoteState {
  mode: "local" | "neon";
  ids: string[];
}

let favState: FavoritesRemoteState | null = null;
let favInflight: Promise<FavoritesRemoteState> | null = null;
const favListeners = new Set<(state: FavoritesRemoteState) => void>();

export function subscribeRemoteFavorites(listener: (state: FavoritesRemoteState) => void): () => void {
  favListeners.add(listener);
  if (favState) listener(favState);
  return () => {
    favListeners.delete(listener);
  };
}

export function setRemoteFavoritesState(next: FavoritesRemoteState) {
  favState = next;
  favListeners.forEach((fn) => fn(next));
}

export function fetchFavoritesDedup(): Promise<FavoritesRemoteState> {
  if (!dbEnabledFlag) {
    const localOnly: FavoritesRemoteState = { mode: "local", ids: [] };
    favState = localOnly;
    return Promise.resolve(localOnly);
  }
  if (favState) return Promise.resolve(favState);
  if (favInflight) return favInflight;

  favInflight = fetch("/api/favorites")
    .then((res) => (res.ok ? res.json() : null))
    .then((data): FavoritesRemoteState => {
      if (data?.mode === "neon" && Array.isArray(data.ids)) {
        return { mode: "neon", ids: data.ids as string[] };
      }
      return { mode: "local", ids: [] };
    })
    .catch((): FavoritesRemoteState => ({ mode: "local", ids: [] }))
    .then((resolved) => {
      setRemoteFavoritesState(resolved);
      return resolved;
    })
    .finally(() => {
      favInflight = null;
    });

  return favInflight;
}
