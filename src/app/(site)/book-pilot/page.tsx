import { SITE } from "@/lib/site";
import type { Metadata } from "next";
import { PageHero, Section } from "@/components/marketing/blocks";
import { LeadForm } from "@/components/forms/LeadForm";
import { getSite } from "@/lib/catalogue/site";

export const metadata: Metadata = { title: "Book a pilot | ConnectAtom", robots: { index: false, follow: false } };
export default async function Pilot({ searchParams }: { searchParams: Promise<{ product?: string; industry?: string }> }) {
  const sp = await searchParams;
  const site = await getSite();
  const p = sp.product ? site.product(sp.product) : undefined;
  return (
    <>
      <PageHero eyebrow="30-day pilot" title="Try it at your site for 30 days" lede={`${SITE.pilot.oneLine} ${SITE.pilot.feeLine}`} />
      <Section><div className="card max-w-2xl"><LeadForm kind="pilot" productSlug={p?.slug} industrySlug={sp.industry} cta="Book a pilot" /></div></Section>
    </>
  );
}
