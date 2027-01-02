"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import clsx from "clsx";
import type { PageHeroSlide } from "@/lib/types";
import { ArtImage } from "./ArtImage";
import { useReduce } from "@/components/motion/useReduce";

/**
 * A letterbox band of the page's header pictures. It opens on arrival, drifts with the
 * scroll, and slowly cross-fades when there is more than one picture. Every picture is
 * loaded up front, and the next one fades in over the last, so the band never shows an
 * empty frame mid-change. The band keeps the pictures' own wide shape, so the bottle is
 * never cut.
 *
 * `plate` sets it like a plate in a book: it opens from the centre, and a caption row
 * underneath names the picture and lets the visitor pick one.
 */
export function PanoramaBand({ slides, interval = 6500, plate = false }: { slides: PageHeroSlide[]; interval?: number; plate?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReduce();
  const [i, setI] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [round, setRound] = useState(0); // a pick restarts the timer, so the chosen picture gets its full turn
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-8%", "8%"]);

  useEffect(() => {
    if (slides.length < 2 || reduce) return;
    const t = setInterval(() => {
      setI((n) => {
        setPrev(n);
        return (n + 1) % slides.length;
      });
    }, interval);
    return () => clearInterval(t);
  }, [slides.length, interval, reduce, round]);

  const pick = (n: number) => {
    if (n === i) return;
    setPrev(i);
    setI(n);
    setRound((r) => r + 1);
  };
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div>
      <div
        ref={ref}
        className="curtain relative mx-[var(--gutter)] aspect-[16/10] overflow-hidden bg-champagne sm:aspect-[2/1] lg:aspect-[3.1/1]"
        style={{ "--shut": plate ? "inset(0 50% 0 50%)" : "inset(50% 0 50% 0)" } as CSSProperties}
      >
        <motion.div className="absolute inset-[-9%_0]" style={reduce ? undefined : { y }}>
          {slides.map((sl, n) => (
            <div
              key={sl.image_url + n}
              aria-hidden={n !== i}
              className={clsx(
                "absolute inset-0",
                n === i
                  ? "z-[2] scale-100 opacity-100 transition-[opacity,transform] duration-[1600ms] ease-[var(--ease-lux)]"
                  : n === prev
                    ? "z-[1] opacity-100"
                    : "z-0 scale-[1.04] opacity-0",
              )}
            >
              <ArtImage desktop={sl.image_url} tablet={sl.image_url_tablet} mobile={sl.image_url_mobile} alt={sl.alt} priority={n === 0} loading="eager" sizes="(min-width: 1024px) 120vw, (min-width: 640px) 112vw, 140vw" />
            </div>
          ))}
        </motion.div>
        {slides.length > 1 && !plate && (
          <div className="absolute bottom-4 right-4 z-10 flex gap-1.5" aria-hidden>
            {slides.map((_, n) => (
              <span key={n} className="h-px w-6 bg-white/50">
                <span className="block h-full bg-white transition-[width] duration-700" style={{ width: n === i ? "100%" : "0%" }} />
              </span>
            ))}
          </div>
        )}
      </div>

      {plate && (
        <div className="mx-[var(--gutter)] flex items-center gap-4 border-b border-line py-3 sm:gap-6">
          <span className="font-display text-[0.95rem] italic tabular-nums text-gold-deep">
            {pad(i + 1)}
            <span className="text-faint"> / {pad(slides.length)}</span>
          </span>
          <span className="hidden h-px w-10 bg-line-strong sm:block" aria-hidden />
          {/* the picture's own description, set as its caption (screen readers already hear it as the alt text) */}
          <p key={i} aria-hidden className="img-develop min-w-0 flex-1 truncate text-[0.62rem] font-semibold uppercase tracking-[0.22em] text-muted">
            {slides[i]?.alt}
          </p>
          {slides.length > 1 && (
            <div className="flex shrink-0" role="group" aria-label="Header pictures">
              {slides.map((_, n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => pick(n)}
                  aria-label={`Show picture ${n + 1} of ${slides.length}`}
                  aria-pressed={n === i}
                  className="group px-1.5 py-3"
                >
                  <span className="block h-px w-8 bg-line-strong transition-colors group-hover:bg-ink/40 sm:w-12">
                    <span className="block h-full bg-ink transition-[width] duration-700 ease-[var(--ease-lux)]" style={{ width: n === i ? "100%" : "0%" }} />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
