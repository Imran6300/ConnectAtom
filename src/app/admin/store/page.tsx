"use client";
import Link from "next/link";
import { PageHeader, Stat, useFetch, Loading, ErrorNote } from "@/components/portal/ui";
import { inr, ORDER_LABEL } from "@/lib/store/format";

type Summary = { ordersByStatus: { _id: string; n: number }[]; today: { gross: number; refunded: number; n: number }; last30Days: { gross: number; refunded: number; n: number }; lowStock: number; flaggedOrders: number; productsByStatus: { _id: string; n: number }[]; payments: { enabled: boolean; mode: string; reason: string } };

export default function Page() {
  const s = useFetch<Summary>("/admin/store/summary");
  if (s.loading) return <Loading />; if (!s.data) return <ErrorNote msg={s.error || "Could not load"} />;
  const d = s.data; const by = (k: string) => d.ordersByStatus.find((x) => x._id === k)?.n ?? 0;
  return (<>
    <PageHeader title="Store" sub="Orders, money and stock at a glance." />
    <div className="card mb-4 flex flex-wrap items-center gap-3"><strong>Payments:</strong>
      {d.payments.enabled ? <span className={`badge ${d.payments.mode === "live" ? "badge-crit" : "badge-warn"}`}>{d.payments.mode === "live" ? "LIVE: real money" : "Razorpay TEST mode (no real money)"}</span> : <span className="badge badge-crit">Off</span>}
      {!d.payments.enabled && <span className="text-sm">{d.payments.reason}</span>}</div>
    <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Stat label="Revenue today" value={inr(d.today.gross - d.today.refunded)} sub={`${d.today.n} paid order(s)`} />
      <Stat label="Revenue, 30 days" value={inr(d.last30Days.gross - d.last30Days.refunded)} sub={`${d.last30Days.n} paid, ${inr(d.last30Days.refunded)} refunded`} />
      <Stat label="Needs attention" value={d.flaggedOrders} tone={d.flaggedOrders ? "crit" : "ok"} sub="refund needed, duplicate or mismatch" />
      <Stat label="Low stock" value={d.lowStock} tone={d.lowStock ? "warn" : "ok"} sub="products at or below alert level" />
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="card"><h2 className="!text-[1.05rem]">Orders by status</h2><ul className="mt-2 grid gap-1 text-sm">{Object.keys(ORDER_LABEL).map((k) => <li key={k} className="flex justify-between"><Link href={`/admin/store/orders?status=${k}`}>{ORDER_LABEL[k]}</Link><span className="num">{by(k)}</span></li>)}</ul></div>
      <div className="card"><h2 className="!text-[1.05rem]">Shortcuts</h2><ul className="mt-2 grid gap-2 text-sm">
        <li><Link href="/admin/store/orders?flagged=1">Orders needing attention ({d.flaggedOrders})</Link></li><li><Link href="/admin/store/inventory?low=1">Low-stock products ({d.lowStock})</Link></li>
        <li><Link href="/admin/store/products/new">Add a product</Link></li><li><Link href="/admin/store/payments?issues=1">Payment problems</Link></li></ul></div>
    </div>
  </>);
}
