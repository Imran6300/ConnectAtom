import Link from "next/link";
import { metaFor } from "@/lib/seo/metadata";
import { PageHero, Section, FaqBlock } from "@/components/marketing/blocks";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { SITE } from "@/lib/site";
import { H2, Bullets, EnquiryBand } from "@/components/divisions/blocks";

const DESC = "The ConnectAtom monitoring pilot: paid, refundable, 30 days, installed at your site in Hyderabad. What we install, what you pay, what to expect.";
export const generateMetadata = () => metaFor({ title: "Paid, Refundable 30-Day Monitoring Pilot", short: "30-Day Monitoring Pilot", description: DESC, path: "/pilot" });

export default function Pilot() {
  return (
    <>
      <PageHero eyebrow="Pilot" title="A paid, refundable 30-day pilot" lede={`${SITE.pilot.oneLine} ${SITE.pilot.feeLine}`}>
        <div className="mt-6"><Breadcrumbs dark trail={[{ name: "Pilot", path: "/pilot" }]} /></div>
        <div className="mt-6"><Link href="/book-pilot" className="btn btn-primary no-underline">{SITE.pilot.cta}</Link></div>
      </PageHero>
      <Section><div className="grid gap-10 lg:grid-cols-2">
        <div><H2>What we do</H2><Bullets items={["Agree the room or site and what you want watched", "Install a monitoring kit and run a test alert before leaving", "Show you the dashboard and set limits and contacts with you", "Check in during the 30 days and review the alert log with you"]} /></div>
        <div><H2>What you do</H2><Bullets items={["Give access to the room and a power socket for the gateway", "Confirm Wi-Fi coverage at the gateway, or ask about a 4G variant", "Name who should receive alerts", "Tell us honestly whether it worked for you"]} /></div>
      </div></Section>
      <Section className="!pt-0"><div className="max-w-3xl space-y-4"><H2>What the pilot is, and is not</H2>
        <p>The pilot is for monitoring solutions only. It is paid, and refundable on terms written in your quote before anything is installed. It does not apply to hardware bought from our <Link href="/store">store</Link>, or to custom engineering from our <Link href="/services">services</Link>, which are priced separately.</p>
        <p>Monitoring is an aid. It depends on power, networks and messaging services we do not control, so we cannot guarantee that every alert is delivered or every failure detected. On-site installation is currently available in Hyderabad only.</p></div></Section>
      <Section className="!pt-0"><div className="max-w-3xl"><FaqBlock title="Pilot questions" faqs={[
        { q: "How much is the pilot fee?", a: SITE.pilot.feeLine },
        { q: "What happens after 30 days?", a: "You choose: continue on a monthly plan with the device price in your quote, or stop and have the kit collected. Refund conditions are in the written quote." },
        { q: "Which solutions can be piloted?", a: "Only those marked pilot-ready on the solutions pages. In-development solutions cannot be piloted yet." },
        { q: "Is WhatsApp included?", a: "Email alerts work today. WhatsApp is described as live only after delivery is tested end to end. Ask us for the current status." },
      ]} /></div></Section>
      <EnquiryBand title="Ready to try it?" text="Tell us what you want to monitor. We reply the same working day, usually within 2 hours." actions={[{ href: "/book-pilot", label: SITE.pilot.cta }, { href: "/solutions", label: "See solutions", kind: "secondary" }]} />
    </>
  );
}
