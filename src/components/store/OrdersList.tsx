"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Band } from "@/components/ui/primitives";
import { listOrders } from "@/lib/store/client";
import { toApiError } from "@/lib/api";
import { inr, ORDER_LABEL, orderTone } from "@/lib/store/format";
import type { PublicOrder } from "@/lib/store/types";

export function OrdersList() {
  const [page, setPage] = useState(1); const [data, setData] = useState<{ total: number; size: number; items: PublicOrder[] } | null>(null); const [err, setErr] = useState(""); const [anon, setAnon] = useState(false);
  useEffect(() => { listOrders(page).then(setData).catch((e) => { const a = toApiError(e); if (a.status === 401) setAnon(true); else setErr(a.message); }); }, [page]);
  return (
    <Band>
      <h1 className="mb-6">Your orders</h1>
      {anon ? <div className="card max-w-xl"><p>Sign in to see your order history. Bought as a guest? Open the link in your confirmation email.</p><Link className="btn btn-primary mt-4 no-underline" href="/login?next=/account/orders">Sign in</Link></div>
        : err ? <p className="field-error" role="alert">{err}</p> : !data ? <p role="status">Loading...</p> : !data.items.length ? <div className="card max-w-xl"><p>No orders yet.</p><Link className="btn btn-primary mt-4 no-underline" href="/store">Go to the store</Link></div> : (
          <>
            <ul className="grid gap-3">{data.items.map((o) => (
              <li key={o.orderNumber}><Link href={`/account/orders/${o.orderNumber}`} className="card hover-lift flex flex-wrap items-center justify-between gap-3 no-underline" style={{ color: "inherit" }}>
                <div><p className="mono text-sm">{o.orderNumber}</p><p className="text-xs" style={{ color: "var(--text-muted)" }}>{new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · {o.items.reduce((a, i) => a + i.qty, 0)} item(s)</p></div>
                <div className="flex items-center gap-3"><span className={`badge ${orderTone(o.status)}`}>{ORDER_LABEL[o.status]}</span><span className="num font-semibold">{inr(o.totals.totalPaise)}</span></div></Link></li>))}</ul>
            {data.total > data.size && <div className="mt-4 flex items-center gap-3 text-sm"><button className="btn btn-secondary !h-9" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>Page {page}<button className="btn btn-secondary !h-9" disabled={page * data.size >= data.total} onClick={() => setPage(page + 1)}>Next</button></div>}
          </>)}
    </Band>
  );
}
