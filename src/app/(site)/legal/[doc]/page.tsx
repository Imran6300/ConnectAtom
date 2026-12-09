import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";
import { PageHero, Section } from "@/components/marketing/blocks";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { SITE } from "@/lib/site";
import { LEGAL_DOCS } from "@/content/legal";

const DOCS = LEGAL_DOCS;
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(DOCS).map((doc) => ({ doc }));
type Props = { params: Promise<{ doc: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { doc } = await params; const d = DOCS[doc]; if (!d) return {};
  return buildMetadata({ title: d.title, description: d.desc, path: `/legal/${doc}` });
}
export default async function Legal({ params }: Props) {
  const { doc } = await params; const d = DOCS[doc]; if (!d) notFound();
  return (
    <>
      <PageHero eyebrow="Legal" title={d.title}><div className="mt-6"><Breadcrumbs dark trail={[{ name: d.title, path: `/legal/${doc}` }]} /></div></PageHero>
      <Section>
        {!SITE.legalReviewed && <p className="mb-6 rounded-lg border p-4 text-sm" style={{ borderColor: "var(--warn-text)", background: "var(--warn-bg)", color: "var(--warn-text)" }}>Draft: this page has not been reviewed by a lawyer yet. Do not launch until it has. (Set NEXT_PUBLIC_LEGAL_REVIEWED=true to hide this notice.)</p>}
        <div className="prose-ca max-w-3xl">{d.body.map((s) => <section key={s.h}><h2>{s.h}</h2>{s.p.map((t) => <p key={t}>{t}</p>)}</section>)}<p className="text-sm" style={{ color: "var(--text-muted)" }}>Notice version {SITE.noticeVersion}.</p></div>
      </Section>
    </>
  );
}
