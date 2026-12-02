// Service enquiry form options. The API is authoritative: backend/services/enquiryOptions.js holds the same keys and the
// test suite (scripts/tests/enquiry.test.ts) checks that this list covers every service page.
import { getCountries } from "libphonenumber-js";
import { SERVICES } from "@/content/divisions/services";

export type ServiceOption = { slug: string; name: string; hasPage: boolean };

/** Every service page, plus "Custom monitoring solutions", which has no page of its own yet and is reached from the enquiry page and solution pages. */
export const CUSTOM_MONITORING: ServiceOption = { slug: "custom-monitoring-solutions", name: "Custom Monitoring Solutions", hasPage: false };
export const SERVICE_OPTIONS: ServiceOption[] = [...SERVICES.map((s) => ({ slug: s.slug, name: s.name, hasPage: true })), CUSTOM_MONITORING];
export const serviceOption = (slug?: string | null) => SERVICE_OPTIONS.find((s) => s.slug === slug);

// These are the customer's own budget bracket (approximate, Indian rupees). They are not ConnectAtom prices and imply no price list.
export const BUDGETS = [
  { key: "under-50k", label: "Under ₹50,000" },
  { key: "50k-2l", label: "₹50,000 to ₹2 lakh" },
  { key: "2l-5l", label: "₹2 lakh to ₹5 lakh" },
  { key: "5l-15l", label: "₹5 lakh to ₹15 lakh" },
  { key: "15l-plus", label: "Above ₹15 lakh" },
  { key: "not-sure", label: "Not sure yet" },
] as const;
export const TIMELINES = [
  { key: "asap", label: "As soon as possible (within a month)" },
  { key: "1-3-months", label: "1 to 3 months" },
  { key: "3-6-months", label: "3 to 6 months" },
  { key: "6-plus-months", label: "More than 6 months" },
  { key: "exploring", label: "Just exploring" },
] as const;

// Must match backend/services/uploads.js. The server re-checks the real file content; this only saves a wasted upload.
export const UPLOAD = {
  maxFiles: 3,
  maxFileBytes: 5 * 1024 * 1024,
  extensions: ["pdf", "png", "jpg", "jpeg", "webp", "docx", "xlsx", "txt", "csv", "step", "stp", "stl"],
} as const;
export const ACCEPT_ATTR = UPLOAD.extensions.map((e) => `.${e}`).join(",");

export const REQUIREMENTS_MIN = 20;
export const REQUIREMENTS_MAX = 4000;

/** Countries as { code, name }, India first (where we are based), the rest A to Z. */
export function countryList(locale = "en"): { code: string; name: string }[] {
  let dn: Intl.DisplayNames | null = null;
  try { dn = new Intl.DisplayNames([locale], { type: "region" }); } catch { dn = null; }
  const rows = getCountries().map((code) => ({ code: code as string, name: dn?.of(code) ?? code }));
  rows.sort((a, b) => a.name.localeCompare(b.name));
  const india = rows.filter((r) => r.code === "IN");
  return [...india, ...rows.filter((r) => r.code !== "IN")];
}
