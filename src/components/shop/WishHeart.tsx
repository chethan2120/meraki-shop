"use client";

import { motion } from "motion/react";
import clsx from "clsx";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/types";
import { HeartIcon } from "../ui/Icons";

export function WishHeart({ product, className, size = 18 }: { product: Product; className?: string; size?: number }) {
  const { isWished, toggleWish } = useStore();
  const on = isWished(product.id);
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.8 }}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleWish(product); }}
      aria-pressed={on}
      aria-label={on ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
      className={clsx("grid place-items-center bg-paper/90 transition-colors duration-500 hover:bg-paper", on ? "text-burgundy" : "text-ink", className)}
    >
      <motion.span key={String(on)} initial={{ scale: on ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 15 }}>
        <HeartIcon size={size} filled={on} />
      </motion.span>
    </motion.button>
  );
}
