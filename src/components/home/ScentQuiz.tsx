"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import clsx from "clsx";
import { useStore } from "@/lib/store";
import { formatPrice, hasSizes, optionLabel, sizeLabel } from "@/lib/catalog";
import { NEAR, PERSONAS, WHEN, WHO, spokenName, type When, type Who } from "@/lib/data/quiz";
import { bottleCutout, characterOf, lineUp, scentNotes } from "@/lib/data/scents";
import { lookFor } from "@/lib/data/style";
import type { Product } from "@/lib/types";
import { BagIcon } from "../ui/Icons";
import { useChatAside } from "../ui/useChatAside";
import { useReduce } from "../motion/useReduce";
import { useShow } from "../motion/useShow";
import { CARD, ScentArt } from "./ScentArt";
import s from "./ScentQuiz.module.css";

const ease = [0.22, 1, 0.36, 1] as const;
const LEAVE = 0.18; // seconds: an answered question goes at once, so the next is never waited for
const BIG = "(min-width: 1024px) 380px, 230px";
const GROUNDS = ["#ffe48f", "#bfe4fb", "#ffdbe0"];

const bottle = (p: Product) => bottleCutout(p) ?? p.image_url;

/**
 * "Find your scent in 3 taps": who it is for, when it is worn, and a personality. All the bottles stand below; the
 * ones that no longer match step back after every tap, until one perfume is left with the reason it was chosen,
 * its sizes, prices and Add to cart. Every perfume can be reached, and nothing moves until a visitor taps.
 */
export function ScentQuiz({ perfumes }: { perfumes: Product[] }) {
  const reduce = useReduce();
  const show = useShow();
  const [who, setWho] = useState<Who | null>(null);
  const [when, setWhen] = useState<When | null>(null);
  const [me, setMe] = useState<number | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  useChatAside(body); // on a phone the chat buttons would lie over the cards

  /** The answers of each path, with their perfumes. One that is off the website gives its place to the nearest. */
  const paths = useMemo(() => {
    const find = (slug: string) => perfumes.find((p) => p.slug === slug);
    const of = (a: Who, b: When) => PERSONAS[a][b].flatMap((x) => { const p = find(x.slug) ?? find(NEAR[x.slug]); return p ? [{ ...x, product: p }] : []; });
    return { women: { day: of("women", "day"), evening: of("women", "evening") }, men: { day: of("men", "day"), evening: of("men", "evening") } };
  }, [perfumes]);
  const line = useMemo(() => {
    const reached = new Set(Object.values(paths).flatMap((x) => [...x.day, ...x.evening]).map((x) => x.product.slug));
    return lineUp(perfumes).filter((p) => reached.has(p.slug));
  }, [perfumes, paths]);

  if (line.length < 2) return null;

  const people = who && when ? paths[who][when] : [];
  const chosen = me === null ? null : people[me];
  const step = chosen ? 4 : when ? 3 : who ? 2 : 1;
  const left = new Set((step === 1 ? line : step === 2 ? [...paths[who!].day, ...paths[who!].evening].map((x) => x.product) : people.map((x) => x.product)).map((p) => p.slug));
  const look = chosen && lookFor(chosen.product.slug);
  const ground = look ? look.bright : GROUNDS[step - 1];

  const go = (set: () => void) => {
    moved.current = true;
    set();
    // on a phone the next question may start above the screen
    show(() => body.current, { wait: LEAVE * 1000 + 90 });
  };
  const back = () => go(() => (step === 3 ? setWhen(null) : setWho(null)));
  const again = () => go(() => { setMe(null); setWhen(null); setWho(null); });

  const said = [who && WHO.find((x) => x.value === who)!.label, when && WHEN.find((x) => x.value === when)!.label].filter(Boolean).join(", ");
  const panel = { initial: reduce ? false : ({ opacity: 0, y: 18 } as const), animate: { opacity: 1, y: 0 }, exit: { opacity: 0, transition: { duration: reduce ? 0 : LEAVE } }, transition: { duration: 0.5, ease } };

  return (
    <section aria-labelledby="scent-quiz" className={s.quiz} style={{ backgroundColor: GROUNDS[0] }}>
      {/* the next colour fades in over the last one: flat layers, so nothing in the section is drawn again */}
      <AnimatePresence initial={false}>
        <motion.div key={ground} aria-hidden className={s.ground} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { delay: 0.5, duration: 0.01 } }} transition={{ duration: reduce ? 0 : 0.5, ease }} style={{ backgroundColor: ground }} />
      </AnimatePresence>

      <div ref={body} className={clsx("container-lux", s.body)}>
        <AnimatePresence mode="wait" initial={false}>
          {chosen ? (
            <motion.div key="answer" {...panel} className={s.answerWrap}>
              <Answer
                key={chosen.product.slug + me}
                product={chosen.product}
                near={perfumes.find((p) => p.slug === NEAR[chosen.product.slug])}
                why={chosen.slug === chosen.product.slug ? chosen.why(spokenName(chosen.product)) : characterOf(chosen.product).line}
                art={chosen.art}
                onAgain={again}
              />
            </motion.div>
          ) : (
            <motion.div key={step} {...panel} className={s.ask}>
              <div>
                <h2 id="scent-quiz" className={s.small}>Find your scent in 3 taps</h2>
                <Question moved={moved}>{["Who is the perfume for?", "When will you wear it?", "What is your personality?"][step - 1]}</Question>
                <p className="sr-only">Question {step} of 3</p>
                <div aria-hidden className={s.steps}>{[1, 2, 3].map((n) => <i key={n} data-on={n <= step || undefined} />)}</div>
                {step > 1 && (
                  <p className={s.said}>
                    <span>You chose <b>{said}</b></span>
                    <button type="button" onClick={back}>Go back</button>
                  </p>
                )}
              </div>

              {step === 1 && (
                <div className={s.pair}>
                  {WHO.map((x) => {
                    const p = line.find((y) => y.slug === x.bottle) ?? line.find((y) => y.collection === x.value);
                    if (!p || !(paths[x.value].day.length || paths[x.value].evening.length)) return null;
                    return (
                      <button key={x.value} type="button" onClick={() => go(() => setWho(x.value))} className={clsx(s.card, s.tall, s.who)} style={{ backgroundColor: x.value === "women" ? "#ffb3c1" : "#8fd0f7" }}>
                        <span className={s.say}>{x.label}</span>
                        <Image src={bottle(p)} alt="" width={640} height={960} sizes="(min-width: 1024px) 200px, 120px" className={s.whoBottle} />
                      </button>
                    );
                  })}
                </div>
              )}
              {step === 2 && (
                <div className={s.pair}>
                  {WHEN.filter((x) => paths[who!][x.value].length).map((x) => (
                    <button key={x.value} type="button" onClick={() => go(() => setWhen(x.value))} className={clsx(s.card, s.tall, x.value === "evening" && s.night)} style={{ backgroundColor: CARD[x.art] }}>
                      <span className={s.say}>{x.label}</span>
                      <span className={s.sign}>{x.line}</span>
                      <ScentArt name={x.art} className={s.art} />
                    </button>
                  ))}
                </div>
              )}
              {step === 3 && (
                <div className={s.four}>
                  {people.map((x, i) => (
                    <button key={x.say} type="button" onClick={() => go(() => setMe(i))} className={clsx(s.card, s.person)} style={{ backgroundColor: CARD[x.art] }}>
                      <span className={s.say}>{x.say}</span>
                      <span className={s.sign}>{x.sign}</span>
                      <ScentArt name={x.art} className={s.art} />
                    </button>
                  ))}
                  {/* the possible answers load while the visitor chooses, so the bottle is there at once */}
                  <div hidden>{[...left].map((slug) => <Image key={slug} src={bottle(line.find((p) => p.slug === slug)!)} alt="" width={640} height={960} sizes={BIG} loading="eager" />)}</div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {!chosen && (
            <motion.div key="line" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: reduce ? 0 : LEAVE } }} transition={{ duration: 0.4, delay: LEAVE }}>
              <div aria-hidden className={s.line} style={{ "--n": line.length, "--half": Math.ceil(line.length / 2) } as CSSProperties}>
                {line.map((p, i) => (
                  <span key={p.slug} data-out={!left.has(p.slug) || undefined} style={{ transitionDelay: `${i * 22}ms` }}>
                    <Image src={bottle(p)} alt="" width={640} height={960} sizes="96px" />
                  </span>
                ))}
              </div>
              <p className={s.foot}>
                <span aria-live="polite" className={s.count}>{left.size} {left.size === 1 ? "perfume" : "perfumes"}{step > 1 && " left"}</span>
                <span>{["Answer 3 questions, and one is yours.", "Two more taps.", "One more tap."][step - 1]}</span>
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

/** The question. After a tap the focus moves to the new one, so a keyboard or a screen reader goes on from there. */
function Question({ children, moved }: { children: ReactNode; moved: React.RefObject<boolean> }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (moved.current) ref.current?.focus({ preventScroll: true }); }, [moved]);
  return <h3 ref={ref} tabIndex={-1} className={s.question}>{children}</h3>;
}

function Answer({ product: p, near, why, art, onAgain }: { product: Product; near?: Product; why: string; art: Parameters<typeof ScentArt>[0]["name"]; onAgain: () => void }) {
  const { addToCart } = useStore();
  const title = useRef<HTMLHeadingElement>(null);
  const [sel, setSel] = useState(() => Math.max(0, p.size_options.findIndex((o) => o.price_aed === p.price_aed)));
  useEffect(() => title.current?.focus({ preventScroll: true }), []);

  const name = spokenName(p);
  const soldOut = p.stock_qty <= 0;
  // 100 ml first, then 50 ml, as everywhere
  const sizes = p.size_options.map((o, i) => ({ o, i })).sort((a, b) => (b.o.ml ?? 0) - (a.o.ml ?? 0));

  return (
    <div className={s.answer} style={{ "--glow": lookFor(p.slug).glow } as CSSProperties}>
      <Link href={`/product/${p.slug}`} aria-label={`${name}: full details`} className={s.stand}>
        <Image src={bottle(p)} alt={`${name} eau de parfum bottle`} width={640} height={960} sizes={BIG} loading="eager" className={s.big} />
        <ScentArt name={art} className={s.token} />
      </Link>
      <div className={s.words}>
        <p className={s.small}>For your personality, we suggest</p>
        <h2 id="scent-quiz" ref={title} tabIndex={-1} className={clsx(s.name, name.length > 9 && s.long)}>{name}</h2>
        <p className={s.character}>{characterOf(p).who}</p>
        <p className={s.why}>{why}</p>
        <ul aria-label="What it smells of" className={s.notes}>{scentNotes(p).map((n) => <li key={n.place + n.name}>{n.name}</li>)}</ul>

        <div className={s.buy}>
          {hasSizes(p) ? (
            <div role="radiogroup" aria-label="Size" className={s.sizes}>
              {sizes.map(({ o, i }) => (
                <button key={i} type="button" role="radio" aria-checked={i === sel} onClick={() => setSel(i)} className={s.size}>
                  <span>{optionLabel(o, p.size_unit)}</span> <b>{formatPrice(o.price_aed)}</b>
                </button>
              ))}
            </div>
          ) : (
            <p className={s.size}><span>{sizeLabel(p)}</span> <b>{formatPrice(p.price_aed)}</b></p>
          )}
          <button type="button" disabled={soldOut} onClick={() => addToCart(p, sel)} className="btn btn-primary">
            {soldOut ? "Sold out" : <><BagIcon size={16} /> Add to cart</>}
          </button>
        </div>

        <p className={s.more}>
          {near && <span>Also close: <Link href={`/product/${near.slug}`} >{spokenName(near)}</Link></span>}
          <Link href={`/product/${p.slug}`} >Full details</Link>
          <button type="button" onClick={onAgain}>Start again</button>
        </p>
      </div>
    </div>
  );
}
