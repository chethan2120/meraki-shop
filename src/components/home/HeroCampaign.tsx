"use client";

import Image from "next/image";
import Link from "next/link";
import { useInView, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import clsx from "clsx";
import type { HeroScene } from "@/lib/data/hero";
import { ArrowRight } from "../ui/Icons";
import { ArtImage } from "../ui/ArtImage";
import s from "./HeroCampaign.module.css";

const DURATION = 7; // seconds each scene stays while the slideshow plays
const pad = (n: number) => String(n).padStart(2, "0");
const FLOAT_SIZES = "(min-width: 1440px) 48vw, (min-width: 1024px) 60vw, (min-width: 640px) 72vw, 94vw";
type SceneState = "on" | "under" | "off";

/**
 * The homepage campaign: five scenes that cross-fade, each a photograph with its words beside it.
 * Above it, one small line on the perfume oils (up to 36 hours on skin).
 * Plays on its own, and holds while the pointer or keyboard focus is on it, while it is off screen
 * and while the tab is hidden. Taking over (arrows, dots, a swipe) stops the slideshow, as does the
 * pause button; play starts it again. With reduced motion it starts paused.
 * The progress line of the current dot is the timer: when it fills, the next scene comes in.
 */
export function HeroCampaign({ scenes }: { scenes: HeroScene[] }) {
  const count = scenes.length;
  const [i, setI] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [warm, setWarm] = useState(false);
  const [intro, setIntro] = useState(true);
  const cur = useRef(0);
  const ref = useRef<HTMLElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const touch = useRef<{ x: number; y: number; id: number } | null>(null);
  const swiped = useRef(false);
  const inView = useInView(ref, { amount: 0.35 });
  const reduce = !!useReducedMotion();

  const go = useCallback(
    (k: number) => {
      const n = ((k % count) + count) % count;
      if (n === cur.current) return;
      setPrev(cur.current);
      cur.current = n;
      setI(n);
      setWarm(true);
      setIntro(false);
    },
    [count],
  );
  /** The visitor takes over: show that scene and stop the slideshow. */
  const take = useCallback((k: number) => { setPlaying(false); go(k); }, [go]);

  // the other scenes' photographs load once the first is on screen
  useEffect(() => {
    const t = setTimeout(() => setWarm(true), 1200);
    const vis = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => { clearTimeout(t); document.removeEventListener("visibilitychange", vis); };
  }, []);

  // with reduced motion the slideshow waits for the play button
  useEffect(() => { if (reduce) setPlaying(false); }, [reduce]);

  // the old scene stays beneath the new one until the new one has fully come in
  useEffect(() => {
    if (prev === null) return;
    const t = setTimeout(() => setPrev(null), 1100);
    return () => clearTimeout(t);
  }, [prev, i]);

  if (!count) return null;

  const auto = playing && count > 1;
  const running = auto && !held && !hidden && inView;
  const scene = scenes[i];

  const onTabsKey = (e: React.KeyboardEvent) => {
    const step: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    let k: number | null = null;
    if (e.key in step) k = cur.current + step[e.key];
    else if (e.key === "Home") k = 0;
    else if (e.key === "End") k = count - 1;
    if (k === null) return;
    e.preventDefault();
    const n = ((k % count) + count) % count;
    take(n);
    tabs.current[n]?.focus();
  };

  return (
    <>
    <h1 className="sr-only">Meraki Blends: eau de parfum and perfume minis</h1>
    <section ref={ref} aria-roledescription="carousel" aria-label="Featured perfumes" className={s.hero}>
      <div className={s.wrap}>
        <div
          className={clsx(s.stage, intro && s.intro)}
          onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHeld(false); }}
          onPointerDown={(e) => { if (e.pointerType !== "mouse") touch.current = { x: e.clientX, y: e.clientY, id: e.pointerId }; }}
          onPointerCancel={() => { touch.current = null; }}
          onPointerUp={(e) => {
            const t = touch.current;
            touch.current = null;
            if (!t || t.id !== e.pointerId) return;
            const dx = e.clientX - t.x;
            const dy = e.clientY - t.y;
            if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
            swiped.current = true;
            setTimeout(() => { swiped.current = false; }, 400);
            take(cur.current + (dx < 0 ? 1 : -1));
          }}
          onClickCapture={(e) => {
            // a swipe that ends on a link must not also follow it
            if (swiped.current) { e.preventDefault(); e.stopPropagation(); }
          }}
        >
          {scenes.map((sc, k) => (
            <Scene
              key={sc.id}
              scene={sc}
              index={k}
              count={count}
              state={k === i ? "on" : k === prev ? "under" : "off"}
              first={k === 0}
              load={k === 0 || warm}
            />
          ))}

          {count > 1 && (
            <div className={clsx(s.controls, !auto && s.still)} style={{ "--ctl": scene.colors.ink } as CSSProperties}>
              <p className={s.count} aria-hidden>
                <span className={s.countNow}>{pad(i + 1)}</span>
                <span className={s.countAll}>/ {pad(count)}</span>
              </p>
              <div role="tablist" aria-label="Choose a slide" className={s.dots} onKeyDown={onTabsKey}>
                {scenes.map((sc, k) => (
                  <button
                    key={sc.id}
                    ref={(el) => { tabs.current[k] = el; }}
                    type="button"
                    role="tab"
                    id={`hero-tab-${sc.id}`}
                    aria-controls={`hero-scene-${sc.id}`}
                    aria-selected={k === i}
                    aria-label={`${sc.name}, slide ${k + 1} of ${count}`}
                    title={sc.name}
                    tabIndex={k === i ? 0 : -1}
                    onClick={() => take(k)}
                    className={s.dot}
                  >
                    <span className={s.track} aria-hidden>
                      {k === i && (
                        <span
                          key={`${i}-${auto}`}
                          className={s.fill}
                          style={{ animationDuration: `${DURATION}s`, animationPlayState: running ? "running" : "paused" }}
                          onAnimationEnd={() => go(cur.current + 1)}
                        />
                      )}
                    </span>
                  </button>
                ))}
              </div>
              <div className={s.buttons}>
                <button type="button" className={s.round} aria-label="Previous slide" onClick={() => take(cur.current - 1)}>
                  <Chevron flip />
                </button>
                <button
                  type="button"
                  className={s.round}
                  aria-label={auto ? "Pause the slideshow" : "Play the slideshow"}
                  onClick={() => setPlaying((v) => !v)}
                >
                  {auto ? <PauseGlyph /> : <PlayGlyph />}
                </button>
                <button type="button" className={s.round} aria-label="Next slide" onClick={() => take(cur.current + 1)}>
                  <Chevron />
                </button>
              </div>
            </div>
          )}
          <p className="sr-only" aria-live={auto ? "off" : "polite"} aria-atomic="true">
            Slide {i + 1} of {count}: {scene.name}
          </p>
        </div>
      </div>
    </section>
    </>
  );
}

function Scene({ scene, index, count, state, first, load }: {
  scene: HeroScene; index: number; count: number; state: SceneState; first: boolean; load: boolean;
}) {
  const c = scene.colors;
  const style = {
    "--ground": c.ground,
    "--solid": c.solid,
    "--ink": c.ink,
    "--soft": c.soft,
    "--accent": c.accent,
    "--r": scene.photo.w / scene.photo.h,
    "--focus-d": scene.focus?.desktop,
    "--focus-m": scene.focus?.mobile,
  } as CSSProperties;
  const d = (n: number) => ({ "--d": n }) as CSSProperties;
  const lines = scene.title.split("\n");
  const off = state !== "on";

  const photo = (sizes: string) =>
    load ? (
      <Image
        src={scene.photo.src}
        alt={scene.photo.alt}
        fill
        sizes={sizes}
        quality={90}
        priority={first}
        fetchPriority={first ? "high" : "low"}
        className={s.img}
      />
    ) : null;

  return (
    <div
      id={`hero-scene-${scene.id}`}
      role="tabpanel"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${count}: ${scene.name}`}
      aria-hidden={off}
      inert={off}
      data-state={state}
      data-layout={scene.layout}
      data-tone={scene.tone}
      className={s.scene}
      style={style}
    >
      <div className={s.media}>
        {scene.layout === "cover" && (
          <div className={clsx(s.photo, s.cover)}>
            {load && (
              // The photograph fills the frame, so it is drawn wider than the frame wherever the frame is
              // narrower than the photograph: `sizes` asks for that drawn width, not the frame's.
              <ArtImage
                desktop={scene.photo.src}
                tablet={scene.photo.src}
                mobile={scene.phonePhoto?.src ?? scene.photo.src}
                alt={scene.photo.alt}
                sizes="(min-width: 1024px) 125vw, (min-width: 640px) 115vw, 100vw"
                quality={88}
                priority={first}
                loading={first ? "eager" : undefined}
                className={s.img}
              />
            )}
          </div>
        )}
        {scene.layout === "float" && (
          <>
            {scene.glow && load && (
              <div aria-hidden className={s.halo}>
                <Image src={scene.glow} alt="" fill unoptimized priority={first} className={s.img} />
              </div>
            )}
            <div className={clsx(s.photo, s.box, s.float)}>{photo(FLOAT_SIZES)}</div>
          </>
        )}
        {scene.layout === "prints" && (
          <>
            {scene.second && load && (
              <div className={s.print + " " + s.printSecond} style={{ "--r2": scene.second.crop.ratio, "--focus2": scene.second.crop.focus } as CSSProperties}>
                <Image src={scene.second.src} alt={scene.second.alt} fill sizes="(min-width: 1024px) 26vw, 1px" quality={85} loading="lazy" className={s.img} />
              </div>
            )}
            <div className={clsx(s.photo, s.print, s.printMain)}>{photo("(min-width: 1024px) 30vw, 70vw")}</div>
          </>
        )}
        {c.scrim && <span aria-hidden className={s.scrim} style={{ background: c.scrim }} />}
      </div>

      <div className={s.copy}>
        <p className={clsx(s.kicker, s.reveal)} style={d(0)}>{scene.kicker}</p>
        <h2 className={clsx(s.title, s.reveal)} style={d(1)}>
          {lines.map((l, k) => (
            <span key={k} className={s.line}>{l}{k < lines.length - 1 ? " " : ""}</span>
          ))}
        </h2>
        <p className={clsx(s.tagline, s.reveal)} style={d(2)}>{scene.tagline}</p>
        <span aria-hidden className={clsx(s.rule, s.reveal)} style={d(3)} />
        <p className={clsx(s.text, s.reveal)} style={d(3)}>{scene.text}</p>
        {scene.facts.length > 0 && (
          <dl className={clsx(s.facts, s.reveal)} style={d(4)}>
            {scene.facts.map((f) => (
              <div key={f.label}>
                <dt className={s.factLabel}>{f.label}</dt>
                <dd className={s.factValue}>{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className={clsx(s.actions, s.reveal)} style={d(5)}>
          <Link href={scene.cta.href} className={clsx("btn", s.cta)}>
            {scene.cta.label} <ArrowRight size={15} />
          </Link>
          {scene.alt.external ? (
            <a href={scene.alt.href} target="_blank" rel="noopener noreferrer" className={clsx("link-lux", s.alt)}>
              {scene.alt.label} <ArrowRight size={14} />
            </a>
          ) : (
            <Link href={scene.alt.href} className={clsx("link-lux", s.alt)}>
              {scene.alt.label} <ArrowRight size={14} />
            </Link>
          )}
          {scene.meta && <p className={s.meta}>{scene.meta}</p>}
        </div>
      </div>
    </div>
  );
}

function Chevron({ flip }: { flip?: boolean }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="m9 5.5 6.5 6.5L9 18.5" />
    </svg>
  );
}

function PauseGlyph() {
  return (
    <svg width="11" height="12" viewBox="0 0 10 12" aria-hidden>
      <rect x="1.25" y="0.5" width="1.8" height="11" fill="currentColor" />
      <rect x="6.95" y="0.5" width="1.8" height="11" fill="currentColor" />
    </svg>
  );
}

function PlayGlyph() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
      <path d="M2.5 1.2v9.6L10.6 6 2.5 1.2Z" fill="currentColor" />
    </svg>
  );
}
