import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { showSourcesNotice } from "../../src/lib/catalogue/industry-notice";
import { STATIC_CATALOGUE } from "../../src/content/catalogue";

const root = join(import.meta.dirname, "../..");

test("the notice rule is exactly the pre-existing condition (sourcesNeeded.length > 0) on every real industry", () => {
  assert.ok(STATIC_CATALOGUE.industries.length >= 30);
  for (const i of STATIC_CATALOGUE.industries) assert.equal(showSourcesNotice(i), i.sourcesNeeded.length > 0, i.slug);
});

test("edge cases: empty list hides the notice, any entry shows it, a derived boolean from the API is honoured", () => {
  assert.equal(showSourcesNotice({ sourcesNeeded: [] }), false);
  assert.equal(showSourcesNotice({ sourcesNeeded: ["x"] }), true);
  assert.equal(showSourcesNotice({}), false);
  assert.equal(showSourcesNotice({ showSourcesNotice: true }), true);
  assert.equal(showSourcesNotice({ showSourcesNotice: false, sourcesNeeded: ["x"] }), false, "the API boolean wins when present");
});

test("every live industry shows the notice today (user-facing behaviour is unchanged)", () => {
  for (const i of STATIC_CATALOGUE.industries.filter((x) => x.status === "live")) assert.equal(showSourcesNotice(i), true, i.slug);
});

test("the industry page uses the helper, with the notice wording unchanged", () => {
  const page = readFileSync(join(root, "src/app/(site)/industries/[industry]/page.tsx"), "utf8");
  assert.ok(page.includes("showSourcesNotice(i) &&"));
  assert.ok(!page.includes("sourcesNeeded"), "the page no longer reads the internal field");
  assert.ok(page.includes("Rules and standards differ by state and by licence. We do not state them here without a citation. Check the current rules for your site with your regulator or auditor."));
  assert.ok(page.includes('className="mt-4 text-xs" style={{ color: "var(--text-muted)" }}'));
});
