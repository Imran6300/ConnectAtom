import type { ApiCategory, ApiProduct } from "./types";

// Server-side reads of the public store API (no cookies, cacheable). BACKEND_URL is the same variable used for session checks.
// In production the default is the real API host, so a missing BACKEND_URL can never make the site call localhost.
const BASE = () => `${process.env.BACKEND_URL ?? (process.env.NODE_ENV === "production" ? "https://api.connectatom.com" : "http://localhost:5000")}/api/store`;
export class StoreUnavailable extends Error {}

async function get<T>(path: string, revalidate = 60): Promise<T | null> {
  let res: Response;
  try { res = await fetch(`${BASE()}${path}`, { next: { revalidate } }); } catch { throw new StoreUnavailable("store API unreachable"); }
  if (res.status === 404) return null;
  if (!res.ok) throw new StoreUnavailable(`store API ${res.status}`);
  return (await res.json()) as T;
}

export const fetchProduct = (slug: string) => get<ApiProduct>(`/products/${encodeURIComponent(slug)}`);
export const fetchCategories = async () => (await get<ApiCategory[]>("/categories")) ?? [];
export async function fetchProducts(opts: { category?: string; limit?: number } = {}) {
  const q = new URLSearchParams({ limit: String(opts.limit ?? 60) }); if (opts.category) q.set("category", opts.category);
  return (await get<{ total: number; items: ApiProduct[] }>(`/products?${q}`))?.items ?? [];
}
/** Every visible product, paged (the API caps a page at 60). Used by the sitemap registry. */
export async function fetchAllProducts(): Promise<ApiProduct[]> {
  const out: ApiProduct[] = [];
  for (let page = 1; page <= 100; page++) {
    const r = await get<{ total: number; size: number; items: ApiProduct[] }>(`/products?limit=60&page=${page}`); if (!r) break;
    out.push(...r.items); if (page * r.size >= r.total) break;
  }
  return out;
}
/** Never throws: pages that only decorate with store data (header, sitemap) must not fail when the API is down. */
export async function safe<T>(p: Promise<T>, fallback: T): Promise<T> { try { return await p; } catch { return fallback; } }
