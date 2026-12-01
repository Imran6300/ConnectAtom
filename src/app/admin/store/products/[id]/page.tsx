"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader, useFetch, Loading, ErrorNote } from "@/components/portal/ui";
import { del, patch, post, useAction } from "@/components/admin/storeKit";
import { toPaise, toRupees } from "@/lib/store/format";

type Cat = { slug: string; name: string };
type P = { id: string; slug: string; sku: string; name: string; brand?: string; category: string; status: string; summary: string; description: string[]; specs: { label: string; value: string; source: string }[]; images: { src: string; alt: string; kind: string }[];
  pricePaise?: number; discountPricePaise?: number; discountEndsAt?: string; gstPercent?: number; stock: number; reserved: number; lowStockThreshold: number; maxPerOrder?: number; shipping?: string; warranty?: string; compatibility?: string[]; supplierVerified: boolean; hsnCode?: string; weightGrams?: number; deletedAt?: string; datasheet?: { href: string; title: string } };
const empty = { slug: "", sku: "", name: "", brand: "", category: "", status: "draft", summary: "", description: "", specs: [] as { label: string; value: string; source: string }[], images: [] as { src: string; alt: string; kind: string }[], price: "", discount: "", discountEnds: "", gst: "18", stock: "0", threshold: "5", maxPerOrder: "", shipping: "", warranty: "", compat: "", verified: false, hsn: "", weight: "", dsHref: "", dsTitle: "" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); const isNew = id === "new"; const router = useRouter();
  const cats = useFetch<Cat[]>("/admin/store/categories"); const cur = useFetch<P>(isNew ? null : `/admin/store/products/${id}`);
  const [f, setF] = useState(empty); const act = useAction(); const [saved, setSaved] = useState(false); const [localErr, setLocalErr] = useState("");
  useEffect(() => { const p = cur.data; if (!p) return; setF({ slug: p.slug, sku: p.sku, name: p.name, brand: p.brand ?? "", category: p.category, status: p.status, summary: p.summary, description: p.description.join("\n\n"), specs: p.specs, images: p.images, price: toRupees(p.pricePaise), discount: toRupees(p.discountPricePaise), discountEnds: p.discountEndsAt ? p.discountEndsAt.slice(0, 10) : "", gst: p.gstPercent != null ? String(p.gstPercent) : "", stock: String(p.stock), threshold: String(p.lowStockThreshold), maxPerOrder: p.maxPerOrder ? String(p.maxPerOrder) : "", shipping: p.shipping ?? "", warranty: p.warranty ?? "", compat: (p.compatibility ?? []).join("\n"), verified: p.supplierVerified, hsn: p.hsnCode ?? "", weight: "", dsHref: p.datasheet?.href ?? "", dsTitle: p.datasheet?.title ?? "" }); }, [cur.data]);
  const set = <K extends keyof typeof empty>(k: K, v: (typeof empty)[K]) => { setF((x) => ({ ...x, [k]: v })); setSaved(false); };
  const err = (k: string) => act.fields[k] && <p className="field-error">{act.fields[k]}</p>;
  if (!isNew && cur.loading) return <Loading />;
  const archived = !!cur.data?.deletedAt;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const price = f.price ? toPaise(f.price) : null, disc = f.discount ? toPaise(f.discount) : null;
    if ((f.price && price == null) || (f.discount && disc == null)) { setLocalErr("Prices are rupees such as 499 or 499.50."); return; } setLocalErr("");
    const body: Record<string, unknown> = {
      slug: f.slug, sku: f.sku, name: f.name, brand: f.brand || undefined, categorySlug: f.category, status: f.status, summary: f.summary, description: f.description.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean),
      specs: f.specs.filter((s) => s.label && s.value), images: f.images.filter((i) => i.src).map((i) => ({ url: i.src, alt: i.alt, kind: i.kind })), pricePaise: price, discountPricePaise: disc, ...(f.discountEnds ? { discountEndsAt: new Date(f.discountEnds + "T23:59:59").toISOString() } : {}),
      gstPercent: f.gst === "" ? null : Number(f.gst), lowStockThreshold: Number(f.threshold || 5), maxPerOrder: f.maxPerOrder ? Number(f.maxPerOrder) : null, shipping: f.shipping || undefined, warranty: f.warranty || undefined,
      compatibility: f.compat.split("\n").map((s) => s.trim()).filter(Boolean), supplierVerified: f.verified, hsnCode: f.hsn || undefined, ...(f.dsHref ? { datasheet: { href: f.dsHref, title: f.dsTitle || "Datasheet" } } : {}),
    };
    if (isNew) body.stock = Number(f.stock || 0);
    const r = await act.run(() => (isNew ? post<P>("/admin/store/products", body) : patch<P>(`/admin/store/products/${id}`, body)));
    if (r) { setSaved(true); if (isNew) router.replace(`/admin/store/products/${r.id}`); else cur.reload(); }
  }

  const inp = (k: keyof typeof empty, label: string, o: React.InputHTMLAttributes<HTMLInputElement> = {}) => (<div><label className="label" htmlFor={`f-${k}`}>{label}</label><input id={`f-${k}`} className="input" value={String(f[k] ?? "")} onChange={(e) => set(k, e.target.value as never)} {...o} />{err(k === "category" ? "categorySlug" : k === "price" ? "pricePaise" : k === "discount" ? "discountPricePaise" : k === "gst" ? "gstPercent" : k === "verified" ? "supplierVerified" : k)}</div>);
  return (<>
    <PageHeader title={isNew ? "New product" : f.name || "Product"} sub={isNew ? "Save as a draft first; publish when everything is verified." : `SKU ${f.sku} · ${archived ? "archived" : f.status}`} />
    <p className="mb-4 text-sm"><Link href="/admin/store/products">&larr; All products</Link>{!isNew && f.slug && f.status !== "draft" && <> · <Link href={`/store/${f.slug}`} target="_blank">View on site</Link></>}</p>
    {archived && <div className="card mb-4"><p>This product is archived (hidden everywhere). <button className="btn btn-secondary !h-9 ml-2" onClick={async () => { if (await act.run(() => post(`/admin/store/products/${id}/restore`))) cur.reload(); }}>Restore</button></p></div>}
    <form onSubmit={save} className="grid gap-6" noValidate>
      <section className="card grid gap-3 sm:grid-cols-2"><h2 className="!text-[1.05rem] sm:col-span-2">Basics</h2>
        {inp("name", "Name")}{inp("brand", "Brand (optional)")}{inp("sku", "SKU (letters, digits, . _ -)")}{inp("slug", "URL slug (lowercase-with-hyphens)", { disabled: !isNew && f.status === "published" })}
        <div><label className="label" htmlFor="f-cat">Category</label><select id="f-cat" className="input" value={f.category} onChange={(e) => set("category", e.target.value)}><option value="">Select</option>{cats.data?.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>{err("categorySlug")}</div>
        <div><label className="label" htmlFor="f-status">Status</label><select id="f-status" className="input" value={f.status} onChange={(e) => set("status", e.target.value)}><option value="draft">Draft (hidden)</option><option value="coming-soon">Coming soon (no price, not buyable)</option><option value="published">Published (buyable)</option></select>{err("status")}</div>
        <div className="sm:col-span-2"><label className="label" htmlFor="f-summary">Summary (30 to 200 characters)</label><input id="f-summary" className="input" maxLength={200} value={f.summary} onChange={(e) => set("summary", e.target.value)} />{err("summary")}</div>
        <div className="sm:col-span-2"><label className="label" htmlFor="f-desc">Description (blank line between paragraphs)</label><textarea id="f-desc" className="input" rows={5} value={f.description} onChange={(e) => set("description", e.target.value)} />{err("description")}</div></section>
      <section className="card grid gap-3 sm:grid-cols-3"><h2 className="!text-[1.05rem] sm:col-span-3">Price (excluding GST)</h2>
        {inp("price", "Price (₹)", { inputMode: "decimal" })}{inp("discount", "Sale price (₹, optional)", { inputMode: "decimal" })}{inp("discountEnds", "Sale ends (optional)", { type: "date" })}
        {inp("gst", "GST %", { inputMode: "decimal" })}{inp("hsn", "HSN code (optional)")}{inp("maxPerOrder", "Max per order (optional)", { inputMode: "numeric" })}</section>
      <section className="card grid gap-3 sm:grid-cols-3"><h2 className="!text-[1.05rem] sm:col-span-3">Stock</h2>
        {isNew ? inp("stock", "Opening stock", { inputMode: "numeric" }) : <div><p className="label">On shelf / held</p><p className="num">{cur.data?.stock} / {cur.data?.reserved}</p><p className="text-xs" style={{ color: "var(--text-muted)" }}>Change stock in <Link href="/admin/store/inventory">Inventory</Link> so it is logged.</p></div>}
        {inp("threshold", "Low-stock alert level", { inputMode: "numeric" })}</section>
      <section className="card space-y-3"><h2 className="!text-[1.05rem]">Specifications (verified only)</h2>
        {f.specs.map((s, i) => <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_140px_auto]"><input aria-label="Label" className="input" placeholder="Label" value={s.label} onChange={(e) => set("specs", f.specs.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} /><input aria-label="Value" className="input" placeholder="Value" value={s.value} onChange={(e) => set("specs", f.specs.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
          <select aria-label="Source" className="input" value={s.source} onChange={(e) => set("specs", f.specs.map((x, j) => (j === i ? { ...x, source: e.target.value } : x)))}><option value="datasheet">Datasheet</option><option value="measured">Measured</option><option value="supplier">Supplier</option></select><button type="button" className="btn btn-secondary !h-10" onClick={() => set("specs", f.specs.filter((_, j) => j !== i))}>Remove</button></div>)}
        <button type="button" className="btn btn-secondary !h-9" onClick={() => set("specs", [...f.specs, { label: "", value: "", source: "datasheet" }])}>Add specification</button>{err("specs")}</section>
      <section className="card space-y-3"><h2 className="!text-[1.05rem]">Images</h2><p className="text-xs" style={{ color: "var(--text-muted)" }}>Use an https link (for example Cloudinary) or a site path such as /store/board.webp. Describe each image (8+ characters) for accessibility.</p>
        {f.images.map((im, i) => <div key={i} className="grid gap-2 sm:grid-cols-[1.4fr_1.4fr_110px_auto]"><input aria-label="Image URL" className="input" placeholder="https://..." value={im.src} onChange={(e) => set("images", f.images.map((x, j) => (j === i ? { ...x, src: e.target.value } : x)))} /><input aria-label="Alt text" className="input" placeholder="Describe the image" value={im.alt} onChange={(e) => set("images", f.images.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))} />
          <select aria-label="Kind" className="input" value={im.kind} onChange={(e) => set("images", f.images.map((x, j) => (j === i ? { ...x, kind: e.target.value } : x)))}><option value="photo">Photo</option><option value="render">Render</option></select><button type="button" className="btn btn-secondary !h-10" onClick={() => set("images", f.images.filter((_, j) => j !== i))}>Remove</button></div>)}
        <button type="button" className="btn btn-secondary !h-9" onClick={() => set("images", [...f.images, { src: "", alt: "", kind: "photo" }])}>Add image</button>{err("images")}</section>
      <section className="card grid gap-3 sm:grid-cols-2"><h2 className="!text-[1.05rem] sm:col-span-2">Shipping, warranty, compatibility</h2>{inp("shipping", "Shipping note")}{inp("warranty", "Warranty note")}{inp("dsHref", "Datasheet link (https or /path)")}{inp("dsTitle", "Datasheet title")}
        <div className="sm:col-span-2"><label className="label" htmlFor="f-compat">Compatibility (one per line, only combinations you tested)</label><textarea id="f-compat" className="input" rows={3} value={f.compat} onChange={(e) => set("compat", e.target.value)} /></div></section>
      <section className="card"><label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={f.verified} onChange={(e) => set("verified", e.target.checked)} /> <span><strong>Supplier verified.</strong> I have confirmed sourcing, price and specifications. Required to publish.</span></label>{err("supplierVerified")}</section>
      <div className="flex flex-wrap items-center gap-3"><button className="btn btn-primary" disabled={act.busy || archived}>{act.busy ? "Saving..." : isNew ? "Create product" : "Save changes"}</button>{saved && <span role="status" className="text-sm" style={{ color: "var(--ok-text)" }}>Saved.</span>}<ErrorNote msg={localErr || act.error} />
        {!isNew && !archived && <button type="button" className="btn btn-secondary ml-auto" onClick={async () => { if (confirm("Archive this product? It disappears from the store; past orders keep their details.") && await act.run(() => del(`/admin/store/products/${id}`))) router.push("/admin/store/products"); }}>Archive</button>}</div>
    </form>
  </>);
}
