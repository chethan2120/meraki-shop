import type { Metadata } from "next";
import { getCategoryTiles, getHeroEdits, getHomepageMedia, getProducts, tileProducts } from "@/lib/api";
import { byType, filterProducts, formatPrice, lowestPrice, parseShopQuery, perfumesFor, signaturePicks, sortProducts } from "@/lib/catalog";
import { HeroCampaign } from "@/components/home/HeroCampaign";
import { heroScenes } from "@/lib/data/hero";
import { NotesMarquee } from "@/components/home/NotesMarquee";
import { ScentQuiz } from "@/components/home/ScentQuiz";
import { CategoryTiles, type TileView } from "@/components/home/CategoryTiles";
import { PerfumeShowcase } from "@/components/home/PerfumeShowcase";
import { HimHer } from "@/components/home/HimHer";
import { LongLasting } from "@/components/home/LongLasting";
import { OfferBanner } from "@/components/home/OfferBanner";
import { MinisSection } from "@/components/home/MinisSection";
import { SoapCandle } from "@/components/home/SoapCandle";
import { BulkOrders } from "@/components/home/BulkOrders";
import { StorySection } from "@/components/home/StorySection";
import { Faq } from "@/components/home/Faq";
import { Promises } from "@/components/home/Promises";
import { Reviews } from "@/components/home/Reviews";
import { getReviews } from "@/lib/data/reviews";

export const metadata: Metadata = {
  title: { absolute: "Meraki Blends | Long-Lasting Perfume and Minis" },
  description:
    "Eau de parfum for him and for her in 100 ml and 50 ml, made with fine perfume oils that last up to 36 hours, and 10 ml minis in packs you fill. From Meraki Blends, Nagpur, delivered across India, with cash on delivery available. Bulk orders for companies.",
};

export default async function HomePage() {
  const [products, tiles, media, slides] = await Promise.all([getProducts(), getCategoryTiles(), getHomepageMedia(), getHeroEdits()]);

  const reviews = await getReviews(); // none until the client confirms real ones: the section then renders nothing
  const perfumes = byType(products, "perfume");
  const men = perfumesFor(products, "men");
  const women = perfumesFor(products, "women");
  const soaps = byType(products, "soaps");
  const candles = byType(products, "candles");
  const minis = byType(products, "minis");

  // Live count for each admin tile: by its shop filter, its hand-picked list, or "On request" for anchors.
  const tileViews: TileView[] = tiles.map((t) => {
    let count = "On request";
    if (t.kind === "product_list") {
      const n = tileProducts(t, products).length;
      count = `${n} product${n === 1 ? "" : "s"}`;
    } else if (t.kind === "shop_filter") {
      const n = filterProducts(products, parseShopQuery(new URLSearchParams(t.href.split("?")[1] ?? ""))).length;
      count = `${n} product${n === 1 ? "" : "s"}`;
    }
    return { id: t.id, label: t.label, href: t.href, image: t.image_url, count };
  });

  // Soaps and candles are off the website for now (LIVE_TYPES in catalog.ts), so their section
  // shows only if those lines come back; the sections after it are numbered on from what is shown.
  const homeGoods = soaps.length > 0 || candles.length > 0;
  let num = 4; // 01 to 04 come before it
  const next = () => String(++num).padStart(2, "0");
  const idx = { home: homeGoods ? next() : "", bulk: next(), story: next(), faq: next(), promises: next() };

  const pick = (list: typeof products, flag: "featured_soaps" | "featured_candles", n = 4) => {
    const f = list.filter((p) => p[flag]);
    return [...f, ...list.filter((p) => !p[flag])].slice(0, n);
  };

  const notes = Array.from(
    new Set(
      perfumes
        .filter((p) => p.slug !== "sunshine-in-a-bottle") // DVYN's "notes" are mood words (brief, part 6)
        .flatMap((p) => [...p.notes_top, ...p.notes_heart, ...p.notes_base])
        .filter((n) => !/^(aromatic|floral|woody|woods|citrus)$/i.test(n)),
    ),
  );

  // "Made to last" names the three stages of a perfume in Scarlet's notes (the first scene of the hero).
  const scarlet = products.find((p) => p.slug === "seductive");
  const lastingExample = scarlet
    ? { name: scarlet.name.charAt(0) + scarlet.name.slice(1).toLowerCase(), href: `/product/${scarlet.slug}`, notes: [scarlet.notes_top[0] ?? null, scarlet.notes_heart[0] ?? null, scarlet.notes_base[0] ?? null] as [string | null, string | null, string | null] }
    : null;

  return (
    <>
      <HeroCampaign scenes={heroScenes(products, slides)} />
      <div className="py-8 md:py-10"><NotesMarquee notes={notes} /></div>
      <ScentQuiz perfumes={perfumes} />
      <CategoryTiles tiles={tileViews} />
      <OfferBanner offer={media.offer_category} />
      <PerfumeShowcase
        from={formatPrice(lowestPrice(perfumes))}
        lists={{ signature: signaturePicks(products), men: sortProducts(men, "featured"), women: sortProducts(women, "featured") }}
        counts={{ signature: perfumes.length, men: men.length, women: women.length }}
      />
      <HimHer
        items={[
          { key: "men", label: "For him", href: "/shop?collection=men", image: "/images/editorial/midnight-saffron-far.webp", meta: `${men.length} perfumes, from ${formatPrice(lowestPrice(men))}` },
          { key: "women", label: "For her", href: "/shop?collection=women", image: "/images/editorial/scarlet.webp", meta: `${women.length} perfumes, from ${formatPrice(lowestPrice(women))}` },
        ]}
      />
      <LongLasting example={lastingExample} index="03" />
      <OfferBanner offer={media.offer_top} />
      <MinisSection minis={minis} />
      <OfferBanner offer={media.offer_mid} />
      {homeGoods && <SoapCandle soaps={pick(soaps, "featured_soaps")} candles={pick(candles, "featured_candles")} soapCount={soaps.length} candleCount={candles.length} index={idx.home} />}
      <BulkOrders index={idx.bulk} />
      <StorySection video={media.story_video} index={idx.story} />
      <Reviews reviews={reviews} />
      <Faq index={idx.faq} />
      <Promises index={idx.promises} />
    </>
  );
}
