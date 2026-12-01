"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { addToCart, getCart, removeFromCart, setCartQty } from "@/lib/store/client";
import { toApiError } from "@/lib/api";
import type { CartView } from "@/lib/store/types";

type Ctx = { cart: CartView | null; loading: boolean; busy: boolean; error: string; count: number; refresh: () => Promise<void>; add: (productId: string, qty: number) => Promise<boolean>; setQty: (productId: string, qty: number) => Promise<void>; remove: (productId: string) => Promise<void>; setCart: (c: CartView | null) => void };
const C = createContext<Ctx | null>(null);

/** One cart for the whole public site. The server owns the cart (cookie for guests, account for signed-in users); this only mirrors it. */
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartView | null>(null);
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const refresh = useCallback(async () => { try { setCart(await getCart()); } catch { /* store offline: header simply shows no count */ } finally { setLoading(false); } }, []);
  useEffect(() => { refresh(); }, [refresh]);
  const run = useCallback(async (fn: () => Promise<CartView>) => {
    setBusy(true); setError("");
    try { setCart(await fn()); return true; } catch (e) { setError(toApiError(e).message); await refresh(); return false; } finally { setBusy(false); }
  }, [refresh]);
  const value = useMemo<Ctx>(() => ({
    cart, loading, busy, error, count: cart?.count ?? 0, refresh, setCart,
    add: (id, q) => run(() => addToCart(id, q)),
    setQty: async (id, q) => { await run(() => setCartQty(id, q)); },
    remove: async (id) => { await run(() => removeFromCart(id)); },
  }), [cart, loading, busy, error, refresh, run]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
export const useCart = () => { const c = useContext(C); if (!c) throw new Error("useCart needs CartProvider"); return c; };
