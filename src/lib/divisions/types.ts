// Data contract for the three connected divisions: Services (custom engineering), Solutions (ready-to-deploy monitoring)
// and Store (hardware). Same approach as the catalogue: typed records validated by zod, pages are views of records.
import { z } from "zod";

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug: lowercase letters, digits, single hyphens");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "ISO date");
const titleBody = z.object({ title: z.string().min(3), body: z.string().min(20) });
const faq = z.object({ q: z.string().min(8), a: z.string().min(20) });

/** How a division page may describe what ConnectAtom can do. Nothing says "available" unless the linked product really is. */
export const SOLUTION_STATUS = ["available", "pilot-ready", "in-development", "custom"] as const;
export type SolutionStatus = (typeof SOLUTION_STATUS)[number];

/** Examples must say what they are. "reference" = a real piece of our own work that is not a customer project. */
export const EXAMPLE_LABEL = ["demonstration", "prototype", "reference"] as const;

export const ServiceSchema = z.object({
  slug, name: z.string().min(4), short: z.string().min(3).max(34), summary: z.string().min(60).max(165),
  heroTitle: z.string().min(10), heroLede: z.string().min(40),
  what: z.array(z.string().min(60)).min(2),
  problems: z.array(titleBody).min(3),
  included: z.array(z.string().min(8)).min(5),
  tech: z.array(z.object({ group: z.string(), items: z.array(z.string()).min(2) })).min(2),
  process: z.array(titleBody).min(4),
  deliverables: z.array(z.string().min(8)).min(4),
  examples: z.array(z.object({ title: z.string(), body: z.string().min(30), label: z.enum(EXAMPLE_LABEL) })),
  faqs: z.array(faq).min(4),
  cta: z.object({ label: z.string(), need: z.string() }),
  relatedServices: z.array(slug).min(2), relatedSolutions: z.array(slug), relatedProducts: z.array(slug), relatedStoreCategories: z.array(slug),
  updatedAt: isoDate,
});
export type Service = z.infer<typeof ServiceSchema>;

const channel = z.enum(["dashboard", "email", "whatsapp", "sms", "voice"]);
export const SolutionSchema = z.object({
  slug, name: z.string().min(4), short: z.string().min(3).max(34), summary: z.string().min(60).max(165),
  heroTitle: z.string().min(10), heroLede: z.string().min(40),
  status: z.enum(SOLUTION_STATUS),
  /** The catalogue product that backs this solution. Specs are shown from that record, never retyped here. */
  productSlug: slug.optional(),
  statusNote: z.string().min(30),
  what: z.array(z.string().min(60)).min(2),
  industries: z.array(z.string().min(3)).min(3),
  useCases: z.array(titleBody).min(3),
  sensors: z.array(z.object({ name: z.string(), note: z.string().min(15) })).min(2),
  controller: z.array(z.string().min(15)).min(2),
  connectivity: z.array(z.object({ name: z.string(), note: z.string().min(15) })).min(2),
  dashboard: z.array(z.string().min(10)).min(3),
  alerts: z.array(z.object({ title: z.string(), body: z.string().min(20), channel })).min(3),
  install: z.array(z.string().min(15)).min(3),
  specNote: z.string().min(30),
  faqs: z.array(faq).min(4),
  relatedServices: z.array(slug).min(1), relatedSolutions: z.array(slug), relatedProducts: z.array(slug), relatedStoreCategories: z.array(slug),
  updatedAt: isoDate,
});
export type Solution = z.infer<typeof SolutionSchema>;

/* ---------------------------------------------------------------- store */
export const STORE_STATUS = ["draft", "coming-soon", "published"] as const;
export const STOCK_STATUS = ["in-stock", "low-stock", "out-of-stock", "made-to-order", "unavailable"] as const;

export const StoreCategorySchema = z.object({
  slug, name: z.string().min(4), short: z.string().min(3).max(30), summary: z.string().min(40).max(165),
  intro: z.array(z.string().min(60)).min(1),
  /** Product TYPES we intend to carry. A wish list, not inventory: no product pages, no prices, no stock. */
  plannedTypes: z.array(z.string().min(3)).min(3),
  relatedSolutions: z.array(slug), relatedServices: z.array(slug), order: z.number().int(), updatedAt: isoDate,
});
export type StoreCategory = z.infer<typeof StoreCategorySchema>;

/** Product data architecture (Phase 2 persists the same shape in MongoDB). Money is integer paise, never floats.
 *  Rule enforced by validation: a `published` product MUST have verified sourcing, a price, a SKU, at least one spec and a real image or declared placeholder. */
export const StoreProductSchema = z.object({
  slug, sku: z.string().min(3), name: z.string().min(4), brand: z.string().optional(),
  category: slug, status: z.enum(STORE_STATUS),
  summary: z.string().min(30).max(200), description: z.array(z.string().min(30)).min(1),
  specs: z.array(z.object({ label: z.string(), value: z.string(), source: z.enum(["datasheet", "measured", "supplier"]) })),
  images: z.array(z.object({ src: z.string().startsWith("/").optional(), alt: z.string().min(8), kind: z.enum(["photo", "render"]) })),
  datasheet: z.object({ href: z.string().startsWith("/"), title: z.string() }).optional(),
  pricePaise: z.number().int().positive().optional(), discountPricePaise: z.number().int().positive().optional(), gstPercent: z.number().min(0).max(28).optional(),
  stock: z.number().int().min(0).optional(), stockStatus: z.enum(STOCK_STATUS),
  shipping: z.string().optional(), warranty: z.string().optional(), compatibility: z.array(z.string()).optional(),
  relatedSlugs: z.array(slug).optional(), supplierVerified: z.boolean(),
  seo: z.object({ title: z.string().max(70).optional(), description: z.string().max(170).optional() }).optional(),
  updatedAt: isoDate,
}).superRefine((p, ctx) => {
  if (p.status === "published") {
    const need: [boolean, string][] = [
      [p.supplierVerified, "supplierVerified must be true before publishing"], [p.pricePaise != null, "published product needs a price"],
      [p.specs.length > 0, "published product needs verified specs"], [p.images.length > 0, "published product needs an image"],
    ];
    for (const [ok, msg] of need) if (!ok) ctx.addIssue({ code: "custom", message: msg });
  }
  if (p.discountPricePaise != null && (p.pricePaise == null || p.discountPricePaise >= p.pricePaise)) ctx.addIssue({ code: "custom", message: "discount must be lower than price" });
});
export type StoreProduct = z.infer<typeof StoreProductSchema>;
