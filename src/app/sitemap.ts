import type { MetadataRoute } from "next";
import { getCategoryTiles, getProducts } from "@/lib/api";
import { business } from "@/lib/data/site";

const PAGES = ["/", "/shop", "/perfume", "/collections", "/why-miraki", "/bulk-orders", "/story", "/locations", "/contact", "/refund-policy", "/privacy-policy", "/terms"];

/** Every public page, each product on sale, and the admin's active product-list categories. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const at = (path: string) => `${business.url}${path === "/" ? "" : path}`;
  const [products, tiles] = await Promise.all([getProducts(), getCategoryTiles()]);
  return [
    ...PAGES.map((p) => ({ url: at(p), changeFrequency: "weekly" as const, priority: p === "/" ? 1 : 0.6 })),
    ...products.map((p) => ({ url: at(`/product/${p.slug}`), changeFrequency: "weekly" as const, priority: 0.8 })),
    ...tiles.filter((t) => t.kind === "product_list").map((t) => ({ url: at(`/shop/category/${t.slug}`), changeFrequency: "weekly" as const, priority: 0.5 })),
  ];
}
