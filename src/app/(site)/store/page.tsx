import Link from "next/link";
import { metaFor } from "@/lib/seo/metadata";
import { PageHero, Section } from "@/components/marketing/blocks";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { itemList, webPage } from "@/lib/seo/jsonld";
import { STORE_CATEGORIES, storeCategory } from "@/lib/divisions";
import { fetchProducts, safe } from "@/lib/store/server";

export const revalidate = 60; // product list comes from the database
import { EnquiryBand } from "@/components/divisions/blocks";
import { StoreProductCard } from "@/components/divisions/store";

const DESC = "ConnectAtom hardware store for IoT builders: development boards, sensors, modules, power and enclosures. Opening soon; every listing will be verified.";
export const generateMetadata = () => metaFor({ title: "IoT Hardware Store: Boards, Sensors and Modules", short: "IoT Hardware Store", description: DESC, path: "/store" });

export default async function Store() {
  const live = (await safe(fetchProducts({ limit: 60 }), [])).filter((p) => p.status === "published");
  const publishedInCategory = (slug: string) => live.filter((p) => p.category === slug);
  return (
    <>
      <JsonLd data={[webPage({ name: "ConnectAtom hardware store", description: DESC, path: "/store", modified: "2026-11-28", type: "CollectionPage" }), itemList("Store categories", STORE_CATEGORIES.map((c) => ({ name: c.name, path: `/store/category/${c.slug}` })))]} />
      <PageHero eyebrow="Hardware store" title={live.length ? "Electronics and IoT hardware, verified before it is listed" : "The ConnectAtom hardware store is opening soon"} lede="Boards, sensors, modules, power parts and enclosures for people who build connected devices. We list a product only when sourcing, price and specifications are verified.">
        <div className="mt-6"><Breadcrumbs dark trail={[{ name: "Store", path: "/store" }]} /></div>
      </PageHero>
      {live.length === 0 && <Section><div className="card max-w-3xl"><p className="eyebrow mb-2">Status, stated plainly</p><p>No products are on sale yet. The categories below show what we intend to carry. They are not inventory, and no prices, stock levels, suppliers or specifications are claimed for them. Tell us what you need and we will say honestly whether we can source it.</p></div></Section>}
      {live.length > 0 && <Section><h2 className="section-title mb-5">Products</h2><ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{live.map((p) => <li key={p.slug}><StoreProductCard p={p} category={storeCategory(p.category)} /></li>)}</ul></Section>}
      <Section className={live.length ? "!pt-0" : "!pt-0"}>
        <h2 className="section-title mb-5">Shop by category</h2>
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {STORE_CATEGORIES.map((c) => (
            <li key={c.slug}><Link href={`/store/category/${c.slug}`} className="card hover-lift block h-full no-underline" style={{ color: "inherit" }}>
              <div className="mb-2 flex items-center justify-between gap-2"><h3 className="!text-[1.1rem]">{c.name}</h3><span className="badge badge-warn">{publishedInCategory(c.slug).length ? `${publishedInCategory(c.slug).length} listed` : "Coming soon"}</span></div>
              <p className="text-[0.95rem]">{c.summary}</p></Link></li>
          ))}
        </ul>
      </Section>
      <Section className="!pt-0"><div className="grid gap-8 lg:grid-cols-2">
        <div><h2 className="section-title mb-4">How we will list products</h2><ul className="grid gap-2 text-[0.97rem]" style={{ color: "var(--text-body)" }}>
          <li>Specifications only from the manufacturer datasheet or our own bench measurements, with the source shown.</li>
          <li>No product is published without verified sourcing, a price and a SKU.</li>
          <li>Compatibility is stated only for combinations we have tested.</li>
          <li>Photographs are real, or clearly labelled as renders.</li>
          <li>Stock, shipping and warranty terms are shown on each product page before you buy.</li>
        </ul></div>
        <div><h2 className="section-title mb-4">Three ways to work with us</h2><p>The store sells parts. If you want a ready-made monitoring system, see our <Link href="/solutions">IoT solutions</Link>. If you need something designed, see our <Link href="/services">engineering services</Link>. Each is separate: pilots apply only to monitoring solutions, and custom work is quoted in writing.</p></div>
      </div></Section>
      <EnquiryBand title="Looking for a specific part?" text="Tell us the part and the quantity. We reply the same working day, usually within 2 hours, and say honestly whether we can supply it." actions={[{ href: "/get-quote?need=Hardware%20store%20part%20request", label: "Request a part" }, { href: "/services", label: "Custom engineering", kind: "secondary" }]} />
    </>
  );
}
