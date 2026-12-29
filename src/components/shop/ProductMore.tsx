import Link from "next/link";
import type { Product } from "@/lib/types";
import { displayName, familySlug, productType, relatedProducts } from "@/lib/catalog";
import { lookFor } from "@/lib/data/style";
import { ProductEnquiry } from "./ProductEnquiry";
import { ProductCard } from "./ProductCard";
import { Eyebrow, SectionHeading } from "../ui/SectionHeading";
import { Stagger, StaggerItem, Reveal } from "../motion/Reveal";
import { SplitText } from "../motion/SplitText";
import { ArrowRight } from "../ui/Icons";

/** Where "More in this family" leads: the shop, filtered the same way (titles from brief 3.2). */
function shopLinkFor(p: Product) {
  const t = productType(p);
  if (t === "perfume") return { href: `/shop?type=perfume&family=${familySlug(p)}`, label: `${p.category} perfumes` };
  if (t === "minis") return { href: "/shop?type=minis", label: "Perfume minis" };
  if (t === "soaps") return { href: "/shop?type=soaps", label: "Handmade soaps" };
  return { href: "/shop?type=candles", label: "Candles" };
}

/** What follows the details of a product, on its page and where the shop opens a perfume: more like it, and an enquiry. */
export function ProductMore({ product: p, all }: { product: Product; all: Product[] }) {
  const related = relatedProducts(all, p, 4);
  const name = displayName(p);
  const look = lookFor(p.slug);
  const perfume = productType(p) === "perfume";
  const more = shopLinkFor(p);

  return (
    <>
      {related.length > 0 && (
        <section className="container-lux mt-28 md:mt-40">
          <SectionHeading
            index="02"
            eyebrow={perfume ? p.category : productType(p) === "minis" ? "Perfume minis" : p.category}
            title={perfume ? "More in this *family*" : "More like *this*"}
            action={<Link href={more.href} className="link-lux">{more.label} <ArrowRight size={14} /></Link>}
          />
          <Stagger className="mt-14 grid grid-cols-2 gap-x-4 gap-y-14 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-7">
            {related.map((r) => (
              <StaggerItem key={r.id}><ProductCard product={r} /></StaggerItem>
            ))}
          </Stagger>
        </section>
      )}

      {/* Enquire, closed on the bottle's own tint */}
      <section className="container-lux mt-28 md:mt-40">
        <div className="relative overflow-hidden px-6 py-14 sm:px-12 md:py-20 lg:px-16" style={{ backgroundColor: look.tint }}>
          <div aria-hidden className="stripes absolute inset-x-0 top-0 h-1.5 [--stripe:5px]" />
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <Reveal className="mb-7"><Eyebrow index={related.length > 0 ? "03" : "02"}>Enquire</Eyebrow></Reveal>
              <SplitText as="h2" text={`Interested in *${name}*?`} className="display t-2 text-balance" />
              <Reveal delay={0.15}>
                <p className="lead mt-6 max-w-md">Leave your details and we&apos;ll contact you with availability, delivery timelines, and gifting options.</p>
              </Reveal>
            </div>
            <Reveal delay={0.2} className="lg:col-span-6 lg:col-start-7 lg:pt-2">
              <ProductEnquiry productName={name} />
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
