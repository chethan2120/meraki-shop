"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { scentKey } from "@/lib/catalog";
import { bottleCutout } from "@/lib/data/scents";
import type { Product } from "@/lib/types";
import { useLenis } from "../motion/SmoothScroll";
import { Characters } from "./Characters";
import { ScentStage } from "./ScentStage";

/**
 * The stage and the characters under it, which open the same bottles. The open perfume is kept in the page's address
 * (/perfume?scent=osm), so it can be shared, and Back closes it.
 */
export function PerfumeView({ perfumes }: { perfumes: Product[] }) {
  const shown = perfumes.filter(bottleCutout);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(() => Math.max(0, Math.floor((shown.length - 1) / 2)));
  const lenis = useLenis();
  const pushed = useRef(false); // true when opening it added a step to the browser's history

  const list = useRef(shown);
  useEffect(() => { list.current = shown; });

  useEffect(() => {
    const read = () => {
      const key = new URLSearchParams(window.location.search).get("scent");
      const i = key ? list.current.findIndex((p) => scentKey(p) === key.toLowerCase() || p.slug === key) : -1;
      if (i >= 0) setAt(i);
      setOpen(i >= 0);
      if (i < 0) pushed.current = false;
    };
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  const openAt = useCallback((i: number) => {
    const url = `${window.location.pathname}?scent=${scentKey(list.current[i])}`;
    if (new URLSearchParams(window.location.search).has("scent")) window.history.replaceState(null, "", url);
    else {
      window.history.pushState(null, "", url);
      pushed.current = true;
    }
    setAt(i);
    setOpen(true);
    if (window.scrollY < 1) return;
    if (lenis) lenis.scrollTo(0, { duration: 0.9, force: true });
    else window.scrollTo(0, 0);
  }, [lenis]);

  const close = useCallback(() => {
    if (pushed.current) {
      pushed.current = false;
      window.history.back(); // the address goes back, and `read` closes it
    } else window.history.replaceState(null, "", window.location.pathname);
    setOpen(false);
  }, []);

  const meet = useCallback((p: Product) => {
    const i = list.current.findIndex((x) => x.slug === p.slug);
    if (i >= 0) openAt(i);
  }, [openAt]);

  return (
    <>
      {shown.length > 0 && <ScentStage perfumes={shown} open={open} at={at} onOpen={openAt} onClose={close} onAt={setAt} />}
      <Characters perfumes={perfumes} onMeet={meet} />
    </>
  );
}
