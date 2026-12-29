"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import { SmartImage, imageRatio } from "../ui/SmartImage";
import { CloseIcon, ZoomIcon, ArrowLeft, ArrowRight } from "../ui/Icons";
import { useLenis } from "../motion/SmoothScroll";

const ease = [0.22, 1, 0.36, 1] as const;
const curtain = [0.76, 0, 0.24, 1] as const;
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The product's photographs, whole: a large frame with a thumbnail rail, each new photo
 * rising over the last like a curtain, and a full-screen view that pans with the pointer.
 * The frame takes the first photo's own shape, and keeps it on a short screen by growing
 * narrower rather than flatter, so no photo loses its top or bottom; a photo of another shape is
 * shown whole inside it, on the ground colour `tone`. `ratio` (an aspect class) is the shape used
 * when a photo's size is not known (a remote file).
 */
export function ProductGallery({
  images, alt, ratio = "aspect-[4/5]", tone,
}: { images: string[]; alt: string; ratio?: string; tone?: string }) {
  const [i, setI] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const [mounted, setMounted] = useState(false);
  const lenis = useLenis();
  const reduce = useReducedMotion();
  const touchX = useRef<number | null>(null);
  const count = images.length;
  const many = count > 1;
  const frame = imageRatio(images[0]) ?? (ratio === "aspect-square" ? 1 : 0.8);
  const fits = (src: string) => { const q = imageRatio(src); return q == null || Math.abs(q - frame) / frame < 0.03; };

  useEffect(() => setMounted(true), []);

  // the other photos load once the first has had the connection to itself, so each is ready when it is chosen
  const [warm, setWarm] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setWarm(true), 1500);
    return () => clearTimeout(t);
  }, []);

  const show = (n: number) => {
    const next = ((n % count) + count) % count;
    if (next === i) return;
    setPrev(i);
    setI(next);
  };
  const go = (d: number) => show(i + d);

  // The page stays still while the zoom view is open.
  useEffect(() => {
    if (!zoom) return;
    lenis?.stop();
    return () => lenis?.start();
  }, [zoom, lenis]);

  useEffect(() => {
    if (!zoom) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(false);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  return (
    <div className="flex flex-col gap-4 md:flex-row md:gap-5">
      {many && (
        <div className="hidden w-[76px] shrink-0 flex-col gap-2.5 md:flex" role="tablist" aria-label="Product photos">
          {images.map((src, n) => (
            <button
              key={src + n}
              type="button"
              role="tab"
              aria-selected={n === i}
              aria-label={`Photo ${n + 1}`}
              onClick={() => show(n)}
              style={{ aspectRatio: frame }}
              className={clsx(
                "relative w-full overflow-hidden outline outline-1 outline-offset-[3px] transition-[opacity,outline-color] duration-500",
                n === i ? "opacity-100 outline-ink" : "opacity-55 outline-transparent hover:opacity-100",
              )}
            >
              <SmartImage src={src} alt="" sizes="80px" tone={tone} className="h-full w-full" />
            </button>
          ))}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div
          className="group relative mx-auto w-full cursor-zoom-in overflow-hidden"
          style={{ backgroundColor: tone, aspectRatio: frame, maxWidth: `calc((100svh - var(--header-h) - 7rem) * ${frame})` }}
          onClick={() => setZoom(true)}
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current == null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            touchX.current = null;
            if (many && Math.abs(dx) > 40) { e.preventDefault(); go(dx < 0 ? 1 : -1); }
          }}
        >
          {images.map((src, n) => {
            const on = n === i;
            const under = n === prev;
            return (
              <motion.div
                key={src + n}
                className="absolute inset-0"
                style={{ zIndex: on ? 2 : under ? 1 : 0 }}
                initial={false}
                animate={{ clipPath: on || under ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)" }}
                transition={{ duration: on && !reduce ? 1.1 : 0, ease: curtain }}
                aria-hidden={!on}
              >
                <motion.div
                  className="h-full w-full"
                  initial={false}
                  animate={{ scale: on || under ? 1 : 1.12 }}
                  transition={{ duration: on && !reduce ? 1.7 : 0, ease }}
                >
                  <SmartImage
                    src={src}
                    alt={on ? `${alt}, photo ${n + 1}` : ""}
                    priority={n === 0}
                    loading={warm ? "eager" : undefined}
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    tone={tone}
                    className="h-full w-full"
                    imgClassName={clsx("transition-transform duration-[1600ms] ease-[var(--ease-lux)] group-hover:scale-[1.035]", !fits(src) && "!object-contain")}
                  />
                </motion.div>
              </motion.div>
            );
          })}

          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setZoom(true); }}
            className="absolute right-3 top-3 z-[3] grid h-10 w-10 place-items-center bg-paper/90 text-ink transition-colors duration-300 hover:bg-paper"
            aria-label="Zoom photo"
          >
            <ZoomIcon size={17} />
          </button>
        </div>

        {many && (
          <div className="mt-4 flex items-center justify-between gap-4">
            <p className="flex items-center gap-3 text-[0.68rem] tabular-nums tracking-[0.2em] text-muted">
              <span className="numeral text-[1.05rem] tracking-normal">{pad(i + 1)}</span>
              <span aria-hidden className="relative h-px w-16 bg-ink/15">
                <motion.span className="absolute inset-y-0 left-0 bg-ink" initial={false} animate={{ width: `${((i + 1) / count) * 100}%` }} transition={{ duration: 0.8, ease }} />
              </span>
              <span>{pad(count)}</span>
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={() => go(-1)} className="grid h-10 w-10 place-items-center border border-line-strong text-ink transition-colors duration-300 hover:border-ink hover:bg-ink hover:text-paper" aria-label="Previous photo">
                <ArrowLeft size={16} />
              </button>
              <button type="button" onClick={() => go(1)} className="grid h-10 w-10 place-items-center border border-line-strong text-ink transition-colors duration-300 hover:border-ink hover:bg-ink hover:text-paper" aria-label="Next photo">
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {mounted && createPortal(
        <AnimatePresence>
          {zoom && (
            <motion.div
              className="fixed inset-0 z-[96] bg-paper"
              role="dialog" aria-modal aria-label="Zoomed photo"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}
              data-lenis-prevent
            >
              <motion.div
                className="absolute inset-0 cursor-zoom-out overflow-hidden"
                onClick={() => setZoom(false)}
                onMouseMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  setOrigin({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
                }}
                initial={{ scale: 0.94 }} animate={{ scale: 1 }} exit={{ scale: 0.97 }} transition={{ duration: 0.8, ease }}
              >
                <div className="mx-auto h-full max-w-[min(100vw,84vh)] transition-transform duration-300 ease-out md:scale-[1.6]" style={{ transformOrigin: `${origin.x}% ${origin.y}%` }}>
                  <SmartImage key={i} src={images[i]} alt={`${alt}, photo ${i + 1}`} sizes="100vw" quality={90} tone="transparent" className="h-full w-full" imgClassName="!object-contain" />
                </div>
              </motion.div>

              <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-4 px-5 py-4 md:px-8 md:py-6">
                <p className="name-caps truncate text-[0.78rem]">{alt}</p>
                <div className="pointer-events-auto flex items-center gap-5">
                  {many && <span className="text-[0.66rem] tabular-nums tracking-[0.22em] text-muted">{pad(i + 1)} / {pad(count)}</span>}
                  <button
                    type="button"
                    autoFocus
                    onClick={() => setZoom(false)}
                    className="grid h-11 w-11 place-items-center border border-line bg-paper transition-colors duration-300 hover:border-ink"
                    aria-label="Close zoom"
                  >
                    <CloseIcon size={18} />
                  </button>
                </div>
              </div>

              {many && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-center justify-center gap-3 px-5 py-5">
                  <button type="button" onClick={() => go(-1)} className="pointer-events-auto grid h-12 w-12 place-items-center border border-line bg-paper transition-colors duration-300 hover:border-ink" aria-label="Previous photo">
                    <ArrowLeft size={18} />
                  </button>
                  <div className="pointer-events-auto hidden gap-2 sm:flex">
                    {images.map((src, n) => (
                      <button
                        key={src + n}
                        type="button"
                        onClick={() => show(n)}
                        aria-label={`Photo ${n + 1}`}
                        aria-current={n === i}
                        className={clsx(
                          "relative h-14 w-14 overflow-hidden outline outline-1 outline-offset-2 transition-[opacity,outline-color] duration-500",
                          n === i ? "opacity-100 outline-ink" : "opacity-50 outline-transparent hover:opacity-100",
                        )}
                      >
                        <SmartImage src={src} alt="" sizes="56px" tone={tone} className="h-full w-full" />
                      </button>
                    ))}
                  </div>
                  <button type="button" onClick={() => go(1)} className="pointer-events-auto grid h-12 w-12 place-items-center border border-line bg-paper transition-colors duration-300 hover:border-ink" aria-label="Next photo">
                    <ArrowRight size={18} />
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
}
