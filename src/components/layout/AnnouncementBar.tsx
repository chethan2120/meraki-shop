"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { shippingCopy, useStore } from "@/lib/store";
import { lasting } from "@/lib/data/site";
import { ScentPickLink, useScentPick } from "./ScentPick";

/**
 * The bar above the header: the perfume oils' lasting power, then delivery, cash on delivery and
 * returns, one at a time. The next line rises in as the last one leaves, so the bar is never empty;
 * it holds still while the pointer is on it.
 *
 * The "scent of the hour" (ScentPick.tsx) sits at the bar's right end on wide screens, changing
 * bottle every few seconds; on smaller screens it takes its turn among the lines.
 */
export function AnnouncementBar() {
  const { shipping } = useStore();
  const messages = useMemo(() => {
    const c = shippingCopy(shipping);
    const lines: ReactNode[] = [
      <>
        Fine perfume oils <span aria-hidden className="text-gold-light/80">·</span>
        <span className="sr-only">,</span>{" "}
        <em className="font-display text-[0.84rem] font-normal normal-case italic tracking-[0.01em] text-gold-light sm:text-[0.9rem]">up to {lasting.hours} hours</em>{" "}
        on skin
      </>,
    ];
    for (const m of [c.announceDelivery, c.announceCod, "Returns within 7 days on unopened products"]) if (m) lines.push(m);
    return lines;
  }, [shipping]);
  const pick = useScentPick();
  const wide = useWide();
  const [n, setN] = useState(0); // lines shown so far
  const [paused, setPaused] = useState(false);
  const [bottle, setBottle] = useState(0);

  // the lines in turn; on smaller screens the scent pick is one of them, with the next bottle each time round
  const lines = pick && !wide ? messages.length + 1 : messages.length;
  const i = n % lines;
  const line =
    i < messages.length || !pick ? messages[i % messages.length] : <ScentPickLink pick={pick} product={pick.picks[Math.floor(n / lines) % pick.picks.length]} />;

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setN((k) => k + 1), 4200);
    return () => clearInterval(t);
  }, [paused]);

  // on wide screens, the pinned pick changes bottle every six seconds
  useEffect(() => {
    if (paused || !wide || !pick || pick.picks.length < 2) return;
    const t = setInterval(() => setBottle((b) => b + 1), 6000);
    return () => clearInterval(t);
  }, [paused, wide, pick]);

  return (
    <div
      className="relative z-50 h-[34px] overflow-hidden bg-ink text-paper"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
    >
      <AnimatePresence initial={false}>
        <motion.div
          key={n}
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: "-100%", opacity: 0 }}
          transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}
          className="absolute inset-0 flex items-center justify-center gap-4 whitespace-nowrap px-3 text-[0.56rem] font-semibold uppercase tracking-[0.14em] sm:text-[0.6rem] sm:tracking-[0.3em]"
        >
          {/* one line on every screen; no live region, so a screen reader is not interrupted every few seconds */}
          <span aria-hidden className="hidden h-px w-6 bg-gold-light/70 sm:block" />
          <span>{line}</span>
          <span aria-hidden className="hidden h-px w-6 bg-gold-light/70 sm:block" />
        </motion.div>
      </AnimatePresence>

      {wide && pick && (
        <div className="absolute inset-y-0 right-[calc(var(--gutter)*0.4+0.5rem)] flex items-center text-[0.56rem] font-semibold uppercase tracking-[0.2em]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={pick.picks[bottle % pick.picks.length].slug}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <ScentPickLink pick={pick} product={pick.picks[bottle % pick.picks.length]} />
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

/** True from 1280 px, where the bar has room for the pick at its right end. */
function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1280px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}
