"use client";

import Link from "next/link";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import type { Product } from "@/lib/types";
import { shippingCopy, useStore } from "@/lib/store";
import { byType, displayName, formatPrice, hasSizes, optionLabel, packSize, parseShort, productType, sizeLabel } from "@/lib/catalog";
import { lookFor } from "@/lib/data/style";
import { scentNotes } from "@/lib/data/scents";
import { posterFor, reels } from "@/lib/data/site";
import { ProductGallery } from "./ProductGallery";
import { WishHeart } from "./WishHeart";
import { PackPicker, packCount, packLines, startingPack, type PackChoice } from "./PackPicker";
import { Breadcrumb } from "../ui/Breadcrumb";
import { Eyebrow } from "../ui/SectionHeading";
import { SmartImage, imageExists } from "../ui/SmartImage";
import { ArtImage } from "../ui/ArtImage";
import { FilmFrame } from "../ui/FilmFrame";
import { Reveal } from "../motion/Reveal";
import { ImageReveal } from "../motion/Parallax";
import { SplitText } from "../motion/SplitText";
import { TruckIcon, CashIcon, GiftIcon, ArrowRight } from "../ui/Icons";
import { useReduce, useReduceAtMount } from "@/components/motion/useReduce";

const ease = [0.22, 1, 0.36, 1] as const;
const curtain = [0.76, 0, 0.24, 1] as const;

/**
 * The product page above "More in this family": the photographs and the buying panel on the
 * bottle's own tint (whichever column is shorter stays in view), the brand's wide picture where
 * there is one, then the long description beside the campaign picture or film, and At a glance.
 * A perfume opens on its 100 ml size (the option at its listed price), with 50 ml beside it; a
 * minis pack asks which perfumes go in it, and Buy now waits until the pack is full.
 * Under the stage at the top of the shop the chosen `size` is shared with it, and the name there is the page's `heading`.
 */
export function ProductDetail({ product: p, size: shared, heading = "h1" }: {
  product: Product; size?: { sel: number; onSel: (i: number) => void }; heading?: "h1" | "h2";
}) {
  const { openCheckout, addToCart, shipping, products } = useStore();
  const copy = shippingCopy(shipping);
  const type = productType(p);
  const sized = hasSizes(p);
  const [ownSel, setOwnSel] = useState(() => {
    const idx = p.size_options.findIndex((o) => o.price_aed === p.price_aed);
    return idx >= 0 ? idx : 0;
  });
  const sel = shared ? shared.sel : ownSel;
  const setSel = shared ? shared.onSel : setOwnSel;
  const price = sized ? p.size_options[sel].price_aed : p.price_aed;
  const soldOut = p.stock_qty <= 0;
  const info = parseShort(p);
  const name = displayName(p);
  const images = p.image_urls.length ? p.image_urls : [p.image_url];
  const look = lookFor(p.slug);

  // Minis packs: the perfumes that go in, chosen here (the pack of 12 starts with one of each).
  const packOf = packSize(p);
  const perfumes = useMemo(() => byType(products, "perfume"), [products]);
  const [pack, setPack] = useState<PackChoice>(() => (packOf ? startingPack(packOf, perfumes) : {}));
  const [packError, setPackError] = useState<string | null>(null);
  const packLeft = packOf ? packOf - packCount(pack) : 0;
  const choosePack = (c: PackChoice) => { setPack(c); setPackError(null); };

  const notes = useMemo(() => {
    if (type === "soaps") return p.notes_top.length ? { title: "Key ingredients", rows: [{ k: null as string | null, v: p.notes_top }] } : null;
    if (type === "perfume") {
      // DVYN and ROYALE have no real notes listed: show the scent words on the label, as the Perfume page does
      const words = scentNotes(p);
      if (words.length && words.every((w) => w.place === "On the label")) return { title: "Scent", rows: [{ k: null as string | null, v: words.map((w) => w.name) }] };
    }
    const rows = [
      { k: "Top", v: p.notes_top },
      { k: "Heart", v: p.notes_heart },
      { k: "Base", v: p.notes_base },
    ].filter((r) => r.v.length);
    if (!rows.length) return null;
    return { title: type === "candles" ? "Scent notes" : "Notes", rows };
  }, [p, type]);

  const extra =
    type === "soaps" ? (p.concentration ? { k: "Best for", v: p.concentration } : null)
    : type === "candles" ? (p.concentration ? { k: "Burn time", v: p.concentration } : null)
    : p.concentration ? { k: "Concentration", v: p.concentration } : null;

  // Art direction: the wide picture becomes a band; the description sits beside a film, or the
  // campaign picture when there is no band (the band and the campaign show the same scene).
  const wide = look.wide && imageExists(look.wide) ? look.wide : null;
  const wideMid = wide?.replace(/-wide\.webp$/, "-mid.webp");
  const media: { kind: "film" | "image"; src: string } | null = wide
    ? (look.film ? { kind: "film", src: look.film } : null)
    : look.campaign ? { kind: "image", src: look.campaign }
    : look.film ? { kind: "film", src: look.film } : null;
  const filmSound = media?.kind === "film" && reels.some((r) => r.video === media.src && r.sound);

  // Mobile sticky buy bar appears once the main buttons have scrolled up past the top of the
  // screen. Checked on every scroll frame rather than with an IntersectionObserver: on a phone the
  // buttons start below the first screen, so a jump (a link, a restored position) can carry them
  // from below the screen to above it without their ever being on screen, and an observer would
  // never fire.
  const buttons = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState(false);
  useEffect(() => {
    const el = buttons.current;
    if (!el) return;
    let raf = 0;
    const check = () => { raf = 0; setBar(el.getBoundingClientRect().bottom < 0); };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const crumbs = [{ label: "Home", href: "/" }, { label: "Shop", href: "/shop" }, { label: name }];
  /** False, with a message at the picker, while a minis pack still has room. */
  const packReady = () => {
    if (!packOf || packLeft <= 0) return true;
    setPackError(`Choose ${packLeft} more ${packLeft === 1 ? "perfume" : "perfumes"} for your pack.`);
    document.getElementById(`pack-${p.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    return false;
  };
  const chosenPack = () => (packOf ? packLines(pack, perfumes) : undefined);
  const buy = () => { if (packReady()) openCheckout(p, sized ? sel : 0, chosenPack()); };
  const toCart = () => { if (packReady()) addToCart(p, sized ? sel : 0, chosenPack()); };
  const size = sized ? optionLabel(p.size_options[sel], p.size_unit) : sizeLabel(p);

  const glance = [
    ["Category", p.category],
    ["Family", p.family],
    ["List price", sized ? [...p.size_options].sort((a, b) => (b.ml ?? 0) - (a.ml ?? 0)).map((o) => `${optionLabel(o, p.size_unit)} ${formatPrice(o.price_aed)}`).join(" · ") : formatPrice(p.price_aed)],
    ["Opening line", (p.description.match(/^.*?[.!?](\s|$)/)?.[0] ?? p.description).trim()],
  ].filter(([, v]) => v) as [string, string][];

  const fragrance = (
    <>
      <Reveal className="mb-8"><Eyebrow index="01">{type === "soaps" ? "The soap" : "The fragrance"}</Eyebrow></Reveal>
      <Reveal delay={0.1}>
        <p className="font-display text-[clamp(1.5rem,2.45vw,2.4rem)] leading-[1.3] text-ink">{p.description}</p>
      </Reveal>
    </>
  );
  const atAGlance = (
    <Reveal delay={0.15}>
      <p className="eyebrow mb-4">At a glance</p>
      <dl className="border-t border-ink">
        {glance.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[112px_1fr] gap-5 border-b border-line py-4 text-[0.92rem]">
            <dt className="pt-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.24em] text-muted">{k}</dt>
            <dd className="text-ink">{v}</dd>
          </div>
        ))}
      </dl>
    </Reveal>
  );

  const nameSize = p.name.length > 18 ? "text-[clamp(1.9rem,3.2vw,3rem)]" : "text-[clamp(2.3rem,4.3vw,4rem)]";

  return (
    <>
      {/* Photographs and the buying panel, on the bottle's tint */}
      <section className="relative" style={{ backgroundColor: look.tint }}>
        <div className="container-lux pb-16 pt-6 md:pb-24 md:pt-10 lg:pt-12">
          {/* On phones the trail sits above the photos; on wide screens it heads the buying panel. */}
          <Reveal className="lg:hidden"><Breadcrumb items={crumbs} /></Reveal>

          <div className="mt-7 grid grid-cols-1 gap-10 md:mt-10 lg:mt-0 lg:grid-cols-12 lg:gap-12 xl:gap-16">
            <Reveal y={24} className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] xl:top-[calc(var(--header-h)+3rem)] lg:col-span-7 lg:self-start">
              <ProductGallery images={images} alt={name} ratio={type === "perfume" ? "aspect-square" : "aspect-[4/5]"} tone={look.tint} />
            </Reveal>

            <div className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] xl:top-[calc(var(--header-h)+3rem)] lg:col-span-5 lg:self-start">
              <Reveal className="mb-10 hidden border-b border-ink/15 pb-5 lg:block"><Breadcrumb items={crumbs} /></Reveal>
              <Reveal className="flex flex-wrap items-center gap-3">
                <span className="eyebrow">{type === "minis" ? "Perfume minis" : p.category}</span>
                {p.featured_signature && (
                  <span className="tag">
                    <span aria-hidden className="stripes h-2.5 w-3.5 [--stripe:2px]" />
                    Signature
                  </span>
                )}
                {soldOut && <span className="tag !bg-ink !text-paper">Sold out</span>}
              </Reveal>

              <SplitText as={heading} text={p.name} immediate delay={0.1} className={clsx("name-caps mt-5 leading-[1.04] tracking-[0.06em]", nameSize)} />
              {p.pack_label && (
                <Reveal delay={0.2}><p className="mt-3 text-[0.66rem] font-bold uppercase tracking-[0.28em] text-gold-deep">{p.pack_label}</p></Reveal>
              )}
              {type === "perfume" && p.family && (
                <Reveal delay={0.22}><p className="mt-3 font-display text-[1.3rem] italic leading-snug text-ink-soft">{p.family}</p></Reveal>
              )}

              <Reveal delay={0.28} className="mt-8 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-ink/15 pt-6">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={price}
                    initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }}
                    transition={{ duration: 0.5, ease }}
                    className="font-display text-[2.3rem] leading-none tabular-nums text-ink"
                  >
                    {formatPrice(price)}
                  </motion.span>
                </AnimatePresence>
                {size && <span className="text-[0.88rem] text-muted">{size}</span>}
                <span className="text-[0.6rem] font-semibold uppercase tracking-[0.22em] text-faint">GST included</span>
              </Reveal>

              {sized && (
                <Reveal delay={0.32} className="mt-8">
                  <p className="field-label mb-3" id={`size-${p.id}-label`}>Select size</p>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby={`size-${p.id}-label`}>
                    {p.size_options.map((o, n) => (
                      <button
                        key={n}
                        type="button"
                        role="radio"
                        aria-checked={n === sel}
                        onClick={() => setSel(n)}
                        className={clsx(
                          "relative min-w-[6.5rem] border px-4 py-2.5 text-left transition-colors duration-500",
                          n === sel ? "border-ink text-paper" : "border-ink/20 bg-paper/50 text-ink hover:border-ink",
                        )}
                      >
                        {n === sel && <motion.span layoutId={`size-${p.id}`} className="absolute inset-0 bg-ink" transition={{ duration: 0.55, ease }} />}
                        <span className="relative block text-[0.8rem] font-semibold tracking-[0.06em]">{optionLabel(o, p.size_unit)}</span>
                        <span className={clsx("relative mt-0.5 block text-[0.74rem] tabular-nums transition-colors duration-500", n === sel ? "text-paper/75" : "text-muted")}>{formatPrice(o.price_aed)}</span>
                      </button>
                    ))}
                  </div>
                </Reveal>
              )}

              {packOf && (
                <Reveal delay={0.32} className="mt-8">
                  <PackPicker id={`pack-${p.id}`} size={packOf} perfumes={perfumes} choice={pack} onChange={choosePack} error={packError} />
                </Reveal>
              )}

              {/* About */}
              <Reveal delay={0.36} className="mt-8">
                {info ? (
                  <dl className="border-t border-ink/15">
                    {([["Vibe", info.vibe], ["Best for", info.bestFor]] as const).map(([k, v]) => (
                      <div key={k} className="grid grid-cols-[92px_minmax(0,1fr)] items-baseline gap-4 border-b border-ink/15 py-3.5">
                        <dt className="field-label">{k}</dt>
                        {/* Each value stays whole; a line may break after a dot (the <wbr>), so a long
                            list such as "Daily wear · Spring/Summer · Outdoor" wraps on a phone. */}
                        <dd className="font-display text-[1.08rem] leading-snug text-ink">
                          {v.map((x, n) => (
                            <Fragment key={x}>
                              {n > 0 && <><span aria-hidden className="mx-2 text-gold">·</span><wbr /></>}
                              <span className="whitespace-nowrap">{x}</span>
                            </Fragment>
                          ))}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  p.short_description && (
                    <p className="border-t border-ink/15 pt-6 text-[0.7rem] font-semibold uppercase leading-[1.9] tracking-[0.2em] text-ink-soft">{p.short_description}</p>
                  )
                )}
              </Reveal>

              {(notes || extra) && (
                <Reveal delay={0.4} className="mt-8">
                  {notes && (
                    <div>
                      <p className="field-label mb-3">{notes.title}</p>
                      {notes.rows[0].k ? (
                        <div className={clsx("grid border-y border-ink/15", notes.rows.length === 3 ? "grid-cols-3" : notes.rows.length === 2 ? "grid-cols-2" : "grid-cols-1")}>
                          {notes.rows.map((r, n) => (
                            <div key={r.k ?? n} className={clsx("py-4 pr-3", n > 0 && "border-l border-ink/15 pl-4")}>
                              <p className="text-[0.56rem] font-bold uppercase tracking-[0.28em] text-gold-deep">{r.k}</p>
                              <p className="mt-2 font-display text-[1.12rem] leading-snug text-ink">{r.v.join(", ")}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="border-y border-ink/15 py-4 font-display text-[1.12rem] leading-snug text-ink">
                          {notes.rows[0].v.map((x, n) => (
                            <Fragment key={x}>
                              {n > 0 && <span aria-hidden className="mx-2 text-gold">·</span>}
                              {x}
                            </Fragment>
                          ))}
                        </p>
                      )}
                    </div>
                  )}
                  {extra && (
                    <p className="mt-4 flex items-baseline gap-4 text-[0.92rem] text-ink-soft">
                      <span className="field-label">{extra.k}</span>
                      {extra.v}
                    </p>
                  )}
                </Reveal>
              )}

              {/* Buttons */}
              <Reveal delay={0.45}>
                <div ref={buttons} className="mt-9 flex items-stretch gap-2.5">
                  <button type="button" onClick={buy} disabled={soldOut} className="btn btn-primary flex-[1.25] px-4 sm:px-8">{soldOut ? "Sold out" : "Buy now"}</button>
                  <button type="button" onClick={toCart} disabled={soldOut} className="btn btn-outline flex-1 px-4 sm:px-8">Add to cart</button>
                  <WishHeart product={p} size={19} className="w-[3.35rem] shrink-0 border border-ink/20 !bg-paper/70 hover:border-ink" />
                </div>
              </Reveal>

              {/* Delivery & payment */}
              <Reveal delay={0.5} className="mt-9">
                <ul className="border-t border-ink/15 text-[0.88rem] leading-relaxed text-ink-soft">
                  <li className="flex gap-4 border-b border-ink/15 py-4">
                    <TruckIcon size={19} className="mt-0.5 shrink-0 text-gold-deep" />
                    <span>Ships in 1–3 business days and arrives in 5–7 business days, anywhere in India. {copy.flat}</span>
                  </li>
                  {copy.cod && (
                    <li className="flex gap-4 border-b border-ink/15 py-4">
                      <CashIcon size={19} className="mt-0.5 shrink-0 text-gold-deep" />
                      <span>{copy.cod}</span>
                    </li>
                  )}
                  <li className="flex gap-4 border-b border-ink/15 py-4">
                    <GiftIcon size={19} className="mt-0.5 shrink-0 text-gold-deep" />
                    <span className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                      Ordering for your company? We take bulk orders.
                      <Link href="/bulk-orders" className="link-lux !pb-0.5 !text-[0.6rem]">Bulk orders</Link>
                    </span>
                  </li>
                </ul>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* The brand's wide picture of this bottle */}
      {wide && <WideBand src={wide} mid={wideMid && imageExists(wideMid) ? wideMid : undefined} name={p.name} family={p.family} />}

      {/* The fragrance + At a glance */}
      <section className="container-lux mt-24 md:mt-36">
        {media ? (
          <div className="grid gap-14 lg:grid-cols-12 lg:items-start lg:gap-12">
            <div className="lg:col-span-5">
              {media.kind === "film" ? (
                <Reveal className="frame-marks film-cap">
                  <FilmFrame
                    video={media.src}
                    poster={posterFor(media.src, look.campaign ?? p.image_url)}
                    alt={`${p.name}, a short film`}
                    sound={filmSound}
                    tone={look.tint}
                    className="aspect-[9/16] w-full"
                  />
                </Reveal>
              ) : (
                <div className="frame-marks">
                  <ImageReveal className="relative aspect-[4/5] w-full overflow-hidden">
                    <SmartImage src={media.src} alt={p.name} sizes="(max-width: 1024px) 100vw, 40vw" tone={look.tint} className="h-full w-full" />
                  </ImageReveal>
                </div>
              )}
            </div>
            <div className="lg:col-span-6 lg:col-start-7 lg:pt-8">
              {fragrance}
              <div className="mt-14">{atAGlance}</div>
            </div>
          </div>
        ) : (
          <div className="grid gap-14 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">{fragrance}</div>
            <div className="lg:col-span-4 lg:col-start-9 lg:pt-16">{atAGlance}</div>
          </div>
        )}
      </section>

      {/* Mobile sticky buy bar */}
      <AnimatePresence>
        {bar && (
          <motion.div
            initial={{ y: "110%" }} animate={{ y: 0 }} exit={{ y: "110%" }} transition={{ duration: 0.6, ease: curtain }}
            className="fixed inset-x-0 bottom-0 z-[65] border-t border-line bg-paper px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:hidden"
          >
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="name-caps truncate text-[0.82rem]">{p.name}</p>
                <p className="mt-0.5 text-[0.75rem] tabular-nums text-muted">{formatPrice(price)}{size ? ` · ${size}` : ""}</p>
              </div>
              <button type="button" onClick={buy} disabled={soldOut} className="btn btn-primary btn-sm">{soldOut ? "Sold out" : "Buy now"} <ArrowRight size={14} /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/** A letterbox of the bottle's wide campaign picture: it opens from the middle as it arrives and drifts with the scroll. */
function WideBand({ src, mid, name, family }: { src: string; mid?: string; name: string; family: string | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReduce();
  const startShown = useReduceAtMount();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-9%", "9%"]);
  return (
    // the figure watches the scroll; the band inside is the part that is clipped
    <motion.figure className="mt-24 md:mt-36" initial={startShown ? false : "shut"} whileInView="open" viewport={{ once: true, amount: 0.3 }}>
      <motion.div
        ref={ref}
        className="relative mx-[var(--gutter)] aspect-[16/10] overflow-hidden bg-champagne sm:aspect-[2/1] lg:aspect-[3.1/1]"
        variants={{
          shut: { clipPath: "inset(50% 0% 50% 0%)" },
          open: { clipPath: "inset(0% 0% 0% 0%)", transition: { duration: 1.5, ease: curtain } },
        }}
      >
        <motion.div className="absolute inset-[-10%_0]" style={reduce ? undefined : { y }}>
          <ArtImage desktop={src} tablet={mid} mobile={mid} alt={name} sizes="(min-width: 1024px) 120vw, (min-width: 640px) 112vw, 136vw" />
        </motion.div>
      </motion.div>
      <figcaption className="mx-[var(--gutter)] mt-4 flex items-baseline justify-between gap-4">
        <span className="name-caps text-[0.72rem] tracking-[0.2em]">{name}</span>
        {family && <span className="font-display text-[0.98rem] italic text-gold-deep">{family}</span>}
      </figcaption>
    </motion.figure>
  );
}
