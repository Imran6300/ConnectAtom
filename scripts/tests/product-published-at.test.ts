// Phase 3: product.publishedAt is real editorial content (12 of 20 products carry it). It lives in ProductSchema so it is validated, stored and returned.
import test from "node:test";
import assert from "node:assert/strict";
import { ProductSchema } from "../../src/lib/catalogue/types";
import { STATIC_CATALOGUE } from "../../src/content/catalogue";

const { products } = STATIC_CATALOGUE;

test("ProductSchema accepts a publishedAt ISO date and does not require it", () => {
  const withIt = products.find((p) => (p as { publishedAt?: string }).publishedAt)!;
  const without = products.find((p) => !(p as { publishedAt?: string }).publishedAt)!;
  assert.ok(withIt && without, "catalogue has products both with and without publishedAt");
  const a = ProductSchema.parse(withIt); assert.equal(a.publishedAt, (withIt as { publishedAt?: string }).publishedAt);
  const b = ProductSchema.parse(without); assert.equal(b.publishedAt, undefined);
});

test("a malformed publishedAt is rejected", () => {
  const p = products.find((x) => (x as { publishedAt?: string }).publishedAt)!;
  assert.ok(!ProductSchema.safeParse({ ...p, publishedAt: "24 November 2026" }).success);
  assert.ok(!ProductSchema.safeParse({ ...p, publishedAt: 20261124 }).success);
});

test("parsing keeps every publishedAt in the real catalogue: nothing is dropped", () => {
  let carried = 0;
  for (const p of products) {
    const src = (p as { publishedAt?: string }).publishedAt; const out = ProductSchema.parse(p).publishedAt;
    assert.equal(out, src, p.slug); if (src) carried++;
  }
  assert.ok(carried > 0);
});

test("every real product survives a zod round trip with no field lost (unknown fields would be stripped silently otherwise)", () => {
  const paths = (o: unknown, pre = ""): string[] => Array.isArray(o) ? o.flatMap((x, i) => paths(x, `${pre}[${i}]`)) : o && typeof o === "object" ? Object.entries(o).flatMap(([k, v]) => paths(v, pre ? `${pre}.${k}` : k)) : [pre];
  for (const p of products) assert.deepEqual(paths(ProductSchema.parse(p)).sort(), paths(p).sort(), `${p.slug}: fields lost or added by parsing`);
});
