import { REGIONS } from "./checkout";

// Direcciones de despacho guardadas localmente en este navegador (sin RUT ni datos de tarjeta).
export const ADDRESS_STORAGE_KEY = "nodo-addresses-v1";
export const ADDRESS_CHANGE = "nodo:addresses";

export interface SavedAddress {
  id: string;
  label: string;
  region: string;
  comuna: string;
  street: string;
  unit: string;
  isDefault: boolean;
}

export type AddressDraft = Omit<SavedAddress, "id">;

export function parseAddresses(raw: string): SavedAddress[] {
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data)
      ? data.filter(
          (item): item is SavedAddress =>
            Boolean(item) &&
            typeof item.id === "string" &&
            typeof item.label === "string" &&
            typeof item.region === "string" &&
            typeof item.comuna === "string" &&
            typeof item.street === "string" &&
            typeof item.unit === "string" &&
            typeof item.isDefault === "boolean",
        )
      : [];
  } catch {
    return [];
  }
}

export function addressSnapshot(): string {
  try {
    return window.localStorage.getItem(ADDRESS_STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

export function saveAddresses(list: SavedAddress[]) {
  window.localStorage.setItem(ADDRESS_STORAGE_KEY, JSON.stringify(list));
  window.dispatchEvent(new Event(ADDRESS_CHANGE));
}

export function validateAddress(draft: AddressDraft): Partial<Record<"label" | "region" | "comuna" | "street", string>> {
  const errors: Partial<Record<"label" | "region" | "comuna" | "street", string>> = {};
  if (draft.label.trim().length < 2) errors.label = "Pon un nombre corto, como Casa u Oficina.";
  if (!REGIONS.includes(draft.region as (typeof REGIONS)[number])) errors.region = "Elige una región válida.";
  if (draft.comuna.trim().length < 2) errors.comuna = "Escribe la comuna de entrega.";
  if (!/\d/.test(draft.street)) errors.street = "Escribe la calle y el número, como Av. Alemania 0671.";
  return errors;
}

export function upsertAddress(list: readonly SavedAddress[], item: SavedAddress): SavedAddress[] {
  const exists = list.some((a) => a.id === item.id);
  const next = exists ? list.map((a) => (a.id === item.id ? item : a)) : [item, ...list];
  const wantsDefault = item.isDefault || next.length === 1;
  return next.map((a) => ({
    ...a,
    isDefault: wantsDefault ? a.id === item.id : a.isDefault,
  }));
}

export function removeAddress(list: readonly SavedAddress[], id: string): SavedAddress[] {
  const remaining = list.filter((a) => a.id !== id);
  if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
    return remaining.map((a, idx) => ({ ...a, isDefault: idx === 0 }));
  }
  return remaining;
}
