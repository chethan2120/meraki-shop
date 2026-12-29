"use client";

import Link from "next/link";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef, useSyncExternalStore } from "react";
import clsx from "clsx";
import { FilmFrame } from "../ui/FilmFrame";
import { SectionHeading } from "../ui/SectionHeading";
import { ArrowRight } from "../ui/Icons";
import { LIFT_Y } from "./timing";
import { Rail, Reveal } from "../motion/Reveal";
import { useReduce } from "@/components/motion/useReduce";

export interface Reel { id: string; label: string; meta: string; href: string; poster: string; video: string | null; sound?: boolean }

/**
 * Three short films from the brand's reels, hung as tall frames over a band of soft label stripes.
 * The middle one hangs lower; on wide screens each drifts a few pixels with the scroll, no more.
 * Shown on Why Meraki (they left the home page in December 2026).
 */
export function Reels({ reels, index }: { reels: Reel[]; index?: string }) {
  const ref = useRef<HTMLElement>(null);
  const wide = useWide();
  const reduce = useReduce();
  const drifting = wide && !reduce;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const drift = [
    useTransform(scrollYProgress, [0, 1], [14, -14]),
    useTransform(scrollYProgress, [0, 1], [30, -18]),
    useTransform(scrollYProgress, [0, 1], [22, -14]),
  ];

  return (
    <section ref={ref} className="relative overflow-x-clip py-14 md:py-20">
      {/* the band behind the films */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-[64%] bg-champagne">
        <div className="stripes-soft absolute inset-0" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-line" />
      </div>

      <div className="container-lux relative">
        <SectionHeading
          index={index}
          eyebrow="Up close"
          title="See the bottles *up close*"
          intro="Every bottle has the striped label, the ribbed gold cap and its own colour of bow."
          action={<Link href="/shop?type=perfume" className="link-lux">Shop perfume <ArrowRight size={14} /></Link>}
        />

        <Rail as="div" className="no-scrollbar -mx-[var(--gutter)] mt-14 flex snap-x snap-mandatory gap-4 overflow-x-auto px-[var(--gutter)] pb-2 md:mx-0 md:mt-20 md:grid md:grid-cols-3 md:gap-8 md:overflow-visible md:px-0 md:pb-32 lg:gap-12">
          {reels.map((r, i) => (
            <motion.div
              key={r.id}
              style={drifting ? { y: drift[i % 3] } : undefined}
              className={clsx("w-[72vw] shrink-0 snap-center sm:w-[44vw] md:w-auto", i === 1 && "md:translate-y-24")}
            >
              <Reveal y={LIFT_Y} delay={i * 0.1} className="group">
                <FilmFrame video={r.video} poster={r.poster} alt={r.label} sound={r.sound} className="aspect-[9/16]">
                  {/* the frame itself opens the product; the sound switch stays above it */}
                  <Link href={r.href} tabIndex={-1} aria-hidden className="absolute inset-0 z-[5]" />
                  <span aria-hidden className="pointer-events-none absolute left-4 top-4 z-[6] text-[0.58rem] font-semibold uppercase tracking-[0.28em] text-paper [text-shadow:0_1px_8px_rgb(42_27_20/0.6)]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </FilmFrame>
                <Link href={r.href} className="mt-5 flex items-baseline justify-between gap-4 border-b border-line pb-4">
                  <span className="name-caps text-[1.15rem] transition-colors duration-500 group-hover:text-burgundy md:text-[1.3rem]">{r.label}</span>
                  <span className="flex shrink-0 items-center gap-3 text-[0.82rem] text-muted">
                    {r.meta}
                    <ArrowRight size={13} className="text-gold transition-transform duration-500 group-hover:translate-x-1" />
                  </span>
                </Link>
              </Reveal>
            </motion.div>
          ))}
        </Rail>
      </div>
    </section>
  );
}

/** True on screens of 768 px and wider (false while rendering on the server). */
function useWide() {
  return useSyncExternalStore(
    (on) => {
      const m = window.matchMedia("(min-width: 768px)");
      m.addEventListener("change", on);
      return () => m.removeEventListener("change", on);
    },
    () => window.matchMedia("(min-width: 768px)").matches,
    () => false,
  );
}
