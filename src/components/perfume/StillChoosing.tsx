"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { formatPrice, packSize } from "@/lib/catalog";
import { countWord } from "@/lib/data/scents";
import type { Product } from "@/lib/types";
import { SmartImage } from "../ui/SmartImage";
import { SplitText } from "../motion/SplitText";
import { Reveal } from "../motion/Reveal";
import { ArrowRight } from "../ui/Icons";

/** For a visitor who cannot choose: every perfume in a small bottle, or three questions. */
export function StillChoosing({ minis }: { minis: Product }) {
  const { openChat } = useStore();
  const n = packSize(minis) ?? 12;
  return (
    <section className="bg-champagne">
      <div className="mx-auto grid max-w-[1520px] items-center md:grid-cols-2">
        <Link href={`/product/${minis.slug}`} className="block" aria-label={`${minis.name}, pack of ${n}`}>
          <SmartImage src={minis.image_url} alt={`The minis pack: ${n} striped 10 ml bottles in their box`} sizes="(min-width: 1520px) 760px, (min-width: 768px) 50vw, 100vw" className="aspect-square md:aspect-[6/5]" />
        </Link>
        <div className="px-[var(--gutter)] py-14 md:py-16 lg:px-16">
          <SplitText as="h2" text="Still choosing? *Try them all.*" className="display t-2" />
          <Reveal delay={0.1}>
            <p className="lead mt-5 max-w-md">{countWord(n)} small bottles of 10 ml each, filled with the perfumes you pick. Live with them for a while, then buy the one you keep reaching for.</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
              <Link href={`/product/${minis.slug}`} className="btn btn-primary">Minis pack of {n}, {formatPrice(minis.price_aed)} <ArrowRight size={15} /></Link>
              <button type="button" onClick={() => openChat("quiz")} className="ulink py-2 text-ink">Or answer three questions</button>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
