import type { Product, SizeOption } from "./types";

/* ------------------------------------------------------------------ */
/* Classification                                                      */
/* ------------------------------------------------------------------ */

export type ProductType = "perfume" | "minis" | "soaps" | "candles";

export function productType(p: Product): ProductType {
  if (p.shop_line === "soaps") return "soaps";
  if (p.shop_line === "candles") return "candles";
  if ((p.size_ml ?? 0) <= 10 || /mini/i.test(p.name)) return "minis";
  return "perfume";
}

const ALL_TYPE_OPTIONS: { value: ProductType; label: string }[] = [
  { value: "perfume", label: "Perfumes" },
  { value: "minis", label: "Minis" },
  { value: "soaps", label: "Soaps" },
  { value: "candles", label: "Candles" },
];

/**
 * The product lines on sale on the website. The client has taken soaps and candles off the site
 * (December 2026). Their products stay in the catalogue data: adding a line back to this list
 * shows it again in the shop and its filters, search, the menus and footer, the home page, the
 * collections and Why Meraki pages, /soaps, the product pages and the chat.
 */
export const LIVE_TYPES: readonly ProductType[] = ["perfume", "minis"];
export const isLiveType = (t: ProductType) => LIVE_TYPES.includes(t);
export const isLiveProduct = (p: Product) => isLiveType(productType(p));
/** False for a link to a shop line that is off the website, such as /shop?type=soaps. */
export function linksToLiveType(href: string): boolean {
  const t = /[?&]type=([a-z]+)/.exec(href)?.[1];
  return !t || !ALL_TYPE_OPTIONS.some((o) => o.value === t) || isLiveType(t as ProductType);
}

export const TYPE_OPTIONS = ALL_TYPE_OPTIONS.filter((o) => isLiveType(o.value));

export const FOR_OPTIONS = [
  { value: "men", label: "For him" },
  { value: "women", label: "For her" },
  { value: "unisex", label: "Unisex" },
] as const;

/** Price ranges, tested against the price a card shows (a perfume's 100 ml price). */
export const PRICE_OPTIONS = [
  { value: "under-500", label: "Under ₹500", min: 0, max: 499 },
  { value: "500-999", label: "₹500 to ₹999", min: 500, max: 999 },
  { value: "1000-1499", label: "₹1,000 to ₹1,499", min: 1000, max: 1499 },
  { value: "1500-plus", label: "₹1,500 and above", min: 1500, max: Infinity },
] as const;

export const FAMILY_OPTIONS = [
  { value: "floral", label: "Floral" },
  { value: "fresh-citrus", label: "Fresh & Citrus" },
  { value: "gourmand", label: "Gourmand" },
  { value: "oud-amber", label: "Oud & Amber" },
  { value: "spicy-resinous", label: "Spicy & Resinous" },
] as const;

export const SKIN_OPTIONS = [
  { value: "all-skin-types", label: "All skin types" },
  { value: "oily-skin", label: "Oily skin" },
  { value: "dry-skin", label: "Dry skin" },
  { value: "body-face", label: "Body & face" },
  { value: "sensitive-skin", label: "Sensitive skin" },
] as const;

export const STYLE_OPTIONS = [
  { value: "boat", label: "Boat candles" },
  { value: "bouquet", label: "Bouquets" },
  { value: "diya", label: "Diyas" },
  { value: "urli", label: "Urlis" },
  { value: "shell", label: "Shell candles" },
  { value: "jar", label: "Jar candles" },
  { value: "floating", label: "Floating candles" },
  { value: "tea-light", label: "Tea lights" },
  { value: "other", label: "Other candles" },
] as const;

export const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "newest", label: "Newest first" },
  { value: "name", label: "Name: A to Z" },
] as const;

export const slugify = (s: string) =>
  s.toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** The word a perfume goes by in an address: MIDNIGHT SAFFRON → "midnight-saffron". */
export const scentKey = (p: Product) => slugify(p.name);
export const familySlug = (p: Product) => (productType(p) === "perfume" ? slugify(p.category) : null);
export const skinSlug = (p: Product) => (productType(p) === "soaps" && p.concentration ? slugify(p.concentration) : null);

export function candleStyle(p: Product): string | null {
  if (productType(p) !== "candles") return null;
  const c = p.category.toLowerCase();
  if (c.includes("boat")) return "boat";
  if (c.includes("bouquet")) return "bouquet";
  if (c.includes("diya")) return "diya";
  if (c.includes("urli")) return "urli";
  if (c.includes("coconut")) return "other";
  if (c.includes("shell")) return "shell";
  if (c.includes("jar")) return "jar";
  if (c.includes("floating")) return "floating";
  if (c.includes("tea light")) return "tea-light";
  return "other";
}

/* ------------------------------------------------------------------ */
/* Display helpers                                                     */
/* ------------------------------------------------------------------ */

const inr = new Intl.NumberFormat("en-IN");
export const formatPrice = (n: number) => `₹${inr.format(Math.round(n))}`;

/**
 * For money the server charged or will charge (the checkout summary and order totals): whole rupees
 * look exactly as formatPrice shows them, and paise show when there are any (₹719.20, not ₹719).
 */
const inrUpTo2 = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const inrPaise = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const formatAmount = (n: number) => {
  const r = Math.round(n * 100) / 100;
  return `₹${Number.isInteger(r) ? inrUpTo2.format(r) : inrPaise.format(r)}`;
};

export const displayName = (p: Product) => (p.pack_label ? `${p.name} (${p.pack_label})` : p.name);

export const toTitle = (s: string) =>
  s.length > 3 && s === s.toUpperCase()
    ? s.toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase())
    : s;

export function optionLabel(o: SizeOption, unit: Product["size_unit"]): string {
  if (o.flower_count) return `${o.flower_count} flowers`;
  if (o.size_tier) return o.size_tier[0].toUpperCase() + o.size_tier.slice(1);
  if (o.ml) return `${o.ml} ${unit === "gm" ? "g" : "ml"}`;
  return "";
}

/** The size a product is shown in first: the option at its listed price (price_aed), else the first. */
export function defaultOption(p: Product): SizeOption | null {
  return p.size_options.find((o) => o.price_aed === p.price_aed) ?? p.size_options[0] ?? null;
}

/** Minis: the number of bottles in the pack ("Pack of 12" → 12). Null for anything else. */
export function packSize(p: Product): number | null {
  if (productType(p) !== "minis") return null;
  const n = Number(p.pack_label?.match(/(\d+)/)?.[1]);
  return n > 1 ? n : null;
}

export function sizeLabel(p: Product): string | null {
  const t = productType(p);
  if (t === "minis") {
    const n = packSize(p);
    return n ? `${n} × 10 ml` : "10 ml";
  }
  if (p.size_options.length > 1) {
    // bottle sizes: the one shown first ("100 ml"); other kinds of choice (flowers, small to large): how many
    const d = defaultOption(p);
    return d?.ml && p.size_options.every((o) => o.ml) ? optionLabel(d, p.size_unit) : `${p.size_options.length} sizes`;
  }
  if (p.flower_count) return `${p.flower_count} flowers`;
  if (p.size_tier) return p.size_tier;
  // Weights of 1 g are an admin data error (brief, part 6) and are not shown.
  if (p.size_ml && !(p.size_unit === "gm" && p.size_ml <= 1)) return `${p.size_ml} ${p.size_unit === "gm" ? "g" : "ml"}`;
  return null;
}

/** The lowest price of any size ("from ₹899"). */
export const minPrice = (p: Product) =>
  p.size_options.length ? Math.min(...p.size_options.map((o) => o.price_aed)) : p.price_aed;

export const hasSizes = (p: Product) => p.size_options.length > 1;

/**
 * The price a card shows: that of the size shown first. "From" only when that is also the cheapest
 * size, so the word never hides a cheaper one (a perfume shows its 100 ml price, ₹1,599, and says
 * "Also in 50 ml"; see `otherSizes`).
 */
export const priceLabel = (p: Product) =>
  hasSizes(p) && p.price_aed <= minPrice(p) ? `From ${formatPrice(p.price_aed)}` : formatPrice(p.price_aed);

/** The other bottle sizes, for a card: "Also in 50 ml". Null when there is one size. */
export function otherSizes(p: Product): string | null {
  const d = defaultOption(p);
  const rest = p.size_options.filter((o) => o !== d && o.ml);
  return d?.ml && rest.length ? `Also in ${rest.map((o) => optionLabel(o, p.size_unit)).join(" and ")}` : null;
}

/** Parses "Vibe: A • B Best For: X • Y". */
export function parseShort(p: Product): { vibe: string[]; bestFor: string[] } | null {
  const m = p.short_description.match(/Vibe:\s*(.*?)\s*Best For:\s*(.*)$/i);
  if (!m) return null;
  const split = (s: string) => s.split("•").map((x) => x.trim()).filter(Boolean);
  return { vibe: split(m[1]), bestFor: split(m[2]) };
}

/* ------------------------------------------------------------------ */
/* Filtering                                                           */
/* ------------------------------------------------------------------ */

export interface ShopQuery {
  type: ProductType[];
  collection: string[];
  family: string[];
  skin: string[];
  style: string[];
  price: string[];
  sort: string;
  q: string;
}

export const FILTER_KEYS = ["type", "collection", "family", "skin", "style", "price"] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];

type Params = URLSearchParams | Record<string, string | string[] | undefined>;

function read(params: Params, key: string): string[] {
  const raw = params instanceof URLSearchParams ? params.getAll(key) : ([] as string[]).concat(params[key] ?? []);
  return raw.flatMap((v) => v.split(",")).map((v) => v.trim()).filter(Boolean);
}

export function parseShopQuery(params: Params): ShopQuery {
  let type = read(params, "type").map((t) => (t === "perfumes" || t === "fragrances" ? "perfume" : t)) as ProductType[];
  // Legacy: ?line=soaps | candles | fragrances
  for (const l of read(params, "line")) {
    const mapped = l === "fragrances" ? "perfume" : (l as ProductType);
    if (!type.includes(mapped)) type.push(mapped);
  }
  type = type.filter((t) => TYPE_OPTIONS.some((o) => o.value === t)); // a line off the website (?type=soaps) opens the whole shop
  return {
    type,
    collection: read(params, "collection"),
    family: read(params, "family"),
    skin: isLiveType("soaps") ? read(params, "skin") : [],
    style: isLiveType("candles") ? read(params, "style") : [],
    price: read(params, "price"),
    sort: read(params, "sort")[0] ?? "featured",
    q: read(params, "q").join(" "),
  };
}

export function queryToString(q: ShopQuery): string {
  const sp = new URLSearchParams();
  for (const k of FILTER_KEYS) if (q[k].length) sp.set(k, q[k].join(","));
  if (q.sort && q.sort !== "featured") sp.set("sort", q.sort);
  if (q.q) sp.set("q", q.q);
  const s = sp.toString();
  return s ? `?${s}` : "";
}

function matchesSearch(p: Product, q: string): boolean {
  const hay = [p.name, p.pack_label, p.category, p.family, p.short_description, p.description, ...p.notes_top, ...p.notes_heart, ...p.notes_base, productType(p) === "minis" ? "minis mini" : "", productType(p) === "soaps" ? "soap soaps" : "", productType(p) === "candles" ? "candle candles" : "", productType(p) === "perfume" ? "perfume" : ""]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w.replace(/s$/, "")));
}

/** Tests a product against one filter group. */
function passes(p: Product, key: FilterKey, values: string[]): boolean {
  if (!values.length) return true;
  switch (key) {
    case "type": return values.includes(productType(p));
    case "collection": return !!p.collection && values.includes(p.collection);
    case "family": return values.includes(familySlug(p) ?? "");
    case "skin": return values.includes(skinSlug(p) ?? "");
    case "style": return values.includes(candleStyle(p) ?? "");
    case "price": {
      const price = p.price_aed; // the price the card shows
      return PRICE_OPTIONS.some((o) => values.includes(o.value) && price >= o.min && price <= o.max);
    }
  }
}

export function filterProducts(all: Product[], q: ShopQuery, except?: FilterKey): Product[] {
  return all.filter((p) => {
    for (const k of FILTER_KEYS) if (k !== except && !passes(p, k, q[k])) return false;
    return q.q ? matchesSearch(p, q.q) : true;
  });
}

/** Count for each option, honouring every other active filter group (faceted counts). */
export function facetCount(all: Product[], q: ShopQuery, key: FilterKey, value: string): number {
  return filterProducts(all, q, key).filter((p) => passes(p, key, [value])).length;
}

const typeOrder: Record<ProductType, number> = { perfume: 0, minis: 1, soaps: 2, candles: 3 };

export function sortProducts(list: Product[], sort: string): Product[] {
  const out = [...list];
  switch (sort) {
    case "price-asc": return out.sort((a, b) => a.price_aed - b.price_aed);
    case "price-desc": return out.sort((a, b) => b.price_aed - a.price_aed);
    case "newest": return out.sort((a, b) => b.created_at.localeCompare(a.created_at));
    case "name": return out.sort((a, b) => displayName(a).localeCompare(displayName(b)));
    default:
      return out.sort((a, b) =>
        typeOrder[productType(a)] - typeOrder[productType(b)] ||
        Number(b.featured_signature) - Number(a.featured_signature) ||
        Number(b.featured_soaps || b.featured_candles) - Number(a.featured_soaps || a.featured_candles));
  }
}

export function searchProducts(all: Product[], q: string): Product[] {
  if (!q.trim()) return [];
  return sortProducts(all.filter((p) => matchesSearch(p, q.trim())), "featured");
}

/* ------------------------------------------------------------------ */
/* Shop title & intro (brief 3.2 table)                                */
/* ------------------------------------------------------------------ */

export function shopHeading(q: ShopQuery): { title: string; intro: string | null; crumb: string | null } {
  if (q.q) return { title: `Results for “${q.q}”`, intro: null, crumb: `Search` };
  const only = (k: FilterKey) => FILTER_KEYS.every((x) => x === k || q[x].length === 0) && q[k].length === 1;
  const t = q.type.length === 1 ? q.type[0] : null;
  const othersEmpty = (...keys: FilterKey[]) => FILTER_KEYS.every((x) => keys.includes(x) || q[x].length === 0);

  if (q.family.length === 1 && othersEmpty("family", "type", "collection")) {
    const f = FAMILY_OPTIONS.find((o) => o.value === q.family[0]);
    if (f) return { title: `${f.label} perfumes`, intro: null, crumb: f.label };
  }
  if (t === "soaps" && q.skin.length === 1 && othersEmpty("type", "skin")) {
    const s = SKIN_OPTIONS.find((o) => o.value === q.skin[0]);
    if (s) return { title: "Handmade soaps", intro: `For ${s.label.toLowerCase()}.`, crumb: s.label };
  }
  if (q.collection.length === 1 && othersEmpty("collection", "type") && (!t || t === "perfume")) {
    if (q.collection[0] === "men") return { title: "Perfume for him", intro: "Fresh citrus, oud and spice, as eau de parfum.", crumb: "For him" };
    if (q.collection[0] === "women") return { title: "Perfume for her", intro: "Florals, gourmands and amber, as eau de parfum.", crumb: "For her" };
  }
  if (t && only("type")) {
    switch (t) {
      case "perfume": return { title: "Perfumes", intro: "Eau de parfum for him and for her, in 100 ml and 50 ml.", crumb: "Perfumes" };
      case "minis": return { title: "Perfume minis", intro: "10 ml bottles in packs of 4, 6 and 12. You choose the perfumes in each pack.", crumb: "Minis" };
      case "soaps": return { title: "Handmade soaps", intro: "Bars for every skin type. Filter by skin type to find yours.", crumb: "Soaps" };
      case "candles": return { title: "Candles", intro: "Boats, bouquets, diyas and urlis, for the home and for festivals.", crumb: "Candles" };
    }
  }
  const isEmpty = FILTER_KEYS.every((k) => q[k].length === 0);
  const intro = isLiveType("soaps") || isLiveType("candles") ? "Perfume, minis, handmade soap and candles." : "Eau de parfum in 100 ml and 50 ml, and 10 ml minis in packs.";
  return { title: "Shop all", intro: isEmpty ? intro : null, crumb: isEmpty ? null : "Filtered" };
}

/* ------------------------------------------------------------------ */
/* Collections                                                         */
/* ------------------------------------------------------------------ */

export function lowestPrice(list: Product[]) {
  return list.length ? Math.min(...list.map(minPrice)) : 0;
}

export function perfumesFor(all: Product[], c: "men" | "women") {
  return all.filter((p) => productType(p) === "perfume" && p.collection === c);
}

export function byType(all: Product[], t: ProductType) {
  return all.filter((p) => productType(p) === t);
}

/**
 * The signature perfumes (the admin's featured_signature flag), for her and for him in turn,
 * so that a short list (four on the home page and in search) shows both collections.
 */
export function signaturePicks(all: Product[], n = 8) {
  const perf = byType(all, "perfume");
  const marked = perf.filter((p) => p.featured_signature);
  return takeTurns(marked.length ? marked : sortProducts(perf, "newest"), (p) => p.collection ?? "").slice(0, n);
}

/** Orders a list so that its groups take turns (a1 b1 a2 b2 a3 …); each group keeps its own order. */
function takeTurns<T>(list: T[], key: (x: T) => string): T[] {
  const groups = new Map<string, T[]>();
  for (const x of list) {
    const g = groups.get(key(x));
    if (g) g.push(x);
    else groups.set(key(x), [x]);
  }
  const out: T[] = [];
  for (let i = 0; out.length < list.length; i++) {
    for (const g of groups.values()) if (i < g.length) out.push(g[i]);
  }
  return out;
}

export function relatedProducts(all: Product[], p: Product, n = 4) {
  const t = productType(p);
  const key = t === "perfume" ? familySlug(p) : t === "soaps" ? skinSlug(p) : t === "candles" ? candleStyle(p) : null;
  const same = all.filter((x) => x.id !== p.id && productType(x) === t);
  const close = same.filter((x) => (t === "perfume" ? familySlug(x) : t === "soaps" ? skinSlug(x) : t === "candles" ? candleStyle(x) : null) === key);
  return [...close, ...same.filter((x) => !close.includes(x))].slice(0, n);
}
