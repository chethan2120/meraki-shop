import type { Product, SizeOption } from "../types";
import productPhotos from "./product-images.json";

/**
 * SAMPLE DATA — the live products as listed in the content brief (part 4), with the client's later changes
 * (December 2026: perfumes in 100 ml and 50 ml, minis in packs only).
 * When Supabase is connected, replace `products` with rows from the products table;
 * the field names already match, and so do the slugs (they are the live ones).
 *
 * Photos are the live "product-images" files, copied into /public/images/products
 * (image_url first, then the rest of image_urls). The backend will serve its own URLs.
 *
 * Long descriptions here are composed only from the listed notes, vibe and "best for"
 * data; the real long descriptions come from the admin.
 */

const photos = productPhotos as Record<string, string[]>;

type Seed = Partial<Product> & Pick<Product, "slug" | "name" | "category" | "price_aed">;

let seq = 0;
const base = new Date("2025-05-01T10:00:00Z").getTime();

function make(s: Seed): Product {
  seq += 1;
  const imgs = photos[s.slug]?.length ? photos[s.slug] : [`/images/products/${s.slug}-0.webp`];
  return {
    id: `p-${String(seq).padStart(3, "0")}`,
    collection: null,
    shop_line: null,
    family: null,
    concentration: null,
    size_ml: null,
    size_unit: null,
    size_tier: null,
    flower_count: null,
    size_options: [],
    pack_label: null,
    short_description: "",
    description: "",
    notes_top: [],
    notes_heart: [],
    notes_base: [],
    image_url: imgs[0],
    image_urls: imgs,
    stock_qty: 24,
    featured_signature: false,
    featured_minis: false,
    featured_soaps: false,
    featured_candles: false,
    homepage_category_tile_id: null,
    created_at: new Date(base + seq * 86_400_000).toISOString(),
    ...s,
  };
}

const list = (s: string) => (s && s !== "–" ? s.split(/\s*,\s*/) : []);

/* ------------------------------------------------------------------ */
/* Perfumes                                                            */
/* ------------------------------------------------------------------ */

interface PerfumeSeed {
  slug: string;
  name: string;
  for: "women" | "men";
  category: string;
  family: string;
  /** The 50 ml price. */
  price: number;
  notes: [string, string, string];
  vibe: string[];
  bestFor: string[];
  signature?: boolean;
}

/** A note as it reads inside a sentence: "bergamot", but "woody notes" and "aromatic notes". */
function noteInSentence(note: string): string {
  const n = note.toLowerCase();
  return ["aromatic", "floral", "woody"].includes(n) ? `${n} notes` : n;
}

function perfumeDescription(p: PerfumeSeed): string {
  const [t, h, b] = p.notes.map(noteInSentence);
  // DVYN's three words are moods (bright, playful, feminine), not ingredients: the mood sentence says them
  const hasNotes = p.notes[0] !== "–" && !p.notes.every((n) => p.vibe.includes(n));
  const vibe = p.vibe.join(", ").toLowerCase();
  const best = p.bestFor.join(", ").toLowerCase();
  const familyLine = `${p.name} is a ${p.family.toLowerCase()} eau de parfum ${p.for === "women" ? "for her" : "for him"}.`;
  const notesLine = hasNotes
    ? ` It opens with ${t}, moves to a heart of ${h} and settles on ${b}.`
    : "";
  return `${familyLine}${notesLine} The mood is ${vibe}. Wear it for ${best}.`;
}

/**
 * Every perfume comes in 100 ml and 50 ml. The client set the 100 ml prices by the 50 ml price
 * (December 2026): ₹699 → ₹1,399, ₹799 → ₹1,599, ₹899 → ₹1,799.
 */
const PRICE_100ML: Record<number, number> = { 699: 1399, 799: 1599, 899: 1799 };

function perfume(p: PerfumeSeed): Product {
  const big = PRICE_100ML[p.price];
  const options: SizeOption[] = big ? [{ ml: 50, price_aed: p.price }, { ml: 100, price_aed: big }] : [];
  return make({
    slug: p.slug,
    name: p.name,
    collection: p.for,
    category: p.category,
    family: p.family,
    concentration: "Eau de Parfum",
    // 100 ml is the size shown first: cards show its price, and a product page opens on it
    // (price_aed and size_ml describe that size; the page offers every row of size_options).
    price_aed: big ?? p.price,
    size_ml: big ? 100 : 50,
    size_unit: "ml",
    size_options: options,
    short_description: `Vibe: ${p.vibe.join(" • ")} Best For: ${p.bestFor.join(" • ")}`,
    description: perfumeDescription(p),
    notes_top: list(p.notes[0]),
    notes_heart: list(p.notes[1]),
    notes_base: list(p.notes[2]),
    featured_signature: !!p.signature,
  });
}

const perfumes: Product[] = [
  perfume({ slug: "sunshine-in-a-bottle", name: "DVYN", for: "women", category: "Floral", family: "Floral Fruity", price: 699,
    notes: ["Bright", "Playful", "Feminine"], vibe: ["Bright", "Playful", "Feminine"], bestFor: ["Daytime", "Summer", "Beach & vacations"] }),
  perfume({ slug: "bold-femininity", name: "INTENZA", for: "women", category: "Floral", family: "Floral Amber", price: 899,
    notes: ["Lavender", "Orchid", "Vanilla"], vibe: ["Bold", "Sensual", "Elegant"], bestFor: ["Evening", "Fall/Winter", "Special occasions"], signature: true }),
  perfume({ slug: "shine-without-apology", name: "ROYALE", for: "women", category: "Floral", family: "Royal Floral Fruity", price: 799,
    notes: ["–", "–", "–"], vibe: ["Glamorous", "Bold", "Playful"], bestFor: ["Evening", "Parties", "Special occasions"], signature: true }),
  perfume({ slug: "warmth-that-attracts", name: "VELVETT", for: "women", category: "Gourmand", family: "Gourmand Spicy", price: 699,
    notes: ["Cardamom", "Clary Sage", "Chestnut"], vibe: ["Warm", "Confident", "Modern"], bestFor: ["Evening", "Cooler weather", "Date nights"] }),
  perfume({ slug: "sweet-comfort", name: "BLISS", for: "women", category: "Gourmand", family: "Rich Gourmand", price: 799,
    notes: ["Whipped Vanilla", "Jasmine", "Caramel"], vibe: ["Sweet", "Playful", "Cozy"], bestFor: ["Daily wear", "Fall/Winter", "Casual outings"], signature: true }),
  perfume({ slug: "seductive", name: "SCARLET", for: "women", category: "Oud & Amber", family: "Floral amber", price: 699,
    notes: ["Pear", "Jasmine", "Vanilla"], vibe: ["Alluring", "Intimate", "Sophisticated"], bestFor: ["Evening", "Fall/Winter", "Date nights"], signature: true }),
  perfume({ slug: "built-for-the-journey", name: "RYDR", for: "men", category: "Fresh & Citrus", family: "Citrus Woody", price: 799,
    notes: ["Bergamot", "Aromatic", "Sandalwood"], vibe: ["Fresh", "Energetic", "Adventurous"], bestFor: ["Daily wear", "Spring/Summer", "Outdoors"], signature: true }),
  perfume({ slug: "for-those-who-explore", name: "VOYAGE", for: "men", category: "Fresh & Citrus", family: "Fresh Woody", price: 699,
    notes: ["Citrus", "Floral", "Woods"], vibe: ["Adventurous", "Balanced", "Refined"], bestFor: ["Daily wear", "Travel", "Spring/Autumn"] }),
  perfume({ slug: "luxury-in-every-drop", name: "OSM", for: "men", category: "Oud & Amber", family: "Floral Oud", price: 699,
    notes: ["Cinnamon", "Rose", "Agarwood"], vibe: ["Luxurious", "Elegant", "Sensual"], bestFor: ["Evening", "Fall/Winter", "Formal occasions"], signature: true }),
  perfume({ slug: "effortless-elegance", name: "DESIRE", for: "men", category: "Fresh & Citrus", family: "Citrus Floral", price: 699,
    notes: ["Grapefruit", "Neroli", "Woody"], vibe: ["Fresh", "Elegant", "Radiant"], bestFor: ["Daytime", "Warm weather", "Casual outings"] }),
  perfume({ slug: "raw-freshness", name: "SAVAGE", for: "men", category: "Spicy & Resinous", family: "Fresh Spicy Woody", price: 899,
    notes: ["Bergamot", "Pepper", "Cedar"], vibe: ["Fresh", "Masculine", "Versatile"], bestFor: ["Daily wear", "All seasons", "Day & night"] }),
  perfume({ slug: "spice-meets-sophistication", name: "MIDNIGHT SAFFRON", for: "men", category: "Spicy & Resinous", family: "Spicy Woody", price: 799,
    notes: ["Saffron", "Rose", "Raspberry"], vibe: ["Spicy", "Elegant", "Bold"], bestFor: ["Evening", "Cooler seasons", "Special occasions"], signature: true }),
];

/* ------------------------------------------------------------------ */
/* Minis                                                               */
/* ------------------------------------------------------------------ */

const mini = (slug: string, name: string, pack: string, price: number, short: string) =>
  make({
    slug, name, collection: "unisex", category: "Perfume Minis", family: null, concentration: "Eau de Parfum",
    price_aed: price, size_ml: 10, size_unit: "ml", pack_label: pack, short_description: short,
    description: `${short} Each bottle holds 10 ml of Meraki Blends eau de parfum, and you choose the perfumes that go in the pack.`,
    featured_minis: true,
  });

// Minis are sold in packs of 4, 6 and 12 only; the buyer picks the perfumes for each pack on its page.
// (The single "Meraki Perfume Mini", ₹120, is off the site. The pack of 6 line said "Four" on the
// live site, a copy slip.)
const minis: Product[] = [
  mini("meraki-perfume-minis", "Meraki Perfume Minis", "Pack of 4", 399, "Four signature fragrances in one travel-friendly luxury set."),
  mini("meraki-perfume-minis-pack-of-6", "Meraki Perfume Minis", "Pack of 6", 699, "Six signature fragrances in one travel-friendly luxury set."),
  mini("meraki-perfume-minis-pack-of-12", "Meraki Perfume Minis", "Pack of 12", 1199, "Experience all 12 signature Meraki fragrances in one luxurious travel-friendly collection."),
];

/* ------------------------------------------------------------------ */
/* Soaps                                                               */
/* ------------------------------------------------------------------ */

const soap = (slug: string, name: string, type: string, skin: string, ingredients: string, price: number, tagline: string, featured = false, pack: string | null = null) =>
  make({
    slug, name, shop_line: "soaps", category: type, concentration: skin, price_aed: price,
    size_ml: 100, size_unit: "gm", pack_label: pack, short_description: tagline,
    description: ingredients && ingredients !== "–"
      ? `${name} is a 100 g handmade ${type.toLowerCase()} bar made with ${ingredients.replace(/ and /g, ", ").toLowerCase()}. Best for ${skin.toLowerCase()}.`
      : `${tagline} Best for ${skin.toLowerCase()}.`,
    notes_top: ingredients && ingredients !== "–" ? ingredients.split(/\s*,\s*|\s+and\s+/) : [],
    featured_soaps: featured,
  });

const soaps: Product[] = [
  soap("tan-zero", "TAN ZERO", "Brightening & Tan Removal", "All skin types", "Turmeric, Aloe Vera and Saffron", 220, "BRIGHTENING & TAN CARE • SAFFRON GLOW", true),
  soap("violet-calm", "VIOLET CALM", "Relaxing & Soothing", "All skin types", "Lavender Blossom and Essential Oils", 199, "CALMING & SOOTHING • LAVENDER BLISS", true),
  soap("swarna-bar", "SWARNA BAR", "Beauty Soap", "All skin types", "Saffron and Sandalwood", 220, "LUXURY GLOW • SAFFRON RADIANCE • ELEGANCE", true),
  soap("kesar-glow", "KESAR GLOW", "Beauty Soap", "All skin types", "Kesar and Milk Extracts", 220, "NOURISHING & RADIANT • KESAR CARE"),
  soap("ubtan-bar", "UBTAN BAR", "Scrub Soap", "All skin types", "Turmeric, Gram Flour and Ubtan Herbs", 220, "TRADITIONAL UBTAN • NATURAL RADIANCE • PURIFYING"),
  soap("rose-royale", "ROSE ROYALE", "Beauty Soap", "All skin types", "Rose Petals and Rose Oil", 199, "ROSE-INFUSED LUXURY • SILKY SOFT SKIN", true),
  soap("melon-x", "MELON X", "Herbal Care Soap", "Dry skin", "Watermelon Extract and Vitamins", 199, "JUICY HYDRATION • WATERMELON FRESHNESS"),
  soap("marine-cool", "MARINE COOL", "Cooling Herbal Soap", "Oily skin", "Menthol and Sea Minerals", 199, "COOLING & ENERGIZING • OCEAN FRESH"),
  soap("blush-bar", "BLUSH BAR", "Beauty Soap", "All skin types", "Floral Extracts", 199, "EVERYDAY GLOW • FLORAL RADIANCE"),
  soap("skin-detox", "SKIN DETOX", "Deep Cleansing Soap", "Oily skin", "Activated Charcoal and Clay", 199, "DEEP DETOX • CLEAN & CLEAR SKIN • FRESH"),
  soap("black-elixir", "BLACK ELIXIR", "Treatment Soap", "Oily skin", "Activated Charcoal, Tea Tree Oil", 220, "DAILY CLEANSING • ACNE DEFENSE • FRESH"),
  soap("mocha-roast", "MOCHA ROAST", "Scrub Soap", "All skin types", "Coffee and Cocoa", 199, "COFFEE SCRUB • SKIN REVIVAL • ENERGIZING"),
  soap("alsi-bar", "ALSI BAR", "Herbal Care Soap", "Dry skin", "Flax Seeds, Rice Flour, Vitamin E", 220, "NOURISHING & EXFOLIATING • FLAXSEED WELLNESS"),
  soap("loofa-orange", "LOOFA ORANGE", "Scrub Soap", "Body & face", "Loofa, Orange Peel Powder and Glycerin", 199, "CITRUS EXFOLIATION • ORANGE GLOW"),
  soap("teddy-bear-baby-soap", "TEDDY BEAR BABY SOAP", "Baby Care", "Sensitive skin", "Shea Butter, Coconut Oil", 199, "EXTRA GENTLE • BABY SOFT CARE"),
  soap("mud-mulethi", "MUD MULETHI", "Treatment Soap", "Oily skin", "Multani Mitti, Mulethi, Rose Oil and Chandan Powder", 250, "AYURVEDIC DETOX • NATURAL BRIGHTENING"),
  soap("meraki-handmade-soap-collection-pack-of-4", "Meraki Handmade Soap Collection", "Handmade Bath Soap", "All skin types", "–", 220, "Four handcrafted soaps, thoughtfully made for your everyday skincare ritual.", false, "Pack of 4"),
];

/* ------------------------------------------------------------------ */
/* Candles                                                             */
/* ------------------------------------------------------------------ */

interface CandleSeed {
  slug: string;
  name: string;
  style: string;
  grams?: number | null;
  price: number;
  notes: [string, string, string];
  tagline: string;
  pack?: string;
  burn?: string;
  options?: SizeOption[];
  tier?: string;
  flowers?: number;
  featured?: boolean;
}

function candle(c: CandleSeed): Product {
  const notes = c.notes.filter((n) => n && n !== "–").map((n) => n.toLowerCase());
  return make({
    slug: c.slug, name: c.name, shop_line: "candles", category: c.style,
    concentration: c.burn ?? null, price_aed: c.price,
    size_ml: c.grams ?? null, size_unit: c.grams ? "gm" : null,
    size_tier: c.tier ?? null, flower_count: c.flowers ?? null,
    size_options: c.options ?? [], pack_label: c.pack ?? null,
    short_description: c.tagline,
    description: `${c.tagline}. A ${c.style.toLowerCase()} with scent notes of ${notes.slice(0, -1).join(", ")} and ${notes.at(-1)}.`,
    notes_top: list(c.notes[0]), notes_heart: list(c.notes[1]), notes_base: list(c.notes[2]),
    featured_candles: !!c.featured,
  });
}

const candles: Product[] = [
  candle({ slug: "lotus-serenity", name: "LOTUS SERENITY", style: "Scented Boat Candle", grams: 100, price: 399, notes: ["Lotus", "Jasmine", "White Musk"], tagline: "Handcrafted • Lotus Inspired • Premium Ceramic Boat Candle", featured: true }),
  candle({ slug: "lotus-lagoon", name: "LOTUS LAGOON", style: "Scented Boat Candle", grams: 100, price: 399, notes: ["Soft Floral Accord", "Water Lily", "White Musk"], tagline: "Handcrafted • Lotus Inspired • Premium Ceramic Boat Candle" }),
  candle({ slug: "ocean-whisper", name: "OCEAN WHISPER", style: "Scented Boat Candle", grams: 100, price: 399, notes: ["Marine Accord", "White Musk", "Cedarwood"], tagline: "Ocean inspired • Handcrafted • Coastal serenity" }),
  candle({ slug: "blush-elegance", name: "BLUSH ELEGANCE", style: "Scented Boat Candle", grams: 100, price: 399, notes: ["Bulgarian Rose", "White Musk", "Fragrance Oils"], tagline: "Soft florals • Handcrafted elegance • A timeless glow", featured: true }),
  candle({ slug: "lavender-dream", name: "LAVENDER DREAM", style: "Scented Boat Candle", grams: 100, price: 399, notes: ["Violet", "Bergamot", "Cedarwood"], tagline: "Lavender blooms • Handcrafted elegance • Pure relaxation", burn: "15 hours" }),
  candle({ slug: "singledaizy-bouquet", name: "SINGLE DAIZY BOUQUET", style: "Floral Bouquet Candle", grams: 1, price: 149, notes: ["Fresh Daisy", "White Musk", "Fragrance Oils"], tagline: "A bouquet that blooms with light and fragrance" }),
  candle({ slug: "daizy-bouquet-pack-of-3", name: "DAIZY BOUQUET", pack: "Pack of 3", style: "Floral Bouquet Candle", grams: 1, price: 399, notes: ["Daisy", "White Musk", "Blossom"], tagline: "A bouquet that blooms with light and fragrance" }),
  candle({ slug: "heart-diya-candle-pack-of-2", name: "HEART DIYA CANDLE", pack: "Pack of 2", style: "Decorative Diya Candle", grams: 1, price: 299, notes: ["White Musk", "Creamy Vanilla", "Cedarwood"], tagline: "Where every heart glows with warmth and love" }),
  candle({ slug: "heart-diya-candle-pack-of-4", name: "HEART DIYA CANDLE", pack: "Pack of 4", style: "Decorative Diya Candle", grams: 1, price: 550, notes: ["White Musk", "Cedarwood", "Creamy Vanilla"], tagline: "Where every heart glows with warmth and love" }),
  candle({ slug: "tea-light-candles-set-of-10", name: "TEA LIGHT CANDLES", pack: "Set of 10", style: "Tea Light Set", grams: 100, price: 150, notes: ["Lavender", "White Musk", "Bergamot"], tagline: "Small lights • Lasting fragrance • Beautiful moments" }),
  candle({ slug: "daisy-floaters", name: "DAISY FLOATERS", style: "Floating Flower Candle", grams: 100, price: 250, notes: ["Fresh Daisy", "White Musk", "Soft Vanilla"], tagline: "Let every bloom float with fragrance and light" }),
  candle({ slug: "tin-jar-candles", name: "TIN JAR CANDLES", style: "Scented Tin Jar Candle", grams: 150, price: 299, notes: ["Lavender", "White Jasmine", "White Musk"], tagline: "Compact elegance with a fragrance you'll love" }),
  candle({ slug: "shell-candle-pack-of-2", name: "SHELL CANDLE", pack: "Pack of 2", style: "Decorative Shell Candle", grams: 360, price: 450, notes: ["Fresh Marine Accord", "White Musk", "Lotus Blossom"], tagline: "Inspired by the ocean, handcrafted to glow beautifully" }),
  candle({ slug: "shell-candle", name: "SHELL CANDLE", style: "Decorative Shell Candle", grams: 180, price: 250, notes: ["Fresh Marine Accord", "White Musk", "White Pearls"], tagline: "Inspired by the ocean, handcrafted to glow beautifully" }),
  candle({ slug: "earthen-diya-candle-set-of-6", name: "EARTHEN DIYA CANDLE", pack: "Set of 6", style: "Handcrafted Earthen Diya Candle", grams: 300, price: 299, notes: ["Saffron", "Marigold", "Bergamot"], tagline: "Rooted in tradition, handcrafted to illuminate every celebration", featured: true }),
  candle({ slug: "glass-jar-candle", name: "GLASS JAR CANDLE", style: "Luxury Glass Jar Candle", grams: 250, price: 399, notes: ["Amber", "Orchid", "White Musk"], tagline: "Timeless elegance in every glow", featured: true }),
  candle({ slug: "coconut-shell-candle", name: "COCONUT SHELL CANDLE", style: "Handcrafted Coconut Shell Candle", grams: 150, price: 250, notes: ["Coconut Shell", "Tiare Flower", "White Musk"], tagline: "Nature's beauty, handcrafted into every glow" }),
  candle({ slug: "urli-candle-3-5-inch", name: "URLI CANDLE", pack: "3.5 Inch", style: "Handcrafted Urli Candle", price: 199, notes: ["White Lotus", "Bergamot", "Amber"], tagline: "A timeless blend of tradition, fragrance, and elegance" }),
  candle({ slug: "urli-candle-4-5-inch", name: "URLI CANDLE", pack: "4.5 Inch", style: "Handcrafted Urli Candle", price: 399, notes: ["White Lotus", "White Musk", "Amber"], tagline: "A timeless blend of tradition, fragrance, and elegance" }),
  candle({ slug: "urli-candle-5-5-inch", name: "URLI CANDLE", pack: "5.5 Inch", style: "Handcrafted Urli Candle", price: 599, notes: ["White Lotus", "White Musk", "Amber"], tagline: "A timeless blend of tradition, fragrance, and elegance" }),
  candle({ slug: "flower-bouquet-candle", name: "Flower Bouquet Candle", style: "Luxury Floral Bouquet Candle", price: 499, flowers: 4,
    options: [4, 6, 8, 12, 16, 20].map((n, i) => ({ ml: null, flower_count: n, price_aed: [499, 750, 950, 1200, 1600, 2099][i] })),
    notes: ["Peony", "Rose", "White Musk"], tagline: "Where flowers bloom forever, wrapped in the warmth of fragrance", featured: true }),
  candle({ slug: "urli-round-candle", name: "URLI ROUND CANDLE", style: "Handcrafted Round Urli Candle", price: 299, tier: "small",
    options: [["small", 299], ["medium", 499], ["large", 599]].map(([t, p]) => ({ ml: null, size_tier: t as string, price_aed: p as number })),
    notes: ["White Lotus", "Jasmine", "White Musk"], tagline: "Crafted to illuminate every celebration with timeless elegance" }),
];

export const products: Product[] = [...perfumes, ...minis, ...soaps, ...candles];
