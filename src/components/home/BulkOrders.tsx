import Link from "next/link";
import { bulk, waLink } from "@/lib/data/site";
import { SmartImage } from "../ui/SmartImage";
import { Eyebrow } from "../ui/SectionHeading";
import { ImageReveal } from "../motion/Parallax";
import { Reveal } from "../motion/Reveal";
import { SplitText } from "../motion/SplitText";
import { ArrowRight, WhatsAppIcon } from "../ui/Icons";

/**
 * Bulk orders for companies (the client, December 2026). The words and the ways in on one side; on
 * the other, six minis lined up on stone, on a champagne mat. On the home page it leads to the Bulk
 * orders page; on that page (`onPage`) the second button goes to the enquiry form below it instead.
 * Nothing here promises a price, a discount or a minimum: the shop replies to each enquiry.
 */
export function BulkOrders({ index, onPage = false }: { index?: string; onPage?: boolean }) {
  return (
    <section id="bulk" className="relative scroll-mt-28 overflow-x-clip py-14 md:py-20 xl:py-16">
      <div className="container-lux grid gap-14 lg:grid-cols-12 lg:items-center lg:gap-10">
        <div className="max-w-xl lg:col-span-6 lg:max-w-none xl:col-span-5">
          <Reveal className="mb-6"><Eyebrow index={index}>For companies</Eyebrow></Reveal>
          <SplitText text={onPage ? "Perfume, *in quantity*" : "Bulk *orders*"} className="display t-1" />
          <Reveal delay={0.12}>
            <p className="lead mt-7 max-w-lg">
              Perfume and minis in quantity, for your clients, your team and your events. Tell us how many you need, which
              perfumes, and by when, and we will reply with prices and a delivery date.
            </p>
          </Reveal>
          <Reveal delay={0.18}>
            {/* two by two, each with its own mark, so a wrapped line never starts on a separator */}
            <ul className="mt-8 grid max-w-md grid-cols-1 gap-x-6 gap-y-3.5 border-y border-line py-5 sm:grid-cols-2" aria-label="What companies order for">
              {bulk.uses.map((u) => (
                <li key={u} className="flex items-center gap-3 font-display text-[1.2rem] italic leading-tight text-ink-soft">
                  <span aria-hidden className="h-1 w-1 shrink-0 rotate-45 bg-gold" />
                  {u}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.24} className="mt-9 flex flex-wrap gap-3">
            <a href={waLink(bulk.waText)} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
              <WhatsAppIcon size={16} /> Enquire on WhatsApp
            </a>
            {onPage ? (
              <a href="#enquiry" className="btn btn-outline">Send an enquiry <ArrowRight size={14} /></a>
            ) : (
              <Link href="/bulk-orders" className="btn btn-outline">About bulk orders <ArrowRight size={14} /></Link>
            )}
          </Reveal>
        </div>

        {/* the six minis, on a champagne mat */}
        <figure className="lg:col-span-6 xl:col-span-6 xl:col-start-7">
          <div className="relative mx-auto max-w-[34rem] pb-6 pl-6 sm:pb-8 sm:pl-8 lg:max-w-none" style={{ width: "min(100%, calc((100svh - 11rem) * 0.75 + 2rem))" }}>
            <div aria-hidden className="absolute bottom-0 left-0 right-6 top-6 bg-champagne sm:right-8 sm:top-8" />
            <div className="frame-marks relative">
              <ImageReveal from="right" className="relative aspect-[3/4] overflow-hidden bg-porcelain">
                <SmartImage src={bulk.image} alt={bulk.imageAlt} sizes="(min-width: 1520px) 660px, (min-width: 1024px) 46vw, 90vw" className="h-full w-full" />
              </ImageReveal>
            </div>
          </div>
          <figcaption className="mx-auto mt-4 max-w-md pl-6 text-[0.8rem] leading-snug text-muted sm:pl-8">
            Minis come in packs of 4, 6 and 12, filled with the perfumes you choose.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
