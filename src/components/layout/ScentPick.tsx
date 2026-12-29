"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { useStore } from "@/lib/store";
import { displayName, isLiveProduct, productType } from "@/lib/catalog";
import { lookFor } from "@/lib/data/style";
import { SmartImage } from "../ui/SmartImage";
import { ArrowRight } from "../ui/Icons";
import type { Product } from "@/lib/types";

/**
 * "Scent of the hour": a perfume for the visitor's time of day, chosen from each perfume's own
 * "Best for" words (Daytime, Evening, Date nights…). The order turns daily, so a returning visitor
 * meets another bottle. Worked out in the browser only, since the hour is the visitor's.
 */
const SLOTS = [
  { from: 5, to: 11, label: "Morning pick", night: false, tags: ["daytime", "daily wear", "casual outings", "spring/summer", "summer", "warm weather", "outdoors", "day & night", "all seasons", "travel"] },
  { from: 11, to: 17, label: "Afternoon pick", night: false, tags: ["daytime", "summer", "beach & vacations", "outdoors", "travel", "casual outings", "daily wear", "warm weather"] },
  { from: 17, to: 22, label: "Evening pick", night: true, tags: ["evening", "parties", "special occasions", "formal occasions", "date nights", "day & night"] },
  { from: 22, to: 29, label: "Late-night pick", night: true, tags: ["date nights", "evening", "cooler weather", "cooler seasons", "fall/winter"] },
];

const bestFor = (p: Product) =>
  (p.short_description?.match(/Best For:\s*(.+)$/i)?.[1] ?? "").split("•").map((s) => s.trim().toLowerCase()).filter(Boolean);

export interface ScentPick {
  label: string;
  night: boolean;
  picks: Product[];
}

export function useScentPick(): ScentPick | null {
  const { products } = useStore();
  const [now, setNow] = useState<{ hour: number; day: number } | null>(null);

  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setNow({ hour: d.getHours(), day: Math.floor((d.getTime() - d.getTimezoneOffset() * 60_000) / 86_400_000) });
    };
    tick();
    const t = setInterval(tick, 60_000);
    return () => clearInterval(t);
  }, []);

  return useMemo(() => {
    if (!now) return null;
    const h = now.hour < 5 ? now.hour + 24 : now.hour;
    const slot = SLOTS.find((s) => h >= s.from && h < s.to) ?? SLOTS[0];
    const perfumes = products.filter((p) => productType(p) === "perfume" && isLiveProduct(p) && p.image_url);
    const fit = perfumes.filter((p) => bestFor(p).some((t) => slot.tags.includes(t)));
    const list = fit.length ? fit : perfumes;
    if (!list.length) return null;
    const start = now.day % list.length;
    return { label: slot.label, night: slot.night, picks: [...list.slice(start), ...list.slice(0, start)] };
  }, [now, products]);
}

function TimeIcon({ night }: { night: boolean }) {
  return night ? (
    <svg aria-hidden viewBox="0 0 16 16" width="11" height="11" fill="currentColor"><path d="M10.9 1.2a6.6 6.6 0 1 0 3.9 9.9A5.6 5.6 0 0 1 10.9 1.2Z" /></svg>
  ) : (
    <svg aria-hidden viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
      <circle cx="8" cy="8" r="3" fill="currentColor" stroke="none" />
      <path d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3 3l1.1 1.1M11.9 11.9 13 13M3 13l1.1-1.1M11.9 4.1 13 3" />
    </svg>
  );
}

/** The pick as one short line for the dark bar above the header: thumbnail, time of day, name. */
export function ScentPickLink({ pick, product, className }: { pick: ScentPick; product: Product; className?: string }) {
  const name = displayName(product);
  return (
    <Link
      href={`/product/${product.slug}`}
      aria-label={`${pick.label}: ${name}`}
      className={clsx("group/pick inline-flex items-center gap-2 whitespace-nowrap text-paper", className)}
    >
      <SmartImage
        loading="eager"
        src={product.image_url}
        alt=""
        sizes="48px"
        tone={lookFor(product.slug).tint}
        className="h-[22px] w-[22px] shrink-0 rounded-[3px] ring-1 ring-gold-light/40"
        imgClassName="!object-contain transition-transform duration-700 group-hover/pick:scale-110"
      />
      <span className="flex items-center gap-1.5 text-gold-light"><TimeIcon night={pick.night} />{pick.label}</span>
      <span aria-hidden className="text-gold-light/70">·</span>
      <em className="font-display text-[0.86rem] font-normal normal-case not-italic tracking-[0.04em] sm:text-[0.92rem]">{name}</em>
      <ArrowRight size={11} className="text-gold-light transition-transform duration-500 group-hover/pick:translate-x-1" />
    </Link>
  );
}
