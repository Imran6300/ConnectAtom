// The Phase 2 site-content contract must accept every real record it will hold and refuse the shapes that would break URLs or SEO.
import test from "node:test";
import assert from "node:assert/strict";
import { SitePageSchema, SiteConfigSchema, SeoPageRowSchema, pageSlugFor, SEO_FAMILIES } from "../../src/lib/catalogue/site-content-types";
import { SERVICES, SOLUTIONS, STORE_CATEGORIES } from "../../src/lib/divisions";
import { STATIC_PAGES, buildSite } from "../../src/lib/catalogue/site";
import { STATIC_CATALOGUE } from "../../src/content/catalogue";
import { PLANS, GENERAL_FAQS } from "../../src/content/plans";
import { FAMILIES } from "../../src/lib/seo/sitemap";

const wrap = (kind: string, prefix: string, family: string, s: { slug: string; name: string; summary: string; updatedAt: string }) =>
  ({ kind, slug: s.slug, path: `${prefix}${s.slug}`, status: "live", title: s.name, description: s.summary, family, updatedAt: s.updatedAt, content: s });

test("every real service, solution and store category is a valid site page", () => {
  for (const s of SERVICES) assert.ok(SitePageSchema.safeParse(wrap("service", "/services/", "services", s)).success, s.slug);
  for (const s of SOLUTIONS) assert.ok(SitePageSchema.safeParse(wrap("solution", "/solutions/", "solutions", s)).success, s.slug);
  for (const s of STORE_CATEGORIES) assert.ok(SitePageSchema.safeParse(wrap("store-category", "/store/category/", "store", s)).success, s.slug);
});

test("every real static page is a valid site page, and slugs are derived from paths", () => {
  for (const [path, template, title, lm] of STATIC_PAGES) {
    const legal = template === "legal";
    const rec = legal
      ? { kind: "legal", slug: path.split("/")[2], path, status: "live", title, updatedAt: lm, family: "pages", content: { body: [{ h: "Section", p: ["Paragraph text."] }] } }
      : { kind: "page", slug: pageSlugFor(path), path, status: "live", title, template, updatedAt: lm || "2026-11-26", family: "pages" };
    assert.ok(SitePageSchema.safeParse(rec).success, path);
  }
  assert.equal(pageSlugFor("/"), "home");
  assert.equal(pageSlugFor("/tools/spoilage-cost-calculator"), "tools-spoilage-cost-calculator");
});

test("a site page cannot drift away from the live URL structure", () => {
  const good = wrap("service", "/services/", "services", SERVICES[0]);
  assert.ok(!SitePageSchema.safeParse({ ...good, path: `/service/${SERVICES[0].slug}` }).success);
  assert.ok(!SitePageSchema.safeParse({ ...good, family: "solutions" }).success);
  assert.ok(!SitePageSchema.safeParse({ ...good, content: { ...SERVICES[0], slug: "other-slug" } }).success);
  assert.ok(!SitePageSchema.safeParse({ ...good, extra: 1 }).success, "unknown fields are rejected");
  assert.ok(!SitePageSchema.safeParse({ kind: "page", slug: "x", path: "/y", status: "live", title: "Title", template: "company", updatedAt: "2026-11-26" }).success);
});

test("real plans, general FAQs validate as site config; bad config is refused", () => {
  const now = "2026-12-03";
  assert.ok(SiteConfigSchema.safeParse({ key: "plans", status: "live", updatedAt: now, value: { plans: PLANS } }).success);
  assert.ok(SiteConfigSchema.safeParse({ key: "faqs.general", status: "live", updatedAt: now, value: { items: GENERAL_FAQS } }).success);
  assert.ok(!SiteConfigSchema.safeParse({ key: "plans", status: "live", updatedAt: now, value: { plans: [PLANS[0], PLANS[0]] } }).success, "duplicate plan keys");
  assert.ok(!SiteConfigSchema.safeParse({ key: "plans", status: "live", updatedAt: now, value: { plans: [{ ...PLANS[0], monthly: 29.9 }] } }).success, "prices are whole rupees");
  assert.ok(!SiteConfigSchema.safeParse({ key: "navigation", status: "live", updatedAt: now, value: {} }).success);
});

test("registry rows from the real site satisfy the seo_pages schema", () => {
  const site = buildSite(STATIC_CATALOGUE, []);
  for (const r of site.rows) {
    const { ...row } = r as unknown as Record<string, unknown>;
    for (const k of ["ok", "noindex", "canonicalOverride"]) delete row[k]; // helper flags the frontend leaks into rows; the stored row drops them
    const res = SeoPageRowSchema.safeParse(row);
    assert.ok(res.success, `${r.url}: ${res.success ? "" : res.error.issues[0].message}`);
  }
});

test("the family list matches the sitemap families exactly", () => { assert.deepEqual([...SEO_FAMILIES], FAMILIES); });
