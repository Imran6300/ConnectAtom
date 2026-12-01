import Link from "next/link";
import { notFound } from "next/navigation";
import { metaFor } from "@/lib/seo/metadata";
import { PageHero, Section } from "@/components/marketing/blocks";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { itemList, webPage } from "@/lib/seo/jsonld";
import { STORE_CATEGORIES, storeCategory, service, solution } from "@/lib/divisions";
import { fetchProducts, safe } from "@/lib/store/server";
import { Bullets, EnquiryBand, LinkCards, H2 } from "@/components/divisions/blocks";
import { StoreProductCard } from "@/components/divisions/store";

export const dynamicParams = false;
export const revalidate = 60;
export const generateStaticParams = () => STORE_CATEGORIES.map((c) => ({ slug: c.slug }));
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const c = storeCategory((await params).slug); if (!c) return {};
  return metaFor({ title: `${c.name}: IoT Hardware Store`, short: c.name, description: c.summary, path: `/store/category/${c.slug}` });
}

export default async function Category({ params }: { params: Promise<{ slug: string }> }) {
  const c = storeCategory((await params).slug); if (!c) notFound();
  const items = await safe(fetchProducts({ category: c.slug }), []);
  const path = `/store/category/${c.slug}`;
  return (
    <>
      <JsonLd data={[webPage({ name: c.name, description: c.summary, path, modified: c.updatedAt, type: "CollectionPage" }), ...(items.length ? [itemList(c.name, items.map((p) => ({ name: p.name, path: `/store/${p.slug}` })))] : [])]} />
      <PageHero eyebrow="Hardware store" title={c.name} lede={c.summary}>
        <div className="mt-6"><Breadcrumbs dark trail={[{ name: "Store", path: "/store" }, { name: c.short, path }]} /></div>
      </PageHero>
      <Section><div className="max-w-3xl space-y-4">{c.intro.map((t) => <p key={t.slice(0, 20)}>{t}</p>)}</div></Section>
      <Section className="!pt-0">
        <H2>{items.length ? "Products" : "Products: coming soon"}</H2>
        {items.length ? <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{items.map((p) => <li key={p.slug}><StoreProductCard p={p} /></li>)}</ul>
          : <div className="card max-w-3xl"><p>Nothing is listed in this category yet. We add a product only after its sourcing, price and specifications are verified, so the page stays empty until then rather than showing placeholders.</p></div>}
      </Section>
      <Section className="!pt-0"><div className="grid gap-8 lg:grid-cols-2"><div><H2>Product types we plan to carry</H2><Bullets items={c.plannedTypes} /><p className="mt-3 text-sm" style={{ color: "var(--text-muted)" }}>This is a plan, not inventory.</p></div>
        <div><H2>Need it sooner?</H2><p>Tell us the part, quantity and use. We say honestly whether we can source it, and quote in writing.</p><div className="mt-4"><Link href={`/get-quote?need=${encodeURIComponent(`Store: ${c.name}`)}`} className="btn btn-primary no-underline">Request a part</Link></div></div></div></Section>
      <Section className="!pt-0"><div className="grid gap-10">
        <LinkCards title="Related IoT solutions" links={c.relatedSolutions.map((x) => solution(x)).filter((x) => !!x).map((x) => ({ href: `/solutions/${x!.slug}`, label: x!.name }))} />
        <LinkCards title="Related services" links={c.relatedServices.map((x) => service(x)).filter((x) => !!x).map((x) => ({ href: `/services/${x!.slug}`, label: x!.name }))} />
        <LinkCards title="Other categories" links={STORE_CATEGORIES.filter((x) => x.slug !== c.slug).map((x) => ({ href: `/store/category/${x.slug}`, label: x.name }))} />
      </div></Section>
      <EnquiryBand title="Building something custom?" text="If a catalogue part is not enough, our engineers design boards, firmware and enclosures to order." actions={[{ href: "/services", label: "See services" }, { href: "/get-quote?need=Custom%20IoT%20project", label: "Request a quote", kind: "secondary" }]} />
    </>
  );
}
