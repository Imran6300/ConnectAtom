"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PageHeader, useFetch, Loading, Empty, ago } from "@/components/portal/ui";
import { SERVICE_OPTIONS } from "@/lib/enquiry/options";

type Lead = {
  _id: string; reference?: string; kind: string; stage: string; score: number; company?: string; productSlug?: string; overdue: boolean; followUpOverdue?: boolean; createdAt: string; nextFollowUpAt?: string; country?: string; attachmentCount?: number;
  service?: { slug: string; name: string }; contact: { name: string; phone?: string; email?: string }; origin?: { pagePath?: string; source?: string }; ownerId?: { _id: string; name: string } | null;
};
type Staff = { id: string; name: string; staffRole: string };
const STAGES = ["", "new", "contacted", "qualified", "quoted", "won", "lost", "pilot", "nurture"];
const KINDS = ["", "service", "quote", "pilot", "callback", "datasheet", "contact"];
const SOURCES = ["", "organic", "direct", "referral", "meta", "whatsapp", "partner", "other"];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : "-");

export default function Page() {
  const [f, setF] = useState({ stage: "", kind: "", service: "", source: "", assignee: "", followUp: "", from: "", to: "", sort: "recent" });
  const [q, setQ] = useState(""); const [dq, setDq] = useState(""); const [page, setPage] = useState(1);
  useEffect(() => { const t = setTimeout(() => { setDq(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  const staff = useFetch<Staff[]>("/admin/staff");
  const qs = useMemo(() => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(f)) if (v) p.set(k, v);
    if (dq) p.set("q", dq);
    return p;
  }, [f, dq]);
  const l = useFetch<{ total: number; size: number; items: Lead[] }>(`/admin/leads?${new URLSearchParams({ ...Object.fromEntries(qs), page: String(page) })}`);
  const set = (k: keyof typeof f, v: string) => { setF({ ...f, [k]: v }); setPage(1); };
  const pages = l.data ? Math.max(1, Math.ceil(l.data.total / l.data.size)) : 1;
  const active = [...qs.keys()].filter((k) => k !== "sort").length > 0;
  const exportHref = `/api/admin/leads/export.csv?${qs.toString()}`;
  const Sel = ({ label, k, opts }: { label: string; k: keyof typeof f; opts: [string, string][] }) => (
    <label className="grid gap-1 text-xs" style={{ color: "var(--text-muted)" }}>{label}<select className="input !h-10" value={f[k]} onChange={(e) => set(k, e.target.value)}>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
  );
  return (<>
    <PageHeader title="Leads" sub="Service enquiries and product leads. Red means new and past the reply target, or a follow-up that is overdue." action={<a className="btn btn-secondary !h-10 no-underline" href={exportHref} download data-testid="csv-export">Export CSV</a>} />
    <div className="card mb-4 grid gap-3">
      <label className="grid gap-1 text-xs" style={{ color: "var(--text-muted)" }}>Search<input aria-label="Search" className="input !h-10" placeholder="Name, email, phone, company, reference or service" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 [&_label]:min-w-0 [&_input]:w-full [&_input]:min-w-0 [&_select]:min-w-0">
        <Sel label="Status" k="stage" opts={STAGES.map((s) => [s, s ? cap(s) : "All statuses"])} />
        <Sel label="Type" k="kind" opts={KINDS.map((s) => [s, s ? cap(s) : "All types"])} />
        <Sel label="Service" k="service" opts={[["", "All services"], ...SERVICE_OPTIONS.map((s) => [s.slug, s.name] as [string, string])]} />
        <Sel label="Source" k="source" opts={SOURCES.map((s) => [s, s ? cap(s) : "All sources"])} />
        <Sel label="Assigned to" k="assignee" opts={[["", "Anyone"], ["unassigned", "Unassigned"], ...(staff.data ?? []).map((s) => [s.id, s.name] as [string, string])]} />
        <Sel label="Follow-up" k="followUp" opts={[["", "Any"], ["overdue", "Overdue"], ["today", "Due today or earlier"], ["set", "Has a date"], ["none", "No date"]]} />
        <label className="grid gap-1 text-xs" style={{ color: "var(--text-muted)" }}>Received from<input type="date" className="input !h-10" value={f.from} onChange={(e) => set("from", e.target.value)} /></label>
        <label className="grid gap-1 text-xs" style={{ color: "var(--text-muted)" }}>Received to<input type="date" className="input !h-10" value={f.to} onChange={(e) => set("to", e.target.value)} /></label>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Sel label="Sort" k="sort" opts={[["recent", "Newest first"], ["oldest", "Oldest first"], ["score", "Highest score"], ["followup", "Next follow-up"]]} />
        {active && <button className="btn btn-secondary !h-10" onClick={() => { setF({ stage: "", kind: "", service: "", source: "", assignee: "", followUp: "", from: "", to: "", sort: f.sort }); setQ(""); setDq(""); setPage(1); }}>Clear filters</button>}
        {l.data && <p className="ml-auto text-sm" style={{ color: "var(--text-muted)" }} role="status">{l.data.total} {l.data.total === 1 ? "lead" : "leads"}</p>}
      </div>
    </div>
    {l.error && <p className="field-error mb-3" role="alert">{l.error}</p>}
    {l.loading ? <Loading /> : !l.data?.items.length ? <Empty title="No leads match" text={active ? "Try clearing a filter." : "New enquiries appear here as soon as they arrive."} /> : (
      <div className="card overflow-x-auto !p-0"><table className="table-ca w-full" data-testid="leads-table"><thead><tr><th>Ref</th><th>Contact</th><th>Service / product</th><th>Status</th><th>Assigned</th><th>Follow-up</th><th>Source</th><th>Age</th></tr></thead>
        <tbody>{l.data.items.map((x) => (
          <tr key={x._id}>
            <td className="num whitespace-nowrap">{x.reference ?? "-"}</td>
            <td><Link href={`/admin/leads/${x._id}`}>{x.contact.name}</Link><div className="text-xs" style={{ color: "var(--text-muted)" }}>{x.company ? `${x.company} · ` : ""}{x.contact.email ?? x.contact.phone}</div></td>
            <td>{x.service?.name ?? x.productSlug ?? cap(x.kind)}{!!x.attachmentCount && <span className="ml-1 text-xs" style={{ color: "var(--text-muted)" }}>· {x.attachmentCount} file{x.attachmentCount > 1 ? "s" : ""}</span>}</td>
            <td>{x.overdue ? <span className="badge badge-crit">New, overdue</span> : <span className="badge badge-ok">{x.stage}</span>}</td>
            <td>{x.ownerId?.name ?? <span style={{ color: "var(--text-muted)" }}>Unassigned</span>}</td>
            <td>{x.followUpOverdue ? <span className="badge badge-crit">{fmtDate(x.nextFollowUpAt)}</span> : fmtDate(x.nextFollowUpAt)}</td>
            <td>{x.origin?.source ?? "-"}</td>
            <td className="whitespace-nowrap">{ago(x.createdAt)}</td>
          </tr>))}</tbody></table></div>)}
    {l.data && l.data.total > l.data.size && <div className="mt-4 flex items-center gap-3 text-sm"><button className="btn btn-secondary !h-9" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>Page {page} of {pages}<button className="btn btn-secondary !h-9" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button></div>}
  </>);
}
