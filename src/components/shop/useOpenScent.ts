import { useSearchParams } from "next/navigation";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { scentKey } from "@/lib/catalog";
import type { Product } from "@/lib/types";

const inAddress = () => new URLSearchParams(window.location.search).get("scent");

/**
 * The perfume opened in the line-up above the shop. It is kept in the shop's address (/shop?scent=osm), so it can be
 * shared, a reload keeps it, and Back closes it.
 */
export function useOpenScent(perfumes: Product[]) {
  const key = useSearchParams().get("scent");
  const [want, setWant] = useState(key);
  const pushed = useRef(false); // true when opening it added a step to the browser's history

  // Back, Forward and links into the shop. The browser's own address is the newest (quick steps arrive together).
  useLayoutEffect(() => {
    const now = inAddress();
    if (!now) pushed.current = false;
    setWant(now);
  }, [key]);

  const at = want ? perfumes.findIndex((p) => scentKey(p) === want.toLowerCase() || p.slug === want) : -1;

  const open = useCallback((p: Product) => {
    const q = new URLSearchParams(window.location.search);
    const already = q.has("scent");
    q.set("scent", scentKey(p));
    if (already) window.history.replaceState(null, "", `/shop?${q}`);
    else {
      window.history.pushState(null, "", `/shop?${q}`);
      pushed.current = true;
    }
    setWant(scentKey(p));
  }, []);

  const close = useCallback(() => {
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    } else {
      const q = new URLSearchParams(window.location.search);
      q.delete("scent");
      window.history.replaceState(null, "", `/shop${q.size ? `?${q}` : ""}`);
    }
    setWant(null);
  }, []);

  return { at, open, close };
}
