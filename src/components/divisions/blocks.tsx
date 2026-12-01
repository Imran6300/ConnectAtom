import Link from "next/link";
import type { ReactNode } from "react";
import { Section } from "@/components/marketing/blocks";
import { TitleBody } from "@/components/ui/primitives";
import { SITE } from "@/lib/site";
import { SOLUTION_STATUS_META } from "@/lib/divisions";
import type { Solution, SolutionStatus } from "@/lib/divisions/types";

export const StatusPill = ({ status }: { status: SolutionStatus }) => <span className={`badge ${SOLUTION_STATUS_META[status].cls}`}>{SOLUTION_STATUS_META[status].label}</span>;

export const H2 = ({ children, id }: { children: ReactNode; id?: string }) => <h2 id={id} className="section-title mb-5">{children}</h2>;

export function Bullets({ items, cols }: { items: string[]; cols?: boolean }) {
  return (
    <ul className={`grid gap-2.5 ${cols ? "md:grid-cols-2" : ""}`}>
      {items.map((x) => <li key={x} className="flex gap-2.5 text-[0.97rem]" style={{ color: "var(--text-body)" }}><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: "var(--accent-graphic)" }} />{x}</li>)}
    </ul>
  );
}

export function ProcessSteps({ steps }: { steps: { title: string; body: string }[] }) {
  return (
    <ol className="grid gap-4 md:grid-cols-2">
      {steps.map((s, i) => (
        <li key={s.title} className="card">
          <p className="mono mb-2 text-xs" style={{ color: "var(--accent-graphic)" }}>Step {i + 1}</p>
          <h3 className="!text-[1.05rem]">{s.title}</h3><p className="text-[0.95rem]">{s.body}</p>
        </li>
      ))}
    </ol>
  );
}

export function TechGrid({ groups }: { groups: { group: string; items: string[] }[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {groups.map((g) => (
        <div key={g.group} className="card"><h3 className="!text-[1.02rem]">{g.group}</h3>
          <ul className="mt-2 flex flex-wrap gap-2">{g.items.map((t) => <li key={t} className="chip">{t}</li>)}</ul></div>
      ))}
    </div>
  );
}

const EX_LABEL = { demonstration: "Demonstration", prototype: "Prototype", reference: "Our own work, not a customer project" } as const;
export function ExampleCards({ examples }: { examples: { title: string; body: string; label: keyof typeof EX_LABEL }[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {examples.map((e) => (
        <div key={e.title} className="card"><span className="badge badge-warn mb-2 inline-block">{EX_LABEL[e.label]}</span><h3 className="!text-[1.05rem]">{e.title}</h3><p className="text-[0.95rem]">{e.body}</p></div>
      ))}
    </div>
  );
}

/** What works today is stated plainly. WhatsApp turns "live" only when NEXT_PUBLIC_WHATSAPP_ALERTS_LIVE=true after end-to-end testing. */
function alertState(c: Solution["alerts"][number]["channel"]) {
  if (c === "dashboard" || c === "email") return { label: "Works today", cls: "badge-ok" };
  if (c === "whatsapp") return SITE.whatsappAlertsLive ? { label: "Live", cls: "badge-ok" } : { label: "Being enabled, not yet relied on", cls: "badge-warn" };
  return { label: "Not available yet", cls: "badge-warn" };
}
export function AlertList({ alerts }: { alerts: Solution["alerts"] }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {alerts.map((a) => { const st = alertState(a.channel); return (
        <li key={a.title} className="card"><div className="mb-2 flex items-start justify-between gap-3"><h3 className="!text-[1.02rem]">{a.title}</h3><span className={`badge ${st.cls} shrink-0`}>{st.label}</span></div><p className="text-[0.95rem]">{a.body}</p></li>
      ); })}
    </ul>
  );
}

export function NoteList({ items }: { items: { name: string; note: string }[] }) {
  return <ul className="grid gap-3 md:grid-cols-2">{items.map((x) => <li key={x.name} className="card"><h3 className="!text-[1.02rem]">{x.name}</h3><p className="text-[0.95rem]">{x.note}</p></li>)}</ul>;
}

export { TitleBody };

/** Enquiry band. Service quotes use the existing quote form for now (Phase 3 adds the full service enquiry form). */
export function EnquiryBand({ title, text, actions }: { title: string; text: string; actions: { href: string; label: string; kind?: "primary" | "secondary" }[] }) {
  return (
    <Section dark>
      <div className="max-w-3xl"><p className="eyebrow mb-3">Next step</p><h2>{title}</h2><p className="lede">{text}</p>
        <div className="mt-6 flex flex-wrap gap-3">{actions.map((a) => <Link key={a.href + a.label} href={a.href} className={`btn btn-${a.kind ?? "primary"} no-underline`}>{a.label}</Link>)}</div></div>
    </Section>
  );
}

export function LinkCards({ title, links }: { title: string; links: { href: string; label: string; note?: string }[] }) {
  if (!links.length) return null;
  return (
    <div><h2 className="section-title mb-4">{title}</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{links.map((l) => (
        <li key={l.href}><Link href={l.href} className="card hover-lift block h-full !p-4 no-underline" style={{ color: "var(--text)" }}><span className="font-semibold">{l.label}</span>{l.note && <span className="mt-1 block text-sm" style={{ color: "var(--text-muted)" }}>{l.note}</span>}</Link></li>
      ))}</ul>
    </div>
  );
}
