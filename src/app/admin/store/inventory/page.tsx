"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader, useFetch, Loading, Empty, Modal, ErrorNote, fmtTime } from "@/components/portal/ui";
import { Pager, patch, post, useAction } from "@/components/admin/storeKit";

type Row = { id: string; sku: string; name: string; status: string; stock: number; reserved: number; available: number; lowStockThreshold: number; lowStock: boolean };
type Move = { _id: string; type: string; stockDelta: number; reservedDelta: number; stockAfter?: number; orderNumber?: string; reason?: string; by?: string; at: string };

function Inner() {
  const sp = useSearchParams(); const [low, setLow] = useState(sp.get("low") === "1"); const [q, setQ] = useState(""); const [page, setPage] = useState(1);
  const l = useFetch<{ total: number; size: number; items: Row[] }>(`/admin/store/inventory?page=${page}${low ? "&low=1" : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`);
  const [adj, setAdj] = useState<Row | null>(null); const [hist, setHist] = useState<Row | null>(null);
  return (<>
    <PageHeader title="Inventory" sub="Available = on shelf minus units held by checkouts in progress. Every change is logged." />
    <div className="mb-4 flex flex-wrap items-center gap-3"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={low} onChange={(e) => { setLow(e.target.checked); setPage(1); }} /> Low stock only</label><input aria-label="Search" className="input" style={{ width: 260 }} placeholder="Name or SKU" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
    {l.loading ? <Loading /> : !l.data?.items.length ? <Empty title={low ? "Nothing is low on stock" : "No products yet"} action={<Link href="/admin/store/products/new" className="btn btn-primary no-underline">Add product</Link>} /> : (
      <div className="card overflow-x-auto !p-0"><table className="table-ca"><thead><tr><th>Product</th><th className="text-right">On shelf</th><th className="text-right">Held</th><th className="text-right">Available</th><th className="text-right">Alert at</th><th /></tr></thead>
        <tbody>{l.data.items.map((r) => <tr key={r.id}><td><Link href={`/admin/store/products/${r.id}`}>{r.name}</Link><div className="mono text-xs" style={{ color: "var(--text-muted)" }}>{r.sku} · {r.status}</div></td><td className="num text-right">{r.stock}</td><td className="num text-right">{r.reserved}</td>
          <td className="num text-right">{r.available} {r.lowStock && <span className="badge badge-warn ml-1">{r.available === 0 ? "out" : "low"}</span>}</td><td className="num text-right">{r.lowStockThreshold}</td>
          <td className="whitespace-nowrap text-right"><button className="btn btn-secondary !h-8" onClick={() => setAdj(r)}>Adjust</button> <button className="btn btn-secondary !h-8" onClick={() => setHist(r)}>History</button></td></tr>)}</tbody></table></div>)}
    {l.data && <Pager page={page} size={l.data.size} total={l.data.total} set={setPage} />}
    {adj && <Adjust row={adj} onClose={() => setAdj(null)} onDone={() => { setAdj(null); l.reload(); }} />}
    {hist && <History row={hist} onClose={() => setHist(null)} />}
  </>);
}
function Adjust({ row, onClose, onDone }: { row: Row; onClose: () => void; onDone: () => void }) {
  const act = useAction(); const [mode, setMode] = useState<"delta" | "set">("delta"); const [n, setN] = useState(""); const [reason, setReason] = useState(""); const [thr, setThr] = useState(String(row.lowStockThreshold));
  const num = Number(n); const ok = n !== "" && Number.isInteger(num) && (mode === "delta" ? row.stock + num >= row.reserved : num >= row.reserved) && reason.trim().length >= 3;
  return (<Modal title={`Adjust ${row.sku}`} onClose={onClose}><form className="grid gap-3" onSubmit={async (e) => { e.preventDefault(); if (await act.run(async () => { await post(`/admin/store/inventory/${row.id}/adjust`, mode === "delta" ? { delta: num, reason } : { set: num, reason }); if (Number(thr) !== row.lowStockThreshold) await patch(`/admin/store/inventory/${row.id}`, { lowStockThreshold: Number(thr) }); return true; })) onDone(); }}>
    <p className="text-sm">On shelf {row.stock}, held by checkouts {row.reserved}. Stock cannot drop below the held units.</p>
    <div className="flex gap-4 text-sm"><label><input type="radio" checked={mode === "delta"} onChange={() => setMode("delta")} /> Add or remove</label><label><input type="radio" checked={mode === "set"} onChange={() => setMode("set")} /> Set to exact count</label></div>
    <div><label className="label" htmlFor="n">{mode === "delta" ? "Change (+ received, - lost)" : "Counted stock"}</label><input id="n" className="input" inputMode="numeric" value={n} onChange={(e) => setN(e.target.value)} /></div>
    <div><label className="label" htmlFor="r">Reason</label><input id="r" className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. goods received, stock count" /></div>
    <div><label className="label" htmlFor="t">Low-stock alert level</label><input id="t" className="input" inputMode="numeric" value={thr} onChange={(e) => setThr(e.target.value)} /></div>
    <ErrorNote msg={act.error} /><button className="btn btn-primary" disabled={act.busy || !ok}>Save</button></form></Modal>);
}
function History({ row, onClose }: { row: Row; onClose: () => void }) {
  const m = useFetch<Move[]>(`/admin/store/inventory/${row.id}/movements`);
  return (<Modal title={`History: ${row.sku}`} onClose={onClose}>{m.loading ? <Loading /> : <div className="max-h-96 overflow-auto"><table className="table-ca"><thead><tr><th>When</th><th>Type</th><th className="text-right">Stock</th><th className="text-right">Held</th><th>Note</th></tr></thead><tbody>{m.data?.map((x) => <tr key={x._id}><td>{fmtTime(x.at)}</td><td>{x.type}</td><td className="num text-right">{x.stockDelta || ""}</td><td className="num text-right">{x.reservedDelta || ""}</td><td className="text-xs">{x.orderNumber ?? ""} {x.reason ?? ""} {x.by ?? ""}</td></tr>)}</tbody></table></div>}</Modal>);
}
export default function Page() { return <Suspense fallback={<Loading />}><Inner /></Suspense>; }
