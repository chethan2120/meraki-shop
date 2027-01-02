import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

/**
 * `npm run build` puts a fix into Next.js's copy of React (scripts/fix-react-hydration.mjs). The build cache takes files in
 * node_modules as never changing, and would go on using the React it knew before the fix; so the cache carries that file's mark.
 */
const reactMark = () => createHash("sha256").update(readFileSync(new URL("./node_modules/next/dist/compiled/react-dom/cjs/react-dom-client.production.js", import.meta.url))).digest("hex").slice(0, 12);

/** @type {import("next").NextConfig} */
const nextConfig = {
  // A second build folder can be named for a side-by-side preview; the default stays ".next".
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Titles and descriptions always arrive in the page head. Next.js would otherwise send them after the page has started
  // when the server is slow, and React then sometimes failed to match the shop to its HTML (error #418).
  htmlLimitedBots: /.*/,
  images: {
    // WebP only: the photos are already WebP, and AVIF encoding made first loads slow.
    formats: ["image/webp"],
    // Every quality the components ask for (required from Next.js 16). A picture that names none gets the one
    // nearest 75, so 85 is the site's default: label lettering and stripes stay crisp for about a third more
    // bytes than 75. 88 for the wide page pictures (ArtImage), 90 for the hero's bottles, the product gallery and the logo.
    qualities: [85, 88, 90],
    // Supabase storage ("product-images" bucket) will be added here when the backend is connected.
    remotePatterns: [{ protocol: "https", hostname: "**.supabase.co" }],
  },
  // for builds only: `npm run dev` uses Turbopack, which has no such setting
  ...(process.env.NODE_ENV === "production" && {
    webpack(config) {
      if (config.cache && typeof config.cache === "object") config.cache.version = `${config.cache.version ?? ""}|react-${reactMark()}`;
      return config;
    },
  }),
  async headers() {
    return [
      {
        // The vercel.app address is for checking the site before it moves to merakiblends.com:
        // search engines are asked to leave it out, so it never competes with the real address.
        source: "/:path*",
        has: [{ type: "host", value: ".*\\.vercel\\.app" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/minis", destination: "/shop?type=minis", permanent: true },
      // gift hampers are off the website (December 2026): old links open the shop
      { source: "/hampers", destination: "/shop", permanent: false },
      { source: "/gift-hampers", destination: "/shop", permanent: false },
      { source: "/corporate-gifting", destination: "/bulk-orders", permanent: false },
      // the single mini is off the website: minis are sold in packs
      { source: "/product/meraki-perfume-mini", destination: "/shop?type=minis", permanent: false },
      { source: "/heritage", destination: "/", permanent: true },
      { source: "/shop/category/minis", destination: "/shop?type=minis", permanent: true },
      // soap and candle categories: their shop filter, which opens the whole shop while they are off the website
      { source: "/shop/category/:type(soaps|candles)", destination: "/shop?type=:type", permanent: false },
      {
        source: "/collections",
        has: [{ type: "query", key: "collection", value: "(?<c>men|women)" }],
        destination: "/shop?collection=:c",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
