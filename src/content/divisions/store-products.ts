import type { StoreProduct } from "@/lib/divisions/types";

/**
 * Store catalogue. INTENTIONALLY EMPTY in Phase 1.
 * No component catalogue, supplier, price or stock exists yet, and none is invented here.
 * Add a record only with verified sourcing. `draft` records are invisible everywhere, `coming-soon` records get a labelled
 * page with no price, `published` records require supplierVerified, a price, specs and an image (enforced by StoreProductSchema).
 */
export const STORE_PRODUCTS: StoreProduct[] = [];
