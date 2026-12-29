"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import clsx from "clsx";
import { useStore } from "@/lib/store";
import { formatPrice, hasSizes, optionLabel, parseShort } from "@/lib/catalog";
import { bottleCutout, characterOf, countWord, scentNotes } from "@/lib/data/scents";
import { lasting } from "@/lib/data/site";
import { lookFor } from "@/lib/data/style";
import type { Product } from "@/lib/types";
import { ArrowLeft, ArrowRight, BagIcon, CheckIcon, ClockIcon, CloseIcon, SparkIcon, UserIcon } from "../ui/Icons";
import { WishHeart } from "../shop/WishHeart";
import { useDragSwipe } from "./useDragSwipe";
import s from "./stage.module.css";

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/* ---------- places ---------- */

/** Wide screens: one line, the middle bottles largest and lowest, the line rising gently to both sides. */
function linePlaces(n: number) {
  const mid = (n - 1) / 2;
  const far = Math.max(mid, 1);
  const size = (i: number) => 0.475 - 0.175 * Math.pow(Math.abs(i - mid) / far, 0.9);
  // side by side by their own widths, then spread to fill the stage
  const at: number[] = [];
  let x = 0;
  for (let i = 0; i < n; i++) {
    x += size(i) / 2;
    at.push(x);
    x += size(i) / 2;
  }
  const span = Math.min(96, n * 11);
  return at.map((a, i) => {
    const off = i - mid;
    const t = Math.abs(off) / far;
    return {
      "--rx": ((a / x - 0.5) * span).toFixed(3),
      "--ry": (11.5 * Math.pow(t, 1.45)).toFixed(3),
      "--rs": size(i).toFixed(4),
      "--rr": `${(off * 0.42).toFixed(2)}deg`,
      "--late": `${(-((i * 37) % 70) / 10).toFixed(1)}s`,
      "--in": `${(0.04 * Math.abs(off)).toFixed(2)}s`,
    };
  });
}

/** Phones and tablets: a wheel around the bottle in front, its neighbours smaller and higher to each side. */
const WHEEL = [
  { u: 0, w: 0, y: 0, s: 1, o: 1 },
  { u: 19, w: 46, y: 3, s: 0.6, o: 1 },
  { u: 32, w: 84, y: 6, s: 0.42, o: 0 },
];
function wheelPlace(i: number, at: number, n: number) {
  let d = (((i - at) % n) + n) % n;
  if (d > n / 2) d -= n;
  const k = WHEEL[Math.min(Math.abs(d), WHEEL.length - 1)];
  const side = d < 0 ? -1 : 1;
  return {
    d,
    vars: {
      "--wx": d === 0 ? "0px" : `calc(${side} * min(var(--u) * ${k.u}, ${k.w}cqw))`,
      "--wy": k.y, "--ws": k.s, "--wo": k.o,
    },
  };
}

/* ---------- small icons for the callouts ---------- */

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

const isDark = (hex: string) => [1, 3, 5].every((i) => parseInt(hex.slice(i, i + 2), 16) < 48);

interface Fact { icon: ReactNode; place: string; name: string; text: string }

/** "Evening, cooler seasons, special occasions" */
const spoken = (words: string[]) => words.map((w, i) => (i ? w.toLowerCase() : w)).join(", ");
const forWhom = (p: Product) => (p.collection === "men" ? "For him" : p.collection === "women" ? "For her" : "For everyone");

/**
 * The top of the Perfume page. All the bottles stand in one line; choosing one brings it to the middle, where fine
 * lines lead from the glass to what is inside, and the pill on its cap turns the same lines to who it suits.
 * On phones and tablets the line becomes a wheel to swipe, and the callouts a list under the bottle.
 */
export function ScentStage({ perfumes, open, at, onOpen, onClose, onAt }: {
  perfumes: Product[]; open: boolean; at: number; onOpen: (i: number) => void; onClose: () => void; onAt: (i: number) => void;
}) {
  const n = perfumes.length;
  const places = useMemo(() => linePlaces(n), [n]);
  const p = perfumes[at];
  const look = lookFor(p.slug);
  const glow = isDark(look.bow) ? look.mood : look.bow; // a near-black bow (OSM) would only grey the ground
  const [person, setPerson] = useState(false);
  const stage = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const wheel = useRef<HTMLDivElement>(null);

  // the bottles bob only while the stage is on screen
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-live", e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const step = useCallback((by: number) => {
    const next = (((at + by) % n) + n) % n;
    if (open) onOpen(next);
    else onAt(next);
  }, [at, n, open, onOpen, onAt]);

  useEffect(() => { if (!open) setPerson(false); }, [open]);

  // opened: say so to a screen reader by moving to the name; closed: back to the bottle it came from
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open && !wasOpen.current && stage.current?.contains(document.activeElement)) title.current?.focus({ preventScroll: true });
    if (!open && wasOpen.current && stage.current?.contains(document.activeElement)) {
      stage.current.querySelector<HTMLButtonElement>(`[data-bottle="${at}"]`)?.focus({ preventScroll: true });
    }
    wasOpen.current = open;
  }, [open, at]);

  // arrow keys and Escape, while one is open and nothing else (cart, checkout, menu, a text field) is in use
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || document.querySelector('[role="dialog"]') || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? "")) return;
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, step]);

  const dragged = useDragSwipe(wheel, step);

  const facts = useMemo<Fact[]>(() => {
    const who = characterOf(p);
    if (person) {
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
  }, [p, person]);

  const women = perfumes.filter((x) => x.collection === "women").length;
  const grouped = women > 0 && women < n && perfumes.slice(0, women).every((x) => x.collection === "women");
  const count = countWord(n);

  return (
    <section ref={stage} className={s.stage} data-open={open || undefined} aria-label={open ? `${p.name}, up close` : "All our perfumes"}>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key={p.slug}
            aria-hidden
            className={s.wash}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            style={{
              background: `radial-gradient(38% 58% at 50% 56%, color-mix(in srgb, ${glow} 26%, transparent), transparent 74%), linear-gradient(180deg, color-mix(in srgb, ${look.tint} 70%, #fffdf9), ${look.tint} 62%, color-mix(in srgb, ${look.tint} 86%, ${glow}))`,
            }}
          />
        )}
      </AnimatePresence>

      <div className={s.head}>
        <div className={s.intro}>
          <p className="eyebrow">The Meraki perfumes</p>
          <h1 className="display mx-auto mt-4 text-[clamp(2.2rem,10.4vw,3.7rem)] leading-[0.98] tracking-[-0.02em] lg:text-[clamp(2.6rem,5.2vw,5.4rem)] short:!text-[3.3rem]">
            {count} scents. <em className="block lg:inline">Which one is you?</em>
          </h1>
          <p className="mx-auto mt-4 max-w-md text-ink-soft lg:mt-5">Tap a bottle to see what is inside, and who it suits.</p>
        </div>

        {open && (
          <div key={p.slug} className={s.title}>
            <p className="eyebrow">{[forWhom(p), p.family].filter(Boolean).join(" · ")}</p>
            <h2 ref={title} tabIndex={-1} className={clsx(s.heading, "name-caps mt-3 leading-[1]", p.name.length > 9 ? "text-[clamp(2.2rem,3.7vw,3.7rem)]" : "text-[clamp(2.9rem,5vw,5rem)]")}>{p.name}</h2>
            <p className="mt-3 font-display text-[1.25rem] italic leading-snug text-ink-soft">{characterOf(p).who}</p>
          </div>
        )}
      </div>

      {open && (
        <div className={clsx(s.nav, "absolute right-[var(--gutter)] top-9 z-40 flex items-center gap-1.5")}>
          <span className="mr-2 hidden text-[0.8rem] tabular-nums text-ink-soft lg:block">{at + 1} of {n}</span>
          <RoundBtn label="Previous perfume" onClick={() => step(-1)} className={s.wideOnly}><ArrowLeft size={17} /></RoundBtn>
          <RoundBtn label="Next perfume" onClick={() => step(1)} className={s.wideOnly}><ArrowRight size={17} /></RoundBtn>
          <button onClick={onClose} className="ml-1 inline-flex h-11 items-center gap-2 rounded-full border border-ink/20 bg-paper/70 px-4 text-[0.82rem] font-medium text-ink transition-colors duration-300 hover:border-ink hover:bg-ink hover:text-paper">
            All {count.toLowerCase()} <CloseIcon size={15} />
          </button>
        </div>
      )}

      <div className={s.zone}>
        <div ref={wheel} className={s.wheel} data-free>
          {perfumes.map((x, i) => {
            const { d, vars } = wheelPlace(i, at, n);
            const on = i === at;
            return (
              <button
                key={x.slug}
                type="button"
                data-bottle={i}
                data-on={on || undefined}
                data-far={Math.abs(d) > 2 || undefined}
                data-edge={Math.abs(d) === 2 || undefined}
                aria-label={`${x.name}, ${forWhom(x).toLowerCase()}. ${characterOf(x).who}. See what is inside`}
                aria-hidden={open || undefined}
                tabIndex={open ? -1 : 0}
                onClick={() => { if (!dragged() && !open) onOpen(i); }}
                className={s.bottle}
                style={{ ...places[i], ...vars, "--side": i < at ? -1 : 1, "--z": 20 - Math.min(Math.abs(d), 9) } as Vars}
              >
                <span className={s.shadow} />
                <span className={s.body}>
                  <span className={s.bob}>
                    <span className={s.arrive}>
                      <Image
                        src={bottleCutout(x)!}
                        alt=""
                        fill
                        draggable={false}
                        sizes="(min-width: 1024px) 200px, (min-width: 640px) 320px, 62vw"
                        loading={Math.abs(d) <= 1 ? "eager" : "lazy"}
                        className="select-none object-contain"
                      />
                      {/* the open bottle is drawn larger on wide screens: a sharper copy settles over it (and waits on its neighbours) */}
                      {open && Math.abs(d) <= 1 && (
                        <Image src={bottleCutout(x)!} alt="" fill draggable={false} sizes="(min-width: 1024px) 420px, 64px" loading="eager" className={clsx(s.wideOnly, "img-develop select-none object-contain")} />
                      )}
                    </span>
                  </span>
                </span>
                <span className={s.name}>{x.name}</span>
              </button>
            );
          })}
        </div>

        {open && (
          <div className={s.pin}>
            <span aria-hidden className={s.pinDot} />
            <span aria-hidden className={s.pinLine} />
            <button type="button" onClick={() => setPerson((v) => !v)} className={s.pill}>
              {person ? "What is inside?" : "Who is it for?"}
            </button>
          </div>
        )}
      </div>

      {open ? (
        <>
          <Buy key={`buy-${p.slug}`} product={p} />
          <div key={`${p.slug}-${person}`} className={s.facts}>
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
        </>
      ) : (
        <>
          {/* phones and tablets: the bottle in front, and a way in */}
          <div className={clsx(s.phoneOnly, "px-[var(--gutter)] pt-3 text-center")}>
            <p className="name-caps text-[1.6rem] leading-none">{p.name}</p>
            <p className="mt-2 font-display text-[1.12rem] italic text-ink-soft">{characterOf(p).who}</p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <RoundBtn label="Previous perfume" onClick={() => step(-1)}><ArrowLeft size={17} /></RoundBtn>
              <button type="button" onClick={() => onOpen(at)} className="btn btn-primary !px-7">See inside</button>
              <RoundBtn label="Next perfume" onClick={() => step(1)}><ArrowRight size={17} /></RoundBtn>
            </div>
          </div>
          {grouped && (
            <div aria-hidden className={clsx(s.floor, s.wideOnly, "grid grid-cols-2 gap-10 px-[calc(var(--gutter)*0.8)]")}>
              {["For her", "For him"].map((g) => (
                <span key={g} className="flex items-center gap-5 text-[0.86rem] text-ink-soft">
                  <span className="h-px flex-1 bg-ink/20" /> {g} <span className="h-px flex-1 bg-ink/20" />
                </span>
              ))}
            </div>
          )}
        </>
      )}

      {/* phones and tablets: the whole line-up, small, to jump to any bottle */}
      <ul className={clsx(s.phoneOnly, "mx-auto mt-8 grid max-w-xl grid-cols-6 gap-x-1 gap-y-3 px-[var(--gutter)] pb-10")} aria-label={`All ${count.toLowerCase()} perfumes`}>
        {perfumes.map((x, i) => (
          <li key={x.slug}>
            <button
              type="button"
              onClick={() => (open ? onOpen(i) : onAt(i))}
              aria-label={x.name}
              aria-pressed={i === at}
              className={clsx("relative block w-full border-b pb-1.5 transition-[opacity,border-color] duration-300", i === at ? "border-ink" : "border-transparent opacity-60")}
            >
              <span className="relative mx-auto block aspect-[2/3] w-[74%]">
                <Image src={bottleCutout(x)!} alt="" fill sizes="64px" className="object-contain" />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function RoundBtn({ label, onClick, children, className }: { label: string; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className={clsx("grid h-11 w-11 shrink-0 place-items-center rounded-full border border-ink/20 bg-paper/70 text-ink transition-colors duration-300 hover:border-ink hover:bg-ink hover:text-paper", className)}>
      {children}
    </button>
  );
}

/** Size, price and the buttons. It opens on the 100 ml size, as the product page does. */
function Buy({ product: p }: { product: Product }) {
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
  const [sel, setSel] = useState(() => Math.max(0, p.size_options.findIndex((o) => o.price_aed === p.price_aed)));
  const sized = hasSizes(p);
  const soldOut = p.stock_qty <= 0;
  // 100 ml first, then 50 ml
  const sizes = p.size_options.map((o, i) => ({ o, i })).sort((a, b) => (b.o.ml ?? 0) - (a.o.ml ?? 0));
  const price = p.size_options[sel]?.price_aed ?? p.price_aed;

  return (
    <div ref={bar} className={clsx(s.buy, "mx-[var(--gutter)] mt-4 flex flex-wrap items-stretch justify-center gap-2 lg:mx-0 lg:mt-0 lg:flex-nowrap lg:border lg:border-ink/12 lg:bg-paper lg:p-2 lg:shadow-[0_24px_50px_-30px_rgb(42_27_20/0.5)]")}>
      {sized && (
        <div role="radiogroup" aria-label="Size" className="grid w-full grid-cols-2 gap-2 lg:flex lg:w-auto lg:shrink-0">
          {sizes.map(({ o, i }) => (
            <button
              key={i} type="button" role="radio" aria-checked={i === sel} onClick={() => setSel(i)}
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
      <Link href={`/product/${p.slug}`} className="ulink mt-1 w-full py-1 text-center text-[0.84rem] text-ink-soft hover:text-ink lg:mx-3 lg:mt-0 lg:w-auto lg:self-center lg:whitespace-nowrap">Full details</Link>
    </div>
  );
}
