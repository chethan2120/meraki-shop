"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import clsx from "clsx";
import { useStore } from "@/lib/store";
import { formatPrice, hasSizes, optionLabel, parseShort } from "@/lib/catalog";
import { characterOf, countWord, scentNotes } from "@/lib/data/scents";
import { lasting } from "@/lib/data/site";
import { lookFor } from "@/lib/data/style";
import type { Product } from "@/lib/types";
import { BagIcon, CheckIcon, ClockIcon, SparkIcon, UserIcon } from "../ui/Icons";
import { WishHeart } from "../shop/WishHeart";
import s from "./stage.module.css";

/* The pieces of an opened perfume on the stage (ScentStage). */

export type Vars = CSSProperties & Record<`--${string}`, string | number>;

export const forWhom = (p: Product) => (p.collection === "men" ? "For him" : p.collection === "women" ? "For her" : "For everyone");

const isDark = (hex: string) => [1, 3, 5].every((i) => parseInt(hex.slice(i, i + 2), 16) < 48);

/** The perfume's own colour behind its bottle. `onto` ends it on the plain tint, to run on into the details below. */
export function groundOf(p: Product, onto = false): string {
  const look = lookFor(p.slug);
  const glow = isDark(look.bow) ? look.mood : look.bow; // a near-black bow (OSM) would only grey the ground
  const halo = `radial-gradient(var(--halo), color-mix(in srgb, ${glow} 26%, transparent), transparent 74%)`;
  const floor = `color-mix(in srgb, ${look.tint} 86%, ${glow})`;
  return onto
    ? `${halo}, radial-gradient(var(--ground), color-mix(in srgb, ${glow} 14%, transparent), transparent 76%), linear-gradient(180deg, color-mix(in srgb, ${look.tint} 70%, #fffdf9), ${look.tint} 62%)`
    : `${halo}, linear-gradient(180deg, color-mix(in srgb, ${look.tint} 70%, #fffdf9), ${look.tint} 62%, ${floor})`;
}

/** The bottles bob only while the stage is on screen. */
export function useLive(stage: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-live", e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [stage]);
}

/** "Twelve scents. Which one is you?" */
export function StageIntro({ n, as: Tag = "h1" }: { n: number; as?: "h1" | "p" }) {
  return (
    <div className={s.intro}>
      <p className="eyebrow">The Meraki perfumes</p>
      <Tag className="display mx-auto mt-4 text-[clamp(2.2rem,10.4vw,3.7rem)] leading-[0.98] tracking-[-0.02em] lg:text-[clamp(2.6rem,5.2vw,5.4rem)] short:!text-[3.3rem]">
        {countWord(n)} scents. <em className="block lg:inline">Which one is you?</em>
      </Tag>
      <p className="mx-auto mt-4 max-w-md text-ink-soft lg:mt-5">Tap a bottle to see what is inside, and who it suits.</p>
    </div>
  );
}

export function StageTitle({ product: p, as: Tag = "h2", ref }: { product: Product; as?: "h1" | "h2"; ref?: RefObject<HTMLHeadingElement | null> }) {
  return (
    <div className={s.title}>
      <p className="eyebrow">{[forWhom(p), p.family].filter(Boolean).join(" · ")}</p>
      <Tag ref={ref} tabIndex={-1} className={clsx(s.heading, "name-caps mt-3 leading-[1]", p.name.length > 9 ? "text-[clamp(2.2rem,3.7vw,3.7rem)]" : "text-[clamp(2.9rem,5vw,5rem)]")}>{p.name}</Tag>
      <p className="mt-3 font-display text-[1.25rem] italic leading-snug text-ink-soft">{characterOf(p).who}</p>
    </div>
  );
}

/** The pill on the cap: it turns the callouts between what is inside and who it suits. */
export function Pin({ person, onTurn }: { person: boolean; onTurn: () => void }) {
  return (
    <div className={s.pin}>
      <span aria-hidden className={s.pinDot} />
      <span aria-hidden className={s.pinLine} />
      <button type="button" onClick={onTurn} className={s.pill}>
        {person ? "What is inside?" : "Who is it for?"}
      </button>
    </div>
  );
}

/* ---------- the callouts ---------- */

const line = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
const DropIcon = () => <svg {...line}><path d="M12 3.2c3.4 4.2 5.4 7.2 5.4 10.2a5.4 5.4 0 0 1-10.8 0c0-3 2-6 5.4-10.2Z" /><path d="M9.6 14.2a2.5 2.5 0 0 0 2 2.2" /></svg>;
const FlowerIcon = () => <svg {...line}><circle cx="12" cy="12" r="2" />{[0, 72, 144, 216, 288].map((a) => <path key={a} d="M12 10c-2.6-1.6-2.6-5.4 0-6.8 2.6 1.4 2.6 5.2 0 6.8Z" transform={`rotate(${a} 12 12)`} />)}</svg>;
const WoodIcon = () => <svg {...line}><circle cx="12" cy="12" r="8.4" /><path d="M12 6.8a5.2 5.2 0 1 1-4.7 3" /><path d="M12.6 10a2.2 2.2 0 1 1-2.6 2.4" /></svg>;
const NOTE_ICONS = [<DropIcon key="t" />, <FlowerIcon key="h" />, <WoodIcon key="b" />];

/** Where the four callouts point on the open bottle: --h units above its foot, --dx units from its middle line. */
const SPOTS = [
  { side: "left", h: 21.4, dx: 7.2 },
  { side: "right", h: 16.4, dx: 8.4 },
  { side: "left", h: 5.6, dx: 8.7 },
  { side: "right", h: 3.4, dx: 8.6 },
] as const;

interface Fact { icon: ReactNode; place: string; name: string; text: string }

/** "Evening, cooler seasons, special occasions" */
const spoken = (words: string[]) => words.map((w, i) => (i ? w.toLowerCase() : w)).join(", ");

function factsOf(p: Product, person: boolean): Fact[] {
  if (person) {
    const who = characterOf(p);
    const info = parseShort(p);
    return [
      { icon: <UserIcon size={18} />, place: "The person", name: who.who, text: who.line },
      ...(info?.vibe.length ? [{ icon: <SparkIcon size={18} />, place: "The mood", name: spoken(info.vibe), text: "How it makes you feel, and how others see you." }] : []),
      ...(info?.bestFor.length ? [{ icon: <ClockIcon size={18} />, place: "Best worn", name: spoken(info.bestFor), text: "When it is at its best." }] : []),
      ...(who.sign ? [{ icon: <CheckIcon size={18} />, place: "A sign it is you", name: who.sign, text: "" }] : []),
    ];
  }
  return [
    ...scentNotes(p).map((x, i) => ({ icon: NOTE_ICONS[i] ?? NOTE_ICONS[0], ...x })),
    { icon: <ClockIcon size={18} />, place: "Strength", name: p.concentration ?? "Eau de Parfum", text: `Lasts up to ${lasting.hours} hours on skin.` },
  ].slice(0, 4);
}

/** Fine lines from the glass to what is inside, or to who it suits. On phones and tablets, a list under the bottle. */
export function Facts({ product: p, person }: { product: Product; person: boolean }) {
  const facts = useMemo(() => factsOf(p, person), [p, person]);
  return (
    <div key={`${p.slug}-${person}`} data-facts className={s.facts}>
      {facts.map((f, i) => (
        <div key={f.place + f.name} className={s.fact} data-side={SPOTS[i].side} style={{ "--h": SPOTS[i].h, "--dx": SPOTS[i].dx, "--n": i } as Vars}>
          <span className={s.factIcon}>{f.icon}</span>
          <div className="mt-3 min-w-0 lg:mt-0">
            <p className="text-[0.76rem] text-muted">{f.place}</p>
            <p className="mt-0.5 font-display text-[1.22rem] leading-[1.2] text-ink">{f.name}</p>
            {f.text && <p className="mt-1 text-[0.88rem] leading-[1.5] text-ink-soft">{f.text}</p>}
          </div>
          <span aria-hidden className={s.line} />
          <span aria-hidden className={s.dot} />
        </div>
      ))}
    </div>
  );
}

/* ---------- size, price and the buttons ---------- */

/** The size a perfume opens on: the one at its listed price (100 ml), as on the product page. */
export const openingSize = (p: Product) => Math.max(0, p.size_options.findIndex((o) => o.price_aed === p.price_aed));

/** `more` is where "Full details" leads: the product's page, or down to the details below the stage. */
export function Buy({ product: p, sel, onSel, more }: { product: Product; sel: number; onSel: (i: number) => void; more: string | (() => void) }) {
  const { addToCart, openCheckout } = useStore();
  const bar = useRef<HTMLDivElement>(null);
  // phones and tablets: the floating chat buttons step aside while these buttons are on screen (globals.css)
  useEffect(() => {
    const el = bar.current, root = document.documentElement;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => root.toggleAttribute("data-buying", e.isIntersecting));
    io.observe(el);
    return () => { io.disconnect(); root.removeAttribute("data-buying"); };
  }, []);
  const sized = hasSizes(p);
  const soldOut = p.stock_qty <= 0;
  // 100 ml first, then 50 ml
  const sizes = p.size_options.map((o, i) => ({ o, i })).sort((a, b) => (b.o.ml ?? 0) - (a.o.ml ?? 0));
  const price = p.size_options[sel]?.price_aed ?? p.price_aed;
  const moreClass = "ulink mt-1 w-full py-1 text-center text-[0.84rem] text-ink-soft hover:text-ink lg:mx-3 lg:mt-0 lg:w-auto lg:self-center lg:whitespace-nowrap";

  return (
    <div ref={bar} className={clsx(s.buy, "mx-[var(--gutter)] mt-4 flex flex-wrap items-stretch justify-center gap-2 lg:mx-0 lg:mt-0 lg:flex-nowrap lg:border lg:border-ink/12 lg:bg-paper lg:p-2 lg:shadow-[0_24px_50px_-30px_rgb(42_27_20/0.5)]")}>
      {sized && (
        <div role="radiogroup" aria-label="Size" className="grid w-full grid-cols-2 gap-2 lg:flex lg:w-auto lg:shrink-0">
          {sizes.map(({ o, i }) => (
            <button
              key={i} type="button" role="radio" aria-checked={i === sel} onClick={() => onSel(i)}
              className={clsx("min-h-[3.35rem] whitespace-nowrap border px-4 text-center text-[0.86rem] transition-colors duration-300 lg:min-w-[8.6rem]", i === sel ? "border-ink bg-ink text-paper" : "border-ink/20 bg-paper/60 text-ink hover:border-ink")}
            >
              {optionLabel(o, p.size_unit)} <span className={clsx("ml-1 tabular-nums", i === sel ? "text-paper/75" : "text-muted")}>{formatPrice(o.price_aed)}</span>
            </button>
          ))}
        </div>
      )}
      <button type="button" disabled={soldOut} onClick={() => addToCart(p, sel)} className="btn btn-primary flex-1 !gap-2.5 !px-6 lg:min-w-[12.5rem]">
        {soldOut ? "Sold out" : <><BagIcon size={16} /> Add to cart</>}
      </button>
      <button type="button" disabled={soldOut} onClick={() => openCheckout(p, sel)} aria-label={`Buy ${p.name} now, ${formatPrice(price)}`} className="btn btn-outline flex-1 !px-6 lg:min-w-[9rem]">Buy now</button>
      <WishHeart product={p} size={19} className="w-[3.35rem] shrink-0 border border-ink/20 hover:border-ink" />
      {typeof more === "string" ? <Link href={more} className={moreClass}>Full details</Link> : <button type="button" onClick={more} className={moreClass}>Full details</button>}
    </div>
  );
}

/** Buy with a size of its own, starting on the opening size (the Perfume page). */
export function BuyFromLine({ product }: { product: Product }) {
  const [sel, setSel] = useState(() => openingSize(product));
  return <Buy product={product} sel={sel} onSel={setSel} more={`/product/${product.slug}`} />;
}
