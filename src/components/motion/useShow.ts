"use client";

import { useCallback } from "react";
import { useLenis } from "./SmoothScroll";

const GAP = 16;

/**
 * Brings the answer to a tap into view. On a phone it is often above or below the screen, and the tap then looks as if
 * it did nothing. The page moves only as far as it must, and not at all when the answer is already on screen.
 *
 * `find` is called once the page has updated (after `wait` milliseconds, if something has to open first).
 * `need` is how much of the element must be seen, from its top (all of it when left out).
 * Phones and tablets only, unless `wide`.
 */
export function useShow() {
  const lenis = useLenis();
  return useCallback((find: () => Element | null | undefined, { need, wide = false, wait = 0 }: { need?: number; wide?: boolean; wait?: number } = {}) => {
    const go = () => {
      if (!wide && window.innerWidth >= 1024) return;
      const r = find()?.getBoundingClientRect();
      if (!r?.height) return;
      // the header steps aside on the way down and comes back on the way up, so it may be hidden now and shown after
      const header = document.querySelector("header")?.getBoundingClientRect();
      const under = Math.max(0, header?.bottom ?? 0);
      const start = r.top - (header?.height ?? 0) - GAP; // how far to put its top just under the header
      const over = r.top + (need ?? r.height) - window.innerHeight; // how much of it is below the screen
      const by = r.top < under ? start : over > 0 ? Math.min(over + GAP, start) : 0;
      if (Math.abs(by) < 8) return;
      const y = Math.max(0, window.scrollY + by);
      if (lenis) {
        lenis.resize(); // the page may just have changed its height
        lenis.scrollTo(y, { duration: 0.9, force: true });
      } else window.scrollTo(0, y);
    };
    if (wait) setTimeout(go, wait);
    else requestAnimationFrame(go);
  }, [lenis]);
}
