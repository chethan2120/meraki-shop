"use client";

import clsx from "clsx";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useStore } from "@/lib/store";
import { parseShopQuery } from "@/lib/catalog";
import { bottleCutout, lineUp } from "@/lib/data/scents";
import { StageIntro } from "../perfume/parts";
import stage from "../perfume/stage.module.css";
import { ProductCardSkeleton } from "./ProductCard";
import { filtered } from "./useLineAbove";

/**
 * Shown while the shop loads or reads its filters: on Shop all the line-up's empty stage, its words already in place,
 * then the masthead's outline and the first cards.
 * The shop page uses it inside its Suspense boundary, and `app/shop/(all)/loading.tsx` shows it at once
 * when a visitor clicks through to the shop.
 */
export function ShopFallback() {
  return (
    <>
      {/* it reads the address, which is not known while the site is built: a boundary of its own */}
      <Suspense fallback={null}><EmptyStage /></Suspense>
      <div className="container-lux pt-8 md:pt-12">
        <div className="skeleton h-2.5 w-36" />
        <div className="skeleton mt-10 h-[clamp(2.5rem,5.6vw,5.6rem)] w-2/3 max-w-xl md:mt-14" />
        <div className="mt-10 border-b border-line md:mt-14" />
        <p className="pt-8 text-[0.64rem] font-semibold uppercase tracking-[0.26em] text-muted lg:pt-10">Loading products…</p>
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-14 sm:gap-x-6 lg:grid-cols-3 lg:gap-x-7 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      </div>
    </>
  );
}

function EmptyStage() {
  const { products } = useStore();
  const params = useSearchParams();
  if (filtered(parseShopQuery(new URLSearchParams(params.toString())))) return null;
  const bottles = lineUp(products).filter((p) => bottleCutout(p)).length;
  if (!bottles) return null;
  return (
    <div className={clsx(stage.stage, "max-lg:min-h-svh")}>
      <div className={stage.head}><StageIntro n={bottles} as="p" /></div>
    </div>
  );
}
