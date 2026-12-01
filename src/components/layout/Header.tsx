import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { MobileNav, type NavGroup } from "./MobileNav";
import { DesktopNav, type DesktopNavItem } from "./DesktopNav";
import { getSite } from "@/lib/catalogue/site";
import { SECTORS, SECTOR_META } from "@/lib/catalogue/types";
import { CartLink } from "@/components/store/CartLink";
import { SERVICES, SOLUTIONS, STORE_CATEGORIES } from "@/lib/divisions";

// Menus are generated from the registry: a new product, industry, application or guide appears here with no edit.
export async function Header() {
  const site = await getSite();
  const prodCols = SECTORS.map((s) => ({ key: s, label: SECTOR_META[s].label, links: site.sectorProducts(s).map((p) => ({ href: `/products/${p.slug}`, label: p.name })) })).filter((c) => c.links.length);
  const indCols = SECTORS.map((s) => ({ key: s, label: SECTOR_META[s].label, links: site.sectorIndustries(s).map((i) => ({ href: `/industries/${i.slug}`, label: i.name })) })).filter((c) => c.links.length);
  const services = SERVICES.map((s) => ({ href: `/services/${s.slug}`, label: s.name }));
  const solutions = SOLUTIONS.map((s) => ({ href: `/solutions/${s.slug}`, label: s.name }));
  const store = STORE_CATEGORIES.map((c) => ({ href: `/store/category/${c.slug}`, label: c.name }));
  // Applications now lives inside Resources (same URLs). The footer and /applications still list every application.
  const resourceLinks = [{ href: "/applications", label: "All applications" }, ...site.resources.filter((r) => r.type !== "glossary").slice(0, 8).map((r) => ({ href: `/resources/${r.slug}`, label: r.title }))];

  const groups: NavGroup[] = [
    { title: "Services", href: "/services", links: services },
    { title: "IoT Solutions", href: "/solutions", links: solutions },
    { title: "Store", href: "/store", links: store },
    { title: "Products", href: "/products", links: prodCols.flatMap((c) => c.links) },
    { title: "Industries", href: "/industries", links: indCols.flatMap((c) => c.links) },
    { title: "Resources", href: "/resources", links: resourceLinks },
  ];
  const items: DesktopNavItem[] = [
    { type: "list", id: "services", label: "Services", href: "/services", links: services },
    { type: "list", id: "solutions", label: "IoT Solutions", href: "/solutions", links: solutions },
    { type: "list", id: "store", label: "Store", href: "/store", links: store },
    { type: "mega", id: "products", label: "Products", href: "/products", cols: prodCols },
    { type: "mega", id: "industries", label: "Industries", href: "/industries", cols: indCols },
    { type: "list", id: "resources", label: "Resources", href: "/resources", links: resourceLinks },
    { type: "link", id: "pricing", label: "Pricing", href: "/pricing" },
  ];

  return (
    <header data-theme="dark" className="sticky top-0 z-40 border-b backdrop-blur" style={{ background: "rgba(10,22,34,.94)", borderColor: "var(--border)" }}>
      <a href="#main" className="skip-link">Skip to content</a>
      {/* `relative` here is what the mega menu panels are measured against */}
      <div className="container-x relative flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="ConnectAtom home" className="shrink-0"><Logo width={150} /></Link>
        <DesktopNav items={items} />
        <div className="flex items-center gap-2">
          <CartLink />
          <Link href="/book-pilot" className="btn btn-primary hide-xs !h-10 whitespace-nowrap no-underline">Book a pilot</Link>
          <MobileNav groups={groups} />
        </div>
      </div>
    </header>
  );
}
