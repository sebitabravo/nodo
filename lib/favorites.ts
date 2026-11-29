import { STORE_PRODUCTS } from "./catalog";

export const FAVORITES_STORAGE_KEY = "nodo-favorites-v1";
export const FAVORITES_CHANGE = "nodo:favorites";

const VALID_IDS = new Set<string>(STORE_PRODUCTS.map((product) => product.id));

export function isValidProductId(id: string): boolean {
  return VALID_IDS.has(id);
}

export function parseFavorites(raw: string): string[] {
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of data) {
      if (typeof item === "string" && VALID_IDS.has(item) && !seen.has(item)) {
        seen.add(item);
        out.push(item);
      }
    }
    return out;
  } catch {
    return [];
  }
}

export function toggleFavoriteId(ids: readonly string[], productId: string): string[] {
  if (!VALID_IDS.has(productId)) return [...ids];
  if (ids.includes(productId)) {
    return ids.filter((id) => id !== productId);
  }
  return [productId, ...ids];
}

export function favoritesSnapshot(): string {
  try {
    return window.localStorage.getItem(FAVORITES_STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

export function saveFavorites(ids: readonly string[]) {
  window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(ids));
  window.dispatchEvent(new Event(FAVORITES_CHANGE));
}
