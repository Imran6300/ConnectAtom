"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "./CartProvider";
import { trackEvent } from "@/lib/analytics";
import type { ApiProduct } from "@/lib/store/types";

export function AddToCart({ p }: { p: ApiProduct }) {
  const { add, busy, error } = useCart(); const router = useRouter();
  const max = Math.max(0, Math.min(p.stock ?? 0, p.maxPerOrder ?? 20, 20));
  const [qty, setQty] = useState(1); const [added, setAdded] = useState(false);
  if (p.status !== "published" || p.pricePaise == null) return null;
  if (max <= 0) return <p className="text-sm font-semibold" style={{ color: "var(--warn-text)" }}>Out of stock. <Link href={`/get-quote?need=${encodeURIComponent(`Restock: ${p.name} (${p.sku})`)}`}>Ask when it is back</Link>.</p>;
  async function go(buyNow: boolean) {
    const ok = await add(p.id, qty); setAdded(ok);
    if (ok) { trackEvent("add_to_cart", { sku: p.sku, qty }); if (buyNow) router.push("/checkout"); }
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div><label className="label" htmlFor="qty">Quantity</label>
          <input id="qty" className="input" style={{ width: 96 }} type="number" inputMode="numeric" min={1} max={max} value={qty} onChange={(e) => setQty(Math.min(max, Math.max(1, Math.floor(Number(e.target.value) || 1))))} /></div>
        <button className="btn btn-primary" disabled={busy} onClick={() => go(false)}>{busy ? "Adding..." : "Add to cart"}</button>
        <button className="btn btn-secondary" disabled={busy} onClick={() => go(true)}>Buy now</button>
      </div>
      {added && !error && <p className="text-sm" role="status" style={{ color: "var(--ok-text)" }}>Added to your cart. <Link href="/cart">View cart</Link></p>}
      {error && <p className="field-error" role="alert">{error}</p>}
    </div>
  );
}
