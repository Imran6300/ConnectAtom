"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader, useFetch, Loading, Empty, fmtTime } from "@/components/portal/ui";
import { Pager } from "@/components/admin/storeKit";
import { inr, ORDER_LABEL, PAY_LABEL, orderTone } from "@/lib/store/format";

type Row = { _id: string; orderNumber: string; status: string; paymentStatus: string; createdAt: string; customer: { name: string; email: string }; totals: { totalPaise: number }; flags?: string[] };
function Inner() {
  const sp = useSearchParams();
  const [status, setStatus] = useState(sp.get("status") ?? ""); const [pay, setPay] = useState(""); const [flagged, setFlagged] = useState(sp.get("flagged") === "1"); const [q, setQ] = useState(""); const [page, setPage] = useState(1);
  const url = `/admin/store/orders?page=${page}${status ? `&status=${status}` : ""}${pay ? `&paymentStatus=${pay}` : ""}${flagged ? "&flagged=1" : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
  const l = useFetch<{ total: number; size: number; items: Row[] }>(url);
  return (<>
    <PageHeader title="Store orders" sub="Newest first. Expired checkouts are hidden unless you pick the Expired status." />
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <select aria-label="Status" className="input" style={{ width: 170 }} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{Object.entries(ORDER_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <select aria-label="Payment" className="input" style={{ width: 170 }} value={pay} onChange={(e) => { setPay(e.target.value); setPage(1); }}><option value="">Any payment</option>{Object.entries(PAY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={flagged} onChange={(e) => { setFlagged(e.target.checked); setPage(1); }} /> Needs attention</label>
      <input aria-label="Search" className="input" style={{ width: 260 }} placeholder="Order no, email, name, Razorpay id" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
    </div>
    {l.loading ? <Loading /> : !l.data?.items.length ? <Empty title="No orders" /> : (
      <div className="card overflow-x-auto !p-0"><table className="table-ca"><thead><tr><th>Order</th><th>Customer</th><th>Placed</th><th>Status</th><th>Payment</th><th className="text-right">Total</th></tr></thead>
        <tbody>{l.data.items.map((o) => <tr key={o._id}><td><Link href={`/admin/store/orders/${o._id}`} className="mono">{o.orderNumber}</Link>{!!o.flags?.length && <span className="badge badge-crit ml-2" title={o.flags.join(", ")}>!</span>}</td><td>{o.customer.name}<div className="text-xs" style={{ color: "var(--text-muted)" }}>{o.customer.email}</div></td><td>{fmtTime(o.createdAt)}</td>
          <td><span className={`badge ${orderTone(o.status)}`}>{ORDER_LABEL[o.status]}</span></td><td>{PAY_LABEL[o.paymentStatus]}</td><td className="num text-right">{inr(o.totals.totalPaise)}</td></tr>)}</tbody></table></div>)}
    {l.data && <Pager page={page} size={l.data.size} total={l.data.total} set={setPage} />}
  </>);
}
export default function Page() { return <Suspense fallback={<Loading />}><Inner /></Suspense>; }
