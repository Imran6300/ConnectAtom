// The four site_config records (MongoDB collection `site_config`): brand, plans, faqs.general, navigation.
// Brand, plans and FAQs are read from the files that already own them (src/lib/site.ts, src/content/plans.ts), so nothing is copied by hand.
// NAVIGATION is the one structure that used to exist only as JSX (components/layout/Header.tsx and Footer.tsx). It is described here once;
// scripts/tests/site-config.test.ts fails if Header.tsx or Footer.tsx stop matching it, so the two cannot drift apart silently.
// The header and footer still render from their own JSX today. Reading this record at runtime is API/frontend work for a later phase.
import { SITE } from "@/lib/site";
import { PLANS, GENERAL_FAQS } from "@/content/plans";
import type { ConfigKey } from "@/lib/catalogue/site-content-types";

export const NAVIGATION = {
  header: [
    { id: "services", label: "Services", href: "/services", type: "list", source: "services" },
    { id: "solutions", label: "IoT Solutions", href: "/solutions", type: "list", source: "solutions" },
    { id: "store", label: "Store", href: "/store", type: "list", source: "store-categories" },
    { id: "products", label: "Products", href: "/products", type: "mega", source: "products-by-sector" },
    { id: "industries", label: "Industries", href: "/industries", type: "mega", source: "industries-by-sector" },
    { id: "resources", label: "Resources", href: "/resources", type: "list", source: "resources" },
    { id: "pricing", label: "Pricing", href: "/pricing", type: "link", source: "static" },
  ],
  footer: {
    company: [
      { label: "How it works", href: "/how-it-works" }, { label: "Pilot terms", href: "/pilot" }, { label: "Pricing", href: "/pricing" },
      { label: "Security", href: "/security" }, { label: "About", href: "/about" }, { label: "Partners", href: "/partners" }, { label: "Contact", href: "/contact" },
    ],
    // The footer's "Cookie settings" control is an interactive component, not a link, so it is not a navigation record.
    legal: [
      { label: "Privacy policy", href: "/legal/privacy" }, { label: "Terms of service", href: "/legal/terms" },
      { label: "Refunds and cancellation", href: "/legal/refunds" }, { label: "Shipping", href: "/legal/shipping" },
      { label: "Warranty and disclaimers", href: "/legal/warranty" }, { label: "Sign in", href: "/login" },
    ],
  },
  cta: { label: "Book a pilot", href: "/book-pilot" },
} as const;

// No `updatedAt`: the source never recorded when brand, plans, FAQs or navigation were last edited, and a date is not invented for them.
// The database stamps its own import time (createdAt/modifiedAt) separately; the editor that changes a value later sets `updatedAt`.
export type SiteConfigRecord = { key: ConfigKey; status: "live"; value: unknown };

/** Brand fields that are constants in src/lib/site.ts. Environment-driven values (url, email, phone, WhatsApp, pilot fee) are NOT brand records. */
export function siteConfigRecords(): SiteConfigRecord[] {
  const rec = (key: ConfigKey, value: unknown): SiteConfigRecord => ({ key, status: "live", value });
  return [
    rec("brand", {
      name: SITE.name, tagline: SITE.tagline, supportLine: SITE.supportLine, city: SITE.city, boilerplate: SITE.boilerplate,
      pilot: { cta: SITE.pilot.cta, label: SITE.pilot.label, oneLine: SITE.pilot.oneLine },
    }),
    rec("plans", { plans: PLANS }),
    rec("faqs.general", { items: GENERAL_FAQS }),
    rec("navigation", JSON.parse(JSON.stringify(NAVIGATION))),
  ];
}
