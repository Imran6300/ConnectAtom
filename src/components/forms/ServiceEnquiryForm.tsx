"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { GoogleReCaptchaProvider, useGoogleReCaptcha } from "react-google-recaptcha-v3";
import { readOrigin } from "@/lib/attribution";
import { SERVICE_EVENTS, trackEvent } from "@/lib/analytics";
import { ACCEPT_ATTR, BUDGETS, REQUIREMENTS_MAX, SERVICE_OPTIONS, TIMELINES, UPLOAD, countryList, serviceOption } from "@/lib/enquiry/options";
import { ackMessage } from "./ackMessage";
import { extOf, fileProblem, filesProblem, normalisePhone, validateEnquiry, type EnquiryValues, type FieldErrors } from "@/lib/enquiry/validate";

type Props = { service?: string; location: "service-page" | "enquiry-page"; heading?: string; replyNote?: string };
type Result = { reference?: string; acknowledgement?: string; expectedReply?: string; duplicate?: boolean };
const SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;
const kb = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

function Inner({ service, location, heading, replyNote }: Props) {
  const path = usePathname();
  const { executeRecaptcha } = useGoogleReCaptcha();
  const startedAt = useRef(0);
  const startedTracked = useRef(false);
  const honeypot = useRef<HTMLInputElement>(null);
  const [locked, setLocked] = useState(!!serviceOption(service));
  const [v, setV] = useState<EnquiryValues>({ service: serviceOption(service)?.slug ?? "", name: "", company: "", email: "", phone: "", country: "", requirements: "", budgetRange: "", timeline: "", notice: false });
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [result, setResult] = useState<Result>({});
  const [sentTo, setSentTo] = useState("");
  const [countries, setCountries] = useState<{ code: string; name: string }[]>([]);
  const doneRef = useRef<HTMLDivElement>(null);
  const svc = serviceOption(v.service);

  // Both of these need the browser: the fill timer for spam protection, and the country names (they differ slightly between engines, so they are not rendered on the server).
  useEffect(() => { startedAt.current = Date.now(); setCountries(countryList()); }, []);
  // The form shrinks to a short message after sending, so bring that message into view and move keyboard/screen-reader focus to it.
  useEffect(() => { if (status === "done" && doneRef.current) { doneRef.current.focus({ preventScroll: true }); doneRef.current.scrollIntoView({ block: "center" }); } }, [status]);

  const set = <K extends keyof EnquiryValues>(k: K, val: EnquiryValues[K]) => { setV((p) => ({ ...p, [k]: val })); if (errors[k]) setErrors((p) => ({ ...p, [k]: undefined })); };
  const evParams = () => ({ service_slug: v.service || "none", form_location: location });

  function onFocusCapture() {
    if (startedTracked.current) return;
    startedTracked.current = true;
    trackEvent(SERVICE_EVENTS.formStart, evParams());
  }

  function addFiles(list: FileList | null) {
    if (!list) return;
    const next = [...files];
    let problem = "";
    for (const f of Array.from(list)) {
      const p = fileProblem(f);
      if (p) { problem = problem || p; continue; }
      if (next.some((x) => x.name === f.name && x.size === f.size)) continue;
      next.push(f);
    }
    if (next.length > UPLOAD.maxFiles) { problem = problem || `Attach at most ${UPLOAD.maxFiles} files.`; next.length = UPLOAD.maxFiles; }
    setFiles(next);
    setErrors((p) => ({ ...p, attachments: problem || undefined }));
  }
  const removeFile = (i: number) => { setFiles(files.filter((_, j) => j !== i)); setErrors((p) => ({ ...p, attachments: undefined })); };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    setFormError("");
    const errs = validateEnquiry(v, files);
    setErrors(errs);
    const keys = Object.keys(errs);
    if (keys.length) {
      trackEvent(SERVICE_EVENTS.formError, { ...evParams(), error_type: "validation", field_count: keys.length });
      setFormError("Please check the highlighted fields.");
      const first = document.getElementById(`enq-${keys[0]}`); first?.focus();
      return;
    }
    trackEvent(SERVICE_EVENTS.formSubmit, { ...evParams(), attachment_count: files.length });
    setStatus("sending");
    try {
      const token = SITE_KEY && executeRecaptcha ? await executeRecaptcha("service_enquiry") : undefined;
      const fd = new FormData();
      const phone = normalisePhone(v.phone, v.country);
      const fields: Record<string, string | undefined> = {
        service: v.service, name: v.name.trim(), company: v.company.trim() || undefined, email: v.email.trim(), phone, country: v.country,
        requirements: v.requirements.trim(), budgetRange: v.budgetRange, timeline: v.timeline, notice: "true",
        startedAt: String(startedAt.current), website: honeypot.current?.value || undefined, recaptchaToken: token,
        origin: JSON.stringify({ ...readOrigin(), landingPageUrl: window.location.href, pagePath: path }),
      };
      for (const [k, val] of Object.entries(fields)) if (val !== undefined) fd.append(k, val);
      for (const f of files) fd.append("attachments", f, f.name);
      const res = await fetch("/api/service-enquiries", { method: "POST", body: fd, credentials: "same-origin" });
      const data = (await res.json().catch(() => null)) as (Result & { error?: string; fields?: Record<string, string> }) | null;
      if (res.ok && data) {
        setResult(data); setSentTo(v.email.trim()); setStatus("done");
        // GA4 recommended conversion event too. No name, email, phone or free text is ever sent.
        trackEvent(SERVICE_EVENTS.formSuccess, { ...evParams(), attachment_count: files.length });
        if (!data.duplicate) trackEvent("generate_lead", { lead_kind: "service", service_slug: v.service, page_path: path });
        return;
      }
      setStatus("idle");
      if (data?.fields) setErrors((p) => ({ ...p, ...(data.fields as FieldErrors) }));
      setFormError(data?.error ?? (res.status === 413 ? "Your files are too large. Each file must be 5 MB or smaller." : "Something went wrong on our side. Please try again, or email us."));
      trackEvent(SERVICE_EVENTS.formError, { ...evParams(), error_type: "server", status: res.status });
    } catch {
      setStatus("idle");
      setFormError("We could not reach the server. Check your connection and try again. Your answers are still here.");
      trackEvent(SERVICE_EVENTS.formError, { ...evParams(), error_type: "network" });
    }
  }

  function reset() {
    setV({ service: serviceOption(service)?.slug ?? "", name: "", company: "", email: "", phone: "", country: "", requirements: "", budgetRange: "", timeline: "", notice: false });
    setFiles([]); setErrors({}); setFormError(""); setResult({}); setStatus("idle"); startedAt.current = Date.now(); startedTracked.current = false;
  }

  const Err = ({ k }: { k: keyof FieldErrors }) => (errors[k] ? <p id={`enq-${k}-err`} className="field-error" role="alert">{errors[k]}</p> : null);
  const ai = (k: keyof FieldErrors) => ({ "aria-invalid": !!errors[k] || undefined, "aria-describedby": errors[k] ? `enq-${k}-err` : undefined });
  const req = <span aria-hidden style={{ color: "var(--crit-text)" }}> *</span>;
  const muted = { color: "var(--text-muted)" } as const;
  const remaining = useMemo(() => REQUIREMENTS_MAX - v.requirements.length, [v.requirements]);

  if (status === "done") {
    return (
      <div ref={doneRef} tabIndex={-1} role="status" aria-live="polite" className="grid gap-3 outline-none">
        <p className="kicker" style={{ color: "var(--ok-text)" }}>Enquiry received</p>
        <h2 className="!mb-0 !text-[1.5rem]">Thanks. We have your enquiry{svc ? ` about ${svc.name}` : ""}.</h2>
        {result.reference && <p className="text-[0.95rem]">Your reference: <b className="mono" data-testid="enquiry-reference">{result.reference}</b></p>}
        <p className="text-[0.95rem]" data-testid="enquiry-ack">{ackMessage(result.acknowledgement, sentTo)}</p>
        <p className="text-[0.95rem]">{result.expectedReply ?? replyNote ?? "We aim to reply on the same working day."} We will reply with questions or a scoping call, then a written quote. This is not a quote or a commitment yet.</p>
        <div><button type="button" className="btn btn-secondary" onClick={reset}>Send another enquiry</button></div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} onFocusCapture={onFocusCapture} noValidate className="grid gap-4" aria-label={heading ?? "Service enquiry form"} aria-busy={status === "sending"} data-testid="service-enquiry-form">
      {locked && svc ? (
        <div className="rounded-lg border p-3" style={{ borderColor: "var(--border)", background: "var(--surface-2, transparent)" }}>
          <p className="text-sm" style={muted}>You are enquiring about</p>
          <p className="font-semibold" data-testid="enquiry-service-name">{svc.name}</p>
          <button type="button" className="mt-1 text-sm underline" style={{ color: "var(--accent)" }} onClick={() => setLocked(false)}>Choose a different service</button>
        </div>
      ) : (
        <div>
          <label className="label" htmlFor="enq-service">Service{req}</label>
          <select id="enq-service" className="input" value={v.service} onChange={(e) => set("service", e.target.value)} {...ai("service")}>
            <option value="">Select a service</option>
            {SERVICE_OPTIONS.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
          </select><Err k="service" />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="enq-name">Your name{req}</label><input id="enq-name" className="input" autoComplete="name" value={v.name} onChange={(e) => set("name", e.target.value)} maxLength={80} {...ai("name")} /><Err k="name" /></div>
        <div><label className="label" htmlFor="enq-company">Company <span className="font-normal" style={muted}>(optional)</span></label><input id="enq-company" className="input" autoComplete="organization" value={v.company} onChange={(e) => set("company", e.target.value)} maxLength={120} {...ai("company")} /><Err k="company" /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="enq-email">Email{req}</label><input id="enq-email" type="email" inputMode="email" className="input" autoComplete="email" value={v.email} onChange={(e) => set("email", e.target.value)} {...ai("email")} /><Err k="email" /></div>
        <div><label className="label" htmlFor="enq-phone">Phone <span className="font-normal" style={muted}>(optional)</span></label><input id="enq-phone" type="tel" inputMode="tel" className="input" autoComplete="tel" placeholder="98765 43210" value={v.phone} onChange={(e) => set("phone", e.target.value)} {...ai("phone")} /><Err k="phone" /></div>
      </div>
      <div>
        <label className="label" htmlFor="enq-country">Country{req}</label>
        <select id="enq-country" className="input" autoComplete="country" value={v.country} onChange={(e) => set("country", e.target.value)} {...ai("country")}>
          <option value="">Select country</option>
          {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
        </select><Err k="country" />
      </div>

      <div>
        <label className="label" htmlFor="enq-requirements">Project requirements{req}</label>
        <textarea id="enq-requirements" className="input" rows={6} value={v.requirements} onChange={(e) => set("requirements", e.target.value)} maxLength={REQUIREMENTS_MAX} {...ai("requirements")}
          placeholder="What should it measure or do? Where will it be used? Anything already decided, such as sensors, Wi-Fi or a target launch date?" />
        <div className="flex justify-between gap-3"><Err k="requirements" /><p className="ml-auto mt-1 text-xs" style={muted} aria-hidden>{remaining} characters left</p></div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="enq-budgetRange">Budget range{req}</label>
          <select id="enq-budgetRange" className="input" value={v.budgetRange} onChange={(e) => set("budgetRange", e.target.value)} {...ai("budgetRange")}>
            <option value="">Select a range</option>{BUDGETS.map((b) => <option key={b.key} value={b.key}>{b.label}</option>)}
          </select><p className="mt-1 text-xs" style={muted}>Approximate, in Indian rupees. It helps us suggest a sensible scope. Choose &ldquo;Not sure yet&rdquo; if you want advice first.</p><Err k="budgetRange" />
        </div>
        <div>
          <label className="label" htmlFor="enq-timeline">Expected timeline{req}</label>
          <select id="enq-timeline" className="input" value={v.timeline} onChange={(e) => set("timeline", e.target.value)} {...ai("timeline")}>
            <option value="">Select a timeline</option>{TIMELINES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
          </select><Err k="timeline" />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="enq-attachments">Attachments <span className="font-normal" style={muted}>(optional)</span></label>
        <input id="enq-attachments" type="file" multiple accept={ACCEPT_ATTR} className="input !h-auto py-2 text-sm" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} {...ai("attachments")} />
        <p className="mt-1 text-xs" style={muted}>Up to {UPLOAD.maxFiles} files, {Math.round(UPLOAD.maxFileBytes / 1048576)} MB each: PDF, images, Word, Excel, text, CSV, STEP or STL. Please do not attach passwords, access keys or identity documents.</p>
        {files.length > 0 && (
          <ul className="mt-2 grid gap-1.5" aria-label="Files to send">
            {files.map((f, i) => (
              <li key={`${f.name}-${f.size}`} className="flex items-center justify-between gap-3 rounded-md border px-3 py-1.5 text-sm" style={{ borderColor: "var(--border)" }}>
                <span className="min-w-0 truncate">{f.name} <span style={muted}>({kb(f.size)}, {extOf(f.name).toUpperCase()})</span></span>
                <button type="button" className="shrink-0 text-sm underline" style={{ color: "var(--accent)" }} onClick={() => removeFile(i)} aria-label={`Remove ${f.name}`}>Remove</button>
              </li>
            ))}
          </ul>
        )}
        <Err k="attachments" />
      </div>

      {/* honeypot: real people never see or fill this */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><label>Website<input ref={honeypot} name="website" tabIndex={-1} autoComplete="off" /></label></div>

      <div className="text-sm">
        <label className="flex items-start gap-2"><input id="enq-notice" type="checkbox" className="mt-1" checked={v.notice} onChange={(e) => set("notice", e.target.checked)} {...ai("notice")} />
          <span>I have read the <Link href="/legal/privacy" target="_blank">privacy notice</Link>. ConnectAtom will use my details and files only to reply to this enquiry.{req}</span></label>
        <Err k="notice" />
      </div>

      {formError && <p className="field-error rounded-md border px-3 py-2" style={{ borderColor: "var(--crit-text)" }} role="alert" data-testid="enquiry-error">{formError}</p>}
      <div>
        <button className="btn btn-primary w-full sm:w-auto" disabled={status === "sending"} data-testid="enquiry-submit">{status === "sending" ? "Sending..." : "Send enquiry"}</button>
        <p className="mt-2 text-xs" style={muted}>{replyNote ?? "We aim to reply on the same working day."} Quotation-based: no fixed prices.</p>
      </div>
    </form>
  );
}

export function ServiceEnquiryForm(props: Props) {
  const body = <Inner {...props} />;
  return SITE_KEY ? <GoogleReCaptchaProvider reCaptchaKey={SITE_KEY} scriptProps={{ async: true, defer: true }}>{body}</GoogleReCaptchaProvider> : body;
}
