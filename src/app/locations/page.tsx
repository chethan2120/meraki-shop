import type { Metadata } from "next";
import clsx from "clsx";
import { getHomepageMedia } from "@/lib/api";
import { business, posterFor, waLink } from "@/lib/data/site";
import { PageHero } from "@/components/ui/PageHero";
import { FilmFrame } from "@/components/ui/FilmFrame";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/motion/Reveal";
import { ImageReveal } from "@/components/motion/Parallax";
import { ContactForm } from "@/components/forms/ContactForm";
import { MapFrame } from "@/components/brand/MapFrame";
import { ArrowUpRight, ClockIcon, MailIcon, PhoneIcon, PinIcon, WhatsAppIcon } from "@/components/ui/Icons";

// Part 6: claim to confirm with client (there is one store, in Nagpur; no "showrooms across India" or "atelier boutiques").
export const metadata: Metadata = {
  title: { absolute: "Store Locations — Find Meraki Blends Near You" },
  description:
    "Find Meraki Blends perfume showrooms and stores near you across India. Visit our atelier boutiques to experience and purchase our luxury fragrances in person.",
};

export default async function LocationsPage() {
  const media = await getHomepageMedia();
  const film = media.locations_video;

  const details = [
    { icon: <PinIcon size={18} />, label: "Address", body: <address className="not-italic">{business.addressLines.map((l) => <span key={l} className="block">{l}</span>)}</address> },
    { icon: <ClockIcon size={18} />, label: "Opening hours", body: business.hours },
    { icon: <PhoneIcon size={18} />, label: "Phone", body: <a href={business.phoneHref} className="ulink hover:text-gold-deep">{business.phone}</a> },
    { icon: <MailIcon size={18} />, label: "Email", body: <a href={`mailto:${business.email}`} className="ulink break-all hover:text-gold-deep">{business.email}</a> },
  ];

  return (
    <>
      <PageHero
        page="locations"
        eyebrow="Visit us"
        title="Our store in *Nagpur*"
        intro="Come and smell the perfumes before you choose. We are on Hill Road in Ramnagar, above Axis Bank."
        actions={
          <>
            <a href={business.mapUrl} target="_blank" rel="noopener" className="btn btn-primary">Get directions <ArrowUpRight size={14} /></a>
            <a href={waLink("Hello Meraki Blends, I would like to visit the store.")} target="_blank" rel="noopener" className="btn btn-outline"><WhatsAppIcon size={16} /> WhatsApp us</a>
          </>
        }
      />

      {/* 01 · Find us, beside the store film */}
      <section className="container-lux py-14 md:py-20">
        <div className="grid gap-16 lg:grid-cols-12 lg:items-center lg:gap-10">
          <div className="film-cap lg:col-span-5">
            <div className="frame-marks">
              <ImageReveal className="relative aspect-[9/16] w-full overflow-hidden">
                <FilmFrame video={film} poster={posterFor(film)} alt="A short film from the Meraki Blends store" className="h-full w-full" />
              </ImageReveal>
            </div>
          </div>

          <div className="lg:col-span-6 lg:col-start-7">
            <SectionHeading index="01" eyebrow="Find us" title="Address and *hours*" />
            <dl className="mt-12 grid border-t border-line-strong sm:grid-cols-2">
              {details.map((d, i) => (
                <Reveal key={d.label} delay={i * 0.07} className={clsx("border-b border-line py-8", i % 2 ? "sm:border-l sm:pl-8" : "sm:pr-8")}>
                  <dt className="flex items-center gap-3 text-gold-deep">
                    {d.icon}
                    <span className="text-[0.62rem] font-semibold uppercase tracking-[0.26em]">{d.label}</span>
                  </dt>
                  <dd className="mt-4 font-display text-[1.28rem] leading-snug text-ink">{d.body}</dd>
                </Reveal>
              ))}
            </dl>
            <Reveal delay={0.3} className="mt-10 flex flex-wrap gap-3">
              <a href={business.mapUrl} target="_blank" rel="noopener" className="btn btn-primary">Open in Google Maps <ArrowUpRight size={14} /></a>
              <a href={business.phoneHref} className="btn btn-outline">Call the store</a>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 02 · Write to us */}
      <section className="border-y border-line bg-porcelain py-14 md:py-20">
        <div className="container-lux grid gap-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
            <SectionHeading index="02" eyebrow="Contact us" title="Write to *us*" />
          </div>
          <Reveal delay={0.1} className="lg:col-span-7 lg:col-start-6">
            <div className="border border-line bg-paper p-6 sm:p-10 lg:p-14">
              <ContactForm source="/locations" />
            </div>
          </Reveal>
        </div>
      </section>

      {/* The map */}
      <section className="container-lux pt-24 md:pt-32" aria-label="Map of the store's location">
        <MapFrame src={business.mapEmbed} title="Map: Meraki Blends, 76 Hill Road, Ramnagar, Nagpur">
          <div className="pointer-events-auto absolute bottom-6 left-6 hidden max-w-xs border border-line bg-paper p-7 sm:block lg:bottom-9 lg:left-9">
            <span aria-hidden className="stripes mb-6 block h-[6px] w-12 [--stripe:2px]" />
            <p className="name-caps text-[0.95rem]">{business.name}</p>
            <address className="mt-3 text-[0.9rem] not-italic leading-relaxed text-ink-soft">
              {business.addressLines.map((l) => <span key={l} className="block">{l}</span>)}
            </address>
            <a href={business.mapUrl} target="_blank" rel="noopener" className="link-lux mt-6">Get directions <ArrowUpRight size={12} /></a>
          </div>
        </MapFrame>
      </section>
    </>
  );
}
