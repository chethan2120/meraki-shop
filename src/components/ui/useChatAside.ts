"use client";

import { useEffect, type RefObject } from "react";

/** On phones and tablets the floating chat buttons step aside while `bar` (a perfume's buy buttons, the scent quiz) is on screen (globals.css). */
export function useChatAside(bar: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = bar.current, root = document.documentElement;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => root.toggleAttribute("data-buying", e.isIntersecting));
    io.observe(el);
    return () => { io.disconnect(); root.removeAttribute("data-buying"); };
  }, [bar]);
}
