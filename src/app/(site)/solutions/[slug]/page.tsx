import Link from "next/link";
import { notFound } from "next/navigation";
import { metaFor } from "@/lib/seo/metadata";
import { PageHero, Section, FaqBlock, SpecTable, ProductCard } from "@/components/marketing/blocks";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { serviceLd, webPage } from "@/lib/seo/jsonld";
import { SOLUTIONS, solution, service, storeCategory } from "@/lib/divisions";
import { getSite } from "@/lib/catalogue/site";
import { SITE } from "@/lib/site";
import { Bullets, AlertList, NoteList, TitleBody, EnquiryBand, LinkCards, StatusPill, H2 } from "@/components/divisions/blocks";

export const dynamicParams = false;
export const generateStaticParams = () => SOLUTIONS.map((s) => ({ slug: s.slug }));
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const s = solution((await params).slug); if (!s) return {};
  return metaFor({ title: `${s.name} System for Business in India`, short: s.name, description: s.summary, path: `/solutions/${s.slug}`, og: { family: "solutions", slug: s.slug } });
}

export default async function SolutionPage({ params }: { params: Promise<{ slug: string }> }) {
  const s = solution((await params).slug); if (!s) notFound();
  const site = await getSite();
  const product = s.productSlug ? site.product(s.productSlug) : undefined;
  const path = `/solutions/${s.slug}`;
  const pilotable = s.status === "pilot-ready" || s.status === "available";
  const primary = pilotable
    ? { href: `/book-pilot${product ? `?product=${product.slug}` : ""}`, label: SITE.pilot.cta }
    : s.productSlug ? { href: `/early-access?product=${s.productSlug}`, label: "Register interest" } : { href: `/service-enquiry?service=custom-monitoring-solutions&from=${s.slug}`, label: "Request a custom build" };
  const quote = { href: `/get-quote?need=${encodeURIComponent(s.name)}`, label: "Request a quote" };
  const demo = { href: "/contact", label: "Ask for a demo" };
  const related = s.relatedProducts.map((x) => site.product(x)).filter((x): x is NonNullable<typeof x> => !!x);
  return (
    <>
      <JsonLd data={[webPage({ name: s.name, description: s.summary, path, modified: s.updatedAt }), serviceLd({ name: s.name, description: s.summary, path, type: "IoT monitoring solution" })]} />
      <PageHero eyebrow="IoT solution" title={s.heroTitle} lede={s.heroLede}>
        <div className="mt-6"><Breadcrumbs dark trail={[{ name: "IoT solutions", path: "/solutions" }, { name: s.short, path }]} /></div>
        <div className="mt-2 flex flex-wrap items-center gap-3"><StatusPill status={s.status} /></div>
        <div className="mt-6 flex flex-wrap gap-3"><Link href={primary.href} className="btn btn-primary no-underline">{primary.label}</Link><Link href={quote.href} className="btn btn-secondary no-underline">{quote.label}</Link></div>
      </PageHero>
      <Section><div className="card max-w-3xl"><p className="eyebrow mb-2">Status, stated plainly</p><p>{s.statusNote}</p></div></Section>
      <Section className="!pt-0"><div className="max-w-3xl space-y-4"><H2>What the solution does</H2>{s.what.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}</div></Section>
      <Section className="!pt-0"><div className="grid gap-10 lg:grid-cols-2"><div><H2>Target industries</H2><Bullets items={s.industries} /></div><div><H2>Real-world use cases</H2><ul className="grid gap-3">{s.useCases.map((u) => <li key={u.title}><h3 className="!text-[1.02rem]">{u.title}</h3><p className="text-[0.95rem]">{u.body}</p></li>)}</ul></div></div></Section>
      <Section className="!pt-0"><H2>Sensors required</H2><NoteList items={s.sensors} /></Section>
      <Section className="!pt-0"><div className="grid gap-10 lg:grid-cols-2"><div><H2>Controller hardware</H2><Bullets items={s.controller} /></div><div><H2>Connectivity options</H2><NoteList items={s.connectivity} /></div></div></Section>
      <Section className="!pt-0"><H2>Dashboard capabilities</H2><Bullets items={s.dashboard} cols /></Section>
      <Section className="!pt-0"><H2>Alert capabilities</H2><AlertList alerts={s.alerts} /></Section>
      <Section className="!pt-0"><H2>Installation requirements</H2><Bullets items={s.install} /></Section>
      <Section className="!pt-0" id="specifications"><H2>Technical specifications</H2><p className="mb-5 max-w-3xl">{s.specNote}</p>
        {product ? <SpecTable p={product} /> : <p className="card max-w-3xl">No specification table is published because this system is built to order. Your quote lists the parts and their datasheet values.</p>}
        <p className="mt-4 text-sm" style={{ color: "var(--text-muted)" }}>Datasheet: a real datasheet is linked from the product page only once one exists. Product photographs: none yet, so the page shows illustrations.</p></Section>
      <Section className="!pt-0"><div className="grid gap-6 lg:grid-cols-2"><div className="card"><p className="eyebrow mb-2">Pricing</p><h3 className="!text-[1.05rem]">{pilotable ? "Paid, refundable pilot" : "Quotation-based"}</h3><p className="mt-1 text-[0.95rem]">{pilotable ? `${SITE.pilot.oneLine} ${SITE.pilot.feeLine}` : "This solution is not sold as a finished product yet, so there is no public price. We quote a custom build in writing, with a deposit, after we understand the site."}</p></div>
        <div className="card"><p className="eyebrow mb-2">Talk to us</p><h3 className="!text-[1.05rem]">Quote or demo</h3><p className="mt-1 text-[0.95rem]">Ask for a written quote, or a short demonstration so you can see readings and alerts before deciding.</p><div className="mt-4 flex flex-wrap gap-3"><Link href={quote.href} className="btn btn-secondary no-underline">{quote.label}</Link><Link href={demo.href} className="btn btn-secondary no-underline">{demo.label}</Link></div></div></div></Section>
      <Section className="!pt-0"><div className="max-w-3xl"><FaqBlock faqs={s.faqs} title="Frequently asked questions" /></div></Section>
      <EnquiryBand title={pilotable ? `Pilot ${s.name.toLowerCase()} at your site` : `Ask about ${s.name.toLowerCase()}`} text={pilotable ? `${SITE.pilot.oneLine} ${SITE.pilot.feeLine}` : "Tell us about your site and what you need to watch. We say honestly what we can build, and when."} actions={[primary, quote]} />
      <Section>
        <div className="grid gap-10">
          {related.length > 0 && <div><h2 className="section-title mb-4">Related products</h2><ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{related.slice(0, 3).map((p) => <li key={p.slug}><ProductCard p={p} /></li>)}</ul></div>}
          <LinkCards title="Related hardware in the store" links={s.relatedStoreCategories.map((x) => storeCategory(x)).filter((x) => !!x).map((x) => ({ href: `/store/category/${x!.slug}`, label: x!.name, note: "Coming soon" }))} />
          <LinkCards title="Related services" links={s.relatedServices.map((x) => service(x)).filter((x) => !!x).map((x) => ({ href: `/services/${x!.slug}`, label: x!.name }))} />
          <LinkCards title="Related solutions" links={s.relatedSolutions.map((x) => solution(x)).filter((x) => !!x).map((x) => ({ href: `/solutions/${x!.slug}`, label: x!.name }))} />
        </div>
      </Section>
    </>
  );
}
