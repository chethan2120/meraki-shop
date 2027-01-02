/**
 * Art direction only: colours and campaign pictures per perfume, taken from the bottles
 * and the brand's own photos. It is never sent to or read from the backend; a product
 * without an entry simply uses the house defaults.
 */

export interface Look {
  /** The colour of the bow tied at the bottle's neck. */
  bow: string;
  /** A deep colour from the perfume's photo, for accents. */
  mood: string;
  /** A pale wash of the same colour, for page backgrounds. */
  tint: string;
  /** A bright colour for the perfume's own scene in the scent quiz, and the light disc behind its bottle there. */
  bright: string;
  glow: string;
  /** A campaign picture without words, when the brand has one. */
  campaign?: string;
  /** A wide panorama, when the brand has one. */
  wide?: string;
  /** A short film of the bottle, when the brand has one. */
  film?: string;
}

const looks: Record<string, Look> = {
  "spice-meets-sophistication": { bow: "#2a3f9e", mood: "#16204a", tint: "#eceef5", bright: "#ffc651", glow: "#ffecbc", campaign: "/images/editorial/midnight-saffron.webp", wide: "/images/page-hero/midnight-saffron-wide.webp" },
  "luxury-in-every-drop": { bow: "#1c1916", mood: "#9a5a18", tint: "#f5ede1", bright: "#ffbd75", glow: "#ffe8cc", campaign: "/images/editorial/osm.webp", wide: "/images/page-hero/osm-wide.webp", film: "/videos/film-osm.mp4" },
  seductive: { bow: "#7e1b2b", mood: "#8e1f2c", tint: "#f7ecec", bright: "#ffa698", glow: "#ffded7", campaign: "/images/editorial/scarlet.webp", wide: "/images/page-hero/scarlet-wide.webp" },
  "built-for-the-journey": { bow: "#4c7d43", mood: "#2d4a2a", tint: "#edf1ea", bright: "#bde493", glow: "#eaf8d9", campaign: "/images/editorial/rydr.webp", film: "/videos/reel-rydr.mp4" },
  "bold-femininity": { bow: "#6e4b3a", mood: "#a87a34", tint: "#f6efe2", bright: "#ffd561", glow: "#fff0bd" },
  "effortless-elegance": { bow: "#8fb6db", mood: "#3f8f99", tint: "#eaf2f2", bright: "#97e2dd", glow: "#dcf8f5", film: "/videos/reel-desire.mp4" },
  "for-those-who-explore": { bow: "#3b2c6c", mood: "#4b4f7c", tint: "#eeedf4", bright: "#b3c4fb", glow: "#e6ecff" },
  "raw-freshness": { bow: "#a5a9ae", mood: "#2e4d78", tint: "#ebeff4", bright: "#a6d7f9", glow: "#e1f2ff" },
  "shine-without-apology": { bow: "#5c2f8f", mood: "#7a64a8", tint: "#f2eef7", bright: "#cbb8f7", glow: "#eee7ff" },
  "sunshine-in-a-bottle": { bow: "#e3a38f", mood: "#c97a68", tint: "#f9efec", bright: "#ffc9b2", glow: "#ffeade" },
  "sweet-comfort": { bow: "#d6a2b1", mood: "#a9784a", tint: "#f7f1e8", bright: "#fbc9d2", glow: "#ffeef0" },
  "warmth-that-attracts": { bow: "#7b1e58", mood: "#5a1f2a", tint: "#f4eaee", bright: "#f7a8c4", glow: "#ffdfea" },
};

const house: Look = { bow: "#a6803f", mood: "#7a5a2a", tint: "#f5efe6", bright: "#f6d894", glow: "#fdf2d6" };

export function lookFor(slug: string): Look {
  return looks[slug] ?? house;
}

export function hasLook(slug: string): boolean {
  return slug in looks;
}
