import type { PackScent, Product } from "./types";
import { displayName, optionLabel, sizeLabel } from "./catalog";

/**
 * The shopping cart, kept in this browser. A line holds only what was chosen (product, size, the perfumes of a
 * minis pack, how many); its name, picture and price always come from the live catalogue, so a price changed in
 * the admin is right in the cart too.
 */
export interface CartLine {
  slug: string;
  /** The bottle size, or null for a product with one size only. */
  ml: number | null;
  qty: number;
  /** A minis pack: the perfumes chosen for it. */
  pack?: PackScent[];
}

/** One product as it goes to checkout: from the cart, or from Buy now with a quantity of 1. */
export interface CheckoutItem {
  product: Product;
  optionIndex: number;
  qty: number;
  pack?: PackScent[];
}

export interface CartItem extends CheckoutItem {
  key: string;
}

/** The most bottles of one kind, and in one order (the store's database allows 20 to an order). */
export const LINE_MAX = 10;
export const ORDER_MAX = 20;

const packKey = (pack?: PackScent[]) => (pack ?? []).map((s) => `${s.product_id}*${s.qty}`).sort().join("+");
export const lineKey = (l: CartLine) => [l.slug, l.ml ?? "", packKey(l.pack)].join("|");

export function toLine(p: Product, optionIndex: number, qty: number, pack?: PackScent[]): CartLine {
  return { slug: p.slug, ml: p.size_options[optionIndex]?.ml ?? null, qty, ...(pack?.length ? { pack } : {}) };
}

/** How many of a product one line can hold: never more than there are in stock. */
export const lineMax = (p: Product) => Math.max(0, Math.min(LINE_MAX, p.stock_qty));

/** The saved lines matched with the catalogue. A product or size no longer on sale is left out. */
export function resolveCart(lines: CartLine[], products: Product[]): CartItem[] {
  return lines.flatMap((l) => {
    const product = products.find((p) => p.slug === l.slug);
    if (!product || product.stock_qty <= 0) return [];
    const at = l.ml == null ? 0 : product.size_options.findIndex((o) => o.ml === l.ml);
    if (at < 0) return [];
    return [{ key: lineKey(l), product, optionIndex: at, qty: Math.min(Math.max(1, Math.round(l.qty) || 1), lineMax(product)), pack: l.pack }];
  });
}

/** What the browser kept, with anything unreadable dropped. */
export function readLines(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((l): l is CartLine => !!l && typeof l === "object" && typeof l.slug === "string" && Number.isFinite(l.qty) && (l.ml == null || Number.isFinite(l.ml)));
}

export const unitPrice = (i: CheckoutItem) => i.product.size_options[i.optionIndex]?.price_aed ?? i.product.price_aed;
export const itemSize = (i: CheckoutItem) => {
  const o = i.product.size_options[i.optionIndex];
  return (o ? optionLabel(o, i.product.size_unit) : "") || sizeLabel(i.product);
};
export const unitsIn = (items: CheckoutItem[]) => items.reduce((n, i) => n + i.qty, 0);
export const subtotalOf = (items: CheckoutItem[]) => items.reduce((n, i) => n + unitPrice(i) * i.qty, 0);

/** The cart in words, for a WhatsApp message: "OSM, 100 ml × 2". */
export const cartText = (items: CheckoutItem[]) =>
  items
    .map((i) => {
      const scents = i.pack?.length ? ` (${i.pack.map((s) => (s.qty > 1 ? `${s.qty} × ${s.name}` : s.name)).join(", ")})` : "";
      return `• ${[displayName(i.product), itemSize(i)].filter(Boolean).join(", ")}${scents} × ${i.qty}`;
    })
    .join("\n");
