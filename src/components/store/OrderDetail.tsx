"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Band } from "@/components/ui/primitives";
import { TotalsBox } from "./CartPage";
import { cancelOrder, getOrder } from "@/lib/store/client";
import { toApiError } from "@/lib/api";
import { inr, ORDER_LABEL, orderTone, PAY_LABEL } from "@/lib/store/format";
import type { Address, PublicOrder } from "@/lib/store/types";

const Addr = ({ a }: { a: Address }) => <address className="not-italic text-sm leading-relaxed">{a.name}<br />{a.line1}{a.line2 ? <>, {a.line2}</> : null}<br />{a.city}, {a.state} {a.pin}<br />{a.phone}</address>;

export function OrderDetail({ orderNumber: raw }: { orderNumber: string }) {
  const orderNumber = raw.toUpperCase(); // the site lowercases URL paths
  const sp = useSearchParams(); const token = sp.get("t") ?? undefined; const placed = sp.get("placed") === "1";
  const [o, setO] = useState<PublicOrder | null>(null); const [err, setErr] = useState(""); const [status, setStatus] = useState<number | undefined>(); const [busy, setBusy] = useState(false); const polls = useRef(0);
  const load = useCallback(async () => { try { setO(await getOrder(orderNumber, token)); setErr(""); } catch (e) { const a = toApiError(e); setErr(a.message); setStatus(a.status); } }, [orderNumber, token]);
  useEffect(() => { load(); }, [load]);
  // Just paid: the bank/webhook confirmation can lag by a few seconds, so look again a few times
  useEffect(() => {
    if (!placed || !o || o.paymentStatus === "paid" || o.status !== "pending_payment" || polls.current >= 8) return;
    const t = setTimeout(() => { polls.current += 1; load(); }, 4000); return () => clearTimeout(t);
  }, [placed, o, load]);

  async function cancel() {
    if (!confirm("Cancel this order? Your held items will be released.")) return;
    setBusy(true); try { setO(await cancelOrder(orderNumber, token)); } catch (e) { setErr(toApiError(e).message); } finally { setBusy(false); }
  }
  if (err && !o) return <Band><div className="card max-w-xl" role="alert"><h1 className="!text-[1.3rem]">We could not open this order</h1><p>{status === 404 ? "It does not exist, or it belongs to another account. Guest orders need the link from the confirmation email." : err}</p><Link className="btn btn-primary mt-4 no-underline" href="/account/orders">Your orders</Link></div></Band>;
  if (!o) return <Band><p role="status">Loading...</p></Band>;
  const paid = ["paid", "partially_refunded", "refunded"].includes(o.paymentStatus);
  return (
    <Band>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div><p className="eyebrow">Order</p><h1 className="mono !mb-0 !text-[1.6rem]">{o.orderNumber}</h1><p className="text-sm" style={{ color: "var(--text-muted)" }}>Placed {new Date(o.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p></div>
        <div className="flex gap-2"><span className={`badge ${orderTone(o.status)}`}>{ORDER_LABEL[o.status]}</span><span className={`badge ${paid ? "badge-ok" : o.paymentStatus === "failed" ? "badge-crit" : "badge-warn"}`}>{PAY_LABEL[o.paymentStatus]}</span></div>
      </div>
      {placed && paid && <div className="card mb-6" role="status" style={{ borderColor: "var(--ok-text)" }}><strong>Thank you. Your payment was received.</strong> We have emailed a confirmation to {o.customer.email}.</div>}
      {placed && !paid && o.status === "pending_payment" && <div className="card mb-6" role="status"><strong>We are confirming your payment.</strong> This usually takes a few seconds. If you were charged, the order updates here automatically and you will get an email.</div>}
      {o.status === "pending_payment" && !placed && (
        <div className="card mb-6 space-y-2"><p><strong>This order is waiting for payment.</strong> {o.paymentStatus === "failed" && o.lastPaymentError ? `Last attempt: ${o.lastPaymentError}. ` : ""}{o.reservationExpiresAt ? `Your items are held until ${new Date(o.reservationExpiresAt).toLocaleTimeString("en-IN", { timeStyle: "short" })}.` : ""}</p>
          <div className="flex flex-wrap gap-3"><Link href="/checkout" className="btn btn-primary no-underline">Try payment again</Link><button className="btn btn-secondary" onClick={cancel} disabled={busy}>Cancel order</button></div></div>)}
      {o.status === "expired" && <div className="card mb-6"><p>This checkout expired before payment, so nothing was charged and no order was placed. <Link href="/cart">Return to your cart</Link>.</p></div>}
      {o.status === "cancelled" && <div className="card mb-6"><p>This order was cancelled{o.cancel?.reason ? `: ${o.cancel.reason}` : ""}. {o.refundedPaise > 0 ? `${inr(o.refundedPaise)} has been refunded to your original payment method (5 to 7 working days).` : ""}</p></div>}
      {err && <p className="field-error mb-4" role="alert">{err}</p>}
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="card !p-0 overflow-x-auto"><table className="table-ca"><thead><tr><th>Item</th><th className="text-right">Qty</th><th className="text-right">Unit</th><th className="text-right">Total</th></tr></thead>
          <tbody>{o.items.map((i) => <tr key={i.sku}><td>{i.name}<div className="mono text-xs" style={{ color: "var(--text-muted)" }}>{i.sku} · {i.gstPercent}% GST</div></td><td className="num text-right">{i.qty}</td><td className="num text-right">{inr(i.unitPricePaise)}</td><td className="num text-right">{inr(i.lineTotalPaise)}</td></tr>)}</tbody></table></section>
        <aside className="space-y-4">
          <div className="card space-y-3"><h2 className="!text-[1.05rem]">Totals</h2><TotalsBox t={o.totals} />{o.refundedPaise > 0 && <p className="text-sm">Refunded: <strong>{inr(o.refundedPaise)}</strong></p>}</div>
          <div className="card space-y-2"><h2 className="!text-[1.05rem]">Shipping to</h2><Addr a={o.shippingAddress} />
            {o.fulfilment?.trackingNumber && <p className="text-sm"><strong>{o.fulfilment.carrier ?? "Tracking"}:</strong> {o.fulfilment.trackingUrl ? <a href={o.fulfilment.trackingUrl} target="_blank" rel="noopener noreferrer">{o.fulfilment.trackingNumber}</a> : o.fulfilment.trackingNumber}</p>}
            {o.fulfilment?.note && <p className="text-sm">{o.fulfilment.note}</p>}</div>
          {o.billingAddress && <div className="card space-y-2"><h2 className="!text-[1.05rem]">Billing</h2><Addr a={o.billingAddress} />{o.gstin && <p className="text-sm">GSTIN {o.gstin}</p>}</div>}
          <p className="text-sm">Questions about this order? <Link href={`/contact?need=${encodeURIComponent(`Order ${o.orderNumber}`)}`}>Contact us</Link> with the order number.</p>
        </aside>
      </div>
    </Band>
  );
}
