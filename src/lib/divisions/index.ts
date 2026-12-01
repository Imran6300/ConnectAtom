import { SERVICES } from "@/content/divisions/services";
import { SOLUTIONS } from "@/content/divisions/solutions";
import { STORE_CATEGORIES } from "@/content/divisions/store-categories";
import { STORE_PRODUCTS } from "@/content/divisions/store-products";
import type { Service, Solution, StoreCategory, StoreProduct, SolutionStatus } from "./types";

export { SERVICES, SOLUTIONS, STORE_CATEGORIES, STORE_PRODUCTS };
export const service = (s: string): Service | undefined => SERVICES.find((x) => x.slug === s);
export const solution = (s: string): Solution | undefined => SOLUTIONS.find((x) => x.slug === s);
export const storeCategory = (s: string): StoreCategory | undefined => STORE_CATEGORIES.find((x) => x.slug === s);
export const storeProduct = (s: string): StoreProduct | undefined => STORE_PRODUCTS.find((x) => x.slug === s && x.status !== "draft");

/** Drafts never reach a page, a menu, a count or a sitemap. */
export const visibleProducts = () => STORE_PRODUCTS.filter((p) => p.status !== "draft");
export const publishedProducts = () => STORE_PRODUCTS.filter((p) => p.status === "published");
export const productsInCategory = (slug: string) => visibleProducts().filter((p) => p.category === slug);
export const publishedInCategory = (slug: string) => publishedProducts().filter((p) => p.category === slug);

export const SOLUTION_STATUS_META: Record<SolutionStatus, { label: string; cls: string }> = {
  available: { label: "Available now", cls: "badge-ok" },
  "pilot-ready": { label: "Pilot-ready", cls: "badge-ok" },
  "in-development": { label: "In development", cls: "badge-warn" },
  custom: { label: "Custom-built on request", cls: "badge-warn" },
};

export const formatInr = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: paise % 100 ? 2 : 0 })}`;
