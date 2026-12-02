import Link from "next/link";
import { notFound } from "next/navigation";
import { metaFor } from "@/lib/seo/metadata";
import { PageHero, Section, FaqBlock } from "@/components/marketing/blocks";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { serviceLd, webPage } from "@/lib/seo/jsonld";
import { SERVICES, service, solution, storeCategory } from "@/lib/divisions";
import { getSite } from "@/lib/catalogue/site";
import { Bullets, ProcessSteps, TechGrid, ExampleCards, TitleBody, LinkCards, H2 } from "@/components/divisions/blocks";
import { ServiceEnquiryForm } from "@/components/forms/ServiceEnquiryForm";
import { ServicePageView } from "@/components/services/ServiceTracking";
import { SERVICE_BRIEFS } from "@/content/divisions/service-briefs";

export const dynamicParams = false;
export const generateStaticParams = () => SERVICES.map((s) => ({ slug: s.slug }));
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const s = service((await params).slug); if (!s) return {};
  return metaFor({ title: `${s.name} Services in India`, short: s.name, description: s.summary, path: `/services/${s.slug}`, og: { family: "services", slug: s.slug } });
}

export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const s = service((await params).slug); if (!s) notFound();
  const site = await getSite();
  const brief = SERVICE_BRIEFS[s.slug] ?? [];
  const cta = (where: string) => ({ "data-event": "service_cta_click", "data-event-label": where, "data-service": s.slug }) as const;
  const path = `/services/${s.slug}`;
  return (
    <>
      <ServicePageView slug={s.slug} />
      <JsonLd data={[webPage({ name: s.name, description: s.summary, path, modified: s.updatedAt }), serviceLd({ name: s.name, description: s.summary, path, type: s.name })]} />
      <PageHero eyebrow="Service" title={s.heroTitle} lede={s.heroLede}>
        <div className="mt-6"><Breadcrumbs dark trail={[{ name: "Services", path: "/services" }, { name: s.short, path }]} /></div>
        <div className="mt-7 flex flex-wrap gap-3"><Link href="#enquire" {...cta("hero_primary")} className="btn btn-primary no-underline">{s.cta.label}</Link><Link href="#process" {...cta("hero_how_it_works")} className="btn btn-secondary no-underline">How it works</Link></div>
        <p className="mt-4 text-sm" style={{ color: "var(--text-muted)" }}>Quotation-based. No fixed prices. We reply the same working day, usually within 2 hours.</p>
      </PageHero>
      <Section><div className="max-w-3xl space-y-4"><H2>What this service is</H2>{s.what.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}</div></Section>
      <Section className="!pt-0"><H2>Problems we solve</H2><TitleBody items={s.problems} cols={2} /></Section>
      <Section className="!pt-0"><div className="grid gap-10 lg:grid-cols-2"><div><H2>What is included</H2><Bullets items={s.included} /></div><div><H2>Deliverables</H2><Bullets items={s.deliverables} /></div></div></Section>
      <Section className="!pt-0"><div className="card flex flex-wrap items-center justify-between gap-4"><p className="max-w-xl font-semibold">Not sure what is included in your case? Send a short brief and we will say what we would scope.</p><Link href="#enquire" {...cta("mid_page")} className="btn btn-primary no-underline">{s.cta.label}</Link></div></Section>
      <Section className="!pt-0"><H2>Technologies and hardware we work with</H2><TechGrid groups={s.tech} /></Section>
      <Section className="!pt-0" id="process"><H2>Development process</H2><ProcessSteps steps={s.process} /></Section>
      {s.examples.length > 0 && <Section className="!pt-0"><H2>Examples</H2><ExampleCards examples={s.examples} /></Section>}
      <Section className="!pt-0"><div className="max-w-3xl"><FaqBlock faqs={s.faqs} title="Frequently asked questions" /></div></Section>
      <Section id="enquire">
        <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="card !p-5 sm:!p-7">
            <p className="eyebrow mb-2">Enquiry</p><h2 className="!mb-1">{s.cta.label}</h2>
            <p className="mb-5 text-[0.95rem]">A short brief is enough to start. We reply with questions or a scoping call, then a written quote.</p>
            <ServiceEnquiryForm service={s.slug} location="service-page" />
          </div>
          <aside className="grid content-start gap-5">
            {brief.length > 0 && <div className="card"><h3 className="!text-[1.02rem]">What helps in your brief</h3><div className="mt-3"><Bullets items={brief} /></div></div>}
            <div className="card"><h3 className="!text-[1.02rem]">What happens next</h3><ol className="mt-3 grid list-decimal gap-2 pl-5 text-[0.95rem]"><li>We read your brief and reply with questions or a scoping call.</li><li>We send a written quote with scope, deliverables and timeline.</li><li>Work starts only after you accept it. Terms for ownership and source code are agreed in writing first.</li></ol></div>
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>Prefer to talk first? <Link href="/contact" {...cta("contact_link")}>Contact us</Link>.</p>
          </aside>
        </div>
      </Section>
      <Section>
        <div className="grid gap-10">
          <LinkCards title="Related services" links={s.relatedServices.map((x) => service(x)).filter((x) => !!x).map((x) => ({ href: `/services/${x!.slug}`, label: x!.name, note: x!.summary }))} />
          <LinkCards title="Related IoT solutions" links={s.relatedSolutions.map((x) => solution(x)).filter((x) => !!x).map((x) => ({ href: `/solutions/${x!.slug}`, label: x!.name }))} />
          <LinkCards title="Related products and hardware" links={[...s.relatedProducts.map((x) => site.product(x)).filter((x) => !!x).map((x) => ({ href: `/products/${x!.slug}`, label: x!.name })), ...s.relatedStoreCategories.map((x) => storeCategory(x)).filter((x) => !!x).map((x) => ({ href: `/store/category/${x!.slug}`, label: `Store: ${x!.name}` }))]} />
        </div>
      </Section>
    </>
  );
}
