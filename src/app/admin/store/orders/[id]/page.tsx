"use client";
import Link from "next/link";
import { use, useState } from "react";
import { PageHeader, useFetch, Loading, ErrorNote, Modal, fmtTime } from "@/components/portal/ui";
import { FLAG_HELP, post, useAction, useIdemKey } from "@/components/admin/storeKit";
import { inr, ORDER_LABEL, PAY_LABEL, orderTone, toPaise, toRupees } from "@/lib/store/format";

type Item = { productId: string; sku: string; name: string; qty: number; unitPricePaise: number; gstPercent: number; lineTotalPaise: number; restockedQty?: number };
type Order = {
  _id: string; orderNumber: string; status: string; paymentStatus: string; stockState: string; createdAt: string; paidAt?: string; flags?: string[]; razorpayOrderId?: string; razorpayPaymentId?: string; refundedPaise: number; refundingPaise: number;
  customer: { name: string; email: string; phone: string }; shippingAddress: Record<string, string>; billingAddress?: Record<string, string>; gstin?: string; items: Item[];
  totals: { subtotalPaise: number; shippingPaise: number; gstPaise: number; totalPaise: number }; fulfilment?: { carrier?: string; trackingNumber?: string; trackingUrl?: string };
  history: { status: string; note?: string; by?: string; at: string }[]; notes: { text: string; by?: string; at: string }[]; lastPaymentError?: string; cancel?: { reason?: string; by?: string };
};
type Detail = { order: Order; payment?: { status: string; mode: string; method?: string; attempts: { paymentId?: string; status: string; errorDescription?: string; source?: string; at: string }[]; duplicates: { paymentId: string; amountPaise?: number; at: string }[] }; refunds: { _id: string; kind: string; razorpayPaymentId?: string; amountPaise: number; status: string; reason?: string; razorpayRefundId?: string; requestedByLabel?: string; createdAt: string; error?: string }[]; refundable: number };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); const d = useFetch<Detail>(`/admin/store/orders/${id}`);
  const [modal, setModal] = useState<"" | "refund" | "cancel" | "ship">("");
  const act = useAction(); const [note, setNote] = useState("");
  if (d.loading) return <Loading />; if (!d.data) return <ErrorNote msg={d.error || "Not found"} />;
  const { order: o, payment, refunds, refundable } = d.data;
  const paid = ["paid", "partially_refunded"].includes(o.paymentStatus);
  const canCancel = o.status === "pending_payment" || (paid && ["paid", "processing"].includes(o.status));
  const next = ({ paid: ["processing", "shipped"], processing: ["shipped"], shipped: ["delivered"] } as Record<string, string[]>)[o.status] ?? [];
  const done = () => { setModal(""); d.reload(); };

  return (<>
    <PageHeader title={o.orderNumber} sub={`${o.customer.name} · ${o.customer.email} · ${o.customer.phone}`}
      action={<div className="flex flex-wrap gap-2"><span className={`badge ${orderTone(o.status)}`}>{ORDER_LABEL[o.status]}</span><span className="badge badge-warn">{PAY_LABEL[o.paymentStatus]}</span></div>} />
    <p className="mb-4 text-sm"><Link href="/admin/store/orders">&larr; All orders</Link></p>
    {!!o.flags?.length && <div className="card mb-4 space-y-1" role="alert" style={{ borderColor: "var(--crit-text)" }}><strong>Needs attention</strong>{o.flags.map((f) => <p key={f} className="text-sm"><span className="mono">{f}</span>: {FLAG_HELP[f] ?? ""}</p>)}</div>}
    <div className="mb-4 flex flex-wrap gap-2">
      {next.length > 0 && <button className="btn btn-primary !h-10" onClick={() => setModal("ship")}>Update shipping</button>}
      {refundable > 0 && paid && <button className="btn btn-secondary !h-10" onClick={() => setModal("refund")}>Refund...</button>}
      {canCancel && <button className="btn btn-secondary !h-10" onClick={() => setModal("cancel")}>Cancel order...</button>}
      {o.razorpayOrderId && <button className="btn btn-secondary !h-10" disabled={act.busy} title="Ask Razorpay what happened to this order's payments (use if a webhook was missed)" onClick={async () => { if (await act.run(() => post(`/admin/store/orders/${o._id}/sync-payment`))) d.reload(); }}>Sync payment from Razorpay</button>}
    </div>
    <ErrorNote msg={act.error} />
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <div className="card overflow-x-auto !p-0"><table className="table-ca"><thead><tr><th>Item</th><th className="text-right">Qty</th><th className="text-right">Unit</th><th className="text-right">GST</th><th className="text-right">Total</th></tr></thead>
          <tbody>{o.items.map((i) => <tr key={i.sku}><td>{i.name}<div className="mono text-xs" style={{ color: "var(--text-muted)" }}>{i.sku}{i.restockedQty ? ` · ${i.restockedQty} restocked` : ""}</div></td><td className="num text-right">{i.qty}</td><td className="num text-right">{inr(i.unitPricePaise)}</td><td className="num text-right">{i.gstPercent}%</td><td className="num text-right">{inr(i.lineTotalPaise)}</td></tr>)}</tbody></table>
          <div className="p-4 text-sm"><div className="ml-auto grid max-w-xs gap-1"><div className="flex justify-between"><span>Subtotal</span><span className="num">{inr(o.totals.subtotalPaise)}</span></div><div className="flex justify-between"><span>GST</span><span className="num">{inr(o.totals.gstPaise)}</span></div><div className="flex justify-between"><span>Shipping</span><span className="num">{inr(o.totals.shippingPaise)}</span></div><div className="flex justify-between border-t pt-1 font-semibold" style={{ borderColor: "var(--border)" }}><span>Total</span><span className="num">{inr(o.totals.totalPaise)}</span></div>
            {(o.refundedPaise > 0 || o.refundingPaise > 0) && <div className="flex justify-between"><span>Refunded{o.refundingPaise ? ` (+${inr(o.refundingPaise)} pending)` : ""}</span><span className="num">{inr(o.refundedPaise)}</span></div>}</div></div></div>
        <div className="card"><h2 className="!text-[1.05rem]">Payment</h2>
          <p className="mt-1 text-sm">Razorpay order <span className="mono">{o.razorpayOrderId ?? "-"}</span><br />Payment <span className="mono">{o.razorpayPaymentId ?? "-"}</span> {payment && <>· {payment.method ?? "method unknown"} · <span className="badge badge-warn">{payment.mode}</span></>}</p>
          {o.lastPaymentError && <p className="field-error">Last failure: {o.lastPaymentError}</p>}
          {!!payment?.duplicates.length && <div className="mt-3"><p className="text-sm font-semibold">Duplicate payments</p>{payment.duplicates.map((x) => <DupRow key={x.paymentId} orderId={o._id} dup={x} refunds={refunds} onDone={d.reload} />)}</div>}
          <details className="mt-3 text-sm"><summary className="cursor-pointer">Payment attempts ({payment?.attempts.length ?? 0})</summary><ul className="mt-2 grid gap-1">{payment?.attempts.map((a, i) => <li key={i}><span className="mono">{a.paymentId ?? "-"}</span> · {a.status}{a.errorDescription ? ` · ${a.errorDescription}` : ""} · {a.source} · {fmtTime(a.at)}</li>)}</ul></details></div>
        {!!refunds.length && <div className="card overflow-x-auto !p-0"><table className="table-ca"><thead><tr><th>Refund</th><th>Kind</th><th>Amount</th><th>Status</th><th>By</th><th>When</th></tr></thead><tbody>{refunds.map((r) => <tr key={r._id}><td className="mono text-xs">{r.razorpayRefundId ?? "-"}<div style={{ color: "var(--text-muted)" }}>{r.reason}</div></td><td>{r.kind}</td><td className="num">{inr(r.amountPaise)}</td><td>{r.status}{r.error ? ` (${r.error})` : ""}</td><td>{r.requestedByLabel ?? "dashboard"}</td><td>{fmtTime(r.createdAt)}</td></tr>)}</tbody></table></div>}
        <div className="card"><h2 className="!text-[1.05rem]">History</h2><ul className="mt-2 grid gap-1 text-sm">{[...o.history].reverse().map((h, i) => <li key={i}><span style={{ color: "var(--text-muted)" }}>{fmtTime(h.at)}</span> · <strong>{ORDER_LABEL[h.status] ?? h.status}</strong> {h.note} <span style={{ color: "var(--text-muted)" }}>({h.by})</span></li>)}</ul></div>
      </div>
      <aside className="space-y-4">
        <div className="card text-sm"><h2 className="!text-[1.05rem]">Ship to</h2><address className="not-italic">{o.shippingAddress.name}<br />{o.shippingAddress.line1}{o.shippingAddress.line2 ? `, ${o.shippingAddress.line2}` : ""}<br />{o.shippingAddress.city}, {o.shippingAddress.state} {o.shippingAddress.pin}<br />{o.shippingAddress.phone}</address>
          {o.gstin && <p className="mt-2">GSTIN {o.gstin}</p>}{o.fulfilment?.trackingNumber && <p className="mt-2"><strong>{o.fulfilment.carrier}</strong> {o.fulfilment.trackingNumber}</p>}</div>
        <div className="card text-sm"><h2 className="!text-[1.05rem]">Internal notes</h2>{o.notes.map((n, i) => <p key={i} className="mt-2">{n.text}<br /><span className="text-xs" style={{ color: "var(--text-muted)" }}>{n.by} · {fmtTime(n.at)}</span></p>)}
          <form className="mt-3 flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (note.trim() && await act.run(() => post(`/admin/store/orders/${o._id}/notes`, { text: note }))) { setNote(""); d.reload(); } }}><input className="input" aria-label="Note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" /><button className="btn btn-secondary !h-10" disabled={act.busy}>Add</button></form></div>
      </aside>
    </div>
    {modal === "ship" && <ShipModal o={o} next={next} onClose={() => setModal("")} onDone={done} />}
    {modal === "refund" && <RefundModal o={o} refundable={refundable} onClose={() => setModal("")} onDone={done} />}
    {modal === "cancel" && <CancelModal o={o} onClose={() => setModal("")} onDone={done} />}
  </>);
}

function DupRow({ orderId, dup, refunds, onDone }: { orderId: string; dup: { paymentId: string; amountPaise?: number }; refunds: Detail["refunds"]; onDone: () => void }) {
  const act = useAction(); const done = refunds.find((r) => r.kind === "duplicate" && r.razorpayPaymentId === dup.paymentId && r.status !== "failed");
  return (<div className="mt-1 flex flex-wrap items-center gap-3 text-sm"><span className="mono">{dup.paymentId}</span><span className="num">{dup.amountPaise != null ? inr(dup.amountPaise) : ""}</span>
    {done ? <span className="badge badge-ok">Refund {done.status}</span> : <button className="btn btn-secondary !h-8" disabled={act.busy} onClick={async () => { if (confirm(`Refund duplicate payment ${dup.paymentId}?`) && await act.run(() => post(`/admin/store/orders/${orderId}/refund`, { duplicatePaymentId: dup.paymentId, reason: "Duplicate payment" }, `dup-${dup.paymentId}`))) onDone(); }}>Refund duplicate</button>}
    {act.error && <span className="field-error">{act.error}</span>}</div>);
}

function ShipModal({ o, next, onClose, onDone }: { o: Order; next: string[]; onClose: () => void; onDone: () => void }) {
  const act = useAction(); const [s, setS] = useState(next[0]); const [carrier, setCarrier] = useState(o.fulfilment?.carrier ?? ""); const [tn, setTn] = useState(o.fulfilment?.trackingNumber ?? ""); const [url, setUrl] = useState(o.fulfilment?.trackingUrl ?? ""); const [note, setNote] = useState("");
  return (<Modal title="Update shipping" onClose={onClose}><form className="grid gap-3" onSubmit={async (e) => { e.preventDefault(); if (await act.run(() => post(`/admin/store/orders/${o._id}/fulfilment`, { status: s, ...(carrier && { carrier }), ...(tn && { trackingNumber: tn }), ...(url && { trackingUrl: url }), ...(note && { note }) }))) onDone(); }}>
    <div><label className="label" htmlFor="st">New status</label><select id="st" className="input" value={s} onChange={(e) => setS(e.target.value)}>{next.map((n) => <option key={n} value={n}>{ORDER_LABEL[n]}</option>)}</select></div>
    <div className="grid gap-3 sm:grid-cols-2"><div><label className="label" htmlFor="ca">Carrier</label><input id="ca" className="input" value={carrier} onChange={(e) => setCarrier(e.target.value)} /></div><div><label className="label" htmlFor="tn">Tracking number</label><input id="tn" className="input" value={tn} onChange={(e) => setTn(e.target.value)} /></div></div>
    <div><label className="label" htmlFor="tu">Tracking link (https)</label><input id="tu" className="input" value={url} onChange={(e) => setUrl(e.target.value)} />{act.fields.trackingUrl && <p className="field-error">{act.fields.trackingUrl}</p>}</div>
    <div><label className="label" htmlFor="nt">Note to customer (optional)</label><input id="nt" className="input" value={note} onChange={(e) => setNote(e.target.value)} /></div>
    <ErrorNote msg={act.error} /><p className="text-xs" style={{ color: "var(--text-muted)" }}>Moving to Shipped emails the customer their tracking details. Status cannot go backwards.</p><button className="btn btn-primary" disabled={act.busy}>Save</button></form></Modal>);
}

function RefundModal({ o, refundable, onClose, onDone }: { o: Order; refundable: number; onClose: () => void; onDone: () => void }) {
  const act = useAction(); const key = useIdemKey(); const [amt, setAmt] = useState(toRupees(refundable)); const [reason, setReason] = useState(""); const [back, setBack] = useState<Record<string, number>>({});
  const p = toPaise(amt);
  return (<Modal title={`Refund ${o.orderNumber}`} onClose={onClose}><form className="grid gap-3" onSubmit={async (e) => {
    e.preventDefault(); if (p == null || p < 1 || p > refundable) return;
    const restock = Object.entries(back).filter(([, q]) => q > 0).map(([productId, qty]) => ({ productId, qty }));
    if (!confirm(`Refund ${inr(p)} to the customer's original payment method? This cannot be undone.`)) return;
    if (await act.run(() => post(`/admin/store/orders/${o._id}/refund`, { amountPaise: p, reason, ...(restock.length ? { restock } : {}) }, key.get()))) { key.reset(); onDone(); }
  }}>
    <p className="text-sm">Refundable now: <strong>{inr(refundable)}</strong> of {inr(o.totals.totalPaise)} paid. Leave the amount as is for a full refund.</p>
    <div><label className="label" htmlFor="ra">Amount (₹)</label><input id="ra" className="input" inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} aria-invalid={p == null || p > refundable} />{(p == null || p > refundable || p < 1) && <p className="field-error">Enter an amount up to {inr(refundable)}</p>}</div>
    <div><label className="label" htmlFor="rr">Reason (shown in the audit log)</label><input id="rr" className="input" value={reason} onChange={(e) => setReason(e.target.value)} />{act.fields.reason && <p className="field-error">{act.fields.reason}</p>}</div>
    <fieldset className="grid gap-2"><legend className="label">Put goods back in stock (returns only)</legend>{o.items.map((i) => { const left = i.qty - (i.restockedQty ?? 0); return <label key={i.productId} className="flex items-center justify-between gap-3 text-sm"><span>{i.name}</span><input aria-label={`Restock ${i.name}`} type="number" min={0} max={left} className="input" style={{ width: 80 }} disabled={left <= 0} value={back[i.productId] ?? 0} onChange={(e) => setBack({ ...back, [i.productId]: Math.min(left, Math.max(0, Math.floor(Number(e.target.value) || 0))) })} /></label>; })}</fieldset>
    <ErrorNote msg={act.error} /><button className="btn btn-primary" disabled={act.busy || p == null || p < 1 || p > refundable || reason.trim().length < 3}>{act.busy ? "Refunding..." : "Issue refund"}</button></form></Modal>);
}

function CancelModal({ o, onClose, onDone }: { o: Order; onClose: () => void; onDone: () => void }) {
  const act = useAction(); const key = useIdemKey(); const [reason, setReason] = useState(""); const wasPaid = o.status !== "pending_payment";
  return (<Modal title={`Cancel ${o.orderNumber}`} onClose={onClose}><form className="grid gap-3" onSubmit={async (e) => { e.preventDefault(); if (wasPaid && !confirm("This refunds the full amount and puts the stock back. Continue?")) return; if (await act.run(() => post(`/admin/store/orders/${o._id}/cancel`, { reason }, key.get()))) { key.reset(); onDone(); } }}>
    <p className="text-sm">{wasPaid ? "The customer has paid. Cancelling refunds the full amount through Razorpay and returns the units to stock." : "Not paid yet. Cancelling releases the held stock."}</p>
    <div><label className="label" htmlFor="cr">Reason</label><input id="cr" className="input" value={reason} onChange={(e) => setReason(e.target.value)} />{act.fields.reason && <p className="field-error">{act.fields.reason}</p>}</div>
    <ErrorNote msg={act.error} /><button className="btn btn-primary" disabled={act.busy || reason.trim().length < 3}>Cancel order</button></form></Modal>);
}
