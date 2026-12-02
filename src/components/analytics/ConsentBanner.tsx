"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { GA_ENABLED } from "@/lib/analytics";
import { CONSENT_EVENT, CONSENT_REQUIRED, browserOptedOut, readConsent, writeConsent, clearConsent, type ConsentState } from "@/lib/consent";

// Shown only when analytics is configured, consent is required and the visitor has not chosen yet.
// Accept and Decline are equally prominent. "Analytics settings" in the footer reopens it.
export function ConsentBanner() {
  const [state, setState] = useState<ConsentState>("granted"); // hidden until the browser has been checked
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const sync = () => setState(readConsent());
    sync();
    window.addEventListener(CONSENT_EVENT, sync);
    const reopen = () => setOpen(true);
    window.addEventListener("ca-consent-open", reopen);
    return () => { window.removeEventListener(CONSENT_EVENT, sync); window.removeEventListener("ca-consent-open", reopen); };
  }, []);
  if (!GA_ENABLED || !CONSENT_REQUIRED || browserOptedOut()) return null;
  if (state !== "unset" && !open) return null;
  const choose = (s: "granted" | "denied") => { writeConsent(s); setOpen(false); };
  return (
    <div role="dialog" aria-label="Analytics preferences" aria-live="polite" className="fixed inset-x-0 bottom-0 z-[60] p-3 sm:p-4" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
      <div className="card mx-auto flex max-w-3xl flex-col gap-3 !p-4 shadow-lg sm:flex-row sm:items-center sm:justify-between" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
        <p className="text-sm" style={{ color: "var(--text-body)" }}>
          May we use Google Analytics to count visits and see which pages help people? It sets cookies. We never send your name, email or phone to analytics. <Link href="/legal/privacy">Privacy notice</Link>
        </p>
        <div className="flex shrink-0 gap-2">
          <button type="button" className="btn btn-secondary !h-10" onClick={() => choose("denied")}>Decline</button>
          <button type="button" className="btn btn-primary !h-10" onClick={() => choose("granted")}>Accept</button>
        </div>
      </div>
    </div>
  );
}

/** Footer link that lets a visitor change their mind. Renders nothing when there is nothing to choose. */
export function ConsentSettingsLink() {
  const [show, setShow] = useState(false);
  useEffect(() => { setShow(GA_ENABLED && CONSENT_REQUIRED && !browserOptedOut()); }, []);
  if (!show) return null;
  return <li><button type="button" className="block py-0.5 text-left text-[0.86rem] hover:underline" style={{ color: "var(--text-body)" }} onClick={() => { clearConsent(); window.dispatchEvent(new Event("ca-consent-open")); }}>Analytics settings</button></li>;
}
