"use client";

import { useState } from "react";
import type { Product } from "@/lib/types";
import { useLenis } from "../motion/SmoothScroll";
import { ScentStage } from "./ScentStage";

/** The line-up at the top of the shop. A bottle opens right here, and the shop shows its details below (ShopView). */
export function ShopLine({ perfumes, open, onOpen, onClose, sel, onSel }: {
  /** Which one is open, or -1. */
  perfumes: Product[]; open: number; onOpen: (p: Product) => void; onClose: () => void; sel: number; onSel: (i: number) => void;
}) {
  const [front, setFront] = useState(() => (open >= 0 ? open : Math.max(0, Math.floor((perfumes.length - 1) / 2))));
  const lenis = useLenis();
  if (!perfumes.length) return null;

  const openAt = (i: number) => {
    setFront(i);
    onOpen(perfumes[i]);
    if (window.scrollY < 1) return;
    if (lenis) lenis.scrollTo(0, { duration: 0.8, force: true });
    else window.scrollTo(0, 0);
  };
  const toDetails = () => {
    const el = document.getElementById("details");
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { duration: 1.1 });
    else el.scrollIntoView();
  };
  return (
    <ScentStage
      perfumes={perfumes} open={open >= 0} at={open >= 0 ? open : Math.min(front, perfumes.length - 1)}
      onOpen={openAt} onClose={onClose} onAt={setFront} shop={{ sel, onSel, toDetails }}
    />
  );
}
