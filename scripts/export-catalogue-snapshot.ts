// Writes a JSON snapshot of everything the backend collections will hold, plus the output the CURRENT frontend code produces for it
// (gate results and page-registry rows). The backend uses the "expected" part as its parity oracle, so the ported SEO logic is
// proven identical on the real catalogue instead of assumed.  Usage: npx tsx scripts/export-catalogue-snapshot.ts --out <file.json>
import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { STATIC_CATALOGUE } from "../src/content/catalogue";
import { SERVICES, SOLUTIONS, STORE_CATEGORIES } from "../src/lib/divisions";
import { buildSite, STATIC_PAGES } from "../src/lib/catalogue/site";
import { runGate } from "../src/lib/seo/gate";

const out = process.argv[process.argv.indexOf("--out") + 1];
if (!out || out.startsWith("--")) { console.error("usage: export-catalogue-snapshot.ts --out <file.json>"); process.exit(1); }

const cat = STATIC_CATALOGUE;
const site = buildSite(cat, []); // no store items: the store rows that depend on the live store API are not part of the oracle
const snapshot = {
  generatedFrom: "src/content (static catalogue)",
  catalogue: cat,
  services: SERVICES, solutions: SOLUTIONS, storeCategories: STORE_CATEGORIES,
  staticPages: STATIC_PAGES.map(([path, template, title, lastmod]) => ({ path, template, title, lastmod })),
  expected: {
    gates: cat.fits.map((f) => ({ key: `${f.industrySlug}/${f.productSlug}`, ...runGate(f, cat.fits) })),
    publishedFits: site.published.map((f) => `${f.industrySlug}/${f.productSlug}`),
    rows: site.rows, dupes: site.dupes,
  },
};
const json = JSON.stringify(snapshot);
writeFileSync(out, json);
console.log(`wrote ${out}: ${(json.length / 1024).toFixed(0)} KB, sha256 ${createHash("sha256").update(json).digest("hex").slice(0, 16)}, ${site.rows.length} rows, ${cat.fits.length} fits`);
