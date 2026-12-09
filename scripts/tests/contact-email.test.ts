import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { resolveContactEmail, ContactEmailError, PLACEHOLDER_CONTACT_EMAIL, PLACEHOLDER_FLAG } from "../lib/contact-email";

const root = join(import.meta.dirname, "../..");

// ---- the resolver (pure)
test("resolver: a configured, well-formed address is used and recorded as env", () => {
  assert.deepEqual(resolveContactEmail({ NEXT_PUBLIC_CONTACT_EMAIL: "ops@example.test" }, []), { email: "ops@example.test", source: "env" });
  assert.deepEqual(resolveContactEmail({ NEXT_PUBLIC_CONTACT_EMAIL: "  ops@example.test " }, []), { email: "ops@example.test", source: "env" }, "surrounding spaces are trimmed");
});
test("resolver: a missing or blank variable fails with an actionable message and never falls back to an invented address", () => {
  for (const env of [{}, { NEXT_PUBLIC_CONTACT_EMAIL: "" }, { NEXT_PUBLIC_CONTACT_EMAIL: "   " }]) {
    assert.throws(() => resolveContactEmail(env, []), (e: Error) => e instanceof ContactEmailError && /NEXT_PUBLIC_CONTACT_EMAIL is not set/.test(e.message) && e.message.includes(PLACEHOLDER_FLAG) && !e.message.includes("hello@connectatom.com"));
  }
});
test("resolver: the placeholder is available only by explicit flag and is labelled as such", () => {
  assert.deepEqual(resolveContactEmail({}, [PLACEHOLDER_FLAG]), { email: PLACEHOLDER_CONTACT_EMAIL, source: "placeholder" });
  assert.match(PLACEHOLDER_CONTACT_EMAIL, /@example\.invalid$/, "reserved TLD: can never be a real mailbox");
});
test("resolver: ambiguous or malformed input is refused", () => {
  assert.throws(() => resolveContactEmail({ NEXT_PUBLIC_CONTACT_EMAIL: "a@b.in" }, [PLACEHOLDER_FLAG]), /Use one/);
  for (const bad of ["not-an-email", "a@b", "a b@c.in", "@c.in", "a@@c.in", "a@c.in, b@c.in"]) assert.throws(() => resolveContactEmail({ NEXT_PUBLIC_CONTACT_EMAIL: bad }, []), /not a valid email/, bad);
  assert.throws(() => resolveContactEmail({ NEXT_PUBLIC_CONTACT_EMAIL: PLACEHOLDER_CONTACT_EMAIL }, []), /placeholder address/);
});

// ---- the real export script, run as a separate process with a controlled environment
function runExport(env: Record<string, string>, args: string[]) {
  const dir = mkdtempSync(join(tmpdir(), "exp-")); const out = join(dir, "snap.json");
  const clean = { ...process.env }; delete clean.NEXT_PUBLIC_CONTACT_EMAIL;
  const r = spawnSync(process.execPath, ["--import", "tsx", "scripts/export-catalogue-snapshot.ts", "--out", out, ...args], { cwd: root, env: { ...clean, ...env }, encoding: "utf8" });
  let snap: any = null; try { snap = JSON.parse(readFileSync(out, "utf8")); } catch { /* not written */ }
  rmSync(dir, { recursive: true, force: true });
  return { status: r.status, stderr: r.stderr, snap };
}
const legalText = (snap: any) => JSON.stringify(snap.legal);

test("export, variable configured: the legal text carries that address everywhere and the default address nowhere", () => {
  const r = runExport({ NEXT_PUBLIC_CONTACT_EMAIL: "ops@example.test" }, []);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual({ ...r.snap.exportEnv }, { contactEmail: "ops@example.test", contactEmailSource: "env", contactEmailIsPlaceholder: false, siteUrl: "https://connectatom.com" });
  assert.equal(legalText(r.snap).split("ops@example.test").length - 1, 3, "privacy (2) and refunds (1) mention the address");
  assert.ok(!legalText(r.snap).includes("hello@connectatom.com"), "the site default is not frozen into the export");
});
test("export, variable missing: aborts with a clear message and writes nothing", () => {
  const r = runExport({}, []);
  assert.equal(r.status, 64);
  assert.match(r.stderr, /export aborted: NEXT_PUBLIC_CONTACT_EMAIL is not set/);
  assert.equal(r.snap, null, "no snapshot file is produced");
});
test("export, explicit placeholder: documented placeholder in the text, flagged so the backend can refuse it for real databases", () => {
  const r = runExport({}, [PLACEHOLDER_FLAG]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.snap.exportEnv.contactEmail, PLACEHOLDER_CONTACT_EMAIL);
  assert.equal(r.snap.exportEnv.contactEmailSource, "placeholder"); assert.equal(r.snap.exportEnv.contactEmailIsPlaceholder, true);
  assert.equal(legalText(r.snap).split(PLACEHOLDER_CONTACT_EMAIL).length - 1, 3);
  assert.ok(!legalText(r.snap).includes("hello@connectatom.com"));
});
test("export: apart from the address, the legal text is identical whichever address is used", () => {
  const a = runExport({ NEXT_PUBLIC_CONTACT_EMAIL: "one@example.test" }, []); const b = runExport({ NEXT_PUBLIC_CONTACT_EMAIL: "two@example.test" }, []);
  assert.equal(legalText(a.snap).replaceAll("one@example.test", "<E>"), legalText(b.snap).replaceAll("two@example.test", "<E>"));
});
