export const inr = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
/** Rupee text a person typed ("499", "499.50") to integer paise. Returns null if it is not a valid amount. */
export const toPaise = (s: string): number | null => { const t = s.trim(); if (!/^\d{1,9}(\.\d{1,2})?$/.test(t)) return null; return Math.round(parseFloat(t) * 100); };
export const toRupees = (paise?: number | null) => (paise == null ? "" : (paise / 100).toFixed(paise % 100 ? 2 : 0));
export const ORDER_LABEL: Record<string, string> = { pending_payment: "Awaiting payment", paid: "Paid", processing: "Processing", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled", expired: "Expired" };
export const PAY_LABEL: Record<string, string> = { unpaid: "Unpaid", failed: "Payment failed", paid: "Paid", partially_refunded: "Partly refunded", refunded: "Refunded" };
export const orderTone = (s: string) => (["paid", "processing", "shipped", "delivered"].includes(s) ? "badge-ok" : ["cancelled", "expired"].includes(s) ? "badge-crit" : "badge-warn");
