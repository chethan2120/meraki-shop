"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";

/**
 * Swiping the wheel of bottles sideways on a touch screen. The wheel follows the finger (one CSS variable, set at most
 * once a frame), and letting go moves on by one bottle, or by more after a long or quick swipe. Up-and-down swipes stay the page's
 * own (touch-action: pan-y). Returns a function that says whether the tap just made was really the end of a swipe.
 */
export function useDragSwipe(wheel: RefObject<HTMLDivElement | null>, step: (by: number) => void) {
  const stepRef = useRef(step);
  useEffect(() => { stepRef.current = step; }, [step]);
  const moved = useRef(false);

  useEffect(() => {
    const el = wheel.current;
    const zone = el?.parentElement;
    if (!el || !zone) return;
    let id = -1, from = 0, began = 0, dx = 0, raf = 0;
    const draw = () => { raf = 0; el.style.setProperty("--drag", `${dx}px`); };
    const down = (e: PointerEvent) => {
      moved.current = false;
      if (e.pointerType === "mouse" || !e.isPrimary || window.innerWidth >= 1024) return;
      id = e.pointerId; from = e.clientX; began = e.timeStamp; dx = 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      dx = e.clientX - from;
      if (!moved.current && Math.abs(dx) > 8) {
        moved.current = true;
        el.removeAttribute("data-free");
        zone.setPointerCapture(id);
      }
      if (moved.current && !raf) raf = requestAnimationFrame(draw);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      cancelAnimationFrame(raf);
      raf = 0;
      el.setAttribute("data-free", "");
      el.style.setProperty("--drag", "0px");
      if (!moved.current || e.type === "pointercancel") return;
      const speed = dx / Math.max(1, e.timeStamp - began); // px each millisecond
      const pull = dx + speed * 140;
      const one = zone.clientWidth * 0.46;
      if (Math.abs(pull) > 42) stepRef.current(-Math.sign(pull) * Math.min(3, Math.max(1, Math.round(Math.abs(pull) / one))));
    };
    zone.addEventListener("pointerdown", down);
    zone.addEventListener("pointermove", move);
    zone.addEventListener("pointerup", up);
    zone.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf);
      zone.removeEventListener("pointerdown", down);
      zone.removeEventListener("pointermove", move);
      zone.removeEventListener("pointerup", up);
      zone.removeEventListener("pointercancel", up);
    };
  }, [wheel]);

  return useCallback(() => {
    const was = moved.current;
    moved.current = false;
    return was;
  }, []);
}
