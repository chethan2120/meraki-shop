"use client";

import { motion, useInView, type Variants } from "motion/react";
import { createContext, useContext, useRef, type ReactNode, type RefObject } from "react";
import { useReduceAtMount } from "@/components/motion/useReduce";

const ease = [0.22, 1, 0.36, 1] as const;

const RailCtx = createContext<RefObject<HTMLElement | null> | null>(null);
const NO_RAIL: RefObject<HTMLElement | null> = { current: null };

/**
 * A swipeable rail of cards (or the grid it becomes on wider screens). The Reveals inside it
 * start together, with their own delays, once the rail itself is on screen: a card scrolled off
 * to the side of a rail never counts as on screen (the rail clips it), so it would stay
 * invisible until swiped to, and the half-shown next card that invites the swipe would be blank.
 */
export function Rail({
  children, as = "ul", className, ...rest
}: { children: ReactNode; as?: "ul" | "ol" | "div"; className?: string; "aria-label"?: string }) {
  const ref = useRef<HTMLElement>(null);
  const Tag = as as "div";
  return (
    <RailCtx.Provider value={ref}>
      <Tag ref={ref as RefObject<HTMLDivElement>} className={className} {...rest}>{children}</Tag>
    </RailCtx.Provider>
  );
}

/** Fades and lifts content into view once, as it scrolls in (or as its Rail does). */
export function Reveal({
  children, delay = 0, y = 28, className, as = "div", amount = 0.25,
}: { children: ReactNode; delay?: number; y?: number; className?: string; as?: "div" | "section" | "li" | "span" | "p"; amount?: number }) {
  const startShown = useReduceAtMount();
  const rail = useContext(RailCtx);
  const railSeen = useInView(rail ?? NO_RAIL, { once: true, amount: 0.15 });
  const M = motion[as] as typeof motion.div;
  const shown = { opacity: 1, y: 0 };
  return (
    <M
      className={className}
      initial={startShown ? false : { opacity: 0, y }}
      {...(rail ? { animate: railSeen ? shown : undefined } : { whileInView: shown, viewport: { once: true, amount } })}
      transition={{ duration: 1.2, delay, ease }}
    >
      {children}
    </M>
  );
}

/** Staggers its direct <StaggerItem> children. */
export function Stagger({ children, className, gap = 0.08, amount = 0.15 }: { children: ReactNode; className?: string; gap?: number; amount?: number }) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }}
    >
      {children}
    </motion.div>
  );
}

export const itemVariants: Variants = {
  hidden: { opacity: 0, y: 34 },
  show: { opacity: 1, y: 0, transition: { duration: 1.1, ease } },
};

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} variants={itemVariants}>
      {children}
    </motion.div>
  );
}
