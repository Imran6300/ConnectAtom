"use client";
import Link from "next/link";
import { useState } from "react";
import { PageHeader, useFetch, Loading, Empty } from "@/components/portal/ui";
import { Pager } from "@/components/admin/storeKit";
import { inr } from "@/lib/store/format";

type Row = { id: string; slug: string; sku: string; name: string; status: string; category: string; pricePaise?: number; discountActive: boolean; discountPricePaise?: number; stock: number; reserved: number; available: number; lowStock: boolean };
export default function Page() {
  const [status, setStatus] = useState(""); const [q, setQ] = useState(""); const [page, setPage] = useState(1);
  const l = useFetch<{ total: number; size: number; items: Row[] }>(`/admin/store/products?page=${page}${status ? `&status=${status}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`);
  return (<>
    <PageHeader title="Products" sub="Drafts are invisible. Coming soon is listed without a price. Published products can be bought." action={<Link href="/admin/store/products/new" className="btn btn-primary no-underline">Add product</Link>} />
    <div className="mb-4 flex flex-wrap gap-3"><select aria-label="Status" className="input" style={{ width: 170 }} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All (not archived)</option><option value="published">Published</option><option value="coming-soon">Coming soon</option><option value="draft">Draft</option><option value="archived">Archived</option></select>
      <input aria-label="Search" className="input" style={{ width: 260 }} placeholder="Name, SKU or brand" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
    {l.loading ? <Loading /> : !l.data?.items.length ? <Empty title="No products" text="Add your first product. A product can only be published once it has a verified supplier, price, GST rate, a spec and an image." action={<Link href="/admin/store/products/new" className="btn btn-primary no-underline">Add product</Link>} /> : (
      <div className="card overflow-x-auto !p-0"><table className="table-ca"><thead><tr><th>Product</th><th>Status</th><th className="text-right">Price</th><th className="text-right">Stock</th></tr></thead>
        <tbody>{l.data.items.map((p) => <tr key={p.id}><td><Link href={`/admin/store/products/${p.id}`}>{p.name}</Link><div className="mono text-xs" style={{ color: "var(--text-muted)" }}>{p.sku} · {p.category}</div></td><td><span className={`badge ${p.status === "published" ? "badge-ok" : "badge-warn"}`}>{p.status}</span></td>
          <td className="num text-right">{p.pricePaise ? inr(p.discountActive && p.discountPricePaise ? p.discountPricePaise : p.pricePaise) : "-"}{p.discountActive && <span className="badge badge-ok ml-1">sale</span>}</td>
          <td className="num text-right">{p.available}{p.reserved ? <span style={{ color: "var(--text-muted)" }}> (+{p.reserved} held)</span> : null}{p.lowStock && p.status === "published" && <span className="badge badge-warn ml-1">low</span>}</td></tr>)}</tbody></table></div>)}
    {l.data && <Pager page={page} size={l.data.size} total={l.data.total} set={setPage} />}
  </>);
}
