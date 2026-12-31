import type { Product } from "../types";
import { byType, displayName, formatPrice, minPrice, optionLabel, parseShort, productType, signaturePicks, sizeLabel } from "../catalog";

/**
 * What the assistant may say about a product. Every word comes from the product's own fields
 * (name, family, notes, vibe, "best for", sizes, prices); nothing is inferred or embellished.
 */

const norm = (s: string) =>
  ` ${s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9₹]+/g, " ").replace(/\s+/g, " ").trim()} `;

/** Common spellings of perfume names, matched to the name, never to a slug. */
const ALIASES: Record<string, string[]> = {
  VELVETT: ["velvet"],
  RYDR: ["rider"],
  "MIDNIGHT SAFFRON": ["midnight"],
};

/**
 * The products a message names, in the order they appear. Longer names win, so "rose royale"
 * is the soap and not the perfume ROYALE. A name that several packs share finds the first pack.
 */
export function productsNamed(all: Product[], text: string): Product[] {
  let hay = norm(text);
  const keys: { key: string; p: Product }[] = [];
  for (const p of all) {
    keys.push({ key: norm(displayName(p)), p });
    keys.push({ key: norm(p.name), p });
    for (const a of ALIASES[p.name] ?? []) keys.push({ key: norm(a), p });
  }
  keys.sort((a, b) => b.key.length - a.key.length);
  const found: { at: number; p: Product }[] = [];
  for (const { key, p } of keys) {
    if (key.trim().length < 3) continue;
    const at = hay.indexOf(key);
    if (at < 0) continue;
    // blank the match out so a shorter name inside it cannot match again
    hay = hay.slice(0, at + 1) + "#".repeat(key.length - 2) + hay.slice(at + key.length - 1);
    if (!found.some((f) => f.p.name === p.name && f.p.pack_label === p.pack_label)) found.push({ at, p });
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.p);
}

/** Top, heart and base notes, or null when the catalogue lists none. */
export function notesOf(p: Product): { top: string[]; heart: string[]; base: string[] } | null {
  const all = [...p.notes_top, ...p.notes_heart, ...p.notes_base];
  if (!all.length) return null;
  // DVYN's listed notes are its mood words (brief, part 6): treat them as not listed.
  const vibe = new Set((parseShort(p)?.vibe ?? []).map((v) => v.toLowerCase()));
  if (vibe.size && all.every((n) => vibe.has(n.toLowerCase()))) return null;
  return { top: p.notes_top, heart: p.notes_heart, base: p.notes_base };
}

const joinList = (xs: string[], last = "and") =>
  xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${last} ${xs[xs.length - 1]}`;
const lower = (xs: string[]) => xs.map((x) => x.toLowerCase());
const article = (w: string) => (/^[aeiou]/i.test(w) ? "an" : "a");

export const forWhom = (p: Product) => (p.collection === "women" ? "for her" : p.collection === "men" ? "for him" : "");

/** "a floral oud eau de parfum for him", "a handmade scrub soap for all skin types", … */
export function kindOf(p: Product): string {
  switch (productType(p)) {
    case "perfume": {
      const fam = (p.family ?? p.category).toLowerCase();
      return `${article(fam)} ${fam} eau de parfum ${forWhom(p)}`.trim();
    }
    case "minis":
      return p.pack_label ? "a set of 10 ml perfume minis" : "a 10 ml perfume mini";
    case "soaps": {
      const c = p.category.toLowerCase();
      const what = /soap$/.test(c) ? c : `${c} soap`;
      return `a handmade ${what}${p.concentration ? ` for ${p.concentration.toLowerCase()}` : ""}`;
    }
    case "candles": {
      const c = p.category.toLowerCase();
      return `${article(c)} ${c}`;
    }
  }
}

/** Sizes with their prices: "50 ml for ₹899 or 100 ml for ₹1,599". */
export function sizesWithPrices(p: Product): string {
  if (p.size_options.length > 1)
    return joinList(p.size_options.map((o) => `${optionLabel(o, p.size_unit)} for ${formatPrice(o.price_aed)}`), "or");
  const size = sizeLabel(p);
  return size ? `${size} for ${formatPrice(p.price_aed)}` : formatPrice(p.price_aed);
}

export function detailsText(p: Product, askedStock = false): string {
  const sizes = p.size_options.length > 1
    ? `It comes in ${sizesWithPrices(p)}.`
    : sizeLabel(p) ? `${capital(sizesWithPrices(p))}.` : `It costs ${formatPrice(p.price_aed)}.`;
  const stock = askedStock ? " Its page shows if a size is sold out." : "";
  const pack = productType(p) === "minis" && p.pack_label ? " You choose the perfumes that go in it, on its page." : "";
  return `${displayName(p)} is ${kindOf(p)}. ${sizes}${pack}${stock}`;
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The notes answer: a sentence, plus Top / Heart / Base rows when the catalogue has them. */
export function notesAnswer(p: Product): { text: string; facts?: { label: string; value: string }[]; listed: boolean } {
  const name = displayName(p);
  const t = productType(p);
  if (t === "perfume") {
    const n = notesOf(p);
    const vibe = parseShort(p)?.vibe ?? [];
    if (!n)
      return {
        text: `${vibe.length ? `${name} is described as ${joinList(lower(vibe))}. ` : ""}Its notes aren't listed yet. Our team can tell you on WhatsApp.`,
        listed: false,
      };
    const facts = [
      { label: "Top", value: n.top.join(", ") },
      { label: "Heart", value: n.heart.join(", ") },
      { label: "Base", value: n.base.join(", ") },
    ].filter((f) => f.value);
    return { text: `The notes of ${name}, ${kindOf(p)}:`, facts, listed: true };
  }
  const notes = [...p.notes_top, ...p.notes_heart, ...p.notes_base];
  if (t === "soaps")
    return notes.length
      ? { text: `${name} is made with ${joinList(lower(notes))}.${p.concentration ? ` It suits ${p.concentration.toLowerCase()}.` : ""}`, listed: true }
      : { text: `${p.short_description} Our team can tell you more on WhatsApp.`, listed: false };
  if (t === "candles")
    return notes.length
      ? { text: `${name} has scent notes of ${joinList(lower(notes))}.`, listed: true }
      : { text: "Its scent notes aren't listed yet. Our team can tell you on WhatsApp.", listed: false };
  return {
    text: `${name} ${p.pack_label ? "holds 10 ml bottles" : "is a 10 ml bottle"} of our eau de parfum. Each perfume's page lists its notes.`,
    listed: true,
  };
}

/** Rows for a side-by-side comparison of two products. */
export function compareRows(a: Product, b: Product): { label: string; a: string; b: string }[] {
  const rows: { label: string; a: string; b: string }[] = [];
  const add = (label: string, f: (p: Product) => string) => rows.push({ label, a: f(a) || "—", b: f(b) || "—" });
  const perfumes = productType(a) === "perfume" && productType(b) === "perfume";
  if (perfumes) {
    add("For", (p) => (p.collection === "women" ? "Her" : p.collection === "men" ? "Him" : "Everyone"));
    add("Family", (p) => p.family ?? p.category);
    const na = notesOf(a), nb = notesOf(b);
    if (na || nb) {
      rows.push({ label: "Top", a: na?.top.join(", ") || "Not listed", b: nb?.top.join(", ") || "Not listed" });
      rows.push({ label: "Heart", a: na?.heart.join(", ") || "Not listed", b: nb?.heart.join(", ") || "Not listed" });
      rows.push({ label: "Base", a: na?.base.join(", ") || "Not listed", b: nb?.base.join(", ") || "Not listed" });
    } else {
      rows.push({ label: "Notes", a: "Not listed", b: "Not listed" });
    }
    add("Mood", (p) => (parseShort(p)?.vibe ?? []).join(", "));
    add("Best for", (p) => (parseShort(p)?.bestFor ?? []).join(", "));
  } else {
    add("Type", (p) => capital(kindOf(p).replace(/^an? /, "")));
    add("Notes", (p) => [...p.notes_top, ...p.notes_heart, ...p.notes_base].join(", "));
  }
  add("Size", (p) => (p.size_options.length > 1 ? p.size_options.map((o) => optionLabel(o, p.size_unit)).join(", ") : sizeLabel(p) ?? ""));
  add("Price", (p) => (p.size_options.length > 1 ? p.size_options.map((o) => formatPrice(o.price_aed)).join(" / ") : formatPrice(p.price_aed)));
  return rows;
}

/* ------------------------------------------------------------------ */
/* Picks                                                               */
/* ------------------------------------------------------------------ */

export const QUIZ = {
  who: { q: "Who is it for?", a: ["For her", "For him", "No preference"] },
  scent: { q: "Which kind of scent do you like?", a: ["Fresh & citrus", "Floral & romantic", "Woody & oud", "Warm & spicy", "Sweet & gourmand"] },
  when: { q: "When will you wear it most?", a: ["Every day", "Evenings & occasions", "A bit of both"] },
} as const;

/** The quiz: "Who is it for?" narrows the pool; the other answers rank within it. */
export function scorePerfumes(all: Product[], who: string, scent: string, when: string): Product[] {
  const every = byType(all, "perfume");
  const want = who === "For her" ? "women" : who === "For him" ? "men" : null;
  const perfumes = want ? every.filter((p) => p.collection === want) : every;
  const has = (p: Product, words: string[]) => {
    const hay = [p.category, p.family, ...p.notes_top, ...p.notes_heart, ...p.notes_base].join(" ").toLowerCase();
    return words.some((w) => hay.includes(w));
  };
  const scentRules: Record<string, { cat: string; words: string[] }> = {
    "Fresh & citrus": { cat: "Fresh & Citrus", words: ["citrus", "bergamot", "grapefruit", "fresh"] },
    "Floral & romantic": { cat: "Floral", words: ["floral", "rose", "jasmine", "orchid", "neroli"] },
    "Woody & oud": { cat: "Oud & Amber", words: ["oud", "agarwood", "sandalwood", "cedar", "woody", "woods"] },
    "Warm & spicy": { cat: "Spicy & Resinous", words: ["spicy", "saffron", "pepper", "cinnamon", "cardamom"] },
    "Sweet & gourmand": { cat: "Gourmand", words: ["gourmand", "vanilla", "caramel", "chestnut"] },
  };
  const rule = scentRules[scent];
  const scored = perfumes.map((p) => {
    let s = 0;
    if (rule) {
      if (p.category === rule.cat) s += 4;
      if (has(p, rule.words)) s += 2;
    }
    const info = parseShort(p);
    const best = (info?.bestFor ?? []).join(" ").toLowerCase();
    const vibe = (info?.vibe ?? []).join(" ").toLowerCase();
    if (scent === "Fresh & citrus" && vibe.includes("fresh")) s += 1;
    if (when === "Every day" && /daily|daytime|casual/.test(best)) s += 2;
    if (when === "Evenings & occasions" && /evening|occasion|date|part|formal/.test(best)) s += 2;
    if (when === "A bit of both") s += /day & night|all seasons/.test(best) ? 2 : /daily|evening/.test(best) ? 1 : 0;
    return { p, s };
  });
  return scored.sort((a, b) => b.s - a.s || minPrice(a.p) - minPrice(b.p)).slice(0, 3).map((x) => x.p);
}

/** Signature perfumes for her or for him (the admin's featured_signature flag), three at most. */
export function giftPicks(all: Product[], who: "her" | "him"): Product[] {
  const want = who === "her" ? "women" : "men";
  const marked = signaturePicks(all, 24).filter((p) => p.collection === want);
  return (marked.length ? marked : byType(all, "perfume").filter((p) => p.collection === want)).slice(0, 3);
}

/**
 * Products at or under a budget: perfumes first, dearest first. Every perfume costs the same, so the signature ones
 * lead, for her and for him in turn; otherwise all four would be from one collection.
 */
export function underBudget(all: Product[], n: number): Product[] {
  const signature = signaturePicks(all, 24);
  const turn = (p: Product) => (signature.includes(p) ? signature.indexOf(p) : signature.length);
  return all
    .filter((p) => minPrice(p) <= n)
    .sort((a, b) => Number(productType(a) !== "perfume") - Number(productType(b) !== "perfume") || minPrice(b) - minPrice(a) || turn(a) - turn(b))
    .slice(0, 4);
}

/** Two example questions built from the catalogue, so they always name real perfumes. */
export function exampleQuestions(all: Product[]): string[] {
  const sig = signaturePicks(all, 24).filter((p) => notesOf(p));
  const men = sig.filter((p) => p.collection === "men");
  const out: string[] = [];
  const first = sig.find((p) => p.collection === "women") ?? sig[0];
  if (first) out.push(`Notes of ${first.name}`);
  if (men.length >= 2) out.push(`Compare ${men[0].name} and ${men[1].name}`);
  return out;
}
