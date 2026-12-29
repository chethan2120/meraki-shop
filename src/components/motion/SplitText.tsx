"use client";

import { motion } from "motion/react";
import clsx from "clsx";
import { Fragment } from "react";
import { useReduceAtMount } from "@/components/motion/useReduce";

/**
 * Words rise out of a mask, one after another. Use for display headings.
 * Wrap words in asterisks to set them in the gold italic accent: "Born from *passion* and soul".
 */
export function SplitText({
  text, className, delay = 0, as = "h2", stagger = 0.055, immediate = false,
}: { text: string; className?: string; delay?: number; as?: "h1" | "h2" | "h3" | "p" | "span"; stagger?: number; immediate?: boolean }) {
  const startShown = useReduceAtMount();
  const Tag = as;
  const plain = text.replace(/\*/g, "");
  const words = text.split(" ");
  const anim = immediate ? { animate: "show" } : { whileInView: "show", viewport: { once: true, amount: 0.4 } };
  let italic = false;
  return (
    <Tag className={clsx(className)} aria-label={plain}>
      <motion.span
        aria-hidden
        className="inline"
        initial={startShown ? false : "hidden"}
        {...anim}
        variants={{ hidden: {}, show: { transition: { staggerChildren: stagger, delayChildren: delay } } }}
      >
        {words.map((raw, i) => {
          const opens = raw.startsWith("*");
          const closes = raw.endsWith("*") && raw.length > 1;
          if (opens) italic = true;
          const isItalic = italic;
          if (closes) italic = false;
          const w = raw.replace(/\*/g, "");
          return (
            <Fragment key={i}>
              <span className="inline-block overflow-hidden pb-[0.14em] -mb-[0.14em] align-bottom">
                <motion.span
                  className={clsx("inline-block", isItalic && "italic-accent")}
                  variants={{
                    hidden: { y: "108%" },
                    show: { y: "0%", transition: { duration: 1.15, ease: [0.22, 1, 0.36, 1] } },
                  }}
                >
                  {w}
                </motion.span>
              </span>
              {i < words.length - 1 && " "}
            </Fragment>
          );
        })}
      </motion.span>
    </Tag>
  );
}
