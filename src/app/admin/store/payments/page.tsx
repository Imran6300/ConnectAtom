"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader, useFetch, Loading, Empty, fmtTime } from "@/components/portal/ui";
import { Pager } from "@/components/admin/storeKit";
import { inr } from "@/lib/store/format";

type Pay = { _id: string; orderId: string; orderNumber: string; razorpayOrderId: string; razorpayPaymentId?: string; amountPaise: number; mode: string; status: string; method?: string; refundedPaise?: number; createdAt: string; duplicates: unknown[]; attempts: { status: string }[] };
type Ref = { _id: string; orderId: string; orderNumber: string; kind: string; amountPaise: number; status: string; source: string; reason?: string; createdAt: string; error?: string };
type Evt = { _id: string; event: string; status: string; result?: string; error?: string; attempts: number; receivedAt: string; razorpayPaymentId?: string };

function Inner() {
  const sp = useSearchParams(); const [tab, setTab] = useState<"payments" | "refunds" | "webhooks">("payments"); const [issues, setIssues] = useState(sp.get("issues") === "1"); const [page, setPage] = useState(1); const [q, setQ] = useState("");
  const pays = useFetch<{ total: number; size: number; items: Pay[] }>(tab === "payments" ? `/admin/store/payments?page=${page}${issues ? "&issues=1" : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}` : null);
  const refs = useFetch<{ items: Ref[] }>(tab === "refunds" ? `/admin/store/refunds?page=${page}` : null); const evts = useFetch<Evt[]>(tab === "webhooks" ? "/admin/store/webhook-events" : null);
  return (<>
    <PageHeader title="Payments" sub="Every Razorpay payment, refund and webhook delivery, with problems surfaced." />
    <div role="tablist" className="mb-4 flex gap-2">{(["payments", "refunds", "webhooks"] as const).map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`btn ${tab === t ? "btn-primary" : "btn-secondary"} !h-9`} onClick={() => { setTab(t); setPage(1); }}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>
    {tab === "payments" && <>
      <div className="mb-4 flex flex-wrap items-center gap-3"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={issues} onChange={(e) => { setIssues(e.target.checked); setPage(1); }} /> Problems only (duplicates, amount mismatch, bad signature)</label><input aria-label="Search" className="input" style={{ width: 260 }} placeholder="Order or Razorpay id" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
      {pays.loading ? <Loading /> : !pays.data?.items.length ? <Empty title="No payments" /> : <div className="card overflow-x-auto !p-0"><table className="table-ca"><thead><tr><th>Order</th><th>Razorpay</th><th className="text-right">Amount</th><th>Status</th><th>Mode</th><th>When</th></tr></thead>
        <tbody>{pays.data.items.map((p) => <tr key={p._id}><td><Link className="mono" href={`/admin/store/orders/${p.orderId}`}>{p.orderNumber}</Link></td><td className="mono text-xs">{p.razorpayOrderId}<div style={{ color: "var(--text-muted)" }}>{p.razorpayPaymentId ?? ""}</div></td><td className="num text-right">{inr(p.amountPaise)}{!!p.refundedPaise && <div className="text-xs">refunded {inr(p.refundedPaise)}</div>}</td>
          <td>{p.status}{p.duplicates.length > 0 && <span className="badge badge-crit ml-1">duplicate</span>}{p.attempts.some((a) => a.status === "amount_mismatch") && <span className="badge badge-crit ml-1">mismatch</span>}{p.attempts.some((a) => a.status === "signature_invalid") && <span className="badge badge-warn ml-1">bad signature</span>}</td><td>{p.mode}</td><td>{fmtTime(p.createdAt)}</td></tr>)}</tbody></table></div>}
      {pays.data && <Pager page={page} size={pays.data.size} total={pays.data.total} set={setPage} />}</>}
    {tab === "refunds" && (refs.loading ? <Loading /> : !refs.data?.items.length ? <Empty title="No refunds" /> : <div className="card overflow-x-auto !p-0"><table className="table-ca"><thead><tr><th>Order</th><th>Kind</th><th className="text-right">Amount</th><th>Status</th><th>Source</th><th>When</th></tr></thead><tbody>{refs.data.items.map((r) => <tr key={r._id}><td><Link className="mono" href={`/admin/store/orders/${r.orderId}`}>{r.orderNumber}</Link></td><td>{r.kind}</td><td className="num text-right">{inr(r.amountPaise)}</td><td>{r.status}{r.error ? ` (${r.error})` : ""}</td><td>{r.source}{r.reason ? <div className="text-xs" style={{ color: "var(--text-muted)" }}>{r.reason}</div> : null}</td><td>{fmtTime(r.createdAt)}</td></tr>)}</tbody></table></div>)}
    {tab === "webhooks" && (evts.loading ? <Loading /> : !evts.data?.length ? <Empty title="No webhook deliveries yet" text="Add the webhook URL in the Razorpay dashboard (see the setup guide). Deliveries appear here." /> : <div className="card overflow-x-auto !p-0"><table className="table-ca"><thead><tr><th>Received</th><th>Event</th><th>Status</th><th>Result</th><th className="text-right">Tries</th></tr></thead><tbody>{evts.data.map((e) => <tr key={e._id}><td>{fmtTime(e.receivedAt)}</td><td className="mono text-xs">{e.event}<div style={{ color: "var(--text-muted)" }}>{e.razorpayPaymentId ?? ""}</div></td><td><span className={`badge ${e.status === "failed" ? "badge-crit" : e.status === "processed" ? "badge-ok" : "badge-warn"}`}>{e.status}</span></td><td className="text-xs">{e.result ?? e.error}</td><td className="num text-right">{e.attempts}</td></tr>)}</tbody></table></div>)}
  </>);
}
export default function Page() { return <Suspense fallback={<Loading />}><Inner /></Suspense>; }
