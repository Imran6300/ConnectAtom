// Validate authored content files against the catalogue schemas.
// Usage: npx tsx scripts/validate-content.ts <file.ts> [<file.ts> ...]     (a file's default export: one record or an array)
//        npx tsx scripts/validate-content.ts --all                          (the whole static catalogue + relation integrity)
import path from "node:path";
import { STATIC_CATALOGUE } from "../src/content/catalogue";
import { SERVICES, SOLUTIONS, STORE_CATEGORIES, STORE_PRODUCTS } from "../src/lib/divisions";
import { ServiceSchema, SolutionSchema, StoreCategorySchema, StoreProductSchema } from "../src/lib/divisions/types";
import { MIN_WORDS, wordCount } from "../src/lib/catalogue/site";
import { ProductSchema, IndustrySchema, ApplicationSchema, ResourceSchema, FitSchema, TAG_VOCAB } from "../src/lib/catalogue/types";

const BANNED = ["cutting-edge", "revolutionary", "next-gen", "seamless", "synergy", "game-changing", "world-class", "state-of-the-art", "empower", "unlock", "holistic", "robust solution", "best-in-class", "leverage", "paradigm", "turnkey", "ecosystem"];
const FORBIDDEN_PATTERNS: [RegExp, string][] = [
  [/\b(ISO|IEC|IS)\s?\d{3,6}\b/i, "names a standard number (needs a source: add to sourcesNeeded instead)"],
  [/\b(WHO|FSSAI|CDSCO|GDP|HACCP|NABL|NABH|FDA)\b/, "names a regulator or scheme (needs a source: add to sourcesNeeded instead)"],
  [/\b\d{2,3}%\s+(of|reduction|savings?|less|more|faster)\b/i, "contains a statistic (no invented numbers)"],
  [/\b(guarantee[sd]?|certified|compliant with)\b/i, "promise or certification language (brand rule: say what we do and do not)"],
];
const wc = (s: string) => s.split(/\s+/).filter(Boolean).length;
const flat = (o: unknown): string[] => typeof o === "string" ? [o] : Array.isArray(o) ? o.flatMap(flat) : o && typeof o === "object" ? Object.values(o).flatMap(flat) : [];

type Kind = "product" | "industry" | "application" | "resource" | "fit";
const SCHEMAS = { product: ProductSchema, industry: IndustrySchema, application: ApplicationSchema, resource: ResourceSchema, fit: FitSchema };
const COLLECTIONS: Record<string, Kind> = { products: "product", industries: "industry", applications: "application", resources: "resource", fits: "fit" };

function check(kind: Kind, r: any): string[] {
  const res = SCHEMAS[kind].safeParse(r);
  const text = flat(r).join(" ");
  const issues: string[] = [];
  if (!res.success) for (const i of res.error.issues.slice(0, 12)) issues.push(`schema ${i.path.join(".")}: ${i.message}`);
  for (const w of BANNED) if (new RegExp(`\\b${w}\\b`, "i").test(text)) issues.push(`banned word: ${w}`);
  const sentences = text.split(/(?<=[.?!])\s+/);
  for (const [re, why] of FORBIDDEN_PATTERNS) {
    const hit = sentences.find((x) => re.test(x) && !(why.startsWith("promise") && /\b(not|never|no|n't|cannot|without)\b/i.test(x) || x.trim().endsWith("?")));
    if (hit) issues.push(`"${hit.match(re)![0]}" ${why}`);
  }
  for (const t of (r.tags ?? []) as string[]) if (!(TAG_VOCAB as readonly string[]).includes(t)) issues.push(`tag not in vocabulary: ${t}`);
  if (/!!|\bALERT!/.test(text)) issues.push("alarmist punctuation");
  return issues;
}

/** Rules for the three divisions. They exist so a page can never claim more than the business can deliver. */
function checkDivisions(): { label: string; issues: string[]; words: number }[] {
  const out: { label: string; issues: string[]; words: number }[] = [];
  const products = new Map((STATIC_CATALOGUE as any).products.map((p: any) => [p.slug, p]));
  const svc = new Set(SERVICES.map((x) => x.slug)), sol = new Set(SOLUTIONS.map((x) => x.slug)), cats = new Set(STORE_CATEGORIES.map((x) => x.slug));
  const PRICE = /₹|\bINR\b|\bRs\.\s?\d|\bRs \d/;
  const FORBIDDEN: [RegExp, string][] = [[/free pilot|money-back|money back|free for 30|free trial/i, "old pilot wording: the one offer is paid and refundable"], [/\b(iso ?9001|iso ?27001|ce certified|bis certified|ul listed)\b/i, "certification claim"], [/(?<!(?:not|cannot|never|no) )guarantee[ds]? (delivery|that every)/i, "delivery guarantee"], [/ip ?6[5-8]\b(?![^.]*\b(to be confirmed|not claimed|design|planned|untested|until)\b)/i, "unqualified ingress rating claim"]];
  const common = (label: string, rec: any, issues: string[]) => { const t = flat(rec).join(" "); for (const [re, why] of FORBIDDEN) { const m = t.match(re); if (m) issues.push(`"${m[0]}": ${why}`); } if (/!!/.test(t)) issues.push("alarmist punctuation"); void label; };
  const dupes = (xs: { slug: string }[], k: string, issues: string[]) => { const seen = new Set<string>(); for (const x of xs) { if (seen.has(x.slug)) issues.push(`duplicate ${k} slug ${x.slug}`); seen.add(x.slug); } };
  const meta: string[] = []; dupes(SERVICES, "service", meta); dupes(SOLUTIONS, "solution", meta); dupes(STORE_CATEGORIES, "category", meta); dupes(STORE_PRODUCTS, "product", meta);
  out.push({ label: "divisions:slugs", issues: meta, words: 0 });
  for (const r of SERVICES) {
    const issues: string[] = []; const z = ServiceSchema.safeParse(r); if (!z.success) for (const i of z.error.issues.slice(0, 8)) issues.push(`schema ${i.path.join(".")}: ${i.message}`);
    const w = wordCount(r); if (w < MIN_WORDS.service) issues.push(`thin: ${w} words (min ${MIN_WORDS.service})`);
    if (PRICE.test(flat(r).join(" "))) issues.push("services are quote-based: no prices");
    for (const x of r.relatedServices) if (!svc.has(x)) issues.push(`unknown related service ${x}`);
    if (r.relatedServices.includes(r.slug)) issues.push("links to itself");
    for (const x of r.relatedSolutions) if (!sol.has(x)) issues.push(`unknown related solution ${x}`);
    for (const x of r.relatedProducts) if (!products.has(x)) issues.push(`unknown related product ${x}`);
    for (const x of r.relatedStoreCategories) if (!cats.has(x)) issues.push(`unknown store category ${x}`);
    common(r.slug, r, issues); out.push({ label: `service:${r.slug}`, issues, words: w });
  }
  const RANK: Record<string, number> = { "in-development": 0, custom: 0, "pilot-ready": 1, available: 2 };
  for (const r of SOLUTIONS) {
    const issues: string[] = []; const z = SolutionSchema.safeParse(r); if (!z.success) for (const i of z.error.issues.slice(0, 8)) issues.push(`schema ${i.path.join(".")}: ${i.message}`);
    const w = wordCount(r); if (w < MIN_WORDS.solution) issues.push(`thin: ${w} words (min ${MIN_WORDS.solution})`);
    if (PRICE.test(flat(r).join(" "))) issues.push("no prices on solution pages: pilot fee comes from SITE.pilot, plans from /pricing");
    const prod: any = r.productSlug ? products.get(r.productSlug) : undefined;
    if (r.productSlug && !prod) issues.push(`unknown product ${r.productSlug}`);
    if (prod && RANK[r.status] > RANK[prod.availability]) issues.push(`status "${r.status}" is better than product "${prod.availability}"`);
    if (r.status === "available" && (!prod || prod.specs.some((x: any) => x.status === "to-confirm"))) issues.push('"available" needs a product with no to-confirm specs');
    if (!r.alerts.some((a) => a.channel === "email" || a.channel === "dashboard")) issues.push("must list at least one alert channel that works today");
    for (const a of r.alerts) if ((a.channel === "sms" || a.channel === "voice") && !/not (available|built)|planned|registration/i.test(a.body)) issues.push(`${a.channel} must say it is not available yet`);
    for (const x of r.relatedServices) if (!svc.has(x)) issues.push(`unknown related service ${x}`);
    for (const x of r.relatedSolutions) if (!sol.has(x)) issues.push(`unknown related solution ${x}`);
    if (r.relatedSolutions.includes(r.slug)) issues.push("links to itself");
    for (const x of r.relatedProducts) if (!products.has(x)) issues.push(`unknown related product ${x}`);
    for (const x of r.relatedStoreCategories) if (!cats.has(x)) issues.push(`unknown store category ${x}`);
    common(r.slug, r, issues); out.push({ label: `solution:${r.slug}`, issues, words: w });
  }
  for (const r of STORE_CATEGORIES) {
    const issues: string[] = []; const z = StoreCategorySchema.safeParse(r); if (!z.success) for (const i of z.error.issues.slice(0, 8)) issues.push(`schema ${i.path.join(".")}: ${i.message}`);
    if (PRICE.test(flat(r).join(" "))) issues.push("categories carry no prices");
    for (const x of r.relatedSolutions) if (!sol.has(x)) issues.push(`unknown related solution ${x}`);
    for (const x of r.relatedServices) if (!svc.has(x)) issues.push(`unknown related service ${x}`);
    common(r.slug, r, issues); out.push({ label: `store-category:${r.slug}`, issues, words: wordCount(r) });
  }
  for (const r of STORE_PRODUCTS) {
    const issues: string[] = []; const z = StoreProductSchema.safeParse(r); if (!z.success) for (const i of z.error.issues.slice(0, 8)) issues.push(`schema ${i.path.join(".")}: ${i.message}`);
    if (r.slug === "category") issues.push('slug "category" collides with /store/category');
    if (!cats.has(r.category)) issues.push(`unknown category ${r.category}`);
    common(r.slug, r, issues); out.push({ label: `store-product:${r.slug}`, issues, words: wordCount(r) });
  }
  // the schema itself must keep rejecting unsafe publishes (a regression test for the rule, not for data)
  const bad = StoreProductSchema.safeParse({ slug: "x-test", sku: "X-1", name: "Test product", category: "sensors", status: "published", summary: "A test product used only to check validation.", description: ["A test product description long enough."], specs: [], images: [], stockStatus: "in-stock", supplierVerified: false, updatedAt: "2026-11-28" });
  out.push({ label: "store-schema:rejects-unverified-publish", issues: bad.success ? ["a published product with no price, specs, image or verified supplier was accepted"] : [], words: 0 });
  return out;
}

async function main() {
  const all = process.argv.includes("--all");
  const files = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  if (!all && !files.length) { console.error("Nothing to validate. Pass --all (whole static catalogue) or one or more content files."); process.exit(2); }
  const jobs: { kind: Kind; label: string; rec: any }[] = [];
  if (all) {
    for (const [name, kind] of Object.entries(COLLECTIONS)) for (const rec of ((STATIC_CATALOGUE as any)[name] ?? []) as any[]) jobs.push({ kind, label: `${kind}:${rec.slug ?? `${rec.productSlug}/${rec.industrySlug}`}`, rec });
  }
  for (const f of files) {
    const mod = await import(path.resolve(f));
    const kind: Kind = f.includes("/products/") ? "product" : f.includes("/industries/") ? "industry" : f.includes("applications") ? "application" : f.includes("/resources/") ? "resource" : "fit";
    for (const rec of ([] as any[]).concat(mod.default ?? [])) jobs.push({ kind, label: `${kind}:${rec.slug ?? rec.productSlug}`, rec });
  }
  let bad = 0;
  if (all) for (const d of checkDivisions()) { console.log(`${d.issues.length ? "FAIL" : "ok  "} ${d.label}${d.words ? `  (${d.words} words)` : ""}`); for (const i of d.issues) console.log(`     - ${i}`); if (d.issues.length) bad++; }
  for (const j of jobs) {
    const issues = check(j.kind, j.rec);
    console.log(`${issues.length ? "FAIL" : "ok  "} ${j.label}  (${wc(flat(j.rec).join(" "))} words)`);
    for (const i of issues) console.log(`     - ${i}`);
    if (issues.length) bad++;
  }
  console.log(`\n${jobs.length} record(s) checked, ${bad} with issues`);
  if (bad) process.exit(1);
}
main();
