export const SITE = {
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://connectatom.com").replace(/\/$/, ""),
  name: "ConnectAtom",
  tagline: "Know before it fails.",
  supportLine: "Wireless monitoring with instant alerts.",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "hello@connectatom.com",
  phone: process.env.NEXT_PUBLIC_PHONE ?? "",
  whatsapp: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, ""),
  city: "Hyderabad",
  legalReviewed: process.env.NEXT_PUBLIC_LEGAL_REVIEWED === "true",
  boilerplate:
    "ConnectAtom builds ready-to-use wireless monitoring for cold rooms, clinics, kitchens, warehouses and small factories in India. Sensors send live readings to a simple dashboard and alert the right person on WhatsApp the moment something drifts. Every system comes with installation help and a clear monthly plan.",
  /** ONE pilot offer for monitoring solutions: paid and refundable. Never used for store purchases or custom development quotes.
   *  The fee is not invented: set NEXT_PUBLIC_PILOT_FEE_INR once decided, otherwise copy says it is confirmed in the quote. */
  pilot: {
    cta: "Book a pilot",
    label: "Paid, refundable 30-day pilot",
    oneLine: "We install a kit at your site. You pay a pilot fee, try it for 30 days, and the refund terms are written in your quote.",
    feeLine: Number(process.env.NEXT_PUBLIC_PILOT_FEE_INR) > 0
      ? `Pilot fee ₹${Number(process.env.NEXT_PUBLIC_PILOT_FEE_INR).toLocaleString("en-IN")} plus GST, refundable as set out in your quote.`
      : "The pilot fee is confirmed in your written quote before anything is installed.",
  },
  /** WhatsApp alerts are described as live only after delivery has been tested end to end (set to "true" then). */
  whatsappAlertsLive: process.env.NEXT_PUBLIC_WHATSAPP_ALERTS_LIVE === "true",
  noticeVersion: "2026-11-v1",
};

/** WhatsApp link with a pre-filled message that names the page, so you know which page the lead came from. */
export function whatsappLink(message: string) {
  if (!SITE.whatsapp) return "";
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(message)}`;
}

export const abs = (path: string) => `${SITE.url}${path === "/" ? "" : path}`;
