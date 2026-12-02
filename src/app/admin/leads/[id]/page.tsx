"use client";
import { use, useState } from "react";
import Link from "next/link";
import { PageHeader, useFetch, Loading, ErrorNote, fmtTime } from "@/components/portal/ui";
import { api, toApiError } from "@/lib/api";
import { BUDGETS, TIMELINES, countryList } from "@/lib/enquiry/options";

type Att = { _id: string; originalName: string; ext: string; size: number };
type Note = { kind: string; channel: string; to?: string; status: "accepted" | "failed" | "skipped"; detail?: string; at: string };
type Detail = { lead: Record<string, any>; activities: { _id: string; type: string; note?: string; at: string; by?: { name: string } | null }[] }; // eslint-disable-line @typescript-eslint/no-explicit-any
type Staff = { id: string; name: string; staffRole: string };
const SERVICE_STAGES = ["new", "contacted", "qualified", "quoted", "won", "lost"];
const ALL_STAGES = ["new", "contacted", "qualified", "quoted", "pilot", "won", "lost", "nurture"];
const KIND_LABEL: Record<string, string> = { new_enquiry_team: "New enquiry to team", customer_ack: "Acknowledgement to customer", status_change_admin: "Status change to team" };
// "accepted" means the provider took the message. We never claim more than that.
const STATUS_LABEL = { accepted: "Accepted by provider (delivery not confirmed)", failed: "Failed", skipped: "Not sent (not configured)" } as const;
const kb = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const label = (m: { label: string }[] | readonly { key: string; label: string }[], key?: string) => (m as readonly { key: string; label: string }[]).find((x) => x.key === key)?.label;

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); const d = useFetch<Detail>(`/admin/leads/${id}`); const staff = useFetch<Staff[]>("/admin/staff");
  const [err, setErr] = useState(""); const [res, setRes] = useState(""); const [busy, setBusy] = useState(false);
  async function patch(body: Record<string, unknown>) { setErr(""); setBusy(true); try { await api.patch(`/admin/leads/${id}`, body); d.reload(); return true; } catch (e) { setErr(toApiError(e).message); return false; } finally { setBusy(false); } }
  async function convert() { setErr(""); try { const r = await api.post<{ inviteToken: string }>(`/admin/leads/${id}/convert`, {}); setRes(`${location.origin}/register?invite=${r.data.inviteToken}`); d.reload(); } catch (e) { setErr(toApiError(e).message); } }
  if (d.loading) return <Loading />; if (!d.data) return <ErrorNote msg={d.error} />;
  const { lead, activities } = d.data; const c = lead.contact ?? {}; const isService = lead.kind === "service";
  const atts: Att[] = lead.attachments ?? []; const notes: Note[] = lead.notifications ?? [];
  const country = lead.country ? countryList().find((x) => x.code === lead.country)?.name ?? lead.country : undefined;
  const rows: [string, string | undefined][] = isService
    ? [["Reference", lead.reference], ["Service", lead.service?.name], ["Email", c.email], ["Phone", c.phone], ["Company", lead.company], ["Country", country], ["Budget", label(BUDGETS, lead.budgetRange)], ["Timeline", label(TIMELINES, lead.timeline)], ["Received", fmtTime(lead.createdAt)]]
    : [["Phone", c.phone], ["Email", c.email], ["Product", lead.productSlug], ["Industry", lead.industrySlug], ["Message", lead.message], ["Received", fmtTime(lead.createdAt)]];
  const o = lead.origin ?? {};
  return (<>
    <PageHeader title={c.name} sub={`${lead.reference ?? lead.kind} · ${lead.company ?? "No company"} · score ${lead.score} · ${lead.stage}`} action={<Link href="/admin/leads" className="btn btn-secondary !h-9 no-underline">All leads</Link>} />
    <ErrorNote msg={err} />
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="grid content-start gap-6">
        <div className="card grid gap-1 text-sm"><h3>Details</h3>
          {rows.map(([k, v]) => <p key={k} className="!my-0"><b>{k}:</b> {v || "-"}</p>)}
          {c.phone && <a className="btn btn-secondary mt-3 no-underline" href={`https://wa.me/${String(c.phone).replace(/\D/g, "")}`} target="_blank" rel="noreferrer">Open WhatsApp</a>}
        </div>
        {isService && <div className="card"><h3>Project requirements</h3><p className="mt-2 whitespace-pre-wrap text-sm" data-testid="lead-requirements">{lead.requirements}</p></div>}
        {isService && <div className="card"><h3>Attachments</h3>{!atts.length ? <p className="text-sm">None.</p> : <ul className="mt-2 grid gap-2 text-sm">{atts.map((a) => <li key={a._id} className="flex items-center justify-between gap-3"><span className="min-w-0 truncate">{a.originalName} <span style={{ color: "var(--text-muted)" }}>({kb(a.size)})</span></span><a className="shrink-0" href={`/api/admin/leads/${id}/attachments/${a._id}`} download>Download</a></li>)}</ul>}
          <p className="mt-3 text-xs" style={{ color: "var(--text-muted)" }}>Files are not scanned for malware. Open downloads with care.</p></div>}
        <div className="card grid gap-1 text-sm"><h3>Where it came from</h3>
          {[["Source", o.source], ["Page", o.pagePath], ["Landing URL", o.landingPageUrl], ["Referrer", o.referrer], ["Campaign", [o.utm?.source, o.utm?.medium, o.utm?.campaign].filter(Boolean).join(" / ")]].map(([k, v]) => <p key={k as string} className="!my-0 break-all"><b>{k}:</b> {(v as string) || "-"}</p>)}</div>
      </div>
      <div className="grid content-start gap-6">
        <div className="card grid gap-3"><h3>Move it forward</h3>
          <div><label className="label" htmlFor="st">Status</label><select id="st" className="input" disabled={busy} value={lead.stage} onChange={(e) => { const s = e.target.value; const extra: Record<string, unknown> = {}; if (s === "lost") { const r = prompt("Why was this lost?"); if (!r) return; extra.lostReason = r; } if (s === "nurture") { const dt = prompt("Re-contact date (YYYY-MM-DD)"); if (!dt) return; extra.nextFollowUpAt = dt; } patch({ stage: s, ...extra }); }}>{(isService ? SERVICE_STAGES : ALL_STAGES).map((s) => <option key={s} value={s}>{s}</option>)}</select>
            {lead.stage === "lost" && lead.lostReason && <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>Reason: {lead.lostReason}</p>}</div>
          <div><label className="label" htmlFor="owner">Assigned to</label><select id="owner" className="input" disabled={busy} value={lead.ownerId?._id ?? ""} onChange={(e) => patch({ ownerId: e.target.value || null })}><option value="">Unassigned</option>{(staff.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name} ({s.staffRole})</option>)}</select></div>
          <div><label className="label" htmlFor="fu">Next follow-up</label><div className="flex gap-2"><input id="fu" type="date" className="input" disabled={busy} value={lead.nextFollowUpAt ? String(lead.nextFollowUpAt).slice(0, 10) : ""} onChange={(e) => patch({ nextFollowUpAt: e.target.value ? new Date(`${e.target.value}T09:00:00`).toISOString() : null })} />{lead.nextFollowUpAt && <button className="btn btn-secondary !h-11" disabled={busy} onClick={() => patch({ nextFollowUpAt: null })}>Clear</button>}</div></div>
          <form onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget; patch({ note: new FormData(f).get("note") }).then((ok) => ok && f.reset()); }} className="grid gap-2"><label className="label" htmlFor="note">Add an internal note</label><textarea id="note" name="note" required maxLength={1000} rows={3} className="input !h-auto py-2" /><button className="btn btn-primary" disabled={busy}>Save note</button></form>
          {!isService && <button className="btn btn-secondary" onClick={convert}>Convert to customer account</button>}
          {res && <p className="break-all text-sm">Send this invite link to the customer: <a href={res}>{res}</a></p>}</div>
        {isService && <div className="card"><h3>Notifications</h3>{!notes.length ? <p className="text-sm">None recorded.</p> : <ul className="mt-2 grid gap-2 text-sm" data-testid="notification-log">{notes.map((n, i) => <li key={i}><b>{KIND_LABEL[n.kind] ?? n.kind}</b> ({n.channel}{n.to ? `, ${n.to}` : ""}): {STATUS_LABEL[n.status]}{n.detail ? ` - ${n.detail}` : ""} <span style={{ color: "var(--text-muted)" }}>· {fmtTime(n.at)}</span></li>)}</ul>}</div>}
      </div>
    </div>
    <div className="card mt-6"><h3>Activity history</h3>{!activities.length ? <p className="text-sm">Nothing yet.</p> : <ul className="mt-2 grid gap-2 text-sm" data-testid="activity-log">{activities.map((a) => <li key={a._id}><b>{a.type.replace(/_/g, " ")}</b> · {fmtTime(a.at)}{a.by?.name ? ` · ${a.by.name}` : ""}{a.note ? `: ${a.note}` : ""}</li>)}</ul>}</div>
  </>);
}
