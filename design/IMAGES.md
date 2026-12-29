# Images

Every image on the site has a drawn placeholder. When a photo file exists at its path, the site shows the photo instead, fading it in over the drawing.

## How a photo replaces a placeholder

1. Put the file at the path the site expects, for example `public/images/products/rydr.png`.
2. Restart `npm run dev`, or run `npm run images`. Either one rescans `public/images` and lists the photos that now exist.

Paths the site expects:

| Folder | What goes there |
|---|---|
| `public/images/hero/` | `<slug>-desktop.png` (landscape) and `<slug>-phone.png` (portrait) for midnight-saffron, osm, scarlet, rydr |
| `public/images/tiles/` | men, women, hampers, soaps, candles, minis |
| `public/images/products/` | one per product, named by its slug, for example `tan-zero.png` |
| `public/images/families/` | floral, fresh-citrus, gourmand, oud-amber, spicy-resinous |
| `public/images/hampers/` | meraki-box, wooden-tray, duo-box, duo-card, navy-case |
| `public/images/editorial/` | atelier, ingredients, women-craft, store, soaps-hero, candles-hero |
| `public/images/story/` | `founder.webp` (3:4), the founder photo on Our story, supplied by the client |

When Supabase is connected, product photos come from the `image_url` and `image_urls` fields (the "product-images" bucket). Hero slides, tiles and media come from the admin. Remote URLs are always shown.

## Generating stand-in photos with Codex

`design/image-manifest.json` lists all 85 images with their prompts and sizes. To rebuild it after editing the prompts, run `node design/build-manifest.mjs`.

When Codex runs from Claude Code, its image tool asks for approval, and its approval policy is "never", so the call is refused. Run Codex yourself instead:

```
codex
> Read design/image-manifest.json. For each item, generate the image with your image tool using its
> "prompt" and "size", and save it to public/images/<file>. Skip files that already exist.
```

Approve the image tool when Codex asks. Then run `npm run images`.

Generated images are stand-ins. Replace product photos with the real ones before launch, because generated bottles will not match the real Meraki bottles exactly. Never generate a photo of the founder.
