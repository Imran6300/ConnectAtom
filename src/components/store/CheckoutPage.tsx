"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "./CartProvider";
import { TotalsBox } from "./CartPage";
import { Band } from "@/components/ui/primitives";
import { api, toApiError } from "@/lib/api";
import { SITE } from "@/lib/site";
import { createCheckout, getConfig, loadRazorpay, newKey, verifyPayment, type CheckoutInput } from "@/lib/store/client";
import { inr } from "@/lib/store/format";
import { trackEvent } from "@/lib/analytics";
import type { Address, CheckoutPayload, StoreConfig } from "@/lib/store/types";

const blank: Address = { name: "", phone: "", line1: "", line2: "", city: "", state: "", pin: "", country: "India" };
const PHONE = /^[+()\d\s-]{8,20}$/;
const STATES = ["Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry"];
type RzpResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RzpCtor = new (o: Record<string, unknown>) => { open: () => void; on: (e: string, cb: (r: { error?: { description?: string } }) => void) => void };

function AddressFields({ prefix, v, set, errors }: { prefix: string; v: Address; set: (a: Address) => void; errors: Record<string, string> }) {
  const f = (k: keyof Address, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div><label className="label" htmlFor={`${prefix}-${k}`}>{label}</label>
      <input id={`${prefix}-${k}`} className="input" value={v[k] ?? ""} onChange={(e) => set({ ...v, [k]: e.target.value })} aria-invalid={!!errors[`${prefix}.${k}`]} {...props} />
      {errors[`${prefix}.${k}`] && <p className="field-error">{errors[`${prefix}.${k}`]}</p>}</div>
  );
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {f("name", "Full name", { autoComplete: "name" })}{f("phone", "Phone", { autoComplete: "tel", inputMode: "tel" })}
      <div className="sm:col-span-2">{f("line1", "Address line 1", { autoComplete: "address-line1" })}</div>
      <div className="sm:col-span-2">{f("line2", "Address line 2 (optional)", { autoComplete: "address-line2" })}</div>
      {f("city", "City", { autoComplete: "address-level2" })}
      <div><label className="label" htmlFor={`${prefix}-state`}>State</label>
        <select id={`${prefix}-state`} className="input" value={v.state} onChange={(e) => set({ ...v, state: e.target.value })}><option value="">Select</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select>
        {errors[`${prefix}.state`] && <p className="field-error">{errors[`${prefix}.state`]}</p>}</div>
      {f("pin", "PIN code", { autoComplete: "postal-code", inputMode: "numeric", maxLength: 6 })}
      <div><label className="label" htmlFor={`${prefix}-country`}>Country</label><input id={`${prefix}-country`} className="input" value="India" readOnly /><p className="text-xs" style={{ color: "var(--text-muted)" }}>We deliver within India only.</p></div>
    </div>
  );
}

export function CheckoutPage() {
  const { cart, loading, refresh } = useCart(); const router = useRouter();
  const [cfg, setCfg] = useState<StoreConfig | null>(null);
  const [cust, setCust] = useState({ name: "", email: "", phone: "" });
  const [ship, setShip] = useState<Address>(blank); const [bill, setBill] = useState<Address>(blank); const [same, setSame] = useState(true); const [gstin, setGstin] = useState("");
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({}); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false); const [paying, setPaying] = useState(false);

  useEffect(() => { getConfig().then(setCfg).catch(() => setCfg(null)); }, []);
  // Signed-in customers: prefill name, email and phone (guests simply type them)
  useEffect(() => { api.get("/auth/me").then((r) => { const u = r.data?.user; if (u) setCust((c) => ({ name: c.name || u.name || "", email: c.email || u.email || "", phone: c.phone || u.phone || "" })); }).catch(() => {}); }, []);

  // One Idempotency-Key per distinct (cart + form). Pressing Pay twice, or retrying after a closed popup, replays the SAME order instead of creating a second one.
  const sig = useMemo(() => JSON.stringify([cart?.items.map((i) => [i.productId, i.qty]), cust, ship, same, same ? null : bill, gstin]), [cart, cust, ship, bill, same, gstin]);
  function keyFor(): string {
    try { const raw = sessionStorage.getItem("ca_checkout"); if (raw) { const o = JSON.parse(raw) as { sig: string; key: string }; if (o.sig === sig) return o.key; } } catch { /* private mode */ }
    const key = newKey(); try { sessionStorage.setItem("ca_checkout", JSON.stringify({ sig, key })); } catch { /* ignore */ } return key;
  }

  function validate() {
    const e: Record<string, string> = {};
    if (cust.name.trim().length < 2) e["customer.name"] = "Enter your name";
    if (!/^\S+@\S+\.\S+$/.test(cust.email.trim())) e["customer.email"] = "Enter a valid email";
    if (!PHONE.test(cust.phone.trim())) e["customer.phone"] = "Enter a valid phone number";
    const chk = (p: string, a: Address) => { if (a.name.trim().length < 2) e[`${p}.name`] = "Enter a name"; if (!PHONE.test(a.phone.trim())) e[`${p}.phone`] = "Enter a valid phone number"; if (a.line1.trim().length < 3) e[`${p}.line1`] = "Enter the address"; if (a.city.trim().length < 2) e[`${p}.city`] = "Enter the city"; if (!a.state) e[`${p}.state`] = "Choose a state"; if (!/^[1-9][0-9]{5}$/.test(a.pin.trim())) e[`${p}.pin`] = "Enter a valid 6 digit PIN code"; };
    chk("shippingAddress", ship); if (!same) chk("billingAddress", bill);
    if (gstin.trim() && !/^[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][1-9A-Za-z]Z[0-9A-Za-z]$/.test(gstin.trim())) e.gstin = "Enter a valid 15 character GSTIN";
    setErrors(e); return Object.keys(e).length === 0;
  }

  async function pay(e: React.FormEvent) {
    e.preventDefault(); setMsg("");
    if (!validate()) { setMsg("Please check the highlighted fields."); return; }
    if (!terms) { setMsg("Please tick the box to accept the Terms, Refund and Shipping policies before paying."); return; }
    setBusy(true);
    try {
      const body: CheckoutInput = { customer: { name: cust.name.trim(), email: cust.email.trim(), phone: cust.phone.trim() }, shippingAddress: clean(ship), billingSameAsShipping: same, ...(same ? {} : { billingAddress: clean(bill) }), ...(gstin.trim() ? { gstin: gstin.trim().toUpperCase() } : {}), termsAccepted: true, termsVersion: SITE.noticeVersion };
      const co = await createCheckout(body, keyFor());
      trackEvent("begin_checkout", { value: co.payment.amountPaise / 100, currency: "INR" });
      if (co.alreadyPaid) return done(co);
      await openPayment(co);
    } catch (err) {
      const a = toApiError(err); setMsg(a.message); if (a.fields) setErrors(a.fields);
      if (a.status === 409) { try { sessionStorage.removeItem("ca_checkout"); } catch { /* ignore */ } await refresh(); }
    } finally { setBusy(false); }
  }

  function done(co: CheckoutPayload) {
    try { sessionStorage.removeItem("ca_checkout"); } catch { /* ignore */ }
    router.push(`/account/orders/${co.order.orderNumber}${co.accessToken ? `?t=${co.accessToken}&` : "?"}placed=1`);
  }

  async function openPayment(co: CheckoutPayload) {
    await loadRazorpay();
    const Rzp = (window as unknown as { Razorpay: RzpCtor }).Razorpay;
    setPaying(true);
    const rz = new Rzp({
      key: co.payment.keyId, order_id: co.payment.razorpayOrderId, amount: co.payment.amountPaise, currency: co.payment.currency, name: co.payment.name, description: co.payment.description, prefill: co.payment.prefill, theme: { color: "#0A1622" },
      handler: async (r: RzpResponse) => {
        setMsg("Confirming your payment...");
        try { await verifyPayment(r, co.accessToken); trackEvent("purchase", { value: co.payment.amountPaise / 100, currency: "INR", transaction_id: co.order.orderNumber }); } catch { /* the webhook will still settle it; the order page shows the real status */ }
        done(co);
      },
      modal: { ondismiss: () => { setPaying(false); setMsg("Payment was not completed. Your items are held for a short time. You can try again."); } },
    });
    rz.on("payment.failed", (r) => { setMsg(`Payment failed: ${r.error?.description ?? "please try another method"}. You can try again.`); });
    rz.open();
  }

  if (loading) return <Band><p role="status">Loading...</p></Band>;
  if (!cart || !cart.items.length) return <Band><div className="card max-w-xl"><h1 className="!text-[1.4rem]">Nothing to check out</h1><p>Your cart is empty.</p><Link href="/store" className="btn btn-primary mt-4 no-underline">Go to the store</Link></div></Band>;
  const off = cfg && !cfg.paymentsEnabled;

  return (
    <Band>
      <h1 className="mb-2">Checkout</h1>
      {cfg?.paymentsMode === "test" && <p className="badge badge-warn mb-4">Test mode: no real money is charged. Use Razorpay test cards only.</p>}
      {off && <div className="card mb-6 max-w-2xl" role="alert"><p><strong>Online payment is not available right now.</strong> You can still <Link href="/get-quote">request a quote</Link> and we will confirm price and delivery in writing.</p></div>}
      <form onSubmit={pay} noValidate className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-8">
          <section className="card space-y-3"><h2 className="!text-[1.1rem]">Your details</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {([["name", "Name", "name"], ["email", "Email", "email"], ["phone", "Phone", "tel"]] as const).map(([k, l, ac]) => (
                <div key={k}><label className="label" htmlFor={`c-${k}`}>{l}</label><input id={`c-${k}`} className="input" autoComplete={ac} value={cust[k]} onChange={(e) => setCust({ ...cust, [k]: e.target.value })} aria-invalid={!!errors[`customer.${k}`]} />{errors[`customer.${k}`] && <p className="field-error">{errors[`customer.${k}`]}</p>}</div>
              ))}
            </div><p className="text-xs" style={{ color: "var(--text-muted)" }}>We email your order confirmation and tracking here. No account is needed to buy.</p></section>
          <section className="card space-y-3"><h2 className="!text-[1.1rem]">Shipping address</h2><AddressFields prefix="shippingAddress" v={ship} set={setShip} errors={errors} /></section>
          <section className="card space-y-3"><h2 className="!text-[1.1rem]">Billing</h2>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={same} onChange={(e) => setSame(e.target.checked)} /> Billing address is the same as shipping</label>
            {!same && <AddressFields prefix="billingAddress" v={bill} set={setBill} errors={errors} />}
            <div className="max-w-sm"><label className="label" htmlFor="gstin">GSTIN (optional, for a business invoice)</label><input id="gstin" className="input" value={gstin} maxLength={15} onChange={(e) => setGstin(e.target.value.toUpperCase())} aria-invalid={!!errors.gstin} />{errors.gstin && <p className="field-error">{errors.gstin}</p>}</div></section>
        </div>
        <aside className="card h-fit space-y-4">
          <h2 className="!text-[1.1rem]">Order summary</h2>
          <ul className="grid gap-2 text-sm">{cart.items.map((i) => <li key={i.productId} className="flex justify-between gap-3"><span>{i.name} <span style={{ color: "var(--text-muted)" }}>x {i.qty}</span></span><span className="num">{i.lineTotalPaise != null ? inr(i.lineTotalPaise) : ""}</span></li>)}</ul>
          <TotalsBox t={cart.totals} />
          {msg && <p className={msg.startsWith("Confirming") ? "text-sm" : "field-error"} role="alert">{msg}</p>}
          <button className="btn btn-primary w-full" type="submit" disabled={busy || paying || !!off || !cart.checkoutReady}>{busy ? "Preparing payment..." : paying ? "Payment window open..." : `Pay ${inr(cart.totals.totalPaise)}`}</button>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>Payments are processed by Razorpay. ConnectAtom never sees your card details. The amount you pay is calculated by our server from current prices; it is shown here for your information.</p>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-1" /><span>I accept the <Link href="/legal/terms">Terms</Link>, <Link href="/legal/refunds">Refund &amp; cancellation</Link> and <Link href="/legal/shipping">Shipping</Link> policies.</span></label>
        </aside>
      </form>
    </Band>
  );
}
const clean = (a: Address): Address => ({ name: a.name.trim(), phone: a.phone.trim(), line1: a.line1.trim(), ...(a.line2?.trim() ? { line2: a.line2.trim() } : {}), city: a.city.trim(), state: a.state, pin: a.pin.trim(), country: "India" });
