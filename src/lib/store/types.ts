import type { StoreProduct } from "@/lib/divisions/types";

/** Product as served by GET /api/store/products. Same shape as the Phase 1 StoreProduct, plus the database id. */
export type ApiProduct = StoreProduct & { id: string; maxPerOrder?: number };
export type ApiCategory = { id: string; slug: string; name: string; description?: string; order: number; productCount: number };

export type Totals = { subtotalPaise: number; shippingPaise: number; gstPaise: number; totalPaise: number; currency: string };
export type CartIssue = { productId: string; sku?: string; code: string; message: string; available?: number };
export type CartLine = {
  productId: string; slug?: string; sku?: string; name: string; image?: string; qty: number; available?: number;
  listPricePaise?: number; unitPricePaise?: number; gstPercent?: number; lineSubtotalPaise?: number; lineGstPaise?: number; lineTotalPaise?: number; issue?: CartIssue;
};
export type CartView = { id: string | null; items: CartLine[]; count: number; totals: Totals; issues: CartIssue[]; checkoutReady: boolean };

export type Address = { name: string; phone: string; line1: string; line2?: string; city: string; state: string; pin: string; country?: string };
export type OrderLine = { sku: string; name: string; image?: string; qty: number; unitPricePaise: number; listPricePaise: number; gstPercent: number; lineSubtotalPaise: number; lineGstPaise: number; lineTotalPaise: number };
export type OrderStatus = "pending_payment" | "paid" | "processing" | "shipped" | "delivered" | "cancelled" | "expired";
export type PaymentStatus = "unpaid" | "failed" | "paid" | "partially_refunded" | "refunded";
export type PublicOrder = {
  orderNumber: string; status: OrderStatus; paymentStatus: PaymentStatus; createdAt: string; paidAt?: string;
  customer: { name: string; email: string; phone: string }; shippingAddress: Address; billingAddress?: Address; gstin?: string;
  items: OrderLine[]; totals: Totals; refundedPaise: number;
  fulfilment?: { carrier?: string; trackingNumber?: string; trackingUrl?: string; shippedAt?: string; deliveredAt?: string; note?: string };
  lastPaymentError?: string; reservationExpiresAt?: string; cancel?: { reason?: string; at?: string };
};
export type CheckoutPayload = {
  order: PublicOrder; alreadyPaid?: boolean; accessToken?: string;
  payment: { provider: "razorpay"; mode: "test" | "live"; keyId: string; razorpayOrderId: string; amountPaise: number; currency: string; name: string; description: string; prefill: { name: string; email: string; contact: string } };
};
export type StoreConfig = { currency: string; paymentsEnabled: boolean; paymentsMode: "test" | "live" | null; razorpayKeyId: string | null; maxQtyPerLine: number; reservationMinutes: number; shipping: { flatPaise: number; freeAbovePaise: number | null } };
