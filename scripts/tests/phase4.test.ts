import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), "utf8");

test("legal: refund, shipping and warranty pages exist and are in the registry", () => {
  const legal = read("src/content/legal.ts"); // the documents moved out of the page component in Phase 3
  assert.ok(read("src/app/(site)/legal/[doc]/page.tsx").includes("@/content/legal"), "the legal page renders from src/content/legal.ts");
  for (const k of ["refunds", "shipping", "warranty"]) assert.ok(legal.includes(`${k}: {`), `${k} doc`);
  const site = read("src/lib/catalogue/site.ts");
  for (const k of ["/legal/refunds", "/legal/shipping", "/legal/warranty"]) assert.ok(site.includes(k), k);
});

test("legal: no placeholder language or unsupported guarantees", () => {
  const bodyOnly = read("src/content/legal.ts");
  assert.ok(bodyOnly.includes("Privacy Policy") && bodyOnly.length > 4000, "the legal text is actually being scanned");
  for (const bad of [/lorem ipsum/i, /\[your /i, /\bTBD\b/, /\bTODO\b/, /\b100% (uptime|reliab)/i, /guarantee[sd]? (delivery|every alert)/i, /pilot is paid and refundable/i])
    assert.ok(!bad.test(bodyOnly), `legal text matches ${bad}`);
});

test("checkout: the buyer must accept the terms and the choice is sent to the server", () => {
  const c = read("src/components/store/CheckoutPage.tsx");
  assert.ok(c.includes("termsAccepted: true") && c.includes("type=\"checkbox\""));
  assert.ok(read("src/lib/store/client.ts").includes("termsAccepted: boolean"));
});

test("seo: there is one sitemap system (the index), not a second legacy one", () => {
  assert.equal(existsSync(join(root, "src/app/sitemap.ts")), false);
  assert.equal(existsSync(join(root, "src/lib/seo/registry.ts")), false);
  assert.ok(read("src/app/robots.ts").includes("sitemap-index.xml"));
});
