// Phase 3 frontend tests (no browser): npm run test:unit
import test from "node:test";
import assert from "node:assert/strict";
import { SERVICES } from "../../src/content/divisions/services";
import { SERVICE_BRIEFS } from "../../src/content/divisions/service-briefs";
import { BUDGETS, SERVICE_OPTIONS, TIMELINES, UPLOAD, countryList } from "../../src/lib/enquiry/options";
import { fileProblem, filesProblem, normalisePhone, validateEnquiry, type EnquiryValues } from "../../src/lib/enquiry/validate";
import { ackMessage } from "../../src/components/forms/ackMessage";

const ok: EnquiryValues = { service: "iot-hardware-development", name: "Priya Rao", company: "", email: "priya@acme.in", phone: "", country: "IN", requirements: "A battery powered temperature sensor for six cold rooms.", budgetRange: "2l-5l", timeline: "1-3-months", notice: true };

test("every service page has an enquiry option and a brief, plus custom monitoring", () => {
  for (const s of SERVICES) { assert.ok(SERVICE_OPTIONS.some((o) => o.slug === s.slug && o.name === s.name), s.slug); assert.ok(SERVICE_BRIEFS[s.slug]?.length >= 3, `brief ${s.slug}`); }
  assert.equal(SERVICE_OPTIONS.length, SERVICES.length + 1);
  assert.ok(SERVICE_OPTIONS.some((o) => o.slug === "custom-monitoring-solutions" && !o.hasPage));
  assert.ok(SERVICE_BRIEFS["custom-monitoring-solutions"]);
});
test("option keys match the backend contract", () => {
  assert.deepEqual(BUDGETS.map((b) => b.key), ["under-50k", "50k-2l", "2l-5l", "5l-15l", "15l-plus", "not-sure"]);
  assert.deepEqual(TIMELINES.map((t) => t.key), ["asap", "1-3-months", "3-6-months", "6-plus-months", "exploring"]);
  assert.equal(UPLOAD.maxFiles, 3); assert.equal(UPLOAD.maxFileBytes, 5 * 1024 * 1024);
});
test("a complete enquiry has no errors", () => assert.deepEqual(validateEnquiry(ok), {}));
test("each required field reports its own error", () => {
  const e = validateEnquiry({ ...ok, service: "", name: "A", email: "nope", country: "", requirements: "short", budgetRange: "", timeline: "", notice: false });
  for (const k of ["service", "name", "email", "country", "requirements", "budgetRange", "timeline", "notice"]) assert.ok((e as Record<string, string>)[k], k);
});
test("phone and company are optional; a bad phone is caught", () => {
  assert.equal(validateEnquiry({ ...ok, phone: "" }).phone, undefined);
  assert.equal(validateEnquiry({ ...ok, phone: "98480 12345" }).phone, undefined);
  assert.ok(validateEnquiry({ ...ok, phone: "12" }).phone);
  assert.equal(normalisePhone("98480 12345", "IN"), "+919848012345");
  assert.equal(normalisePhone("", "IN"), undefined);
});
test("requirements length and link limits", () => {
  assert.ok(validateEnquiry({ ...ok, requirements: "x".repeat(4001) }).requirements);
  assert.ok(validateEnquiry({ ...ok, requirements: "see http://a.com http://b.com http://c.com http://d.com for the details" }).requirements);
  assert.equal(validateEnquiry({ ...ok, requirements: "see http://a.com and http://b.com for the details please" }).requirements, undefined);
});
test("attachment rules", () => {
  assert.equal(fileProblem({ name: "spec.pdf", size: 1000 }), "");
  assert.equal(fileProblem({ name: "SPEC.PDF", size: 1000 }), "");
  for (const n of ["a.exe", "a.html", "a.svg", "a.js", "a", "a.pdf.exe"]) assert.ok(fileProblem({ name: n, size: 10 }), n);
  assert.ok(fileProblem({ name: "a.pdf", size: 0 })); assert.ok(fileProblem({ name: "a.pdf", size: 5 * 1024 * 1024 + 1 }));
  assert.ok(filesProblem([1, 2, 3, 4].map((i) => ({ name: `a${i}.pdf`, size: 1 }))));
  assert.ok(validateEnquiry(ok, [{ name: "a.exe", size: 5 }]).attachments);
});
test("country list: India first, ISO codes, no duplicates", () => {
  const c = countryList(); assert.equal(c[0].code, "IN"); assert.ok(c.length > 200); assert.equal(new Set(c.map((x) => x.code)).size, c.length); assert.ok(c.every((x) => /^[A-Z]{2}$/.test(x.code)));
});
test("the confirmation message never claims delivery", () => {
  for (const a of ["accepted", "pending", "failed", "skipped", "already_sent", undefined]) assert.ok(!/\bdelivered\b|\bwas sent to you\b/i.test(ackMessage(a, "a@b.co")), String(a));
  assert.match(ackMessage("accepted", "a@b.co"), /asked our email provider/);
  assert.match(ackMessage("failed", "a@b.co"), /could not send/);
});
