// Phase 3: the site_config records and legal documents that the catalogue export hands to MongoDB must be valid, complete and in step with the JSX that still renders them.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SiteConfigSchema, SitePageSchema, CONFIG_KEYS } from "../../src/lib/catalogue/site-content-types";
import * as siteConfigModule from "../../src/content/site-config";
import { siteConfigRecords, NAVIGATION } from "../../src/content/site-config";
import { LEGAL_DOCS } from "../../src/content/legal";
import { STATIC_PAGES } from "../../src/lib/catalogue/site";

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), "utf8").replace(/\r\n/g, "\n");

test("exactly the four site_config keys are produced and each validates", () => {
  const recs = siteConfigRecords();
  assert.deepEqual(recs.map((r) => r.key).sort(), [...CONFIG_KEYS].sort());
  for (const r of recs) { const res = SiteConfigSchema.safeParse(r); assert.ok(res.success, `${r.key}: ${res.success ? "" : JSON.stringify(res.error.issues.slice(0, 2))}`); }
});

test("site_config records carry no invented content date; a genuine date is still accepted and preserved", () => {
  const recs = siteConfigRecords();
  for (const r of recs) assert.ok(!("updatedAt" in r), `${r.key}: no artificial updatedAt`);
  assert.ok(!JSON.stringify(recs).includes("2026-12-04"), "the first-capture date is not represented anywhere in the records");
  assert.ok(!("SITE_CONFIG_UPDATED" in siteConfigModule), "the artificial constant is gone");
  const plans = recs.find((r) => r.key === "plans")!;
  const withDate = SiteConfigSchema.safeParse({ ...plans, updatedAt: "2026-11-30" });
  assert.ok(withDate.success && withDate.data.updatedAt === "2026-11-30", "a real edit date is kept");
  assert.ok(!SiteConfigSchema.safeParse({ ...plans, updatedAt: "yesterday" }).success, "a malformed date is still refused");
  assert.ok(!SiteConfigSchema.safeParse({ ...plans, importedAt: "2026-12-05" }).success, "no import metadata leaks into the content record");
});

test("site_config carries no environment-specific value (url, email, phone, WhatsApp, pilot fee)", () => {
  const text = JSON.stringify(siteConfigRecords());
  assert.ok(!/@|wa\.me|https?:\/\//.test(text), "no email, WhatsApp link or absolute URL in config");
  const brand = siteConfigRecords().find((r) => r.key === "brand")!.value as { pilot: Record<string, string> };
  assert.deepEqual(Object.keys(brand.pilot).sort(), ["cta", "label", "oneLine"], "pilot fee line is environment-driven and stays out");
});

test("navigation matches Header.tsx: same ids, labels, hrefs and order", () => {
  const src = read("src/components/layout/Header.tsx");
  const found = [...src.matchAll(/\{ type: "(list|mega|link)", id: "([a-z-]+)", label: "([^"]+)", href: "([^"]+)"/g)].map((m) => ({ type: m[1], id: m[2], label: m[3], href: m[4] }));
  assert.ok(found.length > 0, "header items found in Header.tsx");
  assert.deepEqual(NAVIGATION.header.map(({ type, id, label, href }) => ({ type, id, label, href })), found);
  assert.match(src, /href="\/book-pilot"[^>]*>Book a pilot</);
  assert.deepEqual(NAVIGATION.cta, { label: "Book a pilot", href: "/book-pilot" });
});

test("navigation matches Footer.tsx: company and legal columns", () => {
  const src = read("src/components/layout/Footer.tsx");
  const column = (label: string) => {
    const at = src.indexOf(`aria-label="${label}"`); assert.ok(at > 0, `${label} column exists`);
    const body = src.slice(at, src.indexOf("</nav>", at));
    return [...body.matchAll(/<L href="([^"]+)">([^<{]+)<\/L>/g)].map((m) => ({ label: m[2], href: m[1] }));
  };
  assert.deepEqual([...NAVIGATION.footer.company], column("Company"));
  assert.deepEqual([...NAVIGATION.footer.legal], column("Legal"));
});

test("every static legal page has a real document, and every document is a valid legal site page", () => {
  const legalPaths = STATIC_PAGES.filter((p) => p[1] === "legal").map((p) => p[0]).sort();
  assert.deepEqual(Object.keys(LEGAL_DOCS).map((k) => `/legal/${k}`).sort(), legalPaths);
  for (const [slug, d] of Object.entries(LEGAL_DOCS)) {
    const page = STATIC_PAGES.find((p) => p[0] === `/legal/${slug}`)!;
    const rec = { kind: "legal", slug, path: `/legal/${slug}`, status: "live", title: d.title, shortTitle: page[2], description: d.desc, family: "pages", lastmod: page[3], updatedAt: page[3], content: { body: d.body } };
    const res = SitePageSchema.safeParse(rec); assert.ok(res.success, `${slug}: ${res.success ? "" : JSON.stringify(res.error.issues.slice(0, 2))}`);
    assert.ok(!/placeholder|lorem|todo|tbd/i.test(JSON.stringify(d)), `${slug}: no placeholder text`);
  }
});
