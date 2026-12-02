import test from "node:test";
import assert from "node:assert/strict";

type G = Record<string, unknown>;
const g = globalThis as unknown as G;
function env(opts: { stored?: string; gpc?: boolean; dnt?: string; mode?: string }) {
  const store: Record<string, string> = opts.stored ? { ca_consent_analytics_v1: opts.stored } : {};
  g.window = { dispatchEvent: () => true, doNotTrack: undefined };
  g.localStorage = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; }, removeItem: (k: string) => { delete store[k]; } };
  Object.defineProperty(globalThis, "navigator", { value: { globalPrivacyControl: opts.gpc, doNotTrack: opts.dnt }, configurable: true });
  if (opts.mode) process.env.NEXT_PUBLIC_ANALYTICS_CONSENT = opts.mode; else delete process.env.NEXT_PUBLIC_ANALYTICS_CONSENT;
  g.CustomEvent = class { constructor(public type: string, public init?: unknown) {} };
}
const load = async () => (await import(`../../src/lib/consent.ts?${Math.random()}`)) as typeof import("../../src/lib/consent");

test("by default nothing runs until the visitor accepts", async () => {
  env({}); let c = await load(); assert.equal(c.analyticsAllowed(), false);
  env({ stored: "granted" }); c = await load(); assert.equal(c.analyticsAllowed(), true);
  env({ stored: "denied" }); c = await load(); assert.equal(c.analyticsAllowed(), false);
});
test("Global Privacy Control and Do Not Track always win, even after accepting", async () => {
  env({ stored: "granted", gpc: true }); let c = await load(); assert.equal(c.analyticsAllowed(), false);
  env({ stored: "granted", dnt: "1" }); c = await load(); assert.equal(c.analyticsAllowed(), false);
});
test("optional mode allows analytics unless the visitor declined or opted out", async () => {
  env({ mode: "optional" }); let c = await load(); assert.equal(c.analyticsAllowed(), true);
  env({ mode: "optional", stored: "denied" }); c = await load(); assert.equal(c.analyticsAllowed(), false);
  env({ mode: "optional", gpc: true }); c = await load(); assert.equal(c.analyticsAllowed(), false);
});
test("choices are stored and can be withdrawn", async () => {
  env({}); const c = await load(); c.writeConsent("granted"); assert.equal(c.readConsent(), "granted"); c.clearConsent(); assert.equal(c.readConsent(), "unset");
});
