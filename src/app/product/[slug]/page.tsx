import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getProduct, getProducts, isRetiredProduct } from "@/lib/api";
import { productMeta } from "@/lib/product-meta";
import { ProductDetail } from "@/components/shop/ProductDetail";
import { ProductMore } from "@/components/shop/ProductMore";

type Params = Promise<{ slug: string }>;

export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  return p ? productMeta(p) : { title: "Product not found" };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const [p, all] = await Promise.all([getProduct(slug), getProducts()]);
  if (!p) {
    // a soap or candle page from before those lines left the website: send the visitor to the shop
    if (await isRetiredProduct(slug)) redirect("/shop");
    notFound();
  }

  return (
    <>
      <ProductDetail product={p} />
      <ProductMore product={p} all={all} />
    </>
  );
}
