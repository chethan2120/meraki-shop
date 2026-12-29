import type { Product } from "../types";
import { imageExists } from "../images";
import { byType, parseShort } from "../catalog";

/**
 * The Perfume page's own words: who each perfume suits, and what a note smells like. The notes, the vibe,
 * the occasions and the prices themselves always come from the product (so an edit in the admin shows here too).
 */

export interface Character {
  /** The person in a few words: "The calm explorer". */
  who: string;
  /** One sentence about them. */
  line: string;
  /** A small sign that it is you. */
  sign: string;
}

const CHARACTERS: Record<string, Character> = {
  "sunshine-in-a-bottle": {
    who: "The sunshine friend",
    line: "For the one who says yes to the plan, laughs the loudest and brings the good mood along.",
    sign: "Your camera roll is mostly beaches and brunches.",
  },
  "bold-femininity": {
    who: "The bold romantic",
    line: "For a woman who walks in calm and sure, and is remembered long after she leaves.",
    sign: "You choose the lipstick first, then the evening.",
  },
  "shine-without-apology": {
    who: "The life of the party",
    line: "For the one who loves to dress up and never tones it down for anyone.",
    sign: "You are still dancing when the lights come on.",
  },
  "warmth-that-attracts": {
    who: "The warm charmer",
    line: "For someone confident and easy to talk to, who draws people closer without trying.",
    sign: "Strangers end up telling you their life story.",
  },
  "sweet-comfort": {
    who: "The soft heart",
    line: "For a gentle, playful soul who finds joy in small things and makes any place feel like home.",
    sign: "A blanket, a hot chocolate and one more episode.",
  },
  seductive: {
    who: "The quiet mystery",
    line: "For a woman who says little, notices everything and leaves people wanting to know more.",
    sign: "You never tell anyone where you are going next.",
  },
  "built-for-the-journey": {
    who: "The road tripper",
    line: "For an active, outdoors man who would rather be moving than sitting still.",
    sign: "Your bag is always half packed.",
  },
  "for-those-who-explore": {
    who: "The calm explorer",
    line: "For a man who travels light, stays balanced and feels at ease wherever he lands.",
    sign: "You always ask for the window seat.",
  },
  "luxury-in-every-drop": {
    who: "The classic gentleman",
    line: "For a man of few words and good taste, who dresses well because he enjoys it.",
    sign: "Your watch is older than your phone.",
  },
  "effortless-elegance": {
    who: "The effortless one",
    line: "For a relaxed, well-groomed man who looks good without seeming to try.",
    sign: "A crisp white shirt is your answer to everything.",
  },
  "raw-freshness": {
    who: "The all-rounder",
    line: "For a man who goes from the gym to work to dinner, and wants one perfume that keeps up.",
    sign: "One bottle, one signature, no fuss.",
  },
  "spice-meets-sophistication": {
    who: "The night owl",
    line: "For a bold man with an elegant side, who comes alive after dark.",
    sign: "Your best stories start after ten.",
  },
};

/** The scent words printed on the bottle's own label, for the perfumes whose notes are not listed. */
const LABEL_WORDS: Record<string, string[]> = {
  "sunshine-in-a-bottle": ["Citrus", "Fresh", "Floral"],
  "shine-without-apology": ["Lavender", "Citrus", "Aqua"],
};

/** What a note smells like, in plain words. */
const SMELLS: Record<string, string> = {
  agarwood: "Also called oud. Dark, smoky and rich.",
  amber: "Warm, golden and slightly sweet.",
  aqua: "Cool water and sea air.",
  aromatic: "Green herbs, crisp and clean.",
  bergamot: "Sparkling citrus with a green edge.",
  caramel: "Buttery, golden and sweet.",
  cardamom: "A bright, green spice.",
  cedar: "Clean, dry wood.",
  chestnut: "Roasted, nutty and smooth.",
  cinnamon: "Warm, sweet spice.",
  citrus: "Bright peel and sunlight.",
  "clary sage": "Soft herbs with a tea-like warmth.",
  floral: "Soft petals, lightly sweet.",
  fresh: "Clean and light, like open air.",
  grapefruit: "Sharp, juicy and wide awake.",
  jasmine: "White petals, rich and romantic.",
  lavender: "Calm, clean and a little herbal.",
  neroli: "Orange blossom, clean and sunny.",
  orchid: "Creamy, velvety petals.",
  pear: "Crisp, juicy fruit.",
  pepper: "A dry, lively spark.",
  raspberry: "Dark berry, softly sweet.",
  rose: "Velvety petals, deep and classic.",
  saffron: "Golden spice with a leathery edge.",
  sandalwood: "Creamy, smooth wood.",
  vanilla: "Warm, sweet and comforting.",
  "whipped vanilla": "Light, creamy and sweet.",
  woods: "Dry, calm and grounded.",
  woody: "Dry, calm and grounded.",
};

export interface ScentNote {
  /** "Top note", "Heart note", "Base note", or "On the label". */
  place: string;
  name: string;
  /** What it smells like, else when it is smelled. */
  text: string;
}

const WHEN: Record<string, string> = {
  "Top note": "The first thing you smell.",
  "Heart note": "Comes through as the perfume settles.",
  "Base note": "What stays on the skin.",
};

/** The three notes of a perfume, or the three scent words on its label when the store lists no real notes. */
export function scentNotes(p: Product): ScentNote[] {
  const smell = (name: string) => SMELLS[name.trim().toLowerCase()];
  const mood = new Set((parseShort(p)?.vibe ?? []).map((v) => v.toLowerCase()));
  const listed = (
    [
      ["Top note", p.notes_top],
      ["Heart note", p.notes_heart],
      ["Base note", p.notes_base],
    ] as const
  ).flatMap(([place, names]) => {
    // a mood word in the place of a note ("Playful") says nothing about the smell
    const real = names.filter((n) => !mood.has(n.toLowerCase()));
    return real.length ? [{ place, name: real.join(", "), text: (real.length === 1 && smell(real[0])) || WHEN[place] }] : [];
  });
  if (listed.length) return listed;
  return (LABEL_WORDS[p.slug] ?? []).map((name) => ({ place: "On the label", name, text: smell(name) ?? "" }));
}

/** Who a perfume suits. A perfume added in the admin has no words of its own here, so it gets a line made from its vibe. */
export function characterOf(p: Product): Character {
  const own = CHARACTERS[p.slug];
  if (own) return own;
  const vibe = parseShort(p)?.vibe ?? [];
  return {
    who: vibe[0] ? `The ${vibe[0].toLowerCase()} one` : "A new signature",
    line: vibe.length ? `For someone ${vibe.map((v) => v.toLowerCase()).join(", ")}.` : p.description.split(/(?<=[.!?])\s/)[0],
    sign: "",
  };
}

/** The perfume's own shop photo cut out around the bottle, all at one size on a clear ground; null when there is none. */
export function bottleCutout(p: Product): string | null {
  const src = `/images/cutouts/${p.slug}.webp`;
  return imageExists(src) ? src : null;
}

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
export const countWord = (n: number) => WORDS[n] ?? String(n);

/** The perfumes as they stand in the line: for her, then for him (then any for everyone). */
export function lineUp(products: Product[]): Product[] {
  const all = byType(products, "perfume");
  const side = (p: Product) => (p.collection === "women" ? 0 : p.collection === "men" ? 1 : 2);
  return [0, 1, 2].flatMap((n) => all.filter((p) => side(p) === n));
}
