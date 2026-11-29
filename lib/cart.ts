import { STORE_PRODUCTS } from "./catalog";

// Carro de la maqueta: líneas de producto y cantidad. El precio sale siempre del catálogo, nunca del carro.

export const MAX_QTY = 99;

export interface CartLine {
  productId: string;
  qty: number;
}

export type CartAction =
  | { type: "add"; productId: string; qty?: number }
  | { type: "set"; productId: string; qty: number }
  | { type: "remove"; productId: string }
  | { type: "replace"; lines: CartLine[] }
  | { type: "clear" };

export interface SellableProduct {
  id: string;
  path: string;
  title: string;
  summary: string;
  price: number;
  category: string;
  imageUrl?: string;
}

const dynamicProducts = new Map<string, SellableProduct>();

export function registerDynamicProducts(products: readonly SellableProduct[]) {
  for (const item of products) {
    if (item?.id) dynamicProducts.set(item.id, item);
  }
}

export function productInfo(productId: string): SellableProduct | undefined {
  const dynamic = dynamicProducts.get(productId);
  if (dynamic) return dynamic;
  const base = STORE_PRODUCTS.find((product) => product.id === productId);
  if (!base) return undefined;
  return {
    id: base.id,
    path: base.path,
    title: base.title,
    summary: base.summary,
    price: base.price,
    category: base.category,
    imageUrl: base.images[0]?.src,
  };
}

export function isSellable(productId: string): boolean {
  return productInfo(productId) !== undefined;
}

export function clampQty(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(MAX_QTY, Math.max(1, Math.trunc(value)));
}

export function cartReducer(lines: readonly CartLine[], action: CartAction): CartLine[] {
  switch (action.type) {
    case "add": {
      if (!isSellable(action.productId)) return [...lines];
      const delta = clampQty(action.qty ?? 1);
      const existing = lines.find((line) => line.productId === action.productId);
      if (!existing) return [...lines, { productId: action.productId, qty: delta }];
      return lines.map((line) =>
        line.productId === action.productId ? { ...line, qty: clampQty(line.qty + delta) } : line,
      );
    }
    case "set":
      return lines.map((line) => (line.productId === action.productId ? { ...line, qty: clampQty(action.qty) } : line));
    case "remove":
      return lines.filter((line) => line.productId !== action.productId);
    case "replace": {
      const quantities = new Map<string, number>();
      for (const line of action.lines) {
        if (!line || !isSellable(line.productId)) continue;
        quantities.set(line.productId, clampQty((quantities.get(line.productId) ?? 0) + clampQty(line.qty)));
      }
      return Array.from(quantities, ([productId, qty]) => ({ productId, qty }));
    }
    case "clear":
      return [];
  }
}

export function cartCount(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.qty, 0);
}

export function cartSubtotal(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + (productInfo(line.productId)?.price ?? 0) * line.qty, 0);
}

export function unitsLabel(count: number): string {
  return `${count} ${count === 1 ? "unidad" : "unidades"}`;
}
