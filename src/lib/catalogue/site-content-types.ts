// Data contract for the Phase 2 collections that had no zod schema yet: site_pages, site_config, seo_pages.
// Additive only. Catalogue records keep using ./types.ts; services, solutions and store categories keep using @/lib/divisions/types.
// The backend generates its validators from these three files (see ConnectAtom-Backend scripts/sync-catalogue-contract.js),
// so a rule is written here once and enforced in the API, the database models and the frontend.
import { z } from "zod";
import { STATUSES, SeoFieldsSchema } from "./types";
import { ServiceSchema, SolutionSchema, StoreCategorySchema } from "@/lib/divisions/types";

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug: lowercase letters, digits, single hyphens");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}(T[\d:.]+Z?)?$/, "ISO date");
const faq = z.object({ q: z.string().min(8), a: z.string().min(20) });
const path = z.string().regex(/^\/(?:[a-z0-9]+(?:[-/][a-z0-9]+)*)?$/, "path: lowercase, no trailing slash, no query");

/** Page families. Same list as the sitemap files (src/lib/seo/sitemap.ts FAMILIES). */
export const SEO_FAMILIES = ["pages", "products", "industries", "combinations", "applications", "resources", "services", "solutions", "store"] as const;
export type SeoFamily = (typeof SEO_FAMILIES)[number];

/* ------------------------------------------------------------------ site_pages */

export const PAGE_KINDS = ["page", "service", "solution", "store-category", "legal"] as const;
export type PageKind = (typeof PAGE_KINDS)[number];
/** The URL of a service, solution, store category or legal page is fixed by its slug, so a record cannot drift away from the live URL structure. */
export const KIND_PATH_PREFIX: Record<PageKind, string | null> = { page: null, service: "/services/", solution: "/solutions/", "store-category": "/store/category/", legal: "/legal/" };
export const KIND_FAMILY: Record<PageKind, SeoFamily | null> = { page: null, service: "services", solution: "solutions", "store-category": "store", legal: "pages" };
/** Slug of a `page` record, derived from its path: "/" is "home", "/tools/spoilage-cost-calculator" is "tools-spoilage-cost-calculator". */
export const pageSlugFor = (p: string) => (p === "/" ? "home" : p.slice(1).replace(/\//g, "-"));

export const LegalContentSchema = z.object({ body: z.array(z.object({ h: z.string().min(2), p: z.array(z.string().min(5)).min(1) })).min(1) }).strict();

export const SitePageSchema = z.object({
  kind: z.enum(PAGE_KINDS),
  slug,
  path,
  status: z.enum(STATUSES),
  title: z.string().min(3),
  shortTitle: z.string().min(3).optional(), // label used in the page registry and menus when it differs from the title
  description: z.string().max(200).optional(),
  template: z.string().min(2).optional(), // required for kind "page" (home, hub, company, tool, store-hub ...)
  family: z.enum(SEO_FAMILIES).default("pages"),
  lastmod: isoDate.optional(), // hub pages derive their date from their children and leave this empty
  updatedAt: isoDate,
  seo: SeoFieldsSchema.optional(),
  content: z.unknown().optional(), // service, solution, store-category and legal records carry their full body here
}).strict().superRefine((p, ctx) => {
  const bad = (m: string, pth: (string | number)[] = []) => ctx.addIssue({ code: "custom", message: m, path: pth });
  const prefix = KIND_PATH_PREFIX[p.kind];
  if (prefix) { if (p.path !== `${prefix}${p.slug}`) bad(`path must be ${prefix}${p.slug} for kind ${p.kind}`, ["path"]); }
  else if (p.slug !== pageSlugFor(p.path)) bad(`slug must be ${pageSlugFor(p.path)} for path ${p.path}`, ["slug"]);
  const fam = KIND_FAMILY[p.kind];
  if (fam && p.family !== fam) bad(`family must be ${fam} for kind ${p.kind}`, ["family"]);
  if (p.kind === "page" && !p.template) bad("template is required for kind page", ["template"]);
  const body = (schema: z.ZodTypeAny, needsSlug: boolean) => {
    const r = schema.safeParse(p.content);
    if (!r.success) { for (const i of r.error.issues) bad(i.message, ["content", ...i.path]); return; }
    if (needsSlug && (r.data as { slug: string }).slug !== p.slug) bad("content.slug must equal slug", ["content", "slug"]);
  };
  if (p.kind === "service") body(ServiceSchema, true);
  else if (p.kind === "solution") body(SolutionSchema, true);
  else if (p.kind === "store-category") body(StoreCategorySchema, true);
  else if (p.kind === "legal") body(LegalContentSchema, false);
});
export type SitePage = z.infer<typeof SitePageSchema>;

/* ------------------------------------------------------------------ site_config */

export const CONFIG_KEYS = ["brand", "plans", "faqs.general", "navigation"] as const;
export type ConfigKey = (typeof CONFIG_KEYS)[number];

const NavLink = z.object({ label: z.string().min(2), href: z.string().startsWith("/") });
export const NavigationSchema = z.object({
  header: z.array(z.object({
    id: z.string().regex(/^[a-z0-9-]+$/), label: z.string().min(2), href: z.string().startsWith("/"),
    type: z.enum(["link", "list", "mega"]),
    /** Where the dropdown entries come from: generated from live records (so a new record appears with no edit), or `static` links below. */
    source: z.enum(["services", "solutions", "store-categories", "products-by-sector", "industries-by-sector", "resources", "static"]).optional(),
    links: z.array(NavLink).optional(),
  }).strict()).min(1),
  footer: z.object({ company: z.array(NavLink), legal: z.array(NavLink) }).strict(),
  cta: NavLink,
}).strict();

export const BrandSchema = z.object({
  name: z.string().min(2), tagline: z.string().min(3), supportLine: z.string().min(3), city: z.string().min(2), boilerplate: z.string().min(50),
  pilot: z.object({ cta: z.string().min(3), label: z.string().min(3), oneLine: z.string().min(20) }).strict(),
}).strict();

export const PlanSchema = z.object({
  key: z.enum(["starter", "pro", "business"]), name: z.string().min(2),
  monthly: z.number().int().positive(), annual: z.number().int().positive(), rows: z.record(z.string()), highlight: z.boolean().optional(),
}).strict();
export const PlansSchema = z.object({ plans: z.array(PlanSchema).min(1) }).strict().superRefine((v, ctx) => {
  const keys = v.plans.map((p) => p.key);
  if (new Set(keys).size !== keys.length) ctx.addIssue({ code: "custom", message: "plan keys must be unique", path: ["plans"] });
});
export const FaqsSchema = z.object({ items: z.array(faq).min(1) }).strict();

const CONFIG_VALUE: Record<ConfigKey, z.ZodTypeAny> = { brand: BrandSchema, plans: PlansSchema, "faqs.general": FaqsSchema, navigation: NavigationSchema };
export const SiteConfigSchema = z.object({
  // updatedAt is the date of the last real content edit. It is OPTIONAL: a config record whose source never recorded an edit date carries none,
  // rather than a made-up one. The moment a record is edited, the editor sets it. (Import time is separate metadata: createdAt / modifiedAt / seedVersion in the database.)
  key: z.enum(CONFIG_KEYS), status: z.enum(STATUSES), updatedAt: isoDate.optional(), value: z.unknown(),
}).strict().superRefine((c, ctx) => {
  const r = CONFIG_VALUE[c.key].safeParse(c.value);
  if (!r.success) for (const i of r.error.issues) ctx.addIssue({ code: "custom", message: i.message, path: ["value", ...i.path] });
});
export type SiteConfig = z.infer<typeof SiteConfigSchema>;

/* ------------------------------------------------------------------ seo_pages (materialized page registry) */

export const GateResultSchema = z.object({ passed: z.boolean(), failures: z.array(z.string()), wordCount: z.number().int().min(0), overlap: z.number().min(0).max(1) }).strict();
export const SeoPageRowSchema = z.object({
  url: z.string().startsWith("/"),
  family: z.enum(SEO_FAMILIES),
  template: z.string().min(2),
  title: z.string().min(1),
  description: z.string().optional(),
  indexable: z.boolean(),
  state: z.enum(["published", "draft", "noindex"]),
  reasons: z.array(z.string()),
  lastmod: z.string().regex(/^\d{4}-\d{2}-\d{2}/),
  canonical: z.string().url(),
  wordCount: z.number().int().min(0),
  entity: z.object({ type: z.string(), slug: z.string() }).strict().optional(),
  gate: GateResultSchema.optional(),
}).strict().superRefine((r, ctx) => {
  if (r.indexable !== (r.reasons.length === 0)) ctx.addIssue({ code: "custom", message: "indexable must be true exactly when there are no reasons", path: ["indexable"] });
  if ((r.state === "published") !== r.indexable) ctx.addIssue({ code: "custom", message: "state must be published exactly when indexable", path: ["state"] });
});
export type SeoPageRow = z.infer<typeof SeoPageRowSchema>;
