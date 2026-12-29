import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getProduct, getProducts, isRetiredProduct } from "@/lib/api";
import { displayName, familySlug, productType, relatedProducts } from "@/lib/catalog";
import { lookFor } from "@/lib/data/style";
import { ProductDetail } from "@/components/shop/ProductDetail";
import { ProductEnquiry } from "@/components/shop/ProductEnquiry";
import { ProductCard } from "@/components/shop/ProductCard";
import { Eyebrow, SectionHeading } from "@/components/ui/SectionHeading";
import { Stagger, StaggerItem, Reveal } from "@/components/motion/Reveal";
import { SplitText } from "@/components/motion/SplitText";
import { ArrowRight } from "@/components/ui/Icons";

type Params = Promise<{ slug: string }>;

export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return { title: "Product not found" };
  const name = displayName(p);
  if (productType(p) === "perfume") {
    return {
      title: { absolute: `${p.name} — ${p.category} Perfume` },
      // no "free shipping" here: shipping is ₹80 an order
      description: `Buy ${p.name} by Meraki Blends — ${/^[aeiou]/i.test(p.category) ? "an" : "a"} ${p.category.toLowerCase()} fragrance for ${p.collection === "women" ? "her" : "him"}. Long-lasting luxury perfume crafted in India. Delivery across India.`,
      openGraph: { images: [p.image_url] },
    };
  }
  return {
    title: { absolute: `${name} — ${productType(p) === "minis" ? "Perfume Minis" : p.category}` },
    description: `Buy ${name} by Meraki Blends — ${productType(p) === "minis" ? "10 ml eau de parfum minis" : `a ${p.category.toLowerCase()}`} from our store in Nagpur, delivered across India.`,
    openGraph: { images: [p.image_url] },
  };
}

/** Where "More in this family" leads: the shop, filtered the same way (titles from brief 3.2). */
function shopLinkFor(p: NonNullable<Awaited<ReturnType<typeof getProduct>>>) {
  const t = productType(p);
  if (t === "perfume") return { href: `/shop?type=perfume&family=${familySlug(p)}`, label: `${p.category} perfumes` };
  if (t === "minis") return { href: "/shop?type=minis", label: "Perfume minis" };
  if (t === "soaps") return { href: "/shop?type=soaps", label: "Handmade soaps" };
  return { href: "/shop?type=candles", label: "Candles" };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const [p, all] = await Promise.all([getProduct(slug), getProducts()]);
  if (!p) {
    // a soap or candle page from before those lines left the website: send the visitor to the shop
    if (await isRetiredProduct(slug)) redirect("/shop");
    notFound();
  }
  const related = relatedProducts(all, p, 4);
  const name = displayName(p);
  const look = lookFor(p.slug);
  const perfume = productType(p) === "perfume";
  const more = shopLinkFor(p);

  return (
    <>
      <ProductDetail product={p} />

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
