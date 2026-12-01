import Link from "next/link";
import { notFound } from "next/navigation";
import { metaFor } from "@/lib/seo/metadata";
import { PageHero, Section } from "@/components/marketing/blocks";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { storeProductLd, webPage } from "@/lib/seo/jsonld";
import { storeCategory } from "@/lib/divisions";
import { EnquiryBand, H2, Bullets, LinkCards } from "@/components/divisions/blocks";
import { PriceBlock, StockBadge, StoreSpecTable } from "@/components/divisions/store";
import { AddToCart } from "@/components/store/AddToCart";
import { fetchProduct, safe, StoreUnavailable } from "@/lib/store/server";

// Product detail, rendered from the database (store_products). Revalidated every 60 s; stock shown here is re-checked by the server at add-to-cart and checkout.
// Draft and archived products are 404. Coming-soon products get a labelled page that is kept out of the index.
export const revalidate = 60;
type Params = { params: Promise<{ slug: string }> };
async function load(slug: string) { try { return await fetchProduct(slug); } catch (e) { if (e instanceof StoreUnavailable) return undefined; throw e; } }

export async function generateMetadata({ params }: Params) {
  const p = await load((await params).slug); if (!p) return { robots: { index: false, follow: false } };
  return metaFor({ title: p.seo?.title ?? p.name, short: p.name, description: p.seo?.description ?? p.summary, path: `/store/${p.slug}`, noindex: p.status !== "published" });
}

export default async function StoreProductPage({ params }: Params) {
  const slug = (await params).slug; const p = await load(slug);
  if (p === undefined) throw new StoreUnavailable("store API unavailable"); // not cached: the last good page keeps being served
  if (!p) notFound();
  const cat = storeCategory(p.category); const path = `/store/${p.slug}`; const published = p.status === "published";
  const related = (await Promise.all((p.relatedSlugs ?? []).slice(0, 4).map((s) => safe(fetchProduct(s), null)))).filter((x) => !!x);
  return (
    <>
      <JsonLd data={[webPage({ name: p.name, description: p.summary, path, modified: p.updatedAt }), ...(published && p.pricePaise ? [storeProductLd({ name: p.name, sku: p.sku, summary: p.summary, slug: p.slug, brand: p.brand, pricePaise: p.pricePaise, discountPricePaise: p.discountPricePaise, inStock: p.stockStatus !== "out-of-stock", image: p.images[0]?.src })] : [])]} />
      <PageHero eyebrow={cat?.name ?? "Hardware store"} title={p.name} lede={p.summary}>
        <div className="mt-6"><Breadcrumbs dark trail={[{ name: "Store", path: "/store" }, ...(cat ? [{ name: cat.short, path: `/store/category/${cat.slug}` }] : []), { name: p.name, path }]} /></div>
      </PageHero>
      <Section><div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
        <div className="grid min-h-64 place-items-center rounded-[14px] border text-sm" style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}>
          {p.images[0]?.src ? <img src={p.images[0].src} alt={p.images[0].alt} className="max-h-96 w-full object-contain" /> : <span>Product photograph coming soon</span>}</div>
        <div className="space-y-4">
          <p className="mono text-xs" style={{ color: "var(--accent)" }}>SKU {p.sku}{p.brand ? ` · ${p.brand}` : ""}</p>
          <PriceBlock p={p} /><div><StockBadge p={p} /></div>
          {published ? <AddToCart p={p} /> : <div><Link href={`/get-quote?need=${encodeURIComponent(`Availability: ${p.name}`)}`} className="btn btn-primary no-underline">Ask about availability</Link></div>}
          {published && <p className="text-sm" style={{ color: "var(--text-muted)" }}>Need a bulk quantity or a tax invoice in a company name? <Link href={`/get-quote?need=${encodeURIComponent(`Store: ${p.name} (${p.sku})`)}`}>Request a quote</Link>.</p>}
          {p.shipping && <p className="text-sm"><strong>Shipping:</strong> {p.shipping}</p>}
          {p.warranty && <p className="text-sm"><strong>Warranty:</strong> {p.warranty}</p>}
        </div></div></Section>
      <Section className="!pt-0"><div className="max-w-3xl space-y-4"><H2>Description</H2>{p.description.map((t) => <p key={t.slice(0, 20)}>{t}</p>)}</div></Section>
      <Section className="!pt-0"><H2>Specifications</H2><StoreSpecTable specs={p.specs} />{p.datasheet && <p className="mt-4"><a href={p.datasheet.href}>Download datasheet: {p.datasheet.title}</a></p>}</Section>
      {p.compatibility && p.compatibility.length > 0 && <Section className="!pt-0"><H2>Compatibility</H2><Bullets items={p.compatibility} /></Section>}
      <Section className="!pt-0"><LinkCards title="Related products" links={related.map((x) => ({ href: `/store/${x!.slug}`, label: x!.name }))} /></Section>
      <EnquiryBand title="Need help choosing?" text="Tell us what you are building and we will say honestly whether this part fits." actions={[{ href: "/get-quote?need=Part%20selection%20help", label: "Ask us" }, { href: "/services", label: "Engineering services" }]} />
    </>
  );
}
