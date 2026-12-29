"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useState } from "react";
import clsx from "clsx";
import { SmartImage } from "../ui/SmartImage";
import { SectionHeading } from "../ui/SectionHeading";
import { Rail, Reveal } from "../motion/Reveal";
import { ArrowRight, ArrowUpRight } from "../ui/Icons";
import { useReduceAtMount } from "@/components/motion/useReduce";

export interface TileView { id: string; label: string; href: string; image: string; count: string }

/**
 * The admin's category tiles, set as the index of a catalogue: names down the left, and on wide
 * screens one tall picture that changes to the category under the pointer. The picture is exactly
 * as tall as the title and the list together, so the whole section sits in one screen, and it is
 * kept narrow enough to be portrait-shaped like the photos, so no bottle loses its cap or base.
 * Phones get a carousel.
 */
export function CategoryTiles({ tiles }: { tiles: TileView[] }) {
  const [active, setActive] = useState(0);
  const startShown = useReduceAtMount();
  if (!tiles.length) return null;
  const t = tiles[Math.min(active, tiles.length - 1)];

  return (
    <section className="container-lux py-12 md:py-16 lg:py-14">
      <div className="grid gap-14 lg:grid-cols-12 lg:gap-10">
        {/* the index */}
        <div className="lg:col-span-6 xl:col-span-7">
          <SectionHeading index="01" eyebrow="Meraki Blends" title="Shop by *category*" size="t-1" />

          <ul className="mt-10 hidden border-t border-line lg:block">
            {tiles.map((tile, i) => (
              <Reveal as="li" key={tile.id} delay={i * 0.05} y={18} className="border-b border-line">
                <Link
                  href={tile.href}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  className="group grid grid-cols-[2.5rem_1fr_auto_1.5rem] items-center gap-4 py-[0.95rem]"
                >
                  <span className={clsx("numeral text-[0.95rem] transition-colors duration-500", i === active ? "text-gold" : "text-faint")}>{String(i + 1).padStart(2, "0")}</span>
                  <span
                    className={clsx(
                      "font-display text-[clamp(1.55rem,2.1vw,2.2rem)] leading-none transition-[color,transform] duration-700 ease-[var(--ease-lux)]",
                      i === active ? "translate-x-2 text-ink" : "text-ink-soft/70 group-hover:text-ink",
                    )}
                  >
                    {tile.label}
                  </span>
                  <span className="text-[0.62rem] font-semibold uppercase tracking-[0.24em] text-muted">{tile.count}</span>
                  <ArrowRight size={15} className={clsx("justify-self-end transition-all duration-500", i === active ? "translate-x-0 text-gold opacity-100" : "-translate-x-2 opacity-0")} />
                </Link>
              </Reveal>
            ))}
          </ul>
        </div>

        {/* the picture (wide screens): it stretches to the height of the index beside it */}
        <div className="relative hidden lg:col-span-5 lg:col-start-8 lg:block xl:col-span-4 xl:col-start-9">
          <Reveal y={40} className="frame-marks h-full">
            <Link href={t.href} className="group relative block h-full min-h-[460px] overflow-hidden bg-champagne">
              {tiles.map((tile, i) => (
                <div
                  key={tile.id}
                  aria-hidden={i !== active}
                  className={clsx(
                    "absolute inset-0 transition-[opacity,transform] duration-[1100ms] ease-[var(--ease-lux)]",
                    i === active ? "z-[1] scale-100 opacity-100" : "z-0 scale-[1.06] opacity-0",
                  )}
                >
                  <SmartImage src={tile.image} alt={tile.label} sizes="(min-width: 1520px) 560px, 40vw" className="h-full w-full" />
                </div>
              ))}
              <div className="absolute inset-x-0 bottom-0 z-[2] flex items-end justify-between gap-6 p-6 md:p-8">
                <motion.div
                  key={t.id}
                  initial={startShown ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  className="bg-paper px-5 py-4"
                >
                  <p className="name-caps text-[1.05rem]">{t.label}</p>
                  <p className="mt-1 text-[0.6rem] font-semibold uppercase tracking-[0.24em] text-gold-deep">{t.count}</p>
                </motion.div>
                <span className="grid h-14 w-14 place-items-center bg-ink text-paper transition-transform duration-700 ease-[var(--ease-lux)] group-hover:-translate-y-1">
                  <ArrowUpRight size={18} />
                </span>
              </div>
            </Link>
          </Reveal>
        </div>

        {/* phones and tablets: a carousel of cards */}
        <Rail as="div" className="no-scrollbar -mx-[var(--gutter)] flex snap-x snap-mandatory gap-4 overflow-x-auto px-[var(--gutter)] pb-2 lg:hidden">
          {tiles.map((tile, i) => (
            <Reveal key={tile.id} y={40} delay={i * 0.06} className="w-[64vw] shrink-0 snap-start sm:w-[38vw]">
              <Link href={tile.href} className="group block">
                <SmartImage src={tile.image} alt={tile.label} sizes="(max-width: 640px) 80vw, 48vw" className="aspect-[4/5]" />
                <div className="mt-4 flex items-baseline justify-between gap-3 border-b border-line pb-3">
                  <span className="font-display text-[1.5rem] leading-none">{tile.label}</span>
                  <span className="text-[0.58rem] font-semibold uppercase tracking-[0.22em] text-muted">{tile.count}</span>
                </div>
              </Link>
            </Reveal>
          ))}
        </Rail>
      </div>
    </section>
  );
}
