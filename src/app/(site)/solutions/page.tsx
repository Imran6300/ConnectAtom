import Link from "next/link";
import { metaFor } from "@/lib/seo/metadata";
import { PageHero, Section } from "@/components/marketing/blocks";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { itemList, webPage } from "@/lib/seo/jsonld";
import { SOLUTIONS } from "@/lib/divisions";
import { EnquiryBand, StatusPill } from "@/components/divisions/blocks";
import { SITE } from "@/lib/site";

const DESC = "Ready-to-deploy IoT monitoring solutions: cold room, water quality, machines, energy, water level, agriculture and assets. Honest status on every page.";
export const generateMetadata = () => metaFor({ title: "IoT Monitoring Solutions for Business", short: "IoT Monitoring Solutions", description: DESC, path: "/solutions" });

export default function Solutions() {
  return (
    <>
      <JsonLd data={[webPage({ name: "IoT monitoring solutions", description: DESC, path: "/solutions", modified: "2026-11-28", type: "CollectionPage" }), itemList("ConnectAtom IoT solutions", SOLUTIONS.map((s) => ({ name: s.name, path: `/solutions/${s.slug}` })))]} />
      <PageHero eyebrow="IoT solutions" title="Monitoring systems you can pilot, not just read about" lede="Each solution says plainly whether it is pilot-ready, in development or built to order. Nothing is described as available until we can supply, install and support it.">
        <div className="mt-6"><Breadcrumbs dark trail={[{ name: "IoT solutions", path: "/solutions" }]} /></div>
      </PageHero>
      <Section>
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {SOLUTIONS.map((s) => (
            <li key={s.slug}><Link href={`/solutions/${s.slug}`} className="card hover-lift block h-full no-underline" style={{ color: "inherit" }}>
              <div className="mb-2"><StatusPill status={s.status} /></div><h2 className="!text-[1.1rem]">{s.name}</h2><p className="mt-2 text-[0.95rem]">{s.summary}</p></Link></li>
          ))}
        </ul>
      </Section>
      <Section className="!pt-0"><div className="max-w-3xl"><h2 className="section-title mb-4">One pilot offer for monitoring</h2>
        <p>{SITE.pilot.oneLine} {SITE.pilot.feeLine} Read the <Link href="/pilot">pilot terms</Link>.</p>
        <p className="mt-3">Hardware you buy by itself from our <Link href="/store">store</Link>, and custom engineering quoted through our <Link href="/services">services</Link>, are separate and do not use the pilot offer.</p></div></Section>
      <EnquiryBand title="Not sure which solution fits?" text="Describe what you need to monitor and where. We tell you honestly whether a pilot, a custom build or neither is the right step." actions={[{ href: "/book-pilot", label: SITE.pilot.cta }, { href: "/get-quote?need=Which%20monitoring%20solution", label: "Request a quote", kind: "secondary" }]} />
    </>
  );
}
