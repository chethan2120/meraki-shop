"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import clsx from "clsx";
import { bottleCutout, characterOf, countWord } from "@/lib/data/scents";
import type { Product } from "@/lib/types";
import { useShow } from "../motion/useShow";
import { ArrowLeft, ArrowRight, CloseIcon } from "../ui/Icons";
import { Buy, BuyFromLine, Facts, Pin, StageIntro, StageTitle, forWhom, groundOf, useLive, type Vars } from "./parts";
import { useDragSwipe } from "./useDragSwipe";
import s from "./stage.module.css";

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

/**
 * The top of the Perfume page. All the bottles stand in one line; choosing one brings it to the middle, where fine
 * lines lead from the glass to what is inside, and the pill on its cap turns the same lines to who it suits.
 * On phones and tablets the line becomes a wheel to swipe, and the callouts a list under the bottle.
 *
 * At the top of the `shop` the open perfume's details follow below, so the two share the chosen size.
 */
export function ScentStage({ perfumes, open, at, onOpen, onClose, onAt, shop }: {
  perfumes: Product[]; open: boolean; at: number; onOpen: (i: number) => void; onClose: () => void; onAt: (i: number) => void;
  shop?: { sel: number; onSel: (i: number) => void; toDetails: () => void };
}) {
  const n = perfumes.length;
  const places = useMemo(() => linePlaces(n), [n]);
  const p = perfumes[at];
  const [person, setPerson] = useState(false);
  const stage = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const wheel = useRef<HTMLDivElement>(null);

  useLive(stage);
  const show = useShow();
  // phones and tablets: the callouts are a list below the buttons, so go to them
  const turn = () => {
    setPerson((v) => !v);
    show(() => stage.current?.querySelector("[data-facts]"));
  };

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
      stage.current.querySelector<HTMLElement>(`[data-bottle="${at}"]`)?.focus({ preventScroll: true });
    }
    wasOpen.current = open;
  }, [open, at]);

  // arrow keys and Escape, while one is open and nothing else (cart, checkout, menu, a text field) is in use
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (!stage.current?.hasAttribute("data-live")) return; // scrolled on, to what is below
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
            style={{ background: groundOf(p, !!shop) }}
          />
        )}
      </AnimatePresence>

      <div className={s.head}>
        {/* above the shop, the page's own heading is the shop's */}
        <StageIntro n={n} as={shop ? "p" : "h1"} />
        {open && <StageTitle key={p.slug} product={p} as={shop ? "h1" : "h2"} ref={title} />}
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
          <Pin person={person} onTurn={turn} />
        )}
      </div>

      {open ? (
        <>
          {shop ? <Buy key={p.slug} product={p} sel={shop.sel} onSel={shop.onSel} more={shop.toDetails} /> : <BuyFromLine key={p.slug} product={p} />}
          <Facts product={p} person={person} />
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
              onClick={() => { if (open) onOpen(i); else { onAt(i); show(() => wheel.current); } }}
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
