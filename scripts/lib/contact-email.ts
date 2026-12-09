// Which contact email goes into an exported catalogue snapshot (the legal text interpolates SITE.email).
//
// The address is environment-specific, so the export never invents one:
//   NEXT_PUBLIC_CONTACT_EMAIL set and well formed  -> used, recorded as source "env"
//   not set (or blank)                              -> the export FAILS with a clear message
//   --placeholder-email passed and the variable unset -> the documented placeholder below, recorded as source "placeholder".
//                                                      The backend migration refuses to write a placeholder snapshot to any non-test database.
// The site's own runtime default (hello@connectatom.com in src/lib/site.ts) is deliberately NOT used by the export.
export const PLACEHOLDER_CONTACT_EMAIL = "contact-email-not-configured@example.invalid"; // .invalid is reserved (RFC 2606): it can never be a real mailbox
export const PLACEHOLDER_FLAG = "--placeholder-email";
export const CONTACT_EMAIL_VAR = "NEXT_PUBLIC_CONTACT_EMAIL";

export type ContactEmailResolution = { email: string; source: "env" | "placeholder" };
export class ContactEmailError extends Error { constructor(m: string) { super(m); this.name = "ContactEmailError"; } }

const SHAPE = /^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\]+\.[A-Za-z][^\s@<>,;:"()[\]\\]*$/;

export function resolveContactEmail(env: Record<string, string | undefined>, argv: readonly string[]): ContactEmailResolution {
  const raw = (env[CONTACT_EMAIL_VAR] ?? "").trim();
  const wantsPlaceholder = argv.includes(PLACEHOLDER_FLAG);
  if (raw) {
    if (wantsPlaceholder) throw new ContactEmailError(`${CONTACT_EMAIL_VAR} is set and ${PLACEHOLDER_FLAG} was passed. Use one: the variable for a real export, the flag only when it is unset.`);
    if (!SHAPE.test(raw)) throw new ContactEmailError(`${CONTACT_EMAIL_VAR} is not a valid email address: "${raw}".`);
    if (raw.toLowerCase() === PLACEHOLDER_CONTACT_EMAIL) throw new ContactEmailError(`${CONTACT_EMAIL_VAR} is the placeholder address. Set the real address, or unset it and pass ${PLACEHOLDER_FLAG}.`);
    return { email: raw, source: "env" };
  }
  if (wantsPlaceholder) return { email: PLACEHOLDER_CONTACT_EMAIL, source: "placeholder" };
  throw new ContactEmailError(
    `${CONTACT_EMAIL_VAR} is not set, so the legal text cannot be exported with a correct contact address.\n` +
    `  - Real export:  ${CONTACT_EMAIL_VAR}=<the production contact address> npx tsx scripts/export-catalogue-snapshot.ts --out <file>\n` +
    `  - Test export: add ${PLACEHOLDER_FLAG} to use the placeholder ${PLACEHOLDER_CONTACT_EMAIL} (the backend refuses to import such a snapshot into a non-test database).`);
}
