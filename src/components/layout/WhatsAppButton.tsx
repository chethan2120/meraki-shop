"use client";

import { motion, useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import clsx from "clsx";
import { useStore } from "@/lib/store";
import { whatsappFor } from "@/lib/assistant/script";
import { WhatsAppIcon } from "../ui/Icons";

/**
 * A round paper button below the chat launcher (same size, same edge, 12 px apart). WhatsApp's green
 * rises through it on hover. It opens a chat with the shop's number (site.ts) with a message ready
 * to send; on a product page the message names that product. Hidden while the chat panel is open.
 */
export function WhatsAppButton() {
  const { chatOpen, products, viewing } = useStore();
  const reduce = useReducedMotion();
  const pathname = usePathname();
  const onProduct = pathname.startsWith("/product/") || !!viewing; // or a perfume opened in the shop
  const product = useMemo(
    () => viewing ?? (onProduct ? products.find((p) => `/product/${p.slug}` === pathname) ?? null : null),
    [viewing, onProduct, pathname, products],
  );
  if (chatOpen) return null;
  return (
    <motion.a
      data-float
      href={whatsappFor({ pageProduct: product })}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      // `initial` reaches the server HTML, so it must not depend on useReducedMotion(); the reduced
      // version only changes the transition (the scale-in is skipped, the fade stays)
      initial={{ opacity: 0, scale: 0.7 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={reduce ? { duration: 0.2, scale: { duration: 0 } } : { type: "spring", stiffness: 260, damping: 24, delay: 0.3 }}
      // always given (motion adds tabindex to elements with a tap gesture, so leaving it out in the
      // browser alone would differ from the server HTML); with reduced motion the press doesn't scale
      whileTap={{ scale: reduce ? 1 : 0.94 }}
      className={clsx(
        "group fixed right-4 z-[60] grid h-[52px] w-[52px] place-items-center rounded-full border border-line-strong bg-paper text-[#1f9d55] md:right-8 md:h-14 md:w-14",
        "shadow-[0_14px_30px_-16px_rgba(42,27,20,0.55)] transition-[translate,box-shadow,border-color] duration-500 ease-[var(--ease-lux)]",
        "hover:-translate-y-0.5 hover:border-[#25D366] hover:shadow-[0_18px_36px_-16px_rgba(31,157,85,0.6)]",
        // the lowest button; on product pages it sits above the sticky "Buy now" bar on phones and tablets
        onProduct ? "bottom-[88px] lg:bottom-8" : "bottom-4 md:bottom-8",
      )}
    >
      <span aria-hidden className="absolute inset-0 overflow-hidden rounded-full">
        <span className="absolute inset-0 origin-bottom scale-y-0 bg-[#25D366] transition-transform duration-700 ease-[var(--ease-curtain)] group-hover:scale-y-100 group-focus-visible:scale-y-100" />
      </span>
      <WhatsAppIcon size={25} className="relative transition-colors duration-500 group-hover:text-white group-focus-visible:text-white" />
      <span
        aria-hidden
        className="pointer-events-none absolute right-[calc(100%+12px)] top-1/2 -translate-y-1/2 translate-x-1 whitespace-nowrap border border-line bg-paper px-3 py-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-ink opacity-0 shadow-[0_10px_24px_-14px_rgba(42,27,20,0.45)] transition-[opacity,translate] duration-300 ease-[var(--ease-lux)] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
      >
        Chat on WhatsApp
      </span>
    </motion.a>
  );
}
