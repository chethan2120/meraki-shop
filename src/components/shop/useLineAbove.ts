import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FILTER_KEYS, queryToString, type ShopQuery } from "@/lib/catalog";

export const filtered = (q: ShopQuery) => !!q.q || FILTER_KEYS.some((k) => q[k].length > 0);

/** Filters ticked while the line-up stood above them, and whether Back or Forward is what opens the shop now. */
const ticked = new Set<string>();
let wentBack = false;
// `capture`: heard before Next.js draws the page the visitor goes back to
if (typeof window !== "undefined") window.addEventListener("popstate", () => { wentBack = window.location.pathname === "/shop"; }, { capture: true });

/**
 * Whether the line-up of perfumes stands above the shop. It does on Shop all; a link to one part of the shop (For him,
 * Minis, a search) opens straight on its products. Filters ticked on the page never add or remove it, so nothing jumps
 * under the pointer, and Back to such a page finds it as tall as it was. Call `ticking` with each filter set on the page.
 */
export function useLineAbove(query: ShopQuery) {
  const now = queryToString(query);
  const [line, setLine] = useState(() => !filtered(query) || (wentBack && ticked.has(now)));
  const shown = useRef(now);
  const own = useRef<string | null>(null);

  useLayoutEffect(() => {
    const before = shown.current;
    if (before === now) return;
    shown.current = now;
    // set on this page. Quick ticks can arrive together, so the last one settles it; one ticked and unticked at once
    // (own is what was shown already) never arrives, and must not be taken for the next change.
    if (own.current !== null && own.current !== before) {
      if (own.current === now) own.current = null;
      return;
    }
    own.current = null;
    setLine(!filtered(query) || (wentBack && ticked.has(now)));
  }, [now, query]);

  // once the page is drawn: the next change is a link unless Back says otherwise
  useEffect(() => { wentBack = false; });

  const ticking = (next: ShopQuery) => {
    const to = queryToString(next);
    if (to === shown.current && own.current === null) return;
    own.current = to;
    if (line) ticked.add(to);
    else ticked.delete(to);
  };
  return { line, ticking };
}
