"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState, type KeyboardEvent } from "react";
import clsx from "clsx";
import type { Product } from "@/lib/types";
import { ProductCard } from "../shop/ProductCard";
import { SectionHeading } from "../ui/SectionHeading";
import { ArrowRight } from "../ui/Icons";
import { LIFT } from "./timing";
import { useReduceAtMount } from "@/components/motion/useReduce";
import { useShow } from "@/components/motion/useShow";

const TABS = [
  { key: "signature", label: "Signature", link: "Shop all perfume", all: "perfumes", href: "/shop?type=perfume" },
  { key: "men", label: "For him", link: "Shop perfume for him", all: "for him", href: "/shop?collection=men" },
  { key: "women", label: "For her", link: "Shop perfume for her", all: "for her", href: "/shop?collection=women" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

/** How many perfumes a list shows here; the rest are in the shop. */
const SHOWN = 4;

/**
 * "Our perfumes": three lists to switch between (Signature, For him, For her), four perfumes each,
 * and a link to the shop for the rest. `counts` is how many perfumes each list's shop page holds.
 */
export function PerfumeShowcase({ lists, counts, from }: { lists: Record<TabKey, Product[]>; counts: Record<TabKey, number>; from: string }) {
  const [tab, setTab] = useState<TabKey>("signature");
  const active = TABS.find((t) => t.key === tab)!;
  const startShown = useReduceAtMount();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const show = useShow();
  const shown = lists[tab].slice(0, SHOWN);

  // the arrow keys move between the tabs, as a tab list should
  const onKey = (e: KeyboardEvent, i: number) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const n = (i + step + TABS.length) % TABS.length;
    setTab(TABS[n].key);
    tabRefs.current[n]?.focus();
  };

  return (
    <section className="relative bg-porcelain py-14 md:py-20">
      <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-line" />
      <div className="container-lux">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading index="02" eyebrow="Eau de parfum" title="Our *perfumes*" size="t-1" intro={<>Eau de parfum in 100 ml and 50 ml bottles, from {from} for 50 ml.</>} />

          <div className="flex flex-col lg:items-end">
            <div role="tablist" aria-label="Perfume lists" className="flex gap-7 border-b border-line sm:gap-10">
              {TABS.map((t, i) => (
                <button
                  key={t.key}
                  ref={(el) => { tabRefs.current[i] = el; }}
                  id={`perfume-tab-${t.key}`}
                  role="tab"
                  aria-selected={tab === t.key}
                  aria-controls="perfume-panel"
                  tabIndex={tab === t.key ? 0 : -1}
                  onClick={() => { setTab(t.key); show(() => document.querySelector("#perfume-panel > *")); }} // its first perfumes, on a phone
                  onKeyDown={(e) => onKey(e, i)}
                  className={clsx(
                    "relative pb-3.5 font-display text-[1.35rem] leading-none transition-colors duration-500 sm:text-[1.6rem]",
                    tab === t.key ? "text-ink" : "text-faint hover:text-ink-soft",
                  )}
                >
                  {t.label}
                  {tab === t.key && (
                    <motion.span layoutId="perfume-tab" className="absolute inset-x-0 -bottom-px h-px bg-ink" transition={{ type: "spring", stiffness: 380, damping: 36 }} />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            id="perfume-panel"
            role="tabpanel"
            aria-labelledby={`perfume-tab-${tab}`}
            initial={startShown ? false : "hidden"}
            whileInView="show"
            viewport={{ once: true, amount: 0.08 }}
            exit={{ opacity: 0, transition: { duration: 0.25 } }}
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }}
            className="mt-14 grid grid-cols-2 gap-x-4 gap-y-12 md:mt-16 md:grid-cols-4 md:gap-x-5 lg:gap-x-7"
          >
            {shown.map((p) => (
              <motion.div key={p.id} variants={LIFT}>
                {/* below the fold: these load lazily, so the hero keeps the bandwidth */}
                <ProductCard product={p} sizes="(max-width: 767px) 46vw, (min-width: 1520px) 330px, 22vw" />
              </motion.div>
            ))}
            {/* a list shorter than four: a closing tile takes the row's empty place (on a phone, only to even up two columns) */}
            {shown.length > 0 && shown.length < SHOWN && (
              <motion.div className={clsx(shown.length % 2 === 0 && "hidden md:block")} variants={LIFT}>
                <Link href={active.href} className="group relative flex aspect-[4/5] flex-col justify-between overflow-hidden border border-line bg-paper p-5 lg:p-8">
                  <span aria-hidden className="stripes absolute inset-x-0 top-0 h-[6px] [--stripe:5px]" />
                  <span className="eyebrow mt-4">Eau de parfum</span>
                  <span>
                    <span className="display block text-[1.45rem] leading-[1.05] transition-colors duration-500 group-hover:text-burgundy lg:text-[2.1rem]">{active.link}</span>
                    <span className="mt-5 inline-grid h-11 w-11 place-items-center border border-line-strong transition-colors duration-500 group-hover:border-ink group-hover:bg-ink group-hover:text-paper lg:mt-6 lg:h-12 lg:w-12">
                      <ArrowRight size={16} />
                    </span>
                  </span>
                </Link>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* four perfumes here; the whole list is in the shop */}
        {counts[tab] > 0 && (
          <div className="mt-14 flex items-center gap-8 md:mt-16">
            <span aria-hidden className="hidden h-px flex-1 bg-line sm:block" />
            <Link href={active.href} className="btn btn-primary w-full sm:w-auto">
              See all {counts[tab]} {active.all} <ArrowRight size={14} />
            </Link>
            <span aria-hidden className="hidden h-px flex-1 bg-line sm:block" />
          </div>
        )}
      </div>
    </section>
  );
}

