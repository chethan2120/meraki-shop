import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { parseShopQuery } from "@/lib/catalog";
import { ShopView } from "@/components/shop/ShopView";
import { ShopFallback } from "@/components/shop/ShopFallback";
import { Reveal } from "@/components/motion/Reveal";
import { ArrowRight } from "@/components/ui/Icons";

type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const q = parseShopQuery(await searchParams);
  const only = q.collection.length === 1 ? q.collection[0] : null;
  if (only === "men")
    return {
      title: { absolute: "Men's Perfumes — Shop Online" },
      // no "free delivery" in these: shipping is ₹80 an order
      description: "Shop Meraki Blends men's colognes and perfumes online. Rich oud, spicy, and fresh fragrances crafted in India. Delivery across India.",
    };
  if (only === "women")
    return {
      title: { absolute: "Women's Perfumes — Shop Online" },
      description: "Shop Meraki Blends women's perfumes online. Long-lasting floral, oud, and fresh fragrances crafted in India. Delivery across India.",
    };
  return {
    title: { absolute: "Shop Luxury Perfumes Online" },
    description: "Shop all Meraki Blends luxury perfumes online. Women's, men's, and unisex fragrances — oud, floral, fresh, and gourmand. Crafted in India, with delivery across India.",
  };
}

export default function ShopPage() {
  return (
    <>
      <Suspense fallback={<ShopFallback />}>
        <ShopView />
      </Suspense>
      {/* at the foot of the shop: bulk orders for companies */}
      <section className="mt-24 border-t border-line bg-champagne md:mt-32">
        <Reveal className="container-lux flex flex-col items-start justify-between gap-7 py-14 md:flex-row md:items-center md:gap-12 md:py-16">
          <div className="max-w-2xl">
            <p className="eyebrow">For companies</p>
            <p className="display t-3 mt-4 text-balance">Perfume and minis in quantity, for gifts to clients and teams, events and Diwali.</p>
          </div>
          <Link href="/bulk-orders" className="btn btn-outline shrink-0">Bulk orders <ArrowRight size={14} /></Link>
        </Reveal>
      </section>
    </>
  );
}
