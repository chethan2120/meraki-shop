"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import clsx from "clsx";
import { useStore } from "@/lib/store";
import { formatPrice, parseShort, sizeLabel } from "@/lib/catalog";
import { bottleCutout, characterOf, countWord } from "@/lib/data/scents";
import { lookFor } from "@/lib/data/style";
import type { Product } from "@/lib/types";
import { SmartImage } from "../ui/SmartImage";
import { SectionHeading } from "../ui/SectionHeading";
import { Reveal } from "../motion/Reveal";
import { useShow } from "../motion/useShow";

/** The words a visitor can pick from: the perfumes' own moods, those shared by several first. */
function moodWords(perfumes: Product[], max = 14): string[] {
  const seen = new Map<string, number>();
  for (const p of perfumes) for (const w of parseShort(p)?.vibe ?? []) seen.set(w, (seen.get(w) ?? 0) + 1);
  return [...seen].sort((a, b) => b[1] - a[1]).slice(0, max).map(([w]) => w);
}

/**
 * Which person each perfume suits. The visitor picks words that sound like them, and the perfumes that share a word
 * stay bright while the others step back; nothing on the page moves, so the eye goes straight to the match.
 */
export function Characters({ perfumes, onMeet }: { perfumes: Product[]; onMeet: (p: Product) => void }) {
  const words = useMemo(() => moodWords(perfumes), [perfumes]);
  const [mine, setMine] = useState<string[]>([]);
  const show = useShow();
  const score = (p: Product) => (parseShort(p)?.vibe ?? []).filter((v) => mine.includes(v)).length;
  const best = mine.length ? Math.max(...perfumes.map(score)) : 0;
  const matches = best > 0 ? perfumes.filter((p) => score(p) === best) : [];
  const toggle = (w: string) => setMine((m) => (m.includes(w) ? m.filter((x) => x !== w) : [...m.slice(-2), w]));

  return (
    <section className="container-lux py-20 md:py-28" aria-label="Who each perfume suits">
      <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
        <SectionHeading
          className="lg:col-span-6"
          title="Every perfume has *a person*"
          size="t-1"
          intro="A scent says who you are before you do. This is our suggestion, not a rule: wear the one you love."
        />
        <Reveal delay={0.1} className="lg:col-span-6 lg:pl-8">
          <p className="font-display text-[1.3rem] text-ink" id="mood-words">Which words sound like you?</p>
          <div role="group" aria-labelledby="mood-words" className="mt-4 flex flex-wrap gap-2">
            {words.map((w) => (
              <button
                key={w}
                type="button"
                aria-pressed={mine.includes(w)}
                onClick={() => toggle(w)}
                className={clsx("min-h-11 rounded-full border px-4 text-[0.92rem] transition-colors duration-300", mine.includes(w) ? "border-ink bg-ink text-paper" : "border-line-strong text-ink hover:border-ink")}
              >
                {w}
              </button>
            ))}
          </div>
          <p aria-live="polite" className="mt-4 min-h-[1.7em] text-[0.95rem] text-ink-soft">
            {matches.length > 0 ? (
              <>
                {matches.length === 1 ? "One perfume sounds" : `${countWord(matches.length)} perfumes sound`} most like you: <span className="text-ink">{matches.slice(0, 4).map((p) => p.name).join(", ")}{matches.length > 4 ? " and more" : ""}</span>.{" "}
                <button type="button" onClick={() => show(() => document.getElementById(`suits-${matches[0].slug}`), { wide: true })} className="ulink text-ink">{matches.length === 1 ? "See it" : "See them"}</button>{" "}
                <button type="button" onClick={() => setMine([])} className="ulink ml-2 text-muted hover:text-ink">Clear</button>
              </>
            ) : "Pick up to three."}
          </p>
        </Reveal>
      </div>

      <ul className="mt-14 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {perfumes.map((p, i) => (
          <Reveal as="li" key={p.slug} delay={(i % 3) * 0.07} amount={0.15} className="h-full">
            <Card product={p} dim={mine.length > 0 && !matches.includes(p)} onMeet={onMeet} />
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

function Card({ product: p, dim, onMeet }: { product: Product; dim: boolean; onMeet: (p: Product) => void }) {
  const { addToCart } = useStore();
  const look = lookFor(p.slug);
  const who = characterOf(p);
  const cut = bottleCutout(p);
  const soldOut = p.stock_qty <= 0;
  const shown = Math.max(0, p.size_options.findIndex((o) => o.price_aed === p.price_aed));
  const picture = cut ? (
    <Image src={cut} alt={`${p.name} eau de parfum`} fill sizes="(min-width: 640px) 160px, 34vw" className="object-contain object-bottom transition-transform duration-700 ease-[var(--ease-lux)] group-hover/pic:-translate-y-1.5" />
  ) : (
    <SmartImage src={p.image_url} alt={`${p.name} eau de parfum`} sizes="160px" tone={look.tint} className="h-full w-full" />
  );

  return (
    <article
      id={`suits-${p.slug}`}
      className={clsx("grid h-full grid-cols-[minmax(0,36%)_minmax(0,1fr)] gap-x-5 gap-y-5 p-5 transition-opacity duration-500 sm:grid-cols-[minmax(0,34%)_minmax(0,1fr)] sm:grid-rows-[1fr_auto] sm:gap-x-7 sm:p-7", dim && "opacity-35 hover:opacity-100 focus-within:opacity-100")}
      style={{ backgroundColor: look.tint }}
    >
      <div className="relative self-center sm:row-span-2 sm:self-end">
        <span aria-hidden className="absolute inset-x-[-6%] bottom-[-3%] h-[12%] bg-[radial-gradient(50%_50%_at_50%_50%,rgb(42_27_20/0.28),transparent)]" />
        {cut ? (
          <button type="button" onClick={() => onMeet(p)} aria-label={`See inside ${p.name}`} className="group/pic relative block aspect-[2/3] w-full">{picture}</button>
        ) : (
          <Link href={`/product/${p.slug}`} aria-label={p.name} className="group/pic relative block aspect-square w-full">{picture}</Link>
        )}
      </div>
      <div className="min-w-0">
        <p className="name-caps text-[0.92rem]" style={{ color: look.mood }}>{p.name}</p>
        <h3 className="display mt-2 text-[1.62rem] leading-[1.08]">{who.who}</h3>
        <p className="mt-3 text-[0.94rem] leading-[1.55] text-ink-soft">{who.line}</p>
        {who.sign && <p className="mt-3 font-display text-[1.02rem] italic leading-snug text-ink">{who.sign}</p>}
      </div>
      <div className="col-span-2 min-w-0 sm:col-span-1 sm:col-start-2">
        <p className="text-[0.9rem] tabular-nums text-ink-soft"><span className="text-ink">{formatPrice(p.price_aed)}</span>{sizeLabel(p) && ` · ${sizeLabel(p)}`}</p>
        <div className="mt-3 flex items-center justify-between gap-x-5 sm:flex-wrap sm:justify-start sm:gap-y-2">
          <button type="button" disabled={soldOut} onClick={() => addToCart(p, shown)} aria-label={`Add ${p.name} to cart`} className="btn btn-primary btn-sm !px-5">{soldOut ? "Sold out" : "Add to cart"}</button>
          {cut ? (
            <button type="button" onClick={() => onMeet(p)} className="ulink py-2 text-[0.88rem] text-ink-soft hover:text-ink">See inside</button>
          ) : (
            <Link href={`/product/${p.slug}`} className="ulink py-2 text-[0.88rem] text-ink-soft hover:text-ink">Full details</Link>
          )}
        </div>
      </div>
    </article>
  );
}
