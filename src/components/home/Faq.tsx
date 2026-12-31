"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { shippingCopy, useStore } from "@/lib/store";
import { business, lasting, waLink } from "@/lib/data/site";
import { SectionHeading } from "../ui/SectionHeading";
import { Reveal } from "../motion/Reveal";
import { useShow } from "../motion/useShow";
import { PinIcon, PhoneIcon, ClockIcon, ArrowUpRight, ArrowRight } from "../ui/Icons";

export function Faq({ index = "08" }: { index?: string }) {
  const { shipping } = useStore();
  const c = shippingCopy(shipping);
  const [open, setOpen] = useState<number | null>(0);
  const show = useShow();
  // the answer above closes as this one opens, which can carry the question off the screen: bring it back once both have settled
  const turn = (i: number) => {
    setOpen(open === i ? null : i);
    if (open !== i) show(() => document.getElementById(`faq-q-${i}`)?.closest("li"), { wide: true, wait: 640 });
  };

  const qa = [
    { q: "How long does a Meraki perfume last?", a: `Our perfumes are eau de parfum, made with fine perfume oils, and last up to ${lasting.hours} hours on skin. Spray on the wrists and neck, and don't rub them together.` },
    { q: "How do I choose a scent without smelling it?", a: "Every product page lists the top, heart and base notes. You can also start with a pack of four 10 ml minis, choosing the perfumes that go in it, or answer three questions in the chat and get three suggestions." },
    { q: "Which sizes do your perfumes come in?", a: "Every perfume comes in 100 ml and 50 ml: pick the size on its page. Minis are 10 ml bottles in packs of 4, 6 or 12, and you choose the perfumes that go in each pack." },
    { q: "How long does delivery take?", a: `We pack orders in 1–3 business days. Delivery anywhere in India then takes 5–7 business days. ${c.flat}` },
    { q: "Can I pay cash on delivery?", a: c.cod ? `${c.codYes} You can also pay by UPI, card or net banking through Razorpay.` : "You can pay by UPI, card or net banking through Razorpay." },
    { q: "Can I return a product?", a: `Yes, within 7 days of delivery if it is unopened. If something arrives damaged or wrong, email ${business.email} with photos within 48 hours of delivery and we will send a replacement or refund you in full.` },
    { q: "Do you take bulk orders for companies?", a: "Yes: perfume and minis in quantity, for gifts to clients and teams, events and festive gifting. Tell us how many you need, which perfumes and by when, on WhatsApp or on our Bulk orders page, and we will reply with prices and a delivery date." },
  ];

  return (
    <section className="container-lux py-14 md:py-20">
      <div className="grid gap-16 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7">
          <SectionHeading index={index} eyebrow="Help" title="*Questions*" size="t-1" />
          <ul className="mt-14 border-t border-ink/80">
            {qa.map((item, i) => {
              const isOpen = open === i;
              return (
                <Reveal as="li" key={i} delay={i * 0.04} y={18} className="border-b border-line">
                  <h3>
                    <button
                      onClick={() => turn(i)}
                      aria-expanded={isOpen}
                      aria-controls={`faq-${i}`}
                      id={`faq-q-${i}`}
                      className="group grid w-full grid-cols-[2.75rem_1fr_auto] items-baseline gap-2 py-7 text-left"
                    >
                      <span className="numeral text-[0.95rem]">{String(i + 1).padStart(2, "0")}</span>
                      <span className={clsx("font-display text-[1.35rem] leading-snug transition-colors duration-500 md:text-[1.65rem]", isOpen ? "text-ink" : "text-ink-soft group-hover:text-ink")}>
                        {item.q}
                      </span>
                      <span aria-hidden className="relative ml-4 grid h-9 w-9 shrink-0 place-items-center self-center border border-line-strong transition-colors duration-500 group-hover:border-ink">
                        <span className="absolute h-px w-3.5 bg-ink" />
                        <span className={clsx("absolute h-3.5 w-px bg-ink transition-transform duration-500 ease-[var(--ease-lux)]", isOpen && "scale-y-0")} />
                      </span>
                    </button>
                  </h3>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`faq-${i}`}
                        role="region"
                        aria-labelledby={`faq-q-${i}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="max-w-2xl pb-8 pl-[2.75rem] pr-14 text-[0.98rem] leading-[1.85] text-ink-soft">{item.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Reveal>
              );
            })}
          </ul>
          <Reveal>
            <p className="mt-9 text-ink-soft">
              Anything else? Write to <a href={`mailto:${business.email}`} className="ulink text-ink">{business.email}</a> or{" "}
              <a href={waLink()} target="_blank" rel="noopener" className="ulink text-ink">message us on WhatsApp</a>.
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.15} className="lg:sticky lg:top-36 lg:col-span-4 lg:col-start-9 lg:self-start">
          <div className="panel relative">
            <div aria-hidden className="stripes stripe-band" />
            <div className="p-8 md:p-10">
              <p className="eyebrow">Visit the store</p>
              <p className="display mt-4 text-[2.6rem]">Nagpur</p>
              <StoreStatus />
              <ul className="mt-7 space-y-5 text-[0.95rem] text-ink-soft">
                <li className="flex gap-4">
                  <PinIcon size={19} className="mt-0.5 shrink-0 text-gold" />
                  <a href={business.mapUrl} target="_blank" rel="noopener" className="hover:text-ink">
                    {business.addressLines.map((l) => <span key={l} className="block">{l}</span>)}
                  </a>
                </li>
                <li className="flex gap-4"><PhoneIcon size={19} className="shrink-0 text-gold" /><a href={business.phoneHref} className="hover:text-ink">{business.phone}</a></li>
                <li className="flex gap-4"><ClockIcon size={19} className="shrink-0 text-gold" />{business.hours}</li>
              </ul>
              <div className="mt-9 flex flex-wrap gap-3">
                <a href={business.mapUrl} target="_blank" rel="noopener" className="btn btn-primary btn-sm">Get directions <ArrowUpRight size={13} /></a>
                <Link href="/locations" className="btn btn-outline btn-sm">Store details <ArrowRight size={13} /></Link>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/**
 * Whether the store is open right now, from its hours in the brief (Monday to Saturday,
 * 10 am to 8 pm), on India time whatever the visitor's clock says. Worked out after the page has
 * loaded, in a line whose height is kept from the start, so nothing moves when it appears.
 */
function StoreStatus() {
  const [text, setText] = useState<{ open: boolean; label: string } | null>(null);
  useEffect(() => {
    const read = () => {
      const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date());
      const get = (t: string) => parts.find((x) => x.type === t)?.value ?? "";
      const day = get("weekday"); // Mon … Sun
      const h = Number(get("hour")) + Number(get("minute")) / 60;
      const sunday = day === "Sun";
      if (!sunday && h >= 10 && h < 20) return { open: true, label: "Open now, until 8 pm" };
      if (!sunday && h < 10) return { open: false, label: "Opens today at 10 am" };
      if (sunday || day === "Sat") return { open: false, label: "Opens Monday at 10 am" };
      return { open: false, label: "Opens tomorrow at 10 am" };
    };
    setText(read());
    const t = setInterval(() => setText(read()), 60_000);
    return () => clearInterval(t);
  }, []);
  return (
    <p className="mt-3 flex min-h-[1.1rem] items-center gap-2.5 text-[0.62rem] font-semibold uppercase tracking-[0.24em] text-muted" aria-live="off">
      {text && (
        <>
          <span aria-hidden className={clsx("h-1.5 w-1.5 rounded-full", text.open ? "bg-success" : "bg-faint")} />
          {text.label}
        </>
      )}
    </p>
  );
}
