import type { Metadata } from "next";
import type { Product } from "./types";
import { displayName, productType } from "./catalog";

/** A product's title, search description and share picture. */
export function productMeta(p: Product): Metadata {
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
