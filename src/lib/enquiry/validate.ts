// Client-side checks for the service enquiry form. They mirror the server rules so people see problems before sending,
// but the server re-validates everything and is the real gatekeeper.
import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";
import { BUDGETS, REQUIREMENTS_MAX, REQUIREMENTS_MIN, SERVICE_OPTIONS, TIMELINES, UPLOAD } from "./options";

export type EnquiryValues = {
  service: string; name: string; company: string; email: string; phone: string; country: string;
  requirements: string; budgetRange: string; timeline: string; notice: boolean;
};
export type FieldErrors = Partial<Record<keyof EnquiryValues | "attachments", string>>;
export type FileLike = { name: string; size: number };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const fmtMb = (b: number) => `${Math.round(b / 1048576)} MB`;

export const extOf = (name: string) => { const i = name.lastIndexOf("."); return i < 0 ? "" : name.slice(i + 1).toLowerCase(); };

/** Returns an error message for ONE file, or "" when it is acceptable. */
export function fileProblem(f: FileLike): string {
  if (!(UPLOAD.extensions as readonly string[]).includes(extOf(f.name))) return `"${f.name}" is not an allowed file type. Allowed: ${UPLOAD.extensions.join(", ")}.`;
  if (f.size === 0) return `"${f.name}" is empty.`;
  if (f.size > UPLOAD.maxFileBytes) return `"${f.name}" is larger than ${fmtMb(UPLOAD.maxFileBytes)}.`;
  return "";
}
export function filesProblem(files: FileLike[]): string {
  if (files.length > UPLOAD.maxFiles) return `Attach at most ${UPLOAD.maxFiles} files.`;
  for (const f of files) { const p = fileProblem(f); if (p) return p; }
  return "";
}

export function validateEnquiry(v: EnquiryValues, files: FileLike[] = []): FieldErrors {
  const e: FieldErrors = {};
  if (!SERVICE_OPTIONS.some((s) => s.slug === v.service)) e.service = "Choose a service";
  const name = v.name.trim();
  if (name.length < 2) e.name = "Enter your name"; else if (name.length > 80) e.name = "Name is too long";
  if (v.company.trim().length > 120) e.company = "Company name is too long";
  const email = v.email.trim();
  if (!EMAIL.test(email) || email.length > 254) e.email = "Enter a valid email";
  if (!v.country) e.country = "Choose your country";
  const phone = v.phone.trim();
  if (phone) {
    const p = parsePhoneNumberFromString(phone, (v.country || "IN") as CountryCode);
    if (!p || !p.isValid()) e.phone = "Enter a valid phone number, with country code if it is outside your selected country";
  }
  const r = v.requirements.trim();
  if (r.length < REQUIREMENTS_MIN) e.requirements = `Describe your project in at least ${REQUIREMENTS_MIN} characters`;
  else if (r.length > REQUIREMENTS_MAX) e.requirements = `Please keep this under ${REQUIREMENTS_MAX} characters`;
  else if ((r.match(/(https?:\/\/|www\.)\S+/gi) ?? []).length > 3) e.requirements = "Please include at most 3 links. You can share more once we reply";
  if (!BUDGETS.some((b) => b.key === v.budgetRange)) e.budgetRange = "Choose a budget range";
  if (!TIMELINES.some((t) => t.key === v.timeline)) e.timeline = "Choose a timeline";
  if (!v.notice) e.notice = "Please accept the privacy notice";
  const fp = filesProblem(files); if (fp) e.attachments = fp;
  return e;
}

/** Normalised phone for the API (E.164), or the raw text if it cannot be parsed (the server will then say so). */
export function normalisePhone(raw: string, country: string): string | undefined {
  const t = raw.trim(); if (!t) return undefined;
  return parsePhoneNumberFromString(t, (country || "IN") as CountryCode)?.number ?? t;
}
