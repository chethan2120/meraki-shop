"use client";

import { motion, useInView, useScroll, useTransform } from "motion/react";
import { useRef, type ReactNode } from "react";
import { useReduce, useReduceAtMount } from "@/components/motion/useReduce";
import { LoadAhead } from "./loadAhead";

/** Moves its content slower or faster than the page as it scrolls past. */
export function Parallax({ children, speed = 0.15, className }: { children: ReactNode; speed?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReduce();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [`${-speed * 100}%`, `${speed * 100}%`]);
  return (
    <div ref={ref} className={className}>
      <motion.div style={reduce ? undefined : { y }} className="h-full w-full">
        {children}
      </motion.div>
    </div>
  );
}

/**
 * A picture that unveils like a curtain drawn upward, settling from a slight zoom (6%).
 * `from` picks the edge the curtain leaves from.
 *
 * The scroll trigger watches the outer box, which is never clipped: Chrome counts an element
 * that is fully clipped by its own clip-path as off screen, so a curtain that watched itself
 * would never open.
 */
export function ImageReveal({ children, className, delay = 0, from = "bottom" }: { children: ReactNode; className?: string; delay?: number; from?: "bottom" | "left" | "right" | "top" }) {
  const reduce = useReduce();
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.2 });
  const near = useInView(ref, { once: true, margin: "700px 0px" });
  const startShown = useReduceAtMount();
  const start = { bottom: "inset(100% 0% 0% 0%)", top: "inset(0% 0% 100% 0%)", left: "inset(0% 100% 0% 0%)", right: "inset(0% 0% 0% 100%)" }[from];
  const open = seen || !!reduce;
  return (
    <div ref={ref} className={className}>
      <motion.div
        className="h-full w-full"
        initial={startShown ? false : { clipPath: start }}
        animate={open ? { clipPath: "inset(0% 0% 0% 0%)" } : undefined}
        transition={{ duration: 1.1, delay, ease: [0.76, 0, 0.24, 1] }}
      >
        <motion.div
          className="h-full w-full"
          initial={startShown ? false : { scale: 1.06 }}
          animate={open ? { scale: 1 } : undefined}
          transition={{ duration: 1.5, delay, ease: [0.22, 1, 0.36, 1] }}
        >
          <LoadAhead.Provider value={near}>{children}</LoadAhead.Provider>
        </motion.div>
      </motion.div>
    </div>
  );
}
