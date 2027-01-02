import type { Product } from "../types";

/**
 * "Find your scent in 3 taps" on the home page: who it is for, when it is worn, and a personality.
 * Each personality leads to one perfume and says why. The perfume's price, sizes and photo come from the
 * catalogue; the reasons name its notes, so read them again when a perfume's notes are changed in the admin.
 */

export type Who = "women" | "men";
export type When = "day" | "evening";
export type Art = "flower" | "balloon" | "heart" | "cup" | "eye" | "disco" | "rose" | "bubbles" | "compass" | "window" | "bow" | "dumbbell" | "flame" | "watch" | "sun" | "moon" | "citrus";

export const WHO: { value: Who; label: string; bottle: string }[] = [
  { value: "women", label: "For her", bottle: "seductive" },
  { value: "men", label: "For him", bottle: "raw-freshness" },
];

export const WHEN: { value: When; label: string; line: string; art: Art }[] = [
  { value: "day", label: "In the day", line: "Work, college, lunch", art: "sun" },
  { value: "evening", label: "In the evening", line: "Dinner, parties, weddings", art: "moon" },
];

export interface Persona {
  /** Two sides of one person: "Silent and a good observer". */
  say: string;
  /** A small sign that it is you. */
  sign: string;
  art: Art;
  /** The perfume it leads to. */
  slug: string;
  /** The reason, with the perfume's name put in. */
  why: (name: string) => string;
}

export const PERSONAS: Record<Who, Record<When, Persona[]>> = {
  women: {
    day: [
      { say: "Cheerful and friendly", sign: "You bring the good mood along.", art: "flower", slug: "sunshine-in-a-bottle",
        why: (n) => `Because you bring the good mood wherever you go, and ${n} does the same. It is bright, fresh and floral, made for daytime and summer.` },
      { say: "Energetic and loves travelling", sign: "Your camera roll is mostly beaches.", art: "balloon", slug: "sunshine-in-a-bottle",
        why: (n) => `Because you are always ready for the next trip. ${n} is fresh and light with a touch of citrus, just right for beaches and holidays.` },
      { say: "Caring and soft-hearted", sign: "Everyone comes to you to talk.", art: "heart", slug: "sweet-comfort",
        why: (n) => `Because you make everyone feel at home. ${n} is sweet and soft, with whipped vanilla, jasmine and caramel.` },
      { say: "Calm and loves staying home", sign: "A blanket, a hot chocolate and one more episode.", art: "cup", slug: "sweet-comfort",
        why: (n) => `Because you know how to enjoy a quiet day. ${n} is as cosy as your favourite blanket, with warm vanilla and caramel.` },
    ],
    evening: [
      { say: "Silent and a good observer", sign: "You say little and notice everything.", art: "eye", slug: "seductive",
        why: (n) => `Because you say little and notice everything. ${n} has the same quiet pull: pear and jasmine first, then a warm vanilla that stays.` },
      { say: "Energetic and loves parties", sign: "You are still dancing when the lights come on.", art: "disco", slug: "shine-without-apology",
        why: (n) => `Because you light up every party. ${n} is bold and playful, with lavender, citrus and aqua, and it never tones itself down.` },
      { say: "Confident and romantic", sign: "You choose the lipstick first, then the evening.", art: "rose", slug: "bold-femininity",
        why: (n) => `Because you walk in calm and sure, and people remember you. ${n} is bold and elegant, with lavender, orchid and vanilla.` },
      { say: "Warm and easy to talk to", sign: "Strangers tell you their life story.", art: "bubbles", slug: "warmth-that-attracts",
        why: (n) => `Because people feel at ease around you. ${n} is warm and confident, with cardamom, clary sage and chestnut that draw them closer.` },
    ],
  },
  men: {
    day: [
      { say: "Energetic and loves travelling", sign: "Your bag is always half packed.", art: "compass", slug: "built-for-the-journey",
        why: (n) => `Because you would rather be moving than sitting still. ${n} is fresh and full of energy, with bergamot and sandalwood, made for days outdoors.` },
      { say: "Calm and curious", sign: "You always ask for the window seat.", art: "window", slug: "for-those-who-explore",
        why: (n) => `Because you feel at ease wherever you land. ${n} is light and balanced, with citrus, soft flowers and woods, made for travel.` },
      { say: "Relaxed and well dressed", sign: "A crisp white shirt is your answer to everything.", art: "bow", slug: "effortless-elegance",
        why: (n) => `Because you look good without seeming to try. ${n} is fresh and radiant, with grapefruit and neroli, for warm and easy days.` },
      { say: "Active and hardworking", sign: "Gym, work and dinner, all in one day.", art: "dumbbell", slug: "raw-freshness",
        why: (n) => `Because you need one perfume that keeps up with you. ${n} is fresh and spicy, with bergamot, pepper and cedar, right for every season.` },
    ],
    evening: [
      { say: "Silent and a good observer", sign: "Few words and good taste.", art: "eye", slug: "luxury-in-every-drop",
        why: (n) => `Because you let your good taste do the talking. ${n} is rich and elegant, with cinnamon, rose and oud.` },
      { say: "Bold and full of stories", sign: "Your best stories start after ten.", art: "flame", slug: "spice-meets-sophistication",
        why: (n) => `Because you come alive after dark. ${n} is spicy, bold and elegant, with saffron, rose and raspberry.` },
      { say: "Classic and romantic", sign: "Your watch is older than your phone.", art: "rose", slug: "luxury-in-every-drop",
        why: (n) => `Because you still believe in doing things well. ${n} is made for formal evenings, with cinnamon, rose and oud.` },
      { say: "Active and hardworking", sign: "You go straight from work to dinner.", art: "watch", slug: "raw-freshness",
        why: (n) => `Because you go from work to dinner without slowing down. ${n} goes with you, day and night, with bergamot, pepper and cedar.` },
    ],
  },
};

/** The perfume nearest to each one, offered beside it (and in its place while it is off the website). */
export const NEAR: Record<string, string> = {
  "sunshine-in-a-bottle": "sweet-comfort",
  "sweet-comfort": "sunshine-in-a-bottle",
  "shine-without-apology": "bold-femininity",
  "bold-femininity": "seductive",
  seductive: "bold-femininity",
  "warmth-that-attracts": "sweet-comfort",
  "built-for-the-journey": "raw-freshness",
  "for-those-who-explore": "effortless-elegance",
  "effortless-elegance": "for-those-who-explore",
  "raw-freshness": "built-for-the-journey",
  "luxury-in-every-drop": "spice-meets-sophistication",
  "spice-meets-sophistication": "luxury-in-every-drop",
};

const CAPITALS = new Set(["DVYN", "RYDR", "OSM"]);

/** "MIDNIGHT SAFFRON" → "Midnight Saffron"; DVYN, RYDR and OSM stay in capitals, as on their bottles. */
export const spokenName = (p: Product) =>
  CAPITALS.has(p.name) ? p.name : p.name.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
