"use client";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useCart } from "./CartProvider";
import { inr } from "@/lib/store/format";
import { Band } from "@/components/ui/primitives";

export function TotalsBox({ t }: { t: { subtotalPaise: number; shippingPaise: number; gstPaise: number; totalPaise: number } }) {
  return (
    <dl className="grid gap-1.5 text-sm">
      <div className="flex justify-between"><dt>Subtotal</dt><dd className="num">{inr(t.subtotalPaise)}</dd></div>
      <div className="flex justify-between"><dt>GST</dt><dd className="num">{inr(t.gstPaise)}</dd></div>
      <div className="flex justify-between"><dt>Shipping</dt><dd className="num">{t.shippingPaise ? inr(t.shippingPaise) : "Free"}</dd></div>
      <div className="mt-1 flex justify-between border-t pt-2 text-base font-semibold" style={{ borderColor: "var(--border)" }}><dt>Total</dt><dd className="num">{inr(t.totalPaise)}</dd></div>
    </dl>
  );
}

export function CartPage() {
  const { cart, loading, busy, error, setQty, remove } = useCart();
  return (
    <Band>
      <h1 className="mb-6">Your cart</h1>
      {loading ? <p role="status">Loading your cart...</p> : !cart || !cart.items.length ? (
        <div className="card max-w-xl"><h2 className="!text-[1.2rem]">Your cart is empty</h2><p>Browse boards, sensors and modules in the store.</p><Link className="btn btn-primary mt-4 no-underline" href="/store">Go to the store</Link></div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="space-y-3">
            {cart.items.map((i) => (
              <div key={i.productId} className="card flex flex-wrap items-center gap-4">
                <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-[10px]" style={{ background: "var(--surface-raised)" }}>{i.image ? <img src={i.image} alt="" className="h-full w-full object-contain" /> : null}</div>
                <div className="min-w-[160px] flex-1">
                  {i.slug ? <Link href={`/store/${i.slug}`} className="font-medium">{i.name}</Link> : <span className="font-medium">{i.name}</span>}
                  {i.sku && <p className="mono text-xs" style={{ color: "var(--text-muted)" }}>{i.sku}</p>}
                  {i.unitPricePaise != null && <p className="text-sm">{inr(i.unitPricePaise)} {i.listPricePaise != null && i.listPricePaise > i.unitPricePaise && <s style={{ color: "var(--text-muted)" }}>{inr(i.listPricePaise)}</s>} <span style={{ color: "var(--text-muted)" }}>+ {i.gstPercent}% GST</span></p>}
                  {i.issue && <p className="field-error" role="alert">{i.issue.message}</p>}
                </div>
                <label className="sr-only" htmlFor={`q-${i.productId}`}>Quantity for {i.name}</label>
                <input id={`q-${i.productId}`} className="input" style={{ width: 80 }} type="number" min={1} defaultValue={i.qty} key={`${i.productId}-${i.qty}`} disabled={busy || !i.slug}
                  onBlur={(e) => { const v = Math.floor(Number(e.target.value)); if (v >= 1 && v !== i.qty) setQty(i.productId, v); else e.target.value = String(i.qty); }} />
                <p className="num w-24 text-right font-semibold">{i.lineTotalPaise != null ? inr(i.lineTotalPaise) : ""}</p>
                <button className="btn btn-secondary !h-9 !px-2" aria-label={`Remove ${i.name}`} disabled={busy} onClick={() => remove(i.productId)}><Trash2 size={16} /></button>
              </div>
            ))}
            {error && <p className="field-error" role="alert">{error}</p>}
          </div>
          <aside className="card h-fit space-y-4">
            <h2 className="!text-[1.1rem]">Order summary</h2>
            <TotalsBox t={cart.totals} />
            {!cart.checkoutReady && <p className="field-error" role="alert">Fix the items marked above to continue.</p>}
            <Link href="/checkout" aria-disabled={!cart.checkoutReady} className="btn btn-primary w-full no-underline" style={cart.checkoutReady ? undefined : { pointerEvents: "none", opacity: 0.5 }}>Checkout</Link>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>Prices are confirmed again on our server at checkout. Stock is held for you while you pay.</p>
          </aside>
        </div>
      )}
    </Band>
  );
}
