import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, Section } from "@/components/marketing/blocks";
import { Bullets } from "@/components/divisions/blocks";
import { ServiceEnquiryForm } from "@/components/forms/ServiceEnquiryForm";
import { SERVICE_OPTIONS, serviceOption } from "@/lib/enquiry/options";
import { SERVICE_BRIEFS } from "@/content/divisions/service-briefs";
import { solution } from "@/lib/divisions";

// Conversion page: noindex and out of the sitemap, like /get-quote.
export const metadata: Metadata = { title: "Service enquiry | ConnectAtom", robots: { index: false, follow: false } };

export default async function ServiceEnquiryPage({ searchParams }: { searchParams: Promise<{ service?: string; from?: string }> }) {
  const sp = await searchParams;
  const opt = serviceOption(sp.service);
  const from = sp.from ? solution(sp.from) : undefined;
  const brief = opt ? SERVICE_BRIEFS[opt.slug] ?? [] : [];
  return (
    <>
      <PageHero eyebrow="Service enquiry" title={opt ? `Enquire about ${opt.name}` : "Tell us what you need to build"} lede={from ? `You asked from our ${from.name} page. Describe what you need and we say honestly what we can build.` : "A short brief is enough to start. We reply with questions or a scoping call, then a written quote."} />
      <Section>
        <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="card !p-5 sm:!p-7"><ServiceEnquiryForm service={opt?.slug} location="enquiry-page" /></div>
          <aside className="grid content-start gap-5">
            {brief.length > 0 && <div className="card"><h3 className="!text-[1.02rem]">What helps in your brief</h3><div className="mt-3"><Bullets items={brief} /></div></div>}
            <div className="card"><h3 className="!text-[1.02rem]">Our services</h3><ul className="mt-3 grid gap-1.5 text-[0.95rem]">{SERVICE_OPTIONS.filter((s) => s.hasPage).map((s) => <li key={s.slug}><Link href={`/services/${s.slug}`}>{s.name}</Link></li>)}</ul></div>
          </aside>
        </div>
      </Section>
    </>
  );
}
