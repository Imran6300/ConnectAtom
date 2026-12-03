import { api } from "@/lib/api";
import type { CartView, CheckoutPayload, PublicOrder, StoreConfig, Address } from "./types";

// Browser-side calls. Nothing here sends a price: the server prices everything from its own database.
export const getConfig = async () => (await api.get<StoreConfig>("/store/config")).data;
export const getCart = async () => (await api.get<CartView>("/store/cart")).data;
export const addToCart = async (productId: string, qty: number) => (await api.post<CartView>("/store/cart/items", { productId, qty })).data;
export const setCartQty = async (productId: string, qty: number) => (await api.patch<CartView>(`/store/cart/items/${productId}`, { qty })).data;
export const removeFromCart = async (productId: string) => (await api.delete<CartView>(`/store/cart/items/${productId}`)).data;

export type CheckoutInput = { customer: { name: string; email: string; phone: string }; shippingAddress: Address; billingSameAsShipping: boolean; billingAddress?: Address; gstin?: string; termsAccepted: boolean; termsVersion: string };
export const createCheckout = async (body: CheckoutInput, idempotencyKey: string) => (await api.post<CheckoutPayload>("/store/checkout", body, { headers: { "Idempotency-Key": idempotencyKey } })).data;
export const verifyPayment = async (b: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }, accessToken?: string) =>
  (await api.post<{ result: string; order: PublicOrder }>("/store/payments/verify", { ...b, ...(accessToken ? { accessToken } : {}) })).data;
export const getOrder = async (n: string, token?: string) => (await api.get<PublicOrder>(`/store/orders/${n}`, { headers: token ? { "x-order-token": token } : {} })).data;
export const listOrders = async (page = 1) => (await api.get<{ page: number; size: number; total: number; items: PublicOrder[] }>(`/store/orders?page=${page}`)).data;
export const cancelOrder = async (n: string, token?: string) => (await api.post<PublicOrder>(`/store/orders/${n}/cancel`, {}, { headers: token ? { "x-order-token": token } : {} })).data;

/** A new random Idempotency-Key for one checkout attempt. */
export const newKey = () => `co-${Date.now().toString(36)}-${Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("")}`;

let razorpayLoading: Promise<void> | null = null;
/** Loads Razorpay's official checkout.js on demand (only on the checkout page). */
export function loadRazorpay(): Promise<void> {
  if (typeof window !== "undefined" && (window as unknown as { Razorpay?: unknown }).Razorpay) return Promise.resolve();
  razorpayLoading ??= new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.async = true; s.onload = () => res(); s.onerror = () => { razorpayLoading = null; rej(new Error("Could not load the payment window. Check your connection and try again.")); }; document.head.appendChild(s); });
  return razorpayLoading;
}
