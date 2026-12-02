"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { SERVICE_EVENTS, trackOnce } from "@/lib/analytics";
import { CONSENT_EVENT } from "@/lib/consent";

/** Fires service_page_view once per service per browser session, as soon as analytics is allowed (immediately, or after the visitor accepts). */
export function ServicePageView({ slug }: { slug: string }) {
  const path = usePathname();
  useEffect(() => {
    const fire = () => trackOnce(`svc_view_${slug}`, SERVICE_EVENTS.pageView, { service_slug: slug, page_path: path });
    fire();
    window.addEventListener(CONSENT_EVENT, fire);
    return () => window.removeEventListener(CONSENT_EVENT, fire);
  }, [slug, path]);
  return null;
}
