"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { familySlug, formatPrice, sizeLabel } from "@/lib/catalog";
import { lookFor } from "@/lib/data/style";
import type { Product } from "@/lib/types";
import { SmartImage } from "../ui/SmartImage";
import { Eyebrow } from "../ui/SectionHeading";
import { ArrowRight } from "../ui/Icons";
import { useReduce } from "../motion/useReduce";
import { useShow } from "../motion/useShow";

const ease = [0.22, 1, 0.36, 1] as const;

/** The scent families of the catalogue, in the order a nose usually travels: light to deep. */
const MOODS: { category: string; label: string; line: string }[] = [
  { category: "Fresh & Citrus", label: "Fresh", line: "Citrus, sea air and clean woods" },
  { category: "Floral", label: "Floral", line: "Petals, fruit and soft musk" },
  { category: "Gourmand", label: "Sweet", line: "Vanilla, caramel and warm spice" },
  { category: "Oud & Amber", label: "Oud & amber", line: "Resins, rose and glowing amber" },
  { category: "Spicy & Resinous", label: "Spicy", line: "Saffron, pepper and cedar" },
];

/** "Vibe: Bold • Sensual • Elegant Best For: …" → ["Bold", "Sensual", "Elegant"] */
function vibe(p: Product): string[] {
  const m = p.short_description.match(/Vibe:\s*(.+?)(?:\s+Best For:|$)/i);
  return m ? m[1].split("•").map((w) => w.trim()).filter(Boolean).slice(0, 3) : [];
}

const title = (name: string) => name.charAt(0) + name.slice(1).toLowerCase();

/**
 * "Find your scent": pick a mood, and the section takes on the colour of a perfume in it. Its
 * bottle, its notes and its vibe come forward, with the other bottles of that mood to tap
 * through. It moves through the moods by itself until a visitor chooses one, and only while it
 * is on screen (never with reduced motion), so it never gets in the way of shopping.
 */
export function ScentFinder({ perfumes }: { perfumes: Product[] }) {
  const reduce = useReduce();
  const moods = useMemo(
    () => MOODS.map((m) => ({ ...m, items: perfumes.filter((p) => p.category === m.category) })).filter((m) => m.items.length),
    [perfumes],
  );
  const [mood, setMood] = useState(0);
  const [pick, setPick] = useState(0);
  const [touched, setTouched] = useState(false);
  const [inView, setInView] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const bottle = useRef<HTMLDivElement>(null);
  const show = useShow();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Wander through the moods until the visitor takes over.
  useEffect(() => {
    if (touched || reduce || !inView || moods.length < 2) return;
    const t = setTimeout(() => { setMood((m) => (m + 1) % moods.length); setPick(0); }, 5200);
    return () => clearTimeout(t);
  }, [mood, touched, reduce, inView, moods.length]);

  if (!moods.length) return null;
  const m = moods[Math.min(mood, moods.length - 1)];
  const p = m.items[Math.min(pick, m.items.length - 1)];
  const look = lookFor(p.slug);
  const words = vibe(p);
  const notes = [
    ["Top", p.notes_top],
    ["Heart", p.notes_heart],
    ["Base", p.notes_base],
  ].filter(([, n]) => (n as string[]).length) as [string, string[]][];
  const familyHref = `/shop?type=perfume&family=${familySlug(p) ?? ""}`;

  // on a phone the bottle stands under the moods, with the others of its mood below it: bring them into view
  const toBottle = () => show(() => bottle.current, { need: (bottle.current?.offsetHeight ?? 0) + 170 });
  const chooseMood = (i: number) => { setTouched(true); setMood(i); setPick(0); toBottle(); };
  const choosePick = (i: number) => { setTouched(true); setPick(i); toBottle(); };

  /* the other bottles of this mood: right under the bottle on phones and tablets, so the change is seen; under the details on wide screens */
  const others = (
    <>
      <p className="text-[0.6rem] font-semibold uppercase tracking-[0.26em] text-muted">
        {m.label} · {m.items.length} {m.items.length === 1 ? "perfume" : "perfumes"}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {m.items.map((x, i) => (
          <button
            key={x.slug}
            onClick={() => choosePick(i)}
            aria-label={`Show ${title(x.name)}`}
            aria-pressed={i === pick}
            className={clsx(
              "relative h-16 w-16 overflow-hidden ring-offset-2 transition-[box-shadow,transform] duration-500 hover:-translate-y-0.5",
              i === pick ? "ring-2" : "ring-1 ring-ink/10",
            )}
            style={{ ["--tw-ring-color" as string]: i === pick ? lookFor(x.slug).bow : undefined, ["--tw-ring-offset-color" as string]: look.tint }}
          >
            <SmartImage src={x.image_url} alt="" sizes="64px" tone={lookFor(x.slug).tint} className="h-full w-full" />
          </button>
        ))}
        <Link href={familyHref} className="link-lux ml-1 !pb-1 text-[0.62rem]">
          All {m.label.toLowerCase()} <ArrowRight size={13} />
        </Link>
      </div>
    </>
  );

  return (
    <section
      ref={ref}
      aria-label="Find your scent"
      className="relative isolate overflow-hidden bg-porcelain py-14 md:py-20"
    >
      {/* the mood's own colour takes over from the last one: a cross-fade of flat layers, which the browser does without redrawing the section */}
      <AnimatePresence initial={false}>
        <motion.div
          key={look.tint}
          aria-hidden
          className="absolute inset-0 -z-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 1.1, ease }}
          style={{ backgroundColor: look.tint }}
        />
      </AnimatePresence>

      {/* the perfume's name, huge and faint, drifting behind everything */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none overflow-hidden whitespace-nowrap opacity-[0.08]">
        <AnimatePresence mode="wait">
          <motion.span
            key={p.slug}
            initial={reduce ? false : { opacity: 0, x: 80 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -80 }}
            transition={{ duration: 0.9, ease }}
            className="block text-center font-display text-[clamp(7rem,22vw,22rem)] italic leading-none"
            style={{ color: look.mood }}
          >
            {title(p.name)}
          </motion.span>
        </AnimatePresence>
      </div>

      <div className="container-lux relative">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
          {/* moods */}
          <div className="min-w-0 lg:col-span-4">
            <Eyebrow>Find your scent</Eyebrow>
            <h2 className="display t-1 mt-6">
              Choose a <em>mood</em>
            </h2>
            <p className="mt-4 max-w-sm text-ink-soft">Twelve eau de parfums in five moods. Tap one, and meet the bottles that wear it.</p>

            <div role="tablist" aria-label="Scent moods" className="no-scrollbar -mx-[var(--gutter)] mt-8 flex gap-2 overflow-x-auto px-[var(--gutter)] pb-1 lg:mx-0 lg:block lg:space-y-1 lg:overflow-visible lg:px-0">
              {moods.map((x, i) => {
                const on = i === mood;
                return (
                  <button
                    key={x.category}
                    role="tab"
                    aria-selected={on}
                    onClick={() => chooseMood(i)}
                    className={clsx(
                      "group relative flex shrink-0 items-center gap-4 border px-4 py-2.5 text-left transition-colors duration-500 lg:w-full lg:border-0 lg:border-b lg:px-0 lg:py-3.5",
                      on ? "border-ink bg-ink text-paper lg:bg-transparent lg:text-ink" : "border-ink/15 bg-paper/60 text-ink-soft hover:text-ink lg:border-ink/10 lg:bg-transparent",
                    )}
                  >
                    <span
                      aria-hidden
                      className={clsx("hidden h-2.5 w-2.5 shrink-0 rotate-45 transition-transform duration-500 lg:block", on ? "scale-100" : "scale-50 opacity-40")}
                      style={{ backgroundColor: on ? look.bow : "currentColor" }}
                    />
                    <span className={clsx("font-display leading-none transition-transform duration-500 lg:text-[clamp(1.45rem,1.9vw,1.9rem)]", on && "lg:translate-x-1 lg:italic")}>{x.label}</span>
                    <span className="hidden flex-1 text-[0.8rem] text-muted lg:block">{x.line}</span>
                    <span className={clsx("text-[0.62rem] font-semibold tracking-[0.2em]", on ? "text-paper/70 lg:text-gold-deep" : "text-muted")}>{String(x.items.length).padStart(2, "0")}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* the bottle */}
          <div ref={bottle} className="relative mx-auto w-full min-w-0 max-w-[460px] lg:col-span-4 lg:max-w-none">
            <AnimatePresence initial={false}>
              <motion.div
                key={p.slug}
                aria-hidden
                className="absolute inset-[-10%]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduce ? 0 : 1, ease }}
                style={{ background: `radial-gradient(closest-side, color-mix(in srgb, ${look.bow} 30%, transparent) 45%, color-mix(in srgb, ${look.bow} 13%, transparent) 74%, transparent)` }}
              />
            </AnimatePresence>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={p.slug}
                initial={reduce ? false : { opacity: 0, y: 30, rotate: -2, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -24, rotate: 2, scale: 0.97 }}
                transition={{ duration: 0.75, ease }}
                className="relative"
              >
                <Link href={`/product/${p.slug}`} className="group block bg-paper p-3 shadow-[0_30px_80px_-30px_rgb(42_27_20/0.45)] sm:p-4">
                  <SmartImage
                    src={p.image_url}
                    alt={`${title(p.name)} eau de parfum`}
                    sizes="(min-width: 1024px) 30vw, (min-width: 640px) 460px, 90vw"
                    tone={look.tint}
                    className="aspect-square transition-transform duration-[1400ms] ease-[var(--ease-lux)] group-hover:scale-[1.02]"
                  />
                </Link>
              </motion.div>
            </AnimatePresence>
            {/* the vibe, pinned to the frame like labels */}
            <div className="pointer-events-none absolute -bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5">
              <AnimatePresence mode="popLayout" initial={false}>
                {words.map((w, i) => (
                  <motion.span
                    key={p.slug + w}
                    initial={reduce ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5, delay: reduce ? 0 : 0.25 + i * 0.08, ease }}
                    className="whitespace-nowrap px-3 py-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.22em] text-paper"
                    style={{ backgroundColor: look.mood }}
                  >
                    {w}
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[460px] lg:hidden">{others}</div>

          {/* the details */}
          <div className="min-w-0 lg:col-span-4 lg:pl-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={p.slug}
                initial={reduce ? false : { opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.55, ease }}
              >
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.28em]" style={{ color: look.mood }}>
                  {p.collection === "men" ? "For him" : p.collection === "women" ? "For her" : "For everyone"} · {p.family}
                </p>
                <h3 className="name-caps mt-3 text-[clamp(2rem,3.2vw,3rem)] leading-none">{p.name}</h3>

                <dl className="mt-7 space-y-3 border-y border-ink/10 py-5">
                  {notes.map(([k, list]) => (
                    <div key={k} className="grid grid-cols-[4.5rem_1fr] items-baseline gap-3">
                      <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.24em] text-muted">{k}</dt>
                      <dd className="font-display text-[1.2rem] italic leading-snug text-ink">{list.join(", ")}</dd>
                    </div>
                  ))}
                  {!notes.length && <p className="text-ink-soft">{m.line}.</p>}
                </dl>

                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
                  <Link href={`/product/${p.slug}`} className="btn btn-primary">
                    Discover {title(p.name)} <ArrowRight size={15} />
                  </Link>
                  <p className="text-ink-soft">
                    {/* the 100 ml price: the size shown first everywhere (price_aed) */}
                    <span className="font-display text-[1.35rem] text-ink">{formatPrice(p.price_aed)}</span>
                    {sizeLabel(p) && <> · {sizeLabel(p)}</>}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="mt-9 hidden lg:block">{others}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
