"use client";

import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import clsx from "clsx";
import type { PageHeroSlide } from "@/lib/types";
import { ArtImage } from "./ArtImage";
import { useReduce } from "@/components/motion/useReduce";

/** Cycles through the page's pictures; `prev` stays under the newest so a change never shows an empty frame. */
function useCycle(count: number, interval = 6500) {
  const reduce = useReduce();
  const [i, setI] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  useEffect(() => {
    if (count < 2 || reduce) return;
    const t = setInterval(() => {
      setI((n) => {
        setPrev(n);
        return (n + 1) % count;
      });
    }, interval);
    return () => clearInterval(t);
  }, [count, interval, reduce]);
  return { i, prev };
}

/** One stacked layer of the cycle: on top and fading in, just under it, or parked. */
const layer = (n: number, i: number, prev: number | null, delay = 0) => ({
  className: clsx(
    "absolute inset-0",
    n === i ? "z-[2] opacity-100 transition-opacity duration-[1600ms] ease-[var(--ease-lux)]" : n === prev ? "z-[1] opacity-100" : "z-0 opacity-0",
  ),
  style: n === i ? { transitionDelay: `${delay}ms` } : undefined,
});

/**
 * The page's picture as a tall framed print beside the title, a magazine cover.
 * The panoramas are clean (no words), so a centred crop simply frames the bottle.
 */
export function CoverPicture({ slides, className }: { slides: PageHeroSlide[]; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReduce();
  const { i, prev } = useCycle(slides.length);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);
  return (
    <div ref={ref} className={clsx("frame-marks", className)}>
      <div className="curtain relative aspect-[4/3] overflow-hidden bg-champagne sm:aspect-[16/10] lg:aspect-[4/5]">
        <motion.div className="absolute inset-[-7%_0]" style={reduce ? undefined : { y }}>
          {slides.map((s, n) => (
            <div key={s.image_url + n} aria-hidden={n !== i} {...layer(n, i, prev)}>
              {/* The tall crop reads best from the mid-width file. The 2:1 picture fills a 4:5, 16:10 or 4:3
                  frame (plus the drift room above and below), so it is drawn wider than the frame:
                  sizes asks for that drawn width, not the frame width, so the picture stays sharp. */}
              <ArtImage desktop={s.image_url_tablet} tablet={s.image_url_tablet} mobile={s.image_url_mobile} alt={s.alt} priority={n === 0} loading="eager" sizes="(min-width: 1024px) 110vw, (min-width: 640px) 134vw, 154vw" />
            </div>
          ))}
        </motion.div>
        {slides.length > 1 && <Ticks count={slides.length} i={i} />}
      </div>
    </div>
  );
}

/**
 * One layer of a triptych window. The window's new picture is uncovered from its right edge over the
 * one before it (a wipe, so the perfumes seem to move along the row); the one before stays whole
 * beneath until the wipe ends, and the rest wait, covered, with no transition.
 */
const wipe = (shown: boolean, under: boolean, delay = 0) => ({
  className: clsx(
    "absolute inset-0",
    shown
      ? "z-[2] [clip-path:inset(0_0_0_0)] transition-[clip-path] duration-[1300ms] ease-[var(--ease-curtain)]"
      : under
        ? "z-[1] [clip-path:inset(0_0_0_0)]"
        : "z-0 [clip-path:inset(0_0_0_100%)]",
  ),
  style: shown ? { transitionDelay: `${delay}ms` } : undefined,
});

/**
 * Three tall windows side by side. With three or more pictures, each window frames a whole picture
 * of its own, centred on its bottle (the page heroes are clean scenes with the bottle in the middle),
 * so three perfumes stand side by side; every few seconds they move along one window. With fewer
 * pictures, the windows show one picture as a continuous scene. As the page scrolls, the outer
 * windows drift one way and the middle one the other, like panels of a screen.
 */
export function Triptych({ slides, className }: { slides: PageHeroSlide[]; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReduce();
  const { i, prev } = useCycle(slides.length);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const outer = useTransform(scrollYProgress, [0, 1], [-28, 28]);
  const middle = useTransform(scrollYProgress, [0, 1], [36, -36]);
  const own = slides.length >= 3;
  return (
    <div ref={ref} className={clsx("mx-[var(--gutter)] grid grid-cols-3 gap-2 [--gap:0.5rem] sm:gap-4 sm:[--gap:1rem]", className)}>
      {[0, 1, 2].map((k) => (
        <Panel key={k} k={k} slides={slides} i={i} prev={prev} own={own} drift={reduce ? undefined : k === 1 ? middle : outer} />
      ))}
    </div>
  );
}

function Panel({ k, slides, i, prev, own, drift }: { k: number; slides: PageHeroSlide[]; i: number; prev: number | null; own: boolean; drift?: MotionValue<number> }) {
  const count = slides.length;
  return (
    <motion.div style={drift ? { y: drift } : undefined} className={clsx(k === 1 && "translate-y-6 sm:translate-y-10")}>
      <div className="curtain relative aspect-[2/3] overflow-hidden bg-champagne sm:aspect-[3/4] lg:aspect-square" style={{ "--wait": `${0.1 + k * 0.14}s` } as CSSProperties}>
        {own ? (
          // window k shows picture i + k: the 2:1 mid file, cropped from its sides only, so the bottle
          // in its middle stays whole from cap to base; it is drawn about twice as wide as it is tall
          slides.map((s, n) => {
            const shown = n === (i + k) % count;
            return (
              <div key={s.image_url + n} aria-hidden={!shown} {...wipe(shown, prev !== null && n === (prev + k) % count, k * 160)}>
                <ArtImage
                  desktop={s.image_url_tablet ?? s.image_url}
                  tablet={s.image_url_tablet}
                  mobile={s.image_url_mobile}
                  alt={s.alt}
                  priority={n === k}
                  loading="eager"
                  sizes="(min-width: 1024px) 62vw, (min-width: 640px) 84vw, 92vw"
                />
              </div>
            );
          })
        ) : (
          // each window shows its third of one picture: the picture spans all three windows and the gaps,
          // so the three together are about 3:1 on a laptop (the wide file) and 2:1 on a phone (the mid file)
          <div className="absolute inset-y-0" style={{ width: "calc(300% + 2 * var(--gap))", left: `calc(${-k} * (100% + var(--gap)))` }}>
            {slides.map((s, n) => (
              <div key={s.image_url + n} aria-hidden={k > 0 || n !== i} {...layer(n, i, prev, k * 160)}>
                <ArtImage desktop={s.image_url} tablet={s.image_url_tablet} mobile={s.image_url_mobile} alt={k === 0 ? s.alt : ""} priority={n === 0} loading="eager" sizes="100vw" />
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function Ticks({ count, i }: { count: number; i: number }) {
  return (
    <div className="absolute bottom-4 right-4 z-10 flex gap-1.5" aria-hidden>
      {Array.from({ length: count }, (_, n) => (
        <span key={n} className="h-px w-6 bg-white/50">
          <span className="block h-full bg-white transition-[width] duration-700" style={{ width: n === i ? "100%" : "0%" }} />
        </span>
      ))}
    </div>
  );
}
