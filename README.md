# Meraki Blends storefront

The online store front end for Meraki Blends. It uses Next.js 15 (App Router), React 19, Tailwind CSS 4, Motion and Lenis for smooth scrolling.

```
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

`npm run dev` uses Turbopack. The development server compiles each page the first time it is opened (well under a second with Turbopack, several seconds with the older webpack compiler), so it is slower than the real site. To judge speed, use `npm run build && npm start` or the Vercel address. Run one development server at a time: two in the same folder share the `.next` folder and slow each other down.

## Where things are

| Path | What it holds |
|---|---|
| `src/lib/data/products.ts` | Sample catalogue: 54 products from the brief. The site shows 15 of them (12 perfumes and 3 minis packs); the 39 soaps and candles are off the website (see below). Field names match the Supabase `products` table. |
| `src/lib/data/site.ts` | Business facts, shipping settings, coupons, category tiles, homepage media, the bulk-order wording (`bulk`) and the hours a perfume lasts (`lasting`) |
| `src/lib/data/quiz.ts` | The home page's scent quiz: its questions, the 16 personalities, the perfume each one leads to and the reason given. The reasons name the perfume's notes, so read them again when notes change in the admin. The drawings are in `src/components/home/ScentArt.tsx`. |
| `src/lib/data/hero.ts` | The home page's five campaign scenes (Scarlet, OSM, Midnight Saffron, RYDR, Bliss). Their words, notes and prices come from the catalogue; their colours and photo crops are set here. The admin can change their words, photos and order, and add scenes (`groundFrom` mixes the background from the photo's edge colour). |
| `src/lib/content.ts` | What the admin saved for the website (slides, categories, banners, films, page pictures, fonts, product words and photos), checked as it is read |
| `src/lib/storefront.ts` | Puts the catalogue together: the site's own products, the database's prices and stock, and the admin's changes |
| `src/lib/wishlist.ts` | The signed-in customer's wishlist in the database |
| `src/lib/assistant/` | The chat assistant: its fixed wording (`facts.ts`, from the brief), catalogue lookups, the scripted replies and the optional AI prompt |
| `src/app/api/assistant/route.ts` | The optional AI answers for the chat (off unless configured, see below) |
| `src/lib/api.ts` | The single data doorway for the shop: prices from the store's database, accounts, checkout and enquiries |
| `src/lib/admin.ts`, `src/lib/adminContent.ts`, `src/lib/adminUpload.ts`, `src/app/admin/` | The admin portal, its data and its photo uploads (see below) |
| `src/lib/catalog.ts` | Filters, sorting, search, shop titles and intros, URL parameters |
| `src/lib/data/scents.ts` | The Perfume page's words: which person each perfume suits, and what each note smells like |
| `src/lib/cart.ts`, `src/lib/cart-order.ts` | The cart, and paying for several items in one order (see below) |
| `src/lib/store.tsx` | Browser state: session, wishlist, cart, toasts, the open panels (search, chat, menu, cart, checkout) |
| `src/components/perfume/` | The Perfume page (see below) |
| `src/components/layout/` | Announcement bar, header and mega menu, phone menu, search, chat assistant, footer |
| `src/components/art/` | Drawn placeholders shown until photos exist (see `design/IMAGES.md`) |
| `src/app/**` | One folder per page |

## Connecting the backend

The store's backend (Supabase for accounts, orders, coupons and enquiries; Razorpay for payment; Shiprocket for delivery, on the server) is reached through one file, `src/lib/meraki-backend.ts`. Don't edit it: it comes from the backend project. `src/lib/api.ts` keeps the storefront's function names and calls it.

It switches on when these are set, in `.env.local` for local work and in Vercel → Settings → Environment Variables for the live site (names in `.env.example`):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_RAZORPAY_KEY_ID`: the test key (`rzp_test_…`) on previews, the live key only on production.

All three are public by design. Never put the Razorpay key secret, the Supabase service role key or the Shiprocket login in this project. The values are built into the pages, so rebuild (or restart `npm run dev`) after changing them.

**Until they are set, the site runs on sample data in the browser:** no email is sent and any 6-digit code works, accounts exist only in that browser and at that address, no payment is taken, and enquiries go nowhere. Checkout, the contact form and the account pages then show a "Preview" note saying so.

**Prices, sizes and stock come from the store's database**, which is also what the server charges. `getProducts` in `api.ts` lays them over the site's own pictures and words (`src/lib/storefront.ts`), and keeps them for a minute; a save in the admin portal refreshes them at once (`/api/admin/refresh`). A size the database doesn't list is left off the page, and 0 in stock shows as sold out. If the database can't be reached, the site shows the prices in `products.ts`, and checkout still stops before payment when a size isn't on sale (`checkSizeOnSale`). A signed-in customer's wishlist is kept in the database (`customer_wishlist`), so it is the same on every device; the browser keeps a copy so hearts show at once. An order is for one product, as on the old site.

### Admin portal (`/admin`)

Overview; Orders and Enquiries; Products & prices, Coupons, Shipping & COD and Report; Home page, Page pictures and Fonts, in the site's design (`src/app/admin`, `src/components/admin`, data in `src/lib/admin.ts`). Sign in with an account listed in the database's `admin_users` table. The database checks that list on every read and save, so the pages hold no secret, and a customer who opens `/admin` sees only a notice.

- **Overview cards open their page:** To pack and Orders today open Orders on that list (`/admin/orders?show=pack`, `?show=today`), New enquiries opens Enquiries, and Sales opens the report for the month chosen on the card.
- **Report** (`/admin/reports`) lists sales every day (one month at a time), every week (Monday to Sunday) or every month, twelve at a time. A line opens its orders, and "Download list" saves what is shown as a CSV file. It counts paid and COD orders on the day they were ordered, shipping included, without cancelled and returned ones. The sums are in `src/lib/sales.ts`, and the overview uses the same ones. `listSales` reads every order in steps of 1,000, so old months stay right as the shop grows. Dates follow the clock of the computer the admin uses.
- A new coupon works in checkout straight away. Its percentage comes off the product price, not shipping.
- Marking an order cancelled or returned changes only its status: refund it in Razorpay and cancel the parcel in Shiprocket.
- **Dispatch (Shipping & COD): Automatic or Manual.** Either way, a paid or COD order goes to Shiprocket at once. On Automatic, the server then books the courier, label and pickup itself, and a job every half hour retries orders from the last 14 days that still have no courier. On Manual, the order waits until an admin presses "Book courier" in Orders. The choice is `ship_auto_dispatch` in `site_settings` (none saved means Automatic) and is read by the server functions `_shared/shiprocket.ts` and `shipping-retry`, which live in the old site's repository. Couriers are paid from the Shiprocket wallet, which needs at least ₹100. An order Shiprocket refused shows "Not dispatched" with its reason.
- Mark an order you sent another way as Shipped, so automatic dispatch doesn't book it again.
- A forgotten admin password is reset with "Forgot password?" on the `/admin` sign-in; the code goes to the admin account's email.
- **Enquiries** lists what customers send from Contact us, Bulk orders, Locations and the product pages. "Download list" saves the messages shown as a CSV file for Excel or Google Sheets. A phone number (here and in Orders) asks "Call …?" and opens the phone's dial pad.
- **What the admin saves for the website** is one JSON row per part in `site_settings`, under keys that start with `web_` (`src/lib/content.ts`). No row means the website's built-in content, so "Back to how the website started" simply removes the row. The older website at merakiblends.com shares the database but reads its own tables, so these rows don't change it. Prices, stock and product names are shared by both sites, and so is a product added here.
- A built-in product keeps only the fields that were changed (`web_product:<slug>`). Hiding it takes it out of the shop, search, sitemap and wishlists; its orders stay. Only products added in an admin can be deleted.
- Photos go to the public `product-images` storage under `web/`, made smaller in the browser first, with their size in the file name. iPhone HEIC photos are refused with a hint. Films must be MP4 or WebM under 50 MB.

### Google sign-in

Google is one more way into the store's own accounts (Supabase Auth), not a separate login system.

- **How it works.** With `NEXT_PUBLIC_GOOGLE_CLIENT_ID` set, the sign-in and create-account tabs show Google's own "Continue with Google" button (Google Identity Services). Google hands the page a signed ID token, which goes to Supabase Auth over HTTPS. Supabase checks Google's signature, the audience (our client ID), the issuer, the expiry and a one-time nonce before it signs anyone in. Without the client ID, the site's button sends the visitor to Google and back through Supabase instead. While Google is off in Supabase, no Google button shows at all (`googleMode` in `api.ts`).
- **Accounts.** A first Google sign-in creates the account. Supabase keeps Google's user ID (`sub`) with it, and an existing account with the same email gets Google added instead of a second account. The Google name and photo fill the profile where it is still empty.
- **Sessions.** Supabase's short-lived access token (renewed automatically) is sent as a bearer header to the store's server functions, which check it before any order is made. The database lets each customer read only their own profile and orders. A session that has ended shows "Please sign in again" at checkout.
- **Checkout.** Browsing needs no account; paying does. Buy now while signed out keeps the choice (product, size, minis-pack perfumes) through sign-in and reopens checkout with it afterwards (`pendingCheckout.ts`).

To switch it on:

1. **Google Cloud Console → APIs & Services → OAuth consent screen**: app name "Meraki Blends", support email, logo, and links to `/privacy-policy` and `/terms`. Scopes: only the defaults (`openid`, `email`, `profile`). Publish the app, so any Google account can sign in.
2. **Credentials → Create credentials → OAuth client ID → Web application**:
   - **Authorized JavaScript origins:** `https://meraki-shop-three.vercel.app`, `http://localhost:3000` and `http://localhost`. Add `https://merakiblends.com` and `https://www.merakiblends.com` when the domain moves.
   - **Authorized redirect URI:** `https://<project-ref>.supabase.co/auth/v1/callback` (for the redirect fallback).
3. **Supabase → Authentication → Sign In / Providers → Google**: turn it on and paste the client ID and client secret. The secret stays there and nowhere else.
4. **Supabase → Authentication → URL Configuration**: set the Site URL to the live address and add `https://meraki-shop-three.vercel.app/**`, `http://localhost:3000/**` and, later, `https://merakiblends.com/**` to the redirect URLs.
5. **Vercel → Settings → Environment Variables**: `NEXT_PUBLIC_GOOGLE_CLIENT_ID` = the client ID, for Production and Preview. Then redeploy. Locally, the same line goes in `.env.local`.

Preview deployments get their own address each time, which Google does not accept as an origin. Test Google on the production address or on localhost.

## Sizes, prices and minis packs

- **Perfume:** every perfume comes in 100 ml and 50 ml, and its page opens on 100 ml. All twelve cost the same: ₹899 for 50 ml and ₹1,599 for 100 ml (`PERFUME_SIZES` in `products.ts`, the client's decision of 31 December 2026). Checkout charges the prices in the store database, and the site shows those, so change a price in Admin → Products (or in the database) as well as here. `price_aed` holds the 100 ml price and `size_options` both sizes. Shop cards show the 100 ml price and "Also in 50 ml".
- **Minis:** sold only in packs of 4 (₹399), 6 (₹699) and 12 (₹1,199). On a pack's page the buyer chooses its perfumes and may pick one perfume more than once. Buy now asks for the rest until the pack is full. The pack of 12 starts with one of each perfume.
- **Price filter:** under ₹500, ₹500 to ₹999, ₹1,000 to ₹1,499 and ₹1,500 and over, tested against the listed price.
- **Home page "Our perfumes":** three lists (Signature, For him, For her) of four perfumes each, with a "See all" link to the shop for the rest. Signature takes the perfumes with `featured_signature` set, for her and for him in turn (`signaturePicks` in `catalog.ts`), so its four show both; search and the account page use the same picks.

## Perfume page

**Hidden from the header for now** (29 December 2026; it may be deleted later). The page still works at `/perfume`, and the footer's "All perfumes" and the empty cart's button still lead to it. The line-up in Shop all uses the same parts (`ScentStage`, `parts.tsx`, `stage.module.css`, `scents.ts`), so keep those when the page goes.

`/perfume` lines up every perfume. Choosing a bottle opens it on the same page: its notes on fine lines, a pill that turns them to "Who is it for?", both sizes with their prices, Add to cart, Buy now and the wishlist. The open perfume is in the address (`/perfume?scent=osm`), so it can be shared, and Back closes it. Below, each perfume has a card with the kind of person it suits.

The same line-up stands at the top of **Shop all** (`/shop`). There a bottle opens in place, in the same tab and still in the shop: that bottle alone on the stage, and below it, instead of the product list, the same details as its product page (both come from `ProductDetail` and `ProductMore`, so they cannot differ, and a size chosen in one is chosen in the other). The open perfume is in the shop's address (`/shop?scent=osm`, `useOpenScent.ts`); "All twelve", Escape and Back return to the shop. Links to a part of the shop (For him, For her, Minis, a search) open straight on their products, without the line-up; filters ticked on the page never add or remove it (`useLineAbove.ts`).

The bottles are the shop's own product photos with the background taken away: `public/images/cutouts/<slug>.webp`, 640 × 960, transparent, the bottle centred and standing on the bottom edge. A perfume added in the admin has no such picture, so it shows among the cards but not in the line-up until one is added (then run `npm run images`). Its words come from `src/lib/data/scents.ts`, or from its own notes and "Vibe" and "Best For" line when it isn't listed there.

## Cart

Add to cart keeps the product, size and perfumes chosen for a pack in this browser (`meraki:cart`); prices always come from the live catalogue. A line holds up to 10 and an order up to 20 (the database's limit). Customers sign in to order, and their cart waits for them.

**Paying for several items in one order needs the newer `checkout-create-order` server function**, which is written and tested in the backend project but not deployed yet. The cart asks the store whether it is there (a GET that answers `{ "cart": true }`). Until then a cart with more than one item offers Buy now beside each one and "Order on WhatsApp" for the whole cart. Once the function is deployed, the Checkout button appears by itself; the site needs no change. Such an order is one row: its name lists the items ("OSM (100ml) × 2 + SCARLET (50ml)") and its size reads "3 items".

## Showing the answer to a tap

On a phone, what a button changes is often above or below the screen, and the tap then looks as if it did nothing. `useShow()` (`src/components/motion/useShow.ts`) brings the changed part into view; it moves the page only as far as needed, and not at all when that part is already on screen. It is used by "Who is it for?" and the small line-up on the bottle stage, the scent quiz, the home page's perfume tabs and questions, the shop's filters, and the forms whose thank-you or next step takes the form's place. Use it for any new button whose result is elsewhere on the page.

## Keeping it smooth

Only `transform` and `opacity` are animated. Some things look harmless but make every scroll heavy, so please keep them out: `backdrop-filter` and large blurs, `mix-blend-mode`, animated background colours or positions on big areas, `will-change` on text, and CSS entrances that fill `both` or `forwards` (use `backwards`: the others keep each photo on a layer of its own for good).

## Bulk orders and gift hampers

Companies can order in quantity: the home page's "Bulk orders" section, the `/bulk-orders` page with its enquiry form, a link in the menu and footer, and a strip at the foot of the shop. The wording promises no prices, discounts or minimum quantities; the store quotes those after an enquiry.

Gift hampers are off the website at the client's request. Their home section, shop strip and gallery are in the first commit (`3a1e597`) if they come back. `/hampers` and `/gift-hampers` now open the shop.

## Deploying (Vercel)

The site is the Vercel project `meraki-shop` (https://meraki-shop-three.vercel.app). Every push to `main` of `chethan2120/meraki-shop` deploys it; there are no build settings to change. `npm run build` first runs `scripts/scan-images.mjs` (see Pictures below). It then runs `scripts/fix-react-hydration.mjs`, which puts a fix from a newer React into the copy that Next.js 15 carries (the file says why); delete that script, its part of `prebuild` and the cache lines in `next.config.mjs` after moving to Next.js 16. Most pages are built ahead and served from Vercel's network. The shop and the chat's AI answers run on the server, and `vercel.json` places them in Mumbai (`bom1`), near the store's customers.

Settings (Project → Settings → Environment Variables, then redeploy):

- `NEXT_PUBLIC_ADMIN_URL` (optional): the address of the admin portal (`/admin` on this site). The sign-in page shows a "Store admin" link to it only when it is set.
- The chat's optional AI settings, below.
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_RAZORPAY_KEY_ID` (see Connecting the backend). Only public keys may have a `NEXT_PUBLIC_` prefix; secret keys stay server-only.

Search engines:

- `src/app/robots.ts` and `src/app/sitemap.ts` serve `/robots.txt` and `/sitemap.xml` for the address in `business.url` (`src/lib/data/site.ts`, now `https://merakiblends.com`). Change it there if the store moves.
- Every `*.vercel.app` address answers with `X-Robots-Tag: noindex, nofollow` (`next.config.mjs`), so preview and test deployments never compete with the real domain in search. The real domain is unaffected.

## Pictures

`scripts/scan-images.mjs` lists every picture in `public/` with its width and height in `src/lib/data/available-images.json`. It runs before `dev` and `build`, or with `npm run images`. The site uses the list to skip missing files and to frame pictures by their own shape: product galleries, the Why Meraki craft gallery and the films show whole pictures, so no bottle loses its cap.

The soft light around the bottles in the home page campaign is four small pictures (`public/images/hero/*-glow.webp`). After changing one of those product photos, run `node scripts/make-hero-glow.mjs`.

Shop cards (4:5) show every bottle at one scale, sharp to the card's edges. A square perfume photo fills its card and loses a strip of backdrop at each side; the bottle stands in the middle, so it stays whole. A 3:4 minis photo is shown whole, with the card's cream ground in the narrow bands at its sides. A photo of any other shape is shown whole, with a soft blurred copy of itself filling the space around it.

Pictures go through the Next.js image optimizer as WebP at quality 85 by default, 88 for the wide page pictures and 90 for the hero's bottles, the product gallery and the logo (`images.qualities` in `next.config.mjs` lists them). The product photos are 1080 px, so on phones and high-density laptops the largest ones are drawn up to about 1.5 times their pixels; photos of 2000 px or more would be sharp everywhere. The browser-tab and home-screen icons are `src/app/icon.png` and `src/app/apple-icon.png`, cut from the logo's emblem.

Pictures from Supabase are not in that list, so their frames fall back to fixed shapes (square for perfume, 4:5 for minis). Upload photos in those shapes, with the bottle centred and some space above the cap.

## Soaps and candles (off the website)

The client has taken soaps and candles off the site. Their products are still in the catalogue data, but `LIVE_TYPES` in `src/lib/catalog.ts` lists only perfume and minis, and `getProducts()` returns only those. As a result:

- The shop has no soap or candle filters, and `?type=soaps` or `?type=candles` opens the whole shop.
- `/soaps`, `/shop/category/soaps` and `/shop/category/candles`, old soap and candle product pages, and `/collections#section-soaps` or `#section-candles` lead to the shop.
- The menu, footer, home category tiles, collections cards and search suggestions leave them out.
- The home page's soap and candle section is hidden, and the sections after it are renumbered.
- The chat and its optional AI prompt only know the perfumes and minis.

To bring them back, add `"soaps"` and `"candles"` to `LIVE_TYPES`. Everything above follows from that list. Also restore the wording edited when they were removed, which no longer names soap and candles: the site title and description (`layout.tsx`, `page.tsx`), Why Meraki's intro and description, the story page, the store page's intro, the home story text, the footer line, the privacy policy's first paragraph, and the hero's hidden heading.

## Chat assistant

The chat is scripted: it answers from the catalogue and the wording in the brief, and sends anything it can't answer to WhatsApp. It never makes up prices, delivery dates, stock or order status.

AI answers are optional. To switch them on, set these on the server (copy `.env.example` to `.env.local`, or add them in the host's settings):

- `ASSISTANT_AI_ENABLED=true`
- `ANTHROPIC_API_KEY`: a Claude API key. It is read on the server only; never give it a `NEXT_PUBLIC_` prefix.
- `ASSISTANT_AI_MODEL` (optional): defaults to `claude-opus-5-5`. A smaller model costs less per answer.

Only typed questions the script can't answer go to the model, which sees just the catalogue and the shop's policies. Its replies are labelled "AI answer", and the chat's header then says some replies are written by AI. If the model declines a question, the API retries it on Anthropic's recommended fallback model; to turn that off, remove `fallbacks` and `betas` in `route.ts`. Requests are limited to 8 a minute and 40 an hour per visitor, and 120 a minute in all. The counts are kept in memory, so on a host that runs several server instances each instance counts separately; use a shared store such as Redis there.

## Before launch: facts to confirm with the client

Brief part 6 lists these:

- **Phone numbers:** policy pages give +91 98229 15750; the rest of the site uses +91 99604 95039.
- **Hours:** policy pages give support hours of 10 AM to 6 PM; the store hours are 10 am to 8 pm.
- **Page descriptions:** some make claims the site doesn't support ("free delivery", "stores across India", "franchise", "organic soaps", "wellness products"). Each one is marked in the code with `// Part 6: claim to confirm with client`.
- **Product data:** DVYN's notes are mood words, ROYALE has no notes, the Soap Pack of 4 price matches a single bar, and four candles show a weight of 1 g. The site hides the 1 g weights. The Pack of 6 description said "Four"; the site now says "Six".
- **"Up to 36 hours":** the bar above the header, the home page, the FAQ and the chat say the perfumes are made with fine perfume oils that last up to 36 hours on skin (the client's claim; the FAQ said 8 to 12 hours before). Advertising rules in India expect a claim like this to be backed by a test, so keep a record of one. The number is `lasting.hours` in `src/lib/data/site.ts`.
- **Minis packs:** confirm that the store can fill a pack with any perfumes the buyer chooses, repeats included.
- **Single mini:** the "Meraki Perfume Mini" (₹120) is off the site, since minis now come in packs only. Its old address opens the minis.
- **Photography:** the product photos are 1080 px wide, which looks soft on large and high-density screens, most of all in the home page's campaign. Photos of 2000 px or more would make them sharp.

## Addresses

The menu uses `/why-miraki` (spelled as on the live site). These redirects are in `next.config.mjs`: `/minis`, `/hampers`, `/gift-hampers`, `/corporate-gifting` (to `/bulk-orders`), `/product/meraki-perfume-mini`, `/heritage`, `/shop/category/minis` and `/collections?collection=men|women`. The old `/collections#section-…` links are redirected in the browser, and the old `?line=` shop parameter still works.
