// Analytics consent. Google Analytics only loads after a visitor says yes (opt-in), and never when the browser sends
// Global Privacy Control or Do Not Track. Set NEXT_PUBLIC_ANALYTICS_CONSENT=optional to switch the banner off (the Phase 1/2 behaviour),
// for example where the owner has decided consent is not required. GPC / DNT are still honoured in that mode.
export type ConsentState = "granted" | "denied" | "unset";
export const CONSENT_KEY = "ca_consent_analytics_v1";
export const CONSENT_EVENT = "ca-consent-change";
export const CONSENT_REQUIRED = (process.env.NEXT_PUBLIC_ANALYTICS_CONSENT ?? "required") !== "optional";

export function browserOptedOut(): boolean {
  if (typeof navigator === "undefined") return false;
  const n = navigator as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };
  return n.globalPrivacyControl === true || n.doNotTrack === "1" || n.msDoNotTrack === "1" || (typeof window !== "undefined" && (window as unknown as { doNotTrack?: string }).doNotTrack === "1");
}

export function readConsent(): ConsentState {
  try { const v = localStorage.getItem(CONSENT_KEY); return v === "granted" || v === "denied" ? v : "unset"; } catch { return "unset"; }
}
export function writeConsent(state: Exclude<ConsentState, "unset">) {
  try { localStorage.setItem(CONSENT_KEY, state); } catch { /* storage blocked: the choice lasts for this page view only */ }
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: state }));
}
export function clearConsent() {
  try { localStorage.removeItem(CONSENT_KEY); } catch { /* ignore */ }
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: "unset" }));
}

/** True only when analytics may run right now. */
export function analyticsAllowed(): boolean {
  if (typeof window === "undefined") return false;
  if (browserOptedOut()) return false;
  return CONSENT_REQUIRED ? readConsent() === "granted" : readConsent() !== "denied";
}

/** Removes Google Analytics cookies after a visitor withdraws consent. */
export function deleteAnalyticsCookies() {
  if (typeof document === "undefined") return;
  const hosts = [location.hostname, `.${location.hostname}`, `.${location.hostname.split(".").slice(-2).join(".")}`];
  for (const c of document.cookie.split("; ")) {
    const name = c.split("=")[0];
    if (name === "_ga" || name.startsWith("_ga_") || name === "_gid") for (const d of hosts) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${d}`;
  }
}
