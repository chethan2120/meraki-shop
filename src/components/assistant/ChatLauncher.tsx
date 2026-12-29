"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import type { Ref } from "react";
import clsx from "clsx";

/**
 * The chat's round launcher: the Meraki emblem on dark chocolate, ringed in gold, at the bottom right, just above the
 * WhatsApp button. It stays mounted while the chat is open (hidden and inert), so focus can return to
 * it when the chat closes. On product pages both sit higher on phones and tablets, above the sticky
 * "Buy now" bar.
 */
export function ChatLauncher({
  ref, hidden, unread, raised, onOpen,
}: {
  ref?: Ref<HTMLButtonElement>; hidden: boolean; unread: boolean; raised: boolean; onOpen: () => void;
}) {
  // useReducedMotion() differs between the server and the browser's first render, so it never decides
  // markup or `initial` (both reach the server HTML): only `animate` and `transition`, which run after.
  const reduce = useReducedMotion();
  return (
    <motion.div
      data-float
      inert={hidden}
      initial={{ opacity: 0, scale: 0.7 }}
      animate={hidden ? { opacity: 0, scale: reduce ? 1 : 0.7 } : { opacity: 1, scale: 1 }}
      transition={reduce ? { duration: 0.2, scale: { duration: 0 } } : { type: "spring", stiffness: 260, damping: 24, delay: hidden ? 0 : 0.2 }}
      className={clsx(
        "fixed right-4 z-[60] md:right-8",
        // the WhatsApp button below is 52 px tall on phones and 56 px from md: a 12 px gap above it
        raised ? "bottom-[152px] md:bottom-[156px] lg:bottom-[100px]" : "bottom-[80px] md:bottom-[100px]",
        hidden && "pointer-events-none",
      )}
    >
      <button
        ref={ref}
        type="button"
        onClick={onOpen}
        aria-label={unread ? "Open chat assistant, new reply" : "Open chat assistant"}
        aria-haspopup="dialog"
        // the faint paper halo keeps the dark circle clear of dark pictures (the home hero); on paper it disappears
        className="group relative grid h-[52px] w-[52px] place-items-center rounded-full bg-ink text-gold-light shadow-[0_0_0_3px_rgb(251_247_240/0.32),0_16px_34px_-14px_rgba(42,27,20,0.7)] ring-1 ring-gold/70 transition-[translate,box-shadow,background-color] duration-500 ease-[var(--ease-lux)] hover:-translate-y-0.5 hover:bg-[#35231a] hover:shadow-[0_0_0_3px_rgb(251_247_240/0.45),0_22px_40px_-16px_rgba(42,27,20,0.75)] md:h-14 md:w-14"
      >
        <span aria-hidden className="absolute inset-[4px] rounded-full border border-gold/30 transition-colors duration-500 group-hover:border-gold/60" />
        <Image src="/brand/emblem.webp" alt="" width={265} height={289} sizes="60px" quality={90} className="relative h-[27px] w-auto transition-transform duration-500 ease-[var(--ease-lux)] group-hover:scale-110 md:h-[30px]" />
        {unread && (
          <span aria-hidden className="absolute right-0 top-0 h-3.5 w-3.5 rounded-full bg-burgundy ring-2 ring-paper">
            <span className="absolute inset-0 rounded-full bg-burgundy/60 motion-safe:animate-ping motion-safe:[animation-duration:2.4s] motion-safe:[animation-iteration-count:3] motion-reduce:hidden" />
          </span>
        )}
        <span
          aria-hidden
          className="pointer-events-none absolute right-[calc(100%+12px)] top-1/2 -translate-y-1/2 translate-x-1 whitespace-nowrap border border-line bg-paper px-3 py-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-ink opacity-0 shadow-[0_10px_24px_-14px_rgba(42,27,20,0.45)] transition-[opacity,translate] duration-300 ease-[var(--ease-lux)] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
        >
          Need help?
        </span>
      </button>
    </motion.div>
  );
}
