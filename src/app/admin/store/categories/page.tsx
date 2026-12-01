"use client";
import { useState } from "react";
import { PageHeader, useFetch, Loading, Modal, ErrorNote } from "@/components/portal/ui";
import { del, patch, post, useAction } from "@/components/admin/storeKit";

type Cat = { _id: string; slug: string; name: string; description?: string; order: number; active: boolean; productCount: number };
export default function Page() {
  const l = useFetch<Cat[]>("/admin/store/categories"); const [edit, setEdit] = useState<Cat | "new" | null>(null); const act = useAction();
  return (<>
    <PageHeader title="Categories" sub="The slug is permanent (products and URLs point at it). Hide a category instead of deleting it if it still has products." action={<button className="btn btn-primary" onClick={() => setEdit("new")}>Add category</button>} />
    <ErrorNote msg={act.error} />
    {l.loading ? <Loading /> : <div className="card overflow-x-auto !p-0"><table className="table-ca"><thead><tr><th>Order</th><th>Name</th><th>Slug</th><th className="text-right">Products</th><th>Visible</th><th /></tr></thead>
      <tbody>{l.data?.map((c) => <tr key={c._id}><td className="num">{c.order}</td><td>{c.name}</td><td className="mono text-xs">{c.slug}</td><td className="num text-right">{c.productCount}</td><td>{c.active ? <span className="badge badge-ok">Yes</span> : <span className="badge badge-warn">Hidden</span>}</td>
        <td className="whitespace-nowrap text-right"><button className="btn btn-secondary !h-8" onClick={() => setEdit(c)}>Edit</button> <button className="btn btn-secondary !h-8" disabled={c.productCount > 0 || act.busy} title={c.productCount ? "Move or archive its products first" : ""} onClick={async () => { if (confirm(`Delete category "${c.name}"?`) && await act.run(() => del(`/admin/store/categories/${c._id}`))) l.reload(); }}>Delete</button></td></tr>)}</tbody></table></div>}
    {edit && <Form cat={edit === "new" ? null : edit} onClose={() => setEdit(null)} onDone={() => { setEdit(null); l.reload(); }} />}
  </>);
}
function Form({ cat, onClose, onDone }: { cat: Cat | null; onClose: () => void; onDone: () => void }) {
  const act = useAction(); const [f, setF] = useState({ slug: cat?.slug ?? "", name: cat?.name ?? "", description: cat?.description ?? "", order: String(cat?.order ?? 100), active: cat?.active ?? true });
  return (<Modal title={cat ? "Edit category" : "New category"} onClose={onClose}><form className="grid gap-3" onSubmit={async (e) => { e.preventDefault(); const body = { name: f.name, description: f.description || undefined, order: Number(f.order), active: f.active }; if (await act.run(() => (cat ? patch(`/admin/store/categories/${cat._id}`, body) : post("/admin/store/categories", { slug: f.slug, ...body })))) onDone(); }}>
    <div><label className="label" htmlFor="cs">Slug</label><input id="cs" className="input" disabled={!!cat} value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value.toLowerCase() })} />{act.fields.slug && <p className="field-error">{act.fields.slug}</p>}</div>
    <div><label className="label" htmlFor="cn">Name</label><input id="cn" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />{act.fields.name && <p className="field-error">{act.fields.name}</p>}</div>
    <div><label className="label" htmlFor="cd">Description</label><input id="cd" className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
    <div className="grid grid-cols-2 gap-3"><div><label className="label" htmlFor="co">Sort order</label><input id="co" className="input" inputMode="numeric" value={f.order} onChange={(e) => setF({ ...f, order: e.target.value })} /></div><label className="mt-7 flex items-center gap-2 text-sm"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Visible in the store</label></div>
    <ErrorNote msg={act.error} /><button className="btn btn-primary" disabled={act.busy}>Save</button></form></Modal>);
}
