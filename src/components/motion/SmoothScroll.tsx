"use client";

import Lenis from "lenis";
import { MotionConfig, useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

const LenisCtx = createContext<Lenis | null>(null);
export const useLenis = () => useContext(LenisCtx);

/** Site-wide inertial smooth scrolling (Lenis), with hash-link and route-change handling. */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null);
  const raf = useRef<number>(0);
  const pathname = usePathname();

  // the scripts are running: stand down the safety net in the layout
  useEffect(() => {
    (window as unknown as { __merakiReady?: boolean }).__merakiReady = true;
    document.documentElement.classList.remove("motion-failsafe");
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Anchors on the same page glide there. The gap under the header comes from each
    // target's CSS scroll-margin, which Lenis reads, so no extra offset is added here.
    const l = new Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true, anchors: { duration: 1.2 } });
    setLenis(l);
    const loop = (t: number) => {
      l.raf(t);
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf.current);
      l.destroy();
      setLenis(null);
    };
  }, []);

  // Back and Forward keep the place the visitor was at, so mark those navigations.
  const popped = useRef(false);
  const shownPath = useRef(pathname);
  useEffect(() => { shownPath.current = pathname; }, [pathname]);
  useEffect(() => {
    // Back within one page (an anchor, a perfume opened on /perfume) is not a new page: nothing to keep
    const onPop = () => { popped.current = window.location.pathname !== shownPath.current; };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // New page: start at the top, or land on the #hash target.
  useEffect(() => {
    if (popped.current) {
      popped.current = false;
      return;
    }
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) {
      const t = setTimeout(() => (lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : window.scrollTo(0, 0)), 0);
      return () => clearTimeout(t);
    }
    // Land at once: a glide through a whole page from the top reads as lag. Look again once late
    // pictures and fonts have settled, unless the visitor has scrolled away in the meantime.
    let landed = -1;
    const land = () => {
      const el = document.getElementById(id);
      if (!el) return;
      const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
      const y = Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY - margin));
      if (Math.abs(window.scrollY - y) > 2) {
        if (lenis) {
          // Lenis re-measures the page a moment after it changes; until then it would cap
          // the jump at the old page's height, so measure now
          lenis.resize();
          lenis.scrollTo(y, { immediate: true, force: true });
        } else window.scrollTo(0, y);
      }
      landed = window.scrollY;
    };
    const t1 = setTimeout(land, 60);
    const t2 = setTimeout(() => landed >= 0 && Math.abs(window.scrollY - landed) < 4 && land(), 900);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, lenis]);

  // For visitors who ask for reduced motion, every motion animation finishes at once: things
  // still appear and disappear, they just don't move. MotionConfig writes nothing into the HTML,
  // so it can use the real setting from the first render.
  const reduce = useReducedMotion() ?? false;

  return (
    <LenisCtx.Provider value={lenis}>
      <MotionConfig skipAnimations={reduce}>{children}</MotionConfig>
    </LenisCtx.Provider>
  );
}
