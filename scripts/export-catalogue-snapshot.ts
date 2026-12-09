// Writes a JSON snapshot of everything the backend collections will hold, plus the output the CURRENT frontend code produces for it
// (gate results and page-registry rows). The backend uses the "expected" part as its parity oracle, so the ported SEO logic is
// proven identical on the real catalogue instead of assumed.  Usage: npx tsx scripts/export-catalogue-snapshot.ts --out <file.json>
import { contactEmail } from "./lib/export-env"; // FIRST: resolves NEXT_PUBLIC_CONTACT_EMAIL (or aborts) before src/lib/site.ts is imported
import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { STATIC_CATALOGUE } from "../src/content/catalogue";
import { SERVICES, SOLUTIONS, STORE_CATEGORIES } from "../src/lib/divisions";
import { buildSite, STATIC_PAGES } from "../src/lib/catalogue/site";
import { runGate } from "../src/lib/seo/gate";
import { LEGAL_DOCS } from "../src/content/legal";
import { siteConfigRecords } from "../src/content/site-config";
import { showSourcesNotice } from "../src/lib/catalogue/industry-notice";
import { SITE } from "../src/lib/site";

const out = process.argv[process.argv.indexOf("--out") + 1];
if (!out || out.startsWith("--")) { console.error("usage: [NEXT_PUBLIC_CONTACT_EMAIL=<address>] export-catalogue-snapshot.ts --out <file.json> [--placeholder-email]"); process.exit(1); }

const cat = STATIC_CATALOGUE;
const site = buildSite(cat, []); // no store items: the store rows that depend on the live store API are not part of the oracle
const storeHubRow = site.rows.find((r) => r.url === "/store");
if (!storeHubRow) { console.error("the frontend page registry has no /store row; cannot export the store hub"); process.exit(1); }
const snapshot = {
  generatedFrom: "src/content (static catalogue)",
  // The legal text interpolates SITE.email. The address is resolved by scripts/lib/contact-email.ts (never invented) and recorded here, so the
  // backend can refuse to import a placeholder snapshot into a real database and can show which address a run used.
  exportEnv: { contactEmail: contactEmail.email, contactEmailSource: contactEmail.source, contactEmailIsPlaceholder: contactEmail.source === "placeholder", siteUrl: SITE.url },
  catalogue: cat,
  services: SERVICES, solutions: SOLUTIONS, storeCategories: STORE_CATEGORIES,
  staticPages: STATIC_PAGES.map(([path, template, title, lastmod]) => ({ path, template, title, lastmod })),
  storeHub: { path: storeHubRow.url, template: storeHubRow.template, title: storeHubRow.title, description: storeHubRow.description, lastmod: storeHubRow.lastmod },
  legal: LEGAL_DOCS, // keyed by slug: { title, desc, body }
  siteConfig: siteConfigRecords(),
  expected: {
    gates: cat.fits.map((f) => ({ key: `${f.industrySlug}/${f.productSlug}`, ...runGate(f, cat.fits) })),
    publishedFits: site.published.map((f) => `${f.industrySlug}/${f.productSlug}`),
    // Phase 3 closeout: the frontend's own answer to "show the sources notice?" for every industry; the backend serializer is tested against it.
    showSourcesNotice: Object.fromEntries(cat.industries.map((i) => [i.slug, showSourcesNotice(i)])),
    rows: site.rows, dupes: site.dupes,
  },
};
const json = JSON.stringify(snapshot);
writeFileSync(out, json);
console.log(`wrote ${out}: ${(json.length / 1024).toFixed(0)} KB, sha256 ${createHash("sha256").update(json).digest("hex").slice(0, 16)}, ${site.rows.length} rows, ${cat.fits.length} fits`);
