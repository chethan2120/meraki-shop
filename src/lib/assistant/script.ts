import type { Product, ShippingSettings } from "../types";
import { displayName, searchProducts } from "../catalog";
import { business, waLink } from "../data/site";
import { chatCopy, waText } from "./facts";
import { QUIZ, compareRows, detailsText, giftPicks, notesAnswer, productsNamed, scorePerfumes, underBudget } from "./catalogue";

/**
 * The scripted assistant (brief: "Chat assistant"). Pure functions: each takes what was asked and
 * returns what to say next (`Turn`), with no React and no network. Everything a turn holds is plain
 * data (products by slug, chips by action), so a conversation can be saved and restored as it is.
 */

export type Step = "menu" | "quiz" | "delivery" | "returns" | "cancel" | "track" | "gifts" | "person";
export type QuizKey = keyof typeof QUIZ;
export type QuizState = Partial<Record<QuizKey, string>>;

export type ChipAction =
  | { kind: "step"; step: Step }
  | { kind: "quiz"; key: QuizKey; value: string }
  | { kind: "gift"; who: "her" | "him" }
  | { kind: "ask"; text: string };

export interface Chip { label: string; action: ChipAction }
export interface LinkAction { label: string; href: string; external?: boolean }

export interface BotPart {
  text?: string;
  /** Product cards, by slug. */
  products?: string[];
  /** A side-by-side table of two products, by slug. */
  compare?: [string, string];
  /** Short label / value rows, such as a perfume's notes. */
  facts?: { label: string; value: string }[];
  actions?: LinkAction[];
  /** Written by the optional AI model, not by the script. */
  ai?: boolean;
}

export interface Turn {
  parts: BotPart[];
  chips: Chip[];
  /** The quiz answers after this turn, when the turn changes them. */
  quiz?: QuizState;
}

export interface Ctx {
  products: Product[];
  shipping: ShippingSettings;
  quiz: QuizState;
  /** The product whose page is open, if any: WhatsApp messages then name it. */
  pageProduct?: Product | null;
}

export const MENU: { label: string; step: Step }[] = [
  { label: "Suggest a perfume", step: "quiz" },
  { label: "Gifts and bulk orders", step: "gifts" },
  { label: "Delivery and COD", step: "delivery" },
  { label: "Returns", step: "returns" },
  { label: "Track my order", step: "track" },
  { label: "Talk to a person", step: "person" },
];

const step = (label: string, s: Step): Chip => ({ label, action: { kind: "step", step: s } });
export const menuChips = (): Chip[] => MENU.map((m) => step(m.label, m.step));
const back = (...extra: Chip[]): Chip[] => [...extra, step("Back to the menu", "menu")];
export const backChips = (): Chip[] => back();
const answers = (key: QuizKey): Chip[] => QUIZ[key].a.map((a) => ({ label: a, action: { kind: "quiz", key, value: a } }));
const slugs = (ps: Product[]) => ps.map((p) => p.slug);

/** WhatsApp, prefilled; on a product page the message names that product. */
export const whatsappFor = (ctx: Pick<Ctx, "pageProduct">) =>
  waLink(ctx.pageProduct ? waText.about(displayName(ctx.pageProduct)) : waText.general);

const waAction = (ctx: Ctx, label = "Chat on WhatsApp"): LinkAction => ({ label, href: whatsappFor(ctx), external: true });

export function greetingTurn(ctx: Ctx): Turn {
  return { parts: [{ text: chatCopy(ctx.shipping).greeting }], chips: menuChips() };
}

export function fallbackTurn(ctx: Ctx): Turn {
  return { parts: [{ text: chatCopy(ctx.shipping).unknown, actions: [waAction(ctx)] }], chips: back() };
}

export function stepTurn(s: Step, ctx: Ctx): Turn {
  const c = chatCopy(ctx.shipping);
  switch (s) {
    case "menu":
      return { parts: [{ text: c.menuPrompt }], chips: menuChips() };
    case "quiz":
      return { parts: [{ text: c.quizIntro }, { text: QUIZ.who.q }], chips: answers("who"), quiz: {} };
    case "delivery":
      return { parts: [{ text: c.delivery }, ...(c.cod ? [{ text: c.cod }] : [])], chips: back(step("Returns", "returns")) };
    case "returns":
      return { parts: [{ text: c.returns }, { text: c.refunds }], chips: back(step("Cancel an order", "cancel")) };
    case "cancel":
      return { parts: [{ text: c.cancel, actions: [{ label: "WhatsApp us", href: waLink(waText.cancel), external: true }] }], chips: back() };
    case "track":
      return { parts: [{ text: c.track, actions: [{ label: "My orders", href: "/account#account-orders" }] }], chips: back() };
    case "gifts":
      return {
        parts: [
          { text: c.gifts, actions: [{ label: "Perfume minis", href: "/shop?type=minis" }, { label: "Shop perfume", href: "/shop?type=perfume" }] },
          { text: c.bulk, actions: [{ label: "Bulk orders", href: "/bulk-orders" }, { label: "Enquire on WhatsApp", href: waLink(waText.bulk), external: true }] },
        ],
        chips: back(
          { label: "Perfume gift for her", action: { kind: "gift", who: "her" } },
          { label: "Perfume gift for him", action: { kind: "gift", who: "him" } },
        ),
      };
    case "person":
      return { parts: [{ text: c.person, actions: [waAction(ctx)] }], chips: back() };
  }
}

export function quizTurn(key: QuizKey, value: string, ctx: Ctx): Turn {
  const quiz: QuizState = { ...ctx.quiz, [key]: value };
  if (key === "who") return { parts: [{ text: QUIZ.scent.q }], chips: answers("scent"), quiz };
  if (key === "scent") return { parts: [{ text: QUIZ.when.q }], chips: answers("when"), quiz };
  const c = chatCopy(ctx.shipping);
  const picks = scorePerfumes(ctx.products, quiz.who ?? "", quiz.scent ?? "", quiz.when ?? "");
  return {
    parts: [
      { text: c.quizResult(quiz.scent ?? "your choice"), products: slugs(picks) },
      { text: c.quizMinis, actions: [{ label: "Shop minis", href: "/shop?type=minis" }] },
    ],
    chips: [step("Start over", "quiz"), step("Delivery and COD", "delivery"), step("Talk to a person", "person")],
    quiz: {},
  };
}

export function giftTurn(who: "her" | "him", ctx: Ctx): Turn {
  const c = chatCopy(ctx.shipping);
  const picks = giftPicks(ctx.products, who);
  const other = who === "her" ? "him" : "her";
  return {
    parts: [
      ...(picks.length ? [{ text: c.giftPicks(who), products: slugs(picks) }] : []),
      { text: c.giftMinis, actions: [{ label: "Perfume minis", href: "/shop?type=minis" }] },
    ],
    chips: back({ label: `Perfume gift for ${other}`, action: { kind: "gift", who: other } }),
  };
}

/* ------------------------------------------------------------------ */
/* Typed questions                                                     */
/* ------------------------------------------------------------------ */

const RX = {
  hello: /^(hi+|hello+|hey+|namaste|namaskar|good (morning|afternoon|evening))\b[\s!.,]*(there|team|meraki)?[\s!.,]*$/,
  thanks: /^(ok(ay)?,? )?(thanks?|thank you|thank u|thx|ty)\b[\s!.,]*(a lot|so much)?[\s!.,]*$/,
  compare: /\b(compare|comparison|vs|versus|difference|different|differ|better|or|between|which one)\b/,
  notes: /\b(notes?|smells?|smelling|scents?|fragrance|ingredients?|made (with|of)|accords?)\b|\bwhat('?s| is| does) .{0,40}\blike\b/,
  details: /\b(price|prices|cost|costs|how much|rate|rs|inr|size|sizes|ml|bottle|quantity|concentration|edp|edt|eau de parfum|parfum|available|availability|in stock|stock|sold out|buy|order it)\b|₹/,
  stock: /\b(available|availability|in stock|stock|sold out)\b/,
  budget: /(?:under|below|less than|upto|up to|within|max|budget|₹|rs\.?|inr)\s*₹?\s*(\d{2,5})/,
  budgetOnly: /^\s*₹?\s*(\d{3,5})\s*$/,
  cod: /cash on delivery|\bcod\b/,
  pay: /\b(pay|payment|payments|upi|card|razorpay|net ?banking|gpay|phonepe|paytm)\b/,
  cancel: /\bcancel/,
  track: /\btrack|order status|status of my order|where('?s| is) my (last |recent )?(order|parcel|package)|\bmy (last |recent )?(order|parcel|package)\b|\border (no|number|id)\b|shipped yet|not (yet )?(received|delivered)/,
  returns: /\b(return|returns|refund|refunds|exchange|damaged|broken|wrong (item|product))\b/,
  delivery: /\b(deliver\w*|shipping|ship|shipped|courier|dispatch\w*|pin ?code)\b/,
  hampers: /\bhampers?\b/,
  bulk: /\b(bulk|corporate|wholesale|in quantity|large order|companies|company order|employees?|team gifts?|client gifts?)\b/,
  gifts: /\b(gift\w*|wedding|diwali|rakhi|present|birthday|anniversary)\b/,
  sizes: /\b(sizes?|100 ?ml|50 ?ml|10 ?ml|how (big|many ml))\b/,
  her: /\b(her|she|wife|girlfriend|mother|mom|mum|sister|daughter|women|woman|ladies|lady|female)\b/,
  him: /\b(him|he|husband|boyfriend|father|dad|brother|son|men|man|gents|male)\b/,
  buy: /\bhow (do|can|to) (i |we )?(buy|order|purchase|check ?out)\b|\bplace an order\b|\b(add to )?(cart|bag)\b|\bcheck ?out\b/,
  hours: /\b(timings?|opening hours|store hours|working hours|business hours|what time|open (on|today|now|tomorrow)|are you open|closing time|sunday)\b/,
  store: /\bstore\b|address|visit|nagpur|location|where are you|shop near|directions/,
  longevity: /\b(longevity|long[- ]?lasting|stay on|stays on|staying power|projection|sillage)\b|\bhow long\b.*\b(last|stay)|\blasts?\b/,
  quiz: /suggest|recommend|which perfume|quiz|help me (choose|pick|find)|confused|best perfume/,
  person: /\b(human|person|agent|someone|talk|call|whatsapp|phone|contact)\b/,
};

/** The script's answer to a typed question, or null when it has none (then: AI, if set up, or fallbackTurn). */
export function typedTurn(raw: string, ctx: Ctx): Turn | null {
  const t = raw.toLowerCase().replace(/\s+/g, " ").trim();
  if (!t) return null;
  const c = chatCopy(ctx.shipping);
  const say = (...parts: BotPart[]): Turn => ({ parts, chips: back() });

  if (RX.hello.test(t)) return { parts: [{ text: c.hello }], chips: menuChips() };
  if (RX.thanks.test(t)) return { parts: [{ text: c.thanks }], chips: menuChips() };

  const named = productsNamed(ctx.products, raw);
  if (named.length >= 2 && RX.compare.test(t)) {
    const [a, b] = named;
    return say({ text: `Here is how ${displayName(a)} and ${displayName(b)} compare:`, compare: [a.slug, b.slug] });
  }
  if (named.length && RX.notes.test(t))
    return say(...named.slice(0, 2).map((p) => {
      const n = notesAnswer(p);
      return { text: n.text, facts: n.facts, products: [p.slug], actions: n.listed ? undefined : [waAction({ ...ctx, pageProduct: p })] };
    }));
  if (named.length && RX.details.test(t))
    return say(...named.slice(0, 2).map((p) => ({ text: detailsText(p, RX.stock.test(t)), products: [p.slug] })));

  const budget = t.match(RX.budget) ?? t.match(RX.budgetOnly);
  if (budget) {
    const n = Number(budget[1]);
    const list = underBudget(ctx.products, n);
    return list.length ? say({ text: c.budget(n), products: slugs(list) }) : fallbackTurn(ctx);
  }
  if (RX.cod.test(t)) return say({ text: c.codTyped });
  if (RX.pay.test(t)) return say({ text: c.payment });
  if (RX.cancel.test(t)) return stepTurn("cancel", ctx);
  if (RX.track.test(t)) return stepTurn("track", ctx);
  if (RX.returns.test(t)) return stepTurn("returns", ctx);
  if (RX.delivery.test(t)) return stepTurn("delivery", ctx);
  if (RX.hampers.test(t))
    return say({ text: c.hampers, actions: [{ label: "Perfume minis", href: "/shop?type=minis" }, { label: "Bulk orders", href: "/bulk-orders" }] });
  if (RX.bulk.test(t))
    return say({ text: c.bulk, actions: [{ label: "Bulk orders", href: "/bulk-orders" }, { label: "Enquire on WhatsApp", href: waLink(waText.bulk), external: true }] });
  if (RX.gifts.test(t)) {
    const her = RX.her.test(t), him = RX.him.test(t);
    if (her !== him) return giftTurn(her ? "her" : "him", ctx);
    return stepTurn("gifts", ctx);
  }
  if (RX.buy.test(t)) return say({ text: `Open the product, choose a size (for a minis pack, choose its perfumes) and press Buy now, or Add to cart to keep looking.${c.cod ? ` ${c.cod}` : ""}` });
  if (RX.sizes.test(t)) return say({ text: c.sizes, actions: [{ label: "Perfumes", href: "/shop?type=perfume" }, { label: "Minis", href: "/shop?type=minis" }] });
  if (RX.hours.test(t))
    return say({ text: c.hours, actions: [{ label: "Store details", href: "/locations" }] });
  if (RX.store.test(t))
    return say({ text: c.store, actions: [{ label: "Get directions", href: business.mapUrl, external: true }, { label: "Store details", href: "/locations" }] });
  if (RX.longevity.test(t)) return say({ text: c.longevity });
  if (RX.quiz.test(t)) return stepTurn("quiz", ctx);
  if (RX.person.test(t)) return stepTurn("person", ctx);

  if (named.length) return say({ text: c.closest(Math.min(named.length, 3)), products: slugs(named.slice(0, 3)) });
  const found = searchProducts(ctx.products, raw.replace(/[?.!,]/g, " ")).slice(0, 3);
  if (found.length) return say({ text: c.closest(found.length), products: slugs(found) });
  return null;
}

/** Plain-text summary of a bot part, for the AI model's view of the conversation so far. */
export function partAsText(p: BotPart, products: Product[]): string {
  const name = (slug: string) => {
    const x = products.find((q) => q.slug === slug);
    return x ? displayName(x) : slug;
  };
  const bits: string[] = [];
  if (p.text) bits.push(p.text);
  if (p.facts?.length) bits.push(p.facts.map((f) => `${f.label}: ${f.value}`).join("; "));
  if (p.products?.length) bits.push(p.products.map(name).join(", "));
  if (p.compare) {
    const [a, b] = p.compare.map((s) => products.find((q) => q.slug === s));
    if (a && b) bits.push(compareRows(a, b).map((r) => `${r.label}: ${r.a} / ${r.b}`).join("; "));
  }
  return bits.join(" ");
}
