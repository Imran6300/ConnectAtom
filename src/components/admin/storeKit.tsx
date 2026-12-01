"use client";
import { useRef, useState } from "react";
import { api, toApiError } from "@/lib/api";
import { newKey } from "@/lib/store/client";

/** Runs an admin write, returning { ok, error }. The caller reloads on ok. */
export function useAction() {
  const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [fields, setFields] = useState<Record<string, string>>({});
  async function run<T = unknown>(fn: () => Promise<T>): Promise<T | null> {
    setBusy(true); setError(""); setFields({});
    try { return await fn(); } catch (e) { const a = toApiError(e); setError(a.message); setFields(a.fields ?? {}); return null; } finally { setBusy(false); }
  }
  return { busy, error, fields, run, clear: () => { setError(""); setFields({}); } };
}
/** One Idempotency-Key per intended action: a double click re-sends the same key (so the server does it once); call reset() after success. */
export function useIdemKey() { const k = useRef<string | null>(null); return { get: () => (k.current ??= newKey()), reset: () => { k.current = null; } }; }
export const post = <T,>(url: string, body?: unknown, key?: string) => api.post<T>(url, body ?? {}, key ? { headers: { "Idempotency-Key": key } } : undefined).then((r) => r.data);
export const patch = <T,>(url: string, body: unknown) => api.patch<T>(url, body).then((r) => r.data);
export const del = <T,>(url: string) => api.delete<T>(url).then((r) => r.data);

export const FLAG_HELP: Record<string, string> = {
  duplicate_payment: "The customer paid twice. Refund the duplicate payment below.", refund_required: "Money was taken for an order that cannot be fulfilled, or a duplicate was taken. Refund it.",
  amount_mismatch: "Razorpay reported a different amount than the order total. The order was NOT marked paid. Check the payment in Razorpay.", paid_after_expiry: "Payment arrived after the stock hold expired.", stock_short: "Paid after expiry and the stock was gone. Refund the customer.",
};
export const Pager = ({ page, size, total, set }: { page: number; size: number; total: number; set: (n: number) => void }) => total > size ? (
  <div className="mt-4 flex items-center gap-3 text-sm"><button className="btn btn-secondary !h-9" disabled={page === 1} onClick={() => set(page - 1)}>Previous</button>Page {page} of {Math.ceil(total / size)}<button className="btn btn-secondary !h-9" disabled={page * size >= total} onClick={() => set(page + 1)}>Next</button></div>) : null;
