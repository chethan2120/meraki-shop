/**
 * The homepage campaign: five perfumes, Scarlet first, each a product photograph set in a ground of its
 * own colours, with live words beside it. Names, notes, sizes and prices come from the catalogue, so a price
 * changed in the admin changes here too; the descriptions are the client's own banner copy.
 *
 * These are the scenes the website starts with. Admin → Home page can change their words, photos and order, hide
 * them, and add a scene for any other product (its ground is then mixed from the colour of the photo's edges).
 */
import type { Product } from "@/lib/types";
import { priceLabel, sizeLabel } from "@/lib/catalog";
import type { HeroEdit } from "@/lib/content";
import { imageRatio } from "@/lib/images";
import { lookFor } from "./style";

export interface ScenePhoto {
  src: string;
  w: number;
  h: number;
  alt: string;
}

export interface HeroScene {
  id: string;
  /** Short name for the slide picker. */
  name: string;
  kicker: string;
  /** Display title; a "\n" marks a chosen line break. */
  title: string;
  tagline: string;
  text: string;
  /** Small facts under the text: the notes of a perfume, then its size and price. */
  facts: { label: string; value: string }[];
  /** Size and price, beside the main button. */
  meta: string | null;
  cta: { label: string; href: string };
  alt: { label: string; href: string; external?: boolean };
  /** "light" words on a dark ground, or "dark" words on a light one. */
  tone: "light" | "dark";
  /**
   * How the photograph sits:
   *  - cover:  it fills the scene, `focus` keeps the bottle in view (a scene photographed wide);
   *  - float:  the whole photograph, its edges melting into the ground (a studio shot);
   *  - prints: photographs laid on the ground like prints (for a scene of several photographs; none uses it now).
   */
  layout: "cover" | "float" | "prints";
  focus?: { desktop: string; mobile: string };
  photo: ScenePhoto;
  /** float: the soft light around the website's own photo (scripts/make-hero-glow.mjs); a photo from the admin has only its ground. */
  glow?: string;
  /** cover: a phone composition of the same photograph (a crop around the bottle), so phones get a sharp, small file. */
  phonePhoto?: ScenePhoto;
  /** prints: a second photograph, shown on wide screens; `crop` keeps its lower part (the box, not the words printed above it). */
  second?: ScenePhoto & { crop: { ratio: number; focus: string } };
  /**
   * CSS colours of the scene. `ground` is sampled from the edges of the photograph so the two meet
   * without a seam; `solid` is its plain colour (shown while the photograph loads, and where it fades).
   */
  colors: { ground: string; solid: string; ink: string; soft: string; accent: string; scrim?: string };
}

interface PerfumeSeed {
  slug: string;
  id: string;
  title: string;
  tagline: string;
  /** The client's banner words (Scarlet's banner lists only notes; see there). */
  text: string;
  alt: HeroScene["alt"];
  layout: HeroScene["layout"];
  /** Default "light" (light words on a dark ground). */
  tone?: HeroScene["tone"];
  focus?: HeroScene["focus"];
  photo: ScenePhoto;
  glow?: string;
  phonePhoto?: ScenePhoto;
  colors: HeroScene["colors"];
}

const perfumeSeeds: PerfumeSeed[] = [
  {
    id: "scarlet",
    slug: "seductive",
    title: "Scarlet",
    tagline: "Seductive",
    // The banner gives only the notes, so this line is the catalogue's vibe and best-for, as written there.
    text: "Alluring, intimate and sophisticated: a floral amber for evenings and date nights.",
    alt: { label: "Perfume for her", href: "/shop?collection=women" },
    layout: "float",
    photo: { src: "/images/products/seductive-0.webp", w: 1080, h: 1080, alt: "Scarlet eau de parfum among rose petals and warm light" },
    glow: "/images/hero/seductive-glow.webp",
    colors: {
      ground:
        "radial-gradient(58% 80% at 67% 64%, rgb(128 44 42 / 0.9) 0%, rgb(128 44 42 / 0) 72%), linear-gradient(180deg, #3d0d14 0%, #4b1119 46%, #561820 100%)",
      solid: "#4b1119",
      ink: "#fbf1ec",
      soft: "rgb(251 241 236 / 0.78)",
      accent: "#efc6b8",
    },
  },
  {
    id: "osm",
    slug: "luxury-in-every-drop",
    title: "OSM",
    tagline: "Timeless elegance",
    text: "A refined fusion of smoky oud, warm amber, and delicate florals that embodies timeless luxury.",
    alt: { label: "Shop all perfume", href: "/shop?type=perfume" },
    layout: "cover",
    // where the frame is narrower than the photograph, the bottle (at 49% across) moves right of centre, clear of the words
    focus: { desktop: "15% 50%", mobile: "50% 52%" },
    photo: { src: "/images/page-hero/osm-mid.webp", w: 1780, h: 884, alt: "OSM eau de parfum standing in still water before a setting sun, with pieces of oud and white flowers" },
    phonePhoto: { src: "/images/campaign/osm-square.webp", w: 890, h: 884, alt: "OSM eau de parfum standing in still water before a setting sun, with white flowers" },
    colors: {
      ground: "#2d1b0f",
      solid: "#2d1b0f",
      ink: "#fbf4e8",
      soft: "rgb(251 244 232 / 0.8)",
      accent: "#e6c78f",
      scrim:
        "linear-gradient(90deg, rgb(22 12 5 / 0.84) 0%, rgb(22 12 5 / 0.66) 24%, rgb(22 12 5 / 0.26) 44%, rgb(22 12 5 / 0) 60%), linear-gradient(0deg, rgb(20 11 5 / 0.5) 0%, rgb(20 11 5 / 0) 24%)",
    },
  },
  {
    id: "midnight-saffron",
    slug: "spice-meets-sophistication",
    title: "Midnight\nSaffron",
    tagline: "Spice meets sophistication",
    text: "A mysterious blend of warm saffron, rich spices, and deep woody notes crafted for unforgettable evenings.",
    alt: { label: "Perfume for him", href: "/shop?collection=men" },
    layout: "float",
    photo: { src: "/images/products/spice-meets-sophistication-0.webp", w: 1080, h: 1080, alt: "Midnight Saffron eau de parfum in gold light, smoke curling behind it" },
    glow: "/images/hero/spice-meets-sophistication-glow.webp",
    colors: {
      ground:
        "radial-gradient(62% 92% at 67% 60%, #040303 0%, #040303 40%, rgb(4 3 3 / 0) 74%), radial-gradient(40% 55% at 70% 18%, rgb(196 150 78 / 0.1) 0%, rgb(196 150 78 / 0) 70%), linear-gradient(90deg, #1f0b11 0%, #14070b 32%, #080405 56%, #040303 100%)",
      solid: "#060404",
      ink: "#f7efe3",
      soft: "rgb(247 239 227 / 0.74)",
      accent: "#d6b26e",
    },
  },
  {
    id: "rydr",
    slug: "built-for-the-journey",
    title: "RYDR",
    tagline: "Built for the journey",
    text: "A vibrant burst of crisp citrus, fresh woods, and clean musky notes designed for the modern explorer.",
    alt: { label: "Perfume for him", href: "/shop?collection=men" },
    layout: "float",
    photo: { src: "/images/products/built-for-the-journey-0.webp", w: 1080, h: 1080, alt: "RYDR eau de parfum on earth and moss against deep green" },
    glow: "/images/hero/built-for-the-journey-glow.webp",
    colors: {
      ground:
        "radial-gradient(60% 86% at 67% 55%, #11281a 0%, rgb(17 40 26 / 0) 72%), linear-gradient(0deg, rgb(86 70 46 / 0.5) 0%, rgb(86 70 46 / 0) 15%), linear-gradient(90deg, #111512 0%, #0d1811 42%, #0c1d12 100%)",
      solid: "#0d1a11",
      ink: "#f2eee3",
      soft: "rgb(242 238 227 / 0.76)",
      accent: "#c9a172",
    },
  },
  {
    id: "bliss",
    slug: "sweet-comfort",
    title: "Bliss",
    tagline: "Sweet comfort",
    // No banner was made for Bliss, so this line is the catalogue's vibe and best-for, as written there.
    text: "Sweet, playful and cozy: a rich gourmand of whipped vanilla, jasmine and caramel for everyday wear.",
    alt: { label: "Perfume for her", href: "/shop?collection=women" },
    layout: "float",
    tone: "dark",
    photo: { src: "/images/products/sweet-comfort-0.webp", w: 1080, h: 1080, alt: "Bliss eau de parfum before a swirl of cream, with vanilla pods and curls of caramel" },
    glow: "/images/hero/sweet-comfort-glow.webp",
    colors: {
      // sampled from the photograph's edges: pale cream at the top left, caramel at the right
      ground:
        "radial-gradient(60% 86% at 67% 56%, #e6c99b 0%, rgb(230 201 155 / 0) 72%), linear-gradient(0deg, rgb(172 141 104 / 0.32) 0%, rgb(172 141 104 / 0) 16%), linear-gradient(90deg, #f5eadb 0%, #f0dfc4 40%, #e8cc9e 100%)",
      solid: "#efdcbf",
      ink: "#2a1b14",
      soft: "rgb(42 27 20 / 0.78)",
      accent: "#7a4a22",
    },
  },
];

/* ---------- a scene's colours, from one colour ---------- */

type Rgb = [number, number, number];
const rgbOf = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const hexOf = (c: Rgb) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const mix = (a: Rgb, b: Rgb, t: number): Rgb => a.map((v, i) => v + (b[i] - v) * t) as Rgb;
const luminance = (c: Rgb) => {
  const [r, g, b] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/**
 * The ground for a photo whose edges are `color`: that colour behind the photo, and a deeper (or paler) one behind the
 * words, taken far enough that they read clearly (7:1) whatever photo was uploaded.
 */
export function groundFrom(color: string): Pick<HeroScene, "tone" | "colors"> {
  const c = rgbOf(color);
  const dark = luminance(c) > 0.36; // a pale photo takes dark words
  const ink: Rgb = dark ? [42, 27, 20] : [251, 244, 232];
  const end: Rgb = dark ? [255, 255, 255] : [0, 0, 0];
  let side = mix(c, end, 0.3);
  for (let t = 0.35; contrast(side, ink) < 7 && t <= 1; t += 0.05) side = mix(c, end, t);
  const [r, g, b] = c.map(Math.round);
  return {
    tone: dark ? "dark" : "light",
    colors: {
      ground: `radial-gradient(60% 88% at 67% 57%, ${color} 0%, rgb(${r} ${g} ${b} / 0) 74%), linear-gradient(90deg, ${hexOf(side)} 0%, ${hexOf(side)} 40%, ${hexOf(mix(side, c, 0.7))} 100%)`,
      solid: hexOf(side),
      ink: hexOf(ink),
      soft: `rgb(${ink.join(" ")} / 0.8)`,
      accent: dark ? "#7a4a22" : "#e6c78f",
    },
  };
}

const oneLine = (s: string) => s.replace("\n", " ");

/** The scenes the website starts with, as the admin's list shows them. */
export const startingSlides = (): HeroEdit[] =>
  perfumeSeeds.map((s) => ({ id: s.id, slug: s.slug, active: true, title: oneLine(s.title), tagline: s.tagline, text: s.text, photo: null, color: null }));

const altFor = (p: Product): HeroScene["alt"] =>
  p.collection === "women" ? { label: "Perfume for her", href: "/shop?collection=women" }
  : p.collection === "men" ? { label: "Perfume for him", href: "/shop?collection=men" }
  : { label: "Shop all", href: "/shop" };

/** One scene: the website's own for this product with the admin's words, or one made around another photo. */
function seedFrom(e: HeroEdit, p: Product): PerfumeSeed {
  const own = perfumeSeeds.find((s) => s.slug === e.slug);
  const words = {
    id: e.id,
    // the website's own line break stays while the title is unchanged
    title: !e.title ? own?.title ?? p.name : own && e.title === oneLine(own.title) ? own.title : e.title,
    tagline: e.tagline || own?.tagline || "",
    text: e.text || own?.text || "",
  };
  if (own && !e.photo) return { ...own, ...words };
  const src = e.photo ?? p.image_url;
  const w = 1080;
  return {
    ...words,
    slug: p.slug,
    alt: own?.alt ?? altFor(p),
    layout: "float",
    photo: { src, w, h: Math.round(w / (imageRatio(src) ?? 1)), alt: `${oneLine(words.title)} by Meraki Blends` },
    ...groundFrom(e.color ?? lookFor(p.slug).mood),
  };
}

/** Builds the scenes from the live catalogue, as arranged in the admin. A product no longer on sale drops out. */
export function heroScenes(products: Product[], edits: HeroEdit[] | null = null): HeroScene[] {
  const scenes: HeroScene[] = [];
  const seeds: PerfumeSeed[] = [];
  for (const e of edits ?? startingSlides()) {
    const p = products.find((x) => x.slug === e.slug);
    if (e.active && p) seeds.push(seedFrom(e, p));
  }
  for (const s of seeds) {
    const p = products.find((x) => x.slug === s.slug)!;
    const forWho = p.collection === "women" ? "For her" : p.collection === "men" ? "For him" : null;
    const notes = [
      { label: "Top", value: p.notes_top.join(", ") },
      { label: "Heart", value: p.notes_heart.join(", ") },
      { label: "Base", value: p.notes_base.join(", ") },
    ].filter((n) => n.value && n.value !== "–");
    const size = sizeLabel(p);
    scenes.push({
      id: s.id,
      name: oneLine(s.title),
      kicker: [p.concentration ?? "Eau de parfum", p.family, forWho].filter(Boolean).join(" · "),
      title: s.title,
      tagline: s.tagline,
      text: s.text,
      facts: [...notes, { label: size ?? "Price", value: priceLabel(p) }],
      meta: [size, priceLabel(p)].filter(Boolean).join(" · ") || null,
      cta: { label: `Explore ${oneLine(s.title)}`, href: `/product/${p.slug}` },
      alt: s.alt,
      tone: s.tone ?? "light",
      layout: s.layout,
      focus: s.focus,
      photo: s.photo,
      glow: s.glow,
      phonePhoto: s.phonePhoto,
      colors: s.colors,
    });
  }

  // every slide hidden, or none of its products on sale: the page never opens without its campaign
  return scenes.length || !edits ? scenes : heroScenes(products);
}
