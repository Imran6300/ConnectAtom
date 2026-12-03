import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";
import { PageHero, Section } from "@/components/marketing/blocks";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { SITE } from "@/lib/site";

type Doc = { title: string; desc: string; body: { h: string; p: string[] }[] };
const DOCS: Record<string, Doc> = {
  privacy: {
    title: "Privacy Policy", desc: "What personal data ConnectAtom collects, why, how long we keep it, and how to see, correct or delete it.",
    body: [
      { h: "What we collect", p: ["When you send a form: your name, phone number, optional email and business name, the number of sensors and city you tell us, and any message. We also record which page you sent it from and how you arrived (for example a search or an advert), so we know which pages help people.", "When you use the dashboard: your account details, your devices and their readings, your alert rules and contacts, and a log of changes."] },
      { h: "Why we use it", p: ["To reply to your request, set up and run your monitoring, send the alerts you ask for, and improve our pages. We send marketing messages and WhatsApp follow-ups only if you tick the separate box that allows them."] },
      { h: "How long we keep it", p: ["Lead details are kept while we are in contact with you and for a limited period afterwards. Device data is kept for the period of your plan. Ask us for the exact periods."] },
      { h: "Your rights", p: [`You can ask to see, correct or delete your data, or withdraw a marketing consent, at any time by writing to ${SITE.email}. We will act on it.`] },
      { h: "Sharing", p: ["We use service providers to send email and messages and to host our systems. We do not sell personal data."] },
      { h: "Contact", p: [`${SITE.name}, ${SITE.city}, India. ${SITE.email}.`] },
    ],
  },
  terms: {
    title: "Terms of Service", desc: "The terms for using ConnectAtom devices, the dashboard and alerts, including what ConnectAtom does and does not guarantee.",
    body: [
      { h: "What ConnectAtom is", p: ["ConnectAtom is a monitoring aid. It measures conditions and sends alerts. It does not control equipment, and it does not replace your own checks, maintenance or insurance."] },
      { h: "What we do not guarantee", p: ["Alerts depend on power, networks and third-party messaging services that we do not control. We aim for reliable delivery but cannot guarantee that every alert is delivered or that every failure is detected. Readings are indicative unless a probe has a calibration record."] },
      { h: "Pilot", p: ["The 30-day pilot is a paid pilot. The pilot fee and any refund conditions are written in the quote we send you, and that quote applies."] },
      { h: "Plans and payment", p: ["Plans are charged per device per month or per year, plus GST. Prices shown on this site are indicative until they are confirmed in your quote or order."] },
      { h: "Store orders", p: ["Orders from the store are subject to the Refund and cancellation, Shipping and Warranty pages. You accept them at checkout."] },
    ],
  },
  refunds: {
    title: "Refund and Cancellation Policy", desc: "How to cancel an order or ask for a refund on ConnectAtom store purchases.",
    body: [
      { h: "Cancelling an order", p: [`To cancel or ask for a refund, write to ${SITE.email} with your order number. We will tell you whether the order can still be cancelled, based on whether it has been dispatched.`] },
      { h: "Refunds", p: ["Approved refunds are returned to the original payment method through Razorpay. The time the bank takes to show the refund is outside our control.", "The specific conditions, time limits and any deductions are set by ConnectAtom and are being finalised. They will be confirmed in your order confirmation."] },
    ],
  },
  shipping: {
    title: "Shipping Policy", desc: "How ConnectAtom store orders are shipped, and what we confirm before dispatch.",
    body: [
      { h: "Delivery", p: ["Delivery areas, charges and delivery times are confirmed in your order confirmation. We do not promise a delivery date at checkout unless it is stated there."] },
      { h: "Out of stock and unavailable items", p: ["Only items marked available can be ordered. If an item cannot be supplied after you order, we will tell you and refund what you paid for it."] },
    ],
  },
  warranty: {
    title: "Warranty and Disclaimers", desc: "What ConnectAtom does and does not state about product warranty, accuracy and alert delivery.",
    body: [
      { h: "Warranty", p: ["Warranty terms for each product are confirmed in writing with your quote or order. This page does not create a warranty by itself."] },
      { h: "Readings and alerts", p: ["ConnectAtom is a monitoring aid. Readings are indicative unless a probe has a calibration record, and alerts depend on power, networks and third-party messaging services. See the Terms of Service."] },
    ],
  },
};
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(DOCS).map((doc) => ({ doc }));
type Props = { params: Promise<{ doc: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { doc } = await params; const d = DOCS[doc]; if (!d) return {};
  return buildMetadata({ title: d.title, description: d.desc, path: `/legal/${doc}` });
}
export default async function Legal({ params }: Props) {
  const { doc } = await params; const d = DOCS[doc]; if (!d) notFound();
  return (
    <>
      <PageHero eyebrow="Legal" title={d.title}><div className="mt-6"><Breadcrumbs dark trail={[{ name: d.title, path: `/legal/${doc}` }]} /></div></PageHero>
      <Section>
        {!SITE.legalReviewed && <p className="mb-6 rounded-lg border p-4 text-sm" style={{ borderColor: "var(--warn-text)", background: "var(--warn-bg)", color: "var(--warn-text)" }}>Draft: this page has not been reviewed by a lawyer yet. Do not launch until it has. (Set NEXT_PUBLIC_LEGAL_REVIEWED=true to hide this notice.)</p>}
        <div className="prose-ca max-w-3xl">{d.body.map((s) => <section key={s.h}><h2>{s.h}</h2>{s.p.map((t) => <p key={t}>{t}</p>)}</section>)}<p className="text-sm" style={{ color: "var(--text-muted)" }}>Notice version {SITE.noticeVersion}.</p></div>
      </Section>
    </>
  );
}
