import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { LEGAL_DOCS } from "../../src/content/legal";
import { SITE } from "../../src/lib/site";

// Golden fingerprints of the legal text as moved from the page component into src/content/legal.ts (Phase 3).
// The contact address is environment-specific, so it is replaced by a token before hashing: the fingerprint covers every other byte.
// If you edit legal wording on purpose, update the hash here in the same change; an accidental edit fails this test.
const GOLDEN: Record<string, string> = {
  privacy: "4899d2ab58a5ea7774943fd9fc27c36f59f9533c3bf78d08e010755ba74dd6e4",
  terms: "d9f9fe3f88c68d15833f958a9cba9496cc85a52f517ef4337aef2c14e5a3152c",
  refunds: "e5e56b46dc1a5708a630b9f1f756d073286dca7254751e45ebbf47feb3d3fdb2",
  shipping: "45e5afbdde4bb533b01b72324130650d0b8f9ea99fd066237c27afee735e4866",
  warranty: "c5ffdf913fdc170636f26efec81f5bf2a650136bf25fb7c0bf829cbe9a19d716",
};
const fp = (k: string) => createHash("sha256").update(JSON.stringify(LEGAL_DOCS[k]).split(SITE.email).join("<EMAIL>")).digest("hex");
const root = join(import.meta.dirname, "../..");

test("legal text is byte-for-byte the text that was moved out of the page (golden fingerprints, email-independent)", () => {
  assert.deepEqual(Object.keys(LEGAL_DOCS).sort(), Object.keys(GOLDEN).sort());
  for (const k of Object.keys(GOLDEN)) assert.equal(fp(k), GOLDEN[k], `${k} changed`);
});
test("the contact address appears exactly where it did: privacy (twice) and refunds (once), nowhere else", () => {
  const count = (k: string) => JSON.stringify(LEGAL_DOCS[k]).split(SITE.email).length - 1;
  assert.deepEqual(Object.keys(LEGAL_DOCS).map((k) => [k, count(k)]), [["privacy", 2], ["terms", 0], ["refunds", 1], ["shipping", 0], ["warranty", 0]]);
});
test("the legal page keeps its metadata, canonical and breadcrumb wiring, and contains no legal wording of its own", () => {
  const page = readFileSync(join(root, "src/app/(site)/legal/[doc]/page.tsx"), "utf8").replace(/\r\n/g, "\n");
  assert.ok(page.includes('from "@/content/legal"'));
  for (const needle of ["generateMetadata", "buildMetadata({ title: d.title, description: d.desc, path: `/legal/${doc}` })", "generateStaticParams", "dynamicParams = false", "<Breadcrumbs dark trail={[{ name: d.title, path: `/legal/${doc}` }]} />"]) assert.ok(page.includes(needle), needle);
  assert.ok(!/We use service providers|Privacy Policy|Terms of Service/.test(page), "the wording lives only in src/content/legal.ts");
});
