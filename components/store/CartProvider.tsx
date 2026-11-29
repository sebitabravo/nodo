"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cartCount, cartReducer, cartSubtotal, registerDynamicProducts, type CartLine } from "@/lib/cart";
import { STORE_PRODUCTS } from "@/lib/catalog";
import { fetchProductsDedup, setDatabaseEnabled } from "@/lib/client-cache";
import { loadScenario } from "@/lib/fixtures";

const STORAGE_KEY = "nodo-cart";
const BASE_PRODUCT_IDS = new Set<string>(STORE_PRODUCTS.map((base) => base.id));

interface CartState {
  lines: readonly CartLine[];
  count: number;
  subtotal: number;
  add: (productId: string, qty?: number) => void;
  setQty: (productId: string, qty: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  /** false hasta leer el carro guardado: evita mostrar "vacío" por un instante. */
  ready: boolean;
}

const CartContext = createContext<CartState | null>(null);

function readStored(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as CartLine[]) : [];
  } catch {
    return [];
  }
}

// Carro dual: instantáneo en navegador y sincronizado con Neon (/api/cart) solo cuando DATABASE_URL está activa.
export default function CartProvider({ children, dbEnabled = false }: { children: ReactNode; dbEnabled?: boolean }) {
  setDatabaseEnabled(dbEnabled);
  const [lines, dispatch] = useReducer(cartReducer, []);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [neonSync, setNeonSync] = useState(false);
  const [, setCatalogVersion] = useState(0);
  const skipNextRemoteSync = useRef(false);

  const hasCustomLine = lines.some((line) => !BASE_PRODUCT_IDS.has(line.productId));

  useEffect(() => {
    // Solo sincroniza /api/products globalmente si el carro contiene un SKU dinámico fuera del catálogo base.
    if (!hasCustomLine) return;
    let active = true;
    void fetchProductsDedup().then((products) => {
      if (!active || !products) return;
      registerDynamicProducts(
        products.map((p) => ({
          id: p.id,
          path: p.path,
          title: p.title,
          summary: p.summary,
          price: p.price,
          category: p.categoryName,
          imageUrl: p.imageUrl,
        })),
      );
      setCatalogVersion((v) => v + 1);
    });
    return () => {
      active = false;
    };
  }, [hasCustomLine]);

  useEffect(() => {
    const scenario = loadScenario(window.location.search);
    const initial = scenario ? scenario.cart : readStored();
    dispatch({ type: "replace", lines: initial });
    setReady(true);

    if (scenario || !dbEnabled) return;

    fetch("/api/cart")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.mode !== "neon" || !Array.isArray(data.lines)) return;
        setNeonSync(true);
        if (data.lines.length > 0) {
          skipNextRemoteSync.current = true;
          dispatch({ type: "replace", lines: data.lines });
        } else if (initial.length > 0) {
          fetch("/api/cart", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lines: initial }),
          }).catch(() => {});
        }
      })
      .catch(() => {});
  }, [dbEnabled]);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Sin almacenamiento (modo privado o bloqueado) el carro sigue funcionando en memoria.
    }
    if (!neonSync) return;
    if (skipNextRemoteSync.current) {
      skipNextRemoteSync.current = false;
      return;
    }
    fetch("/api/cart", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lines }),
    }).catch(() => {});
  }, [lines, ready, neonSync]);

  const add = useCallback((productId: string, qty?: number) => dispatch({ type: "add", productId, qty }), []);
  const setQty = useCallback((productId: string, qty: number) => dispatch({ type: "set", productId, qty }), []);
  const remove = useCallback((productId: string) => dispatch({ type: "remove", productId }), []);
  const clear = useCallback(() => dispatch({ type: "clear" }), []);

  const value = useMemo(
    () => ({
      lines,
      count: cartCount(lines),
      subtotal: cartSubtotal(lines),
      add,
      setQty,
      remove,
      clear,
      open,
      setOpen,
      ready,
    }),
    [lines, add, setQty, remove, clear, open, ready],
  );
  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart(): CartState {
  const cart = use(CartContext);
  if (!cart) throw new Error("useCart must be used inside <CartProvider>");
  return cart;
}
