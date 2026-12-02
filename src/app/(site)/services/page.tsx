import Link from "next/link";
import { metaFor } from "@/lib/seo/metadata";
import { PageHero, Section } from "@/components/marketing/blocks";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { itemList, webPage } from "@/lib/seo/jsonld";
import { SERVICES } from "@/lib/divisions";
import { EnquiryBand } from "@/components/divisions/blocks";

const DESC = "Custom IoT engineering from Hyderabad: hardware, firmware, dashboards, cloud backends, industrial IoT, PCB and enclosure design. Quoted per project.";
export const generateMetadata = () => metaFor({ title: "IoT Development Services: Hardware, Firmware and Cloud", short: "IoT Development Services", description: DESC, path: "/services" });

export default function Services() {
  return (
    <>
      <JsonLd data={[webPage({ name: "IoT development services", description: DESC, path: "/services", modified: "2026-11-28", type: "CollectionPage" }), itemList("ConnectAtom services", SERVICES.map((s) => ({ name: s.name, path: `/services/${s.slug}` })))]} />
      <PageHero eyebrow="Services" title="Custom IoT engineering, from sensor to dashboard" lede="We design and build connected devices and the software behind them. Every project is scoped and quoted in writing, because no two sensing problems are the same.">
        <div className="mt-6"><Breadcrumbs dark trail={[{ name: "Services", path: "/services" }]} /></div>
      </PageHero>
      <Section>
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s) => (
            <li key={s.slug}><Link href={`/services/${s.slug}`} className="card hover-lift block h-full no-underline" style={{ color: "inherit" }}>
              <h2 className="!text-[1.1rem]">{s.name}</h2><p className="mt-2 text-[0.95rem]">{s.summary}</p><p className="mt-3 text-sm font-semibold" style={{ color: "var(--accent)" }}>See what is included</p></Link></li>
          ))}
        </ul>
      </Section>
      <Section className="!pt-0"><div className="max-w-3xl"><h2 className="section-title mb-4">How we work</h2>
        <p>Services are separate from our ready-to-deploy monitoring products. If you want a cold room or warehouse monitored today, see our <Link href="/solutions">IoT solutions</Link>. If you need something that does not exist yet, this is the place to start. Need a monitoring system built around your site? Ask about <Link href="/service-enquiry?service=custom-monitoring-solutions">custom monitoring solutions</Link>.</p>
        <p className="mt-3">We do not publish fixed prices for engineering. After a short call we send a written quote with scope, deliverables and timeline, and we ask for a deposit on custom work. Where we show examples, we say whether they are demonstrations, prototypes or our own reference work, and we never present them as customer projects.</p></div></Section>
      <EnquiryBand title="Tell us what you need to build" text="A few lines about the device, the site and the timeline are enough to start. We reply the same working day, usually within 2 hours." actions={[{ href: "/service-enquiry", label: "Start an enquiry" }, { href: "/contact", label: "Talk to us", kind: "secondary" }]} />
    </>
  );
}
