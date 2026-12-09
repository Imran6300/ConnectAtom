// Imported FIRST by export-catalogue-snapshot.ts. src/lib/site.ts reads NEXT_PUBLIC_CONTACT_EMAIL once, when it is first imported, and
// ES module imports run in order, so this module resolves the address (or stops the export) before anything imports SITE.
import { resolveContactEmail, ContactEmailError, type ContactEmailResolution } from "./contact-email";

let resolved: ContactEmailResolution;
try { resolved = resolveContactEmail(process.env, process.argv.slice(2)); }
catch (e) {
  if (e instanceof ContactEmailError) { console.error(`export aborted: ${e.message}`); process.exit(64); }
  throw e;
}
process.env.NEXT_PUBLIC_CONTACT_EMAIL = resolved.email; // so SITE.email, and therefore the legal text, carry exactly what was resolved
export const contactEmail = resolved;
