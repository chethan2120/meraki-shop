"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { SmartImage } from "./SmartImage";
import { PlayIcon } from "./Icons";

/**
 * An admin-uploaded film: silent and looping, it plays only while it is on screen.
 * Films with a soundtrack get a small "Sound" switch. With no film, the poster drifts slowly.
 * Visitors who prefer reduced motion get a play button instead of autoplay.
 */
export function FilmFrame({
  video, poster, alt, className, sound = false, rounded, children, tone,
}: {
  video: string | null; poster: string; alt: string; className?: string; sound?: boolean; rounded?: string;
  children?: React.ReactNode; tone?: string;
}) {
  // the reduced-motion setting is known only in the browser: wait until mounted, so the first
  // render matches the server's HTML (otherwise React throws a hydration error)
  const prefersReduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const reduce = mounted && !!prefersReduce;
  const ref = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [asked, setAsked] = useState(false);

  useEffect(() => {
    const v = ref.current;
    const el = box.current;
    // effects run only in the browser, so the setting itself can be read here
    if (!v || !el || (prefersReduce && !asked)) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (v.preload === "none") v.preload = "auto";
          v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
        } else {
          v.pause();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [prefersReduce, asked, video]);

  return (
    <div ref={box} className={clsx("relative overflow-hidden", rounded, className)} style={{ backgroundColor: tone ?? "var(--color-champagne)" }}>
      {video ? (
        <>
          <SmartImage src={poster} alt="" sizes="(max-width: 1024px) 90vw, 40vw" className={clsx("absolute inset-0 h-full w-full transition-opacity duration-700", playing && "opacity-0")} />
          <video
            ref={ref}
            className="absolute inset-0 h-full w-full object-cover"
            src={video}
            muted={muted}
            loop
            playsInline
            preload="none"
            aria-label={alt}
            onPlaying={() => setPlaying(true)}
          />
          {reduce && !asked && (
            <button
              onClick={() => { setAsked(true); ref.current?.play().then(() => setPlaying(true)).catch(() => {}); }}
              className="absolute inset-0 grid place-items-center"
              aria-label={`Play film: ${alt}`}
            >
              <span className="grid h-16 w-16 place-items-center rounded-full bg-paper/90 text-ink"><PlayIcon size={20} /></span>
            </button>
          )}
          {sound && (
            <button
              onClick={() => setMuted((m) => !m)}
              aria-pressed={!muted}
              aria-label={muted ? "Turn the sound on" : "Turn the sound off"}
              className="absolute bottom-3 right-3 z-10 flex items-center gap-2 bg-paper/90 px-3 py-2 text-[0.58rem] font-semibold uppercase tracking-[0.22em] text-ink transition-colors hover:bg-paper"
            >
              <SoundBars on={!muted} />
              {muted ? "Sound off" : "Sound on"}
            </button>
          )}
        </>
      ) : (
        <motion.div
          className="absolute inset-0"
          animate={reduce ? { scale: 1.04 } : { scale: [1.04, 1.12, 1.04] }}
          transition={reduce ? { duration: 0 } : { duration: 22, repeat: Infinity, ease: "easeInOut" }}
        >
          <SmartImage src={poster} alt={alt} sizes="(max-width: 1024px) 100vw, 50vw" className="h-full w-full" />
        </motion.div>
      )}
      {children}
    </div>
  );
}

function SoundBars({ on }: { on: boolean }) {
  return (
    <span aria-hidden className="flex h-3 items-end gap-[2px]">
      {[0.5, 1, 0.7, 0.9].map((h, i) => (
        <span
          key={i}
          className="w-[2px] bg-ink"
          style={{ height: on ? `${h * 100}%` : "25%", transition: "height .4s", animation: on ? `bars 0.9s ${i * 0.12}s ease-in-out infinite alternate` : undefined }}
        />
      ))}
      <style>{`@keyframes bars{from{transform:scaleY(.35)}to{transform:scaleY(1)}}`}</style>
    </span>
  );
}
