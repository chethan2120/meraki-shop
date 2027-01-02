// The soft light around the studio photos in the homepage campaign: one small picture per photo, in public/images/hero.
// Each is the photo's own edge colours carried outwards, softer the further they go, and faded to nothing, so the photo
// melts into its ground. It is made here, once, because some graphics cards paint a live CSS blur of a large photo as a
// black box. Run `node scripts/make-hero-glow.mjs` again after changing one of these photos.
import sharp from "sharp";

const PHOTOS = ["seductive", "spice-meets-sophistication", "built-for-the-journey", "sweet-comfort"];
const PHOTO = 240; // the photo's side here; the page draws the picture 1.5 times the photo's size, a quarter more on every side
const MORE = PHOTO / 4;
const SIDE = PHOTO + 2 * MORE;

const ease = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * x * (x * (6 * x - 15) + 10); };

for (const name of PHOTOS) {
  const wide = await sharp(`public/images/products/${name}-0.webp`)
    .resize(PHOTO, PHOTO)
    .removeAlpha()
    .extend({ top: MORE, bottom: MORE, left: MORE, right: MORE, extendWith: "copy" })
    .png()
    .toBuffer();
  const [near, far] = await Promise.all([12, 42].map((sigma) => sharp(wide).blur(sigma).raw().toBuffer()));
  const out = Buffer.alloc(SIDE * SIDE * 4);
  for (let y = 0; y < SIDE; y++) {
    for (let x = 0; x < SIDE; x++) {
      const fromMiddle = [x, y].map((v) => Math.abs(v + 0.5 - SIDE / 2));
      // from a little inside the photo's edge (0), rounded at the corners, to the edge of this picture (1)
      const away = Math.hypot(...fromMiddle.map((v) => Math.max(0, v - PHOTO * 0.34) / (SIDE / 2 - PHOTO * 0.34)));
      const soft = ease(away * 1.7);
      const i = y * SIDE + x;
      for (let c = 0; c < 3; c++) out[i * 4 + c] = Math.round(near[i * 3 + c] * (1 - soft) + far[i * 3 + c] * soft);
      out[i * 4 + 3] = Math.round(255 * ease(1 - away));
    }
  }
  const { size } = await sharp(out, { raw: { width: SIDE, height: SIDE, channels: 4 } }).webp({ quality: 90, smartSubsample: true }).toFile(`public/images/hero/${name}-glow.webp`);
  console.log(name, `${(size / 1024).toFixed(1)} KB`);
}
