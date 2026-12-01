import Link from "next/link";
import { notFound } from "next/navigation";
import { metaFor } from "@/lib/seo/metadata";
import { PageHero, Section } from "@/components/marketing/blocks";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { storeProductLd, webPage } from "@/lib/seo/jsonld";
import { visibleProducts, storeProduct, storeCategory } from "@/lib/divisions";
import { EnquiryBand, H2, Bullets, LinkCards } from "@/components/divisions/blocks";
import { PriceBlock, StockBadge, StoreSpecTable } from "@/components/divisions/store";

// Product detail template. Draft products have no page. Coming-soon products get a labelled page that is kept out of the index.
// Cart, Buy now and checkout arrive in Phase 2: until then the action is a quote or availability request, never a dead button.
export const dynamicParams = false;
export const generateStaticParams = () => visibleProducts().map((p) => ({ slug: p.slug }));
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = storeProduct((await params).slug); if (!p) return {};
  return metaFor({ title: p.seo?.title ?? p.name, short: p.name, description: p.seo?.description ?? p.summary, path: `/store/${p.slug}` });
}

export default async function StoreProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = storeProduct((await params).slug); if (!p) notFound();
  const cat = storeCategory(p.category); const path = `/store/${p.slug}`;
  const published = p.status === "published";
  const related = (p.relatedSlugs ?? []).map((s) => storeProduct(s)).filter((x) => !!x);
  return (
    <>
      <JsonLd data={[webPage({ name: p.name, description: p.summary, path, modified: p.updatedAt }), ...(published && p.pricePaise ? [storeProductLd({ name: p.name, sku: p.sku, summary: p.summary, slug: p.slug, brand: p.brand, pricePaise: p.pricePaise, discountPricePaise: p.discountPricePaise, inStock: p.stockStatus === "in-stock" || p.stockStatus === "low-stock" || p.stockStatus === "made-to-order", image: p.images[0]?.src })] : [])]} />
      <PageHero eyebrow={cat?.name ?? "Hardware store"} title={p.name} lede={p.summary}>
        <div className="mt-6"><Breadcrumbs dark trail={[{ name: "Store", path: "/store" }, ...(cat ? [{ name: cat.short, path: `/store/category/${cat.slug}` }] : []), { name: p.name, path }]} /></div>
      </PageHero>
      <Section><div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
        <div className="grid min-h-64 place-items-center rounded-[14px] border text-sm" style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}>
          {p.images[0]?.src ? <img src={p.images[0].src} alt={p.images[0].alt} className="max-h-96 w-full object-contain" /> : <span>Product photograph coming soon</span>}</div>
        <div className="space-y-4">
          <p className="mono text-xs" style={{ color: "var(--accent)" }}>SKU {p.sku}{p.brand ? ` · ${p.brand}` : ""}</p>
          <PriceBlock p={p} /><div><StockBadge p={p} /></div>
          {published
            ? <div className="flex flex-wrap gap-3"><Link href={`/get-quote?need=${encodeURIComponent(`Store: ${p.name} (${p.sku})`)}`} className="btn btn-primary no-underline">Request a quote</Link></div>
            : <div><Link href={`/get-quote?need=${encodeURIComponent(`Availability: ${p.name}`)}`} className="btn btn-primary no-underline">Ask about availability</Link></div>}
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>Online ordering is not open yet. Until it is, we confirm price, stock and delivery in writing.</p>
          {p.shipping && <p className="text-sm"><strong>Shipping:</strong> {p.shipping}</p>}
          {p.warranty && <p className="text-sm"><strong>Warranty:</strong> {p.warranty}</p>}
        </div></div></Section>
      <Section className="!pt-0"><div className="max-w-3xl space-y-4"><H2>Description</H2>{p.description.map((t) => <p key={t.slice(0, 20)}>{t}</p>)}</div></Section>
      <Section className="!pt-0"><H2>Specifications</H2><StoreSpecTable specs={p.specs} />{p.datasheet && <p className="mt-4"><a href={p.datasheet.href}>Download datasheet: {p.datasheet.title}</a></p>}</Section>
      {p.compatibility && p.compatibility.length > 0 && <Section className="!pt-0"><H2>Compatibility</H2><Bullets items={p.compatibility} /></Section>}
      <Section className="!pt-0"><LinkCards title="Related products" links={related.map((x) => ({ href: `/store/${x!.slug}`, label: x!.name }))} /></Section>
      <EnquiryBand title="Need help choosing?" text="Tell us what you are building and we will say honestly whether this part fits." actions={[{ href: "/get-quote?need=Part%20selection%20help", label: "Ask us" }, { href: "/services", label: "Engineering services", kind: "secondary" }]} />
    </>
  );
}
