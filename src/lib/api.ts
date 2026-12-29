/**
 * The storefront's single doorway to data.
 *
 * The catalogue and page content are the website's own (lib/data), with the store database's prices and the admin
 * portal's changes laid over them (lib/storefront.ts, lib/content.ts). The browser-side actions
 * (accounts, coupons, checkout, orders, enquiries) call the store's backend through
 * lib/meraki-backend.ts once its settings are set (NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_ANON_KEY); until then they simulate it in the browser, as before.
 */
import { products } from "./data/products";
import { displayName, linksToLiveType } from "./catalog";
import { itemSize, unitsIn, type CheckoutItem } from "./cart";
import { CONTENT_KEYS, readFonts, readHero, readMedia, readPages, readProductEdits, readTiles, type FontChoice, type HeroEdit } from "./content";
import { categoryTiles, coupons, homepageMedia, pageHeroes, shippingSettings } from "./data/site";
import { STORE_COLUMNS, catalogue, type StoreRow } from "./storefront";
import type { CategoryTile, Coupon, Enquiry, HomepageMedia, Order, PackScent, PageHeroSlide, PageKey, Product, Profile, ShippingSettings } from "./types";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * True once the store's backend settings are set: the same test as isBackendConfigured in
 * lib/meraki-backend.ts, written out here because that file runs in the browser only and server
 * components read this one. While false, the browser-side actions below only simulate the backend
 * (no order is charged or sent to the store, no message is delivered, no email goes out) and the
 * checkout, the contact form and the account pages say so in a "Preview" note (components/ui/PreviewNote).
 */
export const BACKEND_LIVE = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim());

/* ---------- catalogue and page content (server-readable) ---------- */

/** Tag of the cached store data: the admin portal refreshes it on save (app/api/admin/refresh). */
export const STORE_TAG = "store-data";

/** Public rows of the store database, cached for a minute. Null when it is not connected or cannot be reached. */
async function storeRows<T>(path: string): Promise<T[] | null> {
  if (!BACKEND_LIVE) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, "");
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  try {
    const res = await fetch(`${url}/rest/v1/${path}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      next: { revalidate: 60, tags: [STORE_TAG] },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as T[];
    return Array.isArray(rows) ? rows : null;
  } catch {
    return null;
  }
}

/** What the admin portal changed on the website (lib/content.ts), by its key. Empty: everything built in. */
async function content(): Promise<Map<string, string>> {
  const rows = await storeRows<{ key: string; value: string | null }>("site_settings?select=key,value&key=like.web_*");
  return new Map((rows ?? []).map((r) => [r.key, r.value ?? ""]));
}

export async function getProducts(): Promise<Product[]> {
  const [rows, saved] = await Promise.all([storeRows<StoreRow>(`products?select=${STORE_COLUMNS}`), content()]);
  return catalogue(rows ? new Map(rows.map((r) => [r.slug, r])) : null, readProductEdits(saved));
}

export async function getProduct(slug: string): Promise<Product | null> {
  return (await getProducts()).find((p) => p.slug === slug) ?? null;
}

/** True for a product that is off the website (a soap, a candle, or one hidden in the admin): its page sends visitors to the shop. */
export async function isRetiredProduct(slug: string): Promise<boolean> {
  return products.some((p) => p.slug === slug) && !(await getProduct(slug));
}

/** The home page's slides as arranged in Admin → Home page, or null for the website's own. */
export async function getHeroEdits(): Promise<HeroEdit[] | null> {
  return readHero((await content()).get(CONTENT_KEYS.hero));
}

export async function getCategoryTiles(includeInactive = false): Promise<CategoryTile[]> {
  const tiles = readTiles((await content()).get(CONTENT_KEYS.tiles)) ?? categoryTiles;
  return tiles
    .filter((t) => (includeInactive || t.is_active) && linksToLiveType(t.href))
    .sort((a, b) => a.sort_order - b.sort_order);
}

/** The products of a category whose list is picked by hand in the admin. */
export const tileProducts = (tile: CategoryTile, all: Product[]) =>
  (tile.product_slugs ?? []).map((s) => all.find((p) => p.slug === s)).filter((p): p is Product => !!p);

export async function getHomepageMedia(): Promise<HomepageMedia> {
  return readMedia((await content()).get(CONTENT_KEYS.media), homepageMedia);
}

/** The pictures at the top of an inner page: its own, else the ones for all pages (Admin → Page pictures). */
export async function getPageHero(page: PageKey): Promise<PageHeroSlide[]> {
  const saved = readPages((await content()).get(CONTENT_KEYS.pages));
  return saved[page] ?? (pageHeroes[page]?.length && !saved.default ? pageHeroes[page] : saved.default ?? pageHeroes.default);
}

export async function getFonts(): Promise<FontChoice> {
  return readFonts((await content()).get(CONTENT_KEYS.fonts));
}

/**
 * The shipping settings for pages drawn on the server (the footer, the assistant) and the first
 * paint. In the browser the store replaces them with the live ones (loadShippingSettings below).
 */
export function getShippingSettings(): ShippingSettings {
  return shippingSettings;
}

/* ---------- browser-side actions ---------- */

type Backend = typeof import("./meraki-backend");
let backendModule: Promise<Backend> | null = null;

/**
 * The connector, or null while the backend is not set up (or on the server). It is loaded on first
 * use, so Supabase's library stays out of the first page load and out of server components.
 */
async function backend(): Promise<Backend | null> {
  if (!BACKEND_LIVE || typeof window === "undefined") return null;
  backendModule ??= import("./meraki-backend");
  const b = await backendModule;
  return b.isBackendConfigured ? b : null;
}

const store = {
  get<T>(k: string, d: T): T {
    if (typeof window === "undefined") return d;
    try {
      const v = localStorage.getItem(`meraki:${k}`);
      return v ? (JSON.parse(v) as T) : d;
    } catch {
      return d;
    }
  },
  set(k: string, v: unknown) {
    localStorage.setItem(`meraki:${k}`, JSON.stringify(v));
  },
};
export { store as localStore };

/** Saves a message for the store (Admin → Enquiries). */
export async function submitEnquiry(e: Enquiry): Promise<void> {
  const b = await backend();
  if (b) {
    return b.saveEnquiry({
      source: e.source, subject: e.subject, product_name: e.product ?? null,
      name: e.name, email: e.email, phone: e.phone || null, message: e.message || null,
    });
  }
  await wait(900);
  const all = store.get<Enquiry[]>("enquiries", []);
  store.set("enquiries", [...all, { ...e, created_at: new Date().toISOString() }]);
}

/** Checks a coupon code: the coupon, or null when it is wrong or switched off. */
export async function validateCoupon(code: string): Promise<Coupon | null> {
  const b = await backend();
  if (b) return b.validateCoupon(code);
  await wait(500);
  return coupons.find((c) => c.is_active && c.code.toLowerCase() === code.trim().toLowerCase()) ?? null;
}

export interface Account {
  email: string;
  profile: Profile;
}

type BackendProfile = import("./meraki-backend").Profile;

/** The backend keeps "no photo" as an empty address; the storefront as null. */
const fromBackend = (a: { email: string; profile: BackendProfile }): Account => ({
  email: a.email,
  profile: { ...a.profile, avatar_url: a.profile.avatar_url || null },
});
/** A profile without its photo, for the calls that save the details only. */
const detailsOnly = (p: Profile): Omit<Profile, "avatar_url"> => ({
  full_name: p.full_name, mobile: p.mobile, address_line1: p.address_line1, address_line2: p.address_line2,
  city: p.city, state: p.state, pincode: p.pincode, country: p.country,
});

/** The photo the picker holds (a data: address) as a file to upload. */
async function photoFile(dataUrl: string): Promise<File> {
  const blob = await (await fetch(dataUrl)).blob();
  return new File([blob], "avatar", { type: blob.type });
}

/** The signed-in account when a page loads, or null. */
export async function getCurrentAccount(): Promise<Account | null> {
  const b = await backend();
  if (b) {
    const a = await b.getCurrentAccount();
    return a && fromBackend(a);
  }
  return store.get<Account | null>("session", null);
}

/** Calls back when the customer signs in or out, also in another tab. Returns a function that stops it. */
export function onAccountChange(callback: (account: Account | null) => void): () => void {
  let stop: (() => void) | null = null;
  let stopped = false;
  void backend().then((b) => {
    if (b && !stopped) stop = b.onAccountChange((a) => callback(a && fromBackend(a)));
  });
  return () => {
    stopped = true;
    stop?.();
  };
}

/* ------------------------------------------------------------------ */
/* Google sign-in                                                      */
/* ------------------------------------------------------------------ */
/*
 * Google is one more way into the store's existing accounts (Supabase Auth), not a second login system.
 *
 *  - "button": Google's own "Continue with Google" button (Google Identity Services) hands the page a
 *    signed ID token. signInWithGoogleIdToken sends it to Supabase Auth over HTTPS, which checks it on
 *    the server (Google's signature, audience = our client ID, issuer, expiry, and the one-time nonce)
 *    before it signs anyone in. Needs NEXT_PUBLIC_GOOGLE_CLIENT_ID.
 *  - "redirect": without that ID, Supabase takes the visitor to Google and back (signInWithGoogle).
 *  - "off": no backend, or Google not switched on in Supabase: no Google button shows at all.
 *
 * Either way Supabase keeps Google's user ID (`sub`) on the account, makes the account on a first
 * visit, and adds Google to an existing account with the same (verified) email instead of a second one.
 * The Google client secret lives only in Supabase (Authentication → Providers → Google).
 */
const GOOGLE_CLIENT_ID = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "").trim();
export const googleClientId = () => GOOGLE_CLIENT_ID;

export type GoogleMode = "button" | "redirect" | "off";
let googleModeCheck: Promise<GoogleMode> | null = null;

export function googleMode(): Promise<GoogleMode> {
  googleModeCheck ??= (async (): Promise<GoogleMode> => {
    if (!BACKEND_LIVE || typeof window === "undefined") return "off";
    const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
    const key = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();
    const settings = (await fetch(`${base}/auth/v1/settings`, { headers: { apikey: key } })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)) as { external?: { google?: boolean } } | null;
    if (!settings) {
      googleModeCheck = null; // ask again next time
      return "off";
    }
    if (settings.external?.google !== true) return "off";
    return GOOGLE_CLIENT_ID ? "button" : "redirect";
  })();
  return googleModeCheck;
}

/** Supabase's answer, in words for the customer. */
function googleMessage(raw = ""): string {
  const m = raw.toLowerCase();
  if (m.includes("not enabled") || m.includes("unsupported provider")) return "Google sign-in isn't switched on for the store yet. Please use email and password for now.";
  if (m.includes("expired")) return "Your Google sign-in expired before it finished. Please try again.";
  if (m.includes("audience")) return "Google sign-in isn't set up for this address yet. Please use email and password for now.";
  if (m.includes("nonce") || m.includes("invalid") || m.includes("signature")) return "We couldn't verify that Google sign-in. Please try again.";
  return "Google sign-in didn't finish. Please try again, or use email and password.";
}

/**
 * Signs in with the ID token from Google's button. `nonce` is the raw value whose SHA-256 the button
 * was given, so Supabase can tell this token was made for this page and not replayed.
 */
export async function signInWithGoogleIdToken(token: string, nonce: string): Promise<Account> {
  const b = await backend();
  if (!b) throw new Error("Google sign-in works once the store's backend is connected. Until then, please use email and password.");
  const { data, error } = await b.getSupabase().auth.signInWithIdToken({ provider: "google", token, nonce });
  if (error || !data.session) throw new Error(googleMessage(error?.message));
  await fillProfileFromGoogle(b);
  const a = await b.getCurrentAccount();
  if (!a) throw new Error(googleMessage());
  return fromBackend(a);
}

/**
 * After a Google sign-in: the name and photo Google gave fill the customer's profile where it is
 * still empty (a first visit), never over anything the customer saved themselves.
 */
async function fillProfileFromGoogle(b: Backend) {
  try {
    const { data } = await b.getSupabase().auth.getUser();
    const user = data.user;
    if (!user?.identities?.some((i) => i.provider === "google")) return;
    const meta = (user.user_metadata ?? {}) as { full_name?: string; name?: string; avatar_url?: string; picture?: string };
    const name = (meta.full_name || meta.name || "").trim();
    const picture = (meta.avatar_url || meta.picture || "").trim();
    const profile = await b.getProfile();
    if (!profile) return;
    const fill: { full_name?: string; avatar_url?: string } = {};
    if (!profile.full_name?.trim() && name) fill.full_name = name;
    if (!profile.avatar_url?.trim() && /^https:\/\//.test(picture)) fill.avatar_url = picture;
    if (Object.keys(fill).length) await b.saveProfile(null, { ...profile, ...fill });
  } catch {
    /* the profile can be completed in My account */
  }
}

/** Set just before the redirect sign-in leaves for Google, so the return can finish the profile. */
export const GOOGLE_REDIRECT_FLAG = "meraki:google-redirect";

/** Back from the redirect sign-in: completes the profile from Google and returns the account. */
export async function finishGoogleRedirect(): Promise<Account | null> {
  const b = await backend();
  if (!b) return null;
  await fillProfileFromGoogle(b);
  const a = await b.getCurrentAccount();
  return a && fromBackend(a);
}

/**
 * The redirect sign-in: Supabase sends the visitor to Google and back to `returnTo`, where the
 * session is picked up from the address.
 */
export async function signInWithGoogle(returnTo: string): Promise<void> {
  const b = await backend();
  if (!b) throw new Error("Google sign-in works once the store's backend is connected. Until then, please use email and password.");
  if ((await googleMode()) === "off") throw new Error(googleMessage("not enabled"));
  const { error } = await b.getSupabase().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: returnTo, queryParams: { prompt: "select_account" } },
  });
  if (error) throw new Error(googleMessage(error.message));
}

/** The message Google sign-in left in the address when it came back without signing in, or null. */
export function googleReturnError(): string | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.hash.slice(1));
  new URLSearchParams(window.location.search).forEach((v, k) => params.set(k, v));
  const code = params.get("error");
  if (!code) return null;
  if (code === "access_denied") return "Google sign-in was cancelled. Try again, or use email and password.";
  return googleMessage((params.get("error_description") ?? "").replace(/\+/g, " "));
}

export async function signOut(): Promise<void> {
  const b = await backend();
  if (b) await b.signOut();
}

export async function signIn(email: string, password: string): Promise<Account> {
  const b = await backend();
  if (b) return fromBackend(await b.signIn(email, password));
  await wait(700);
  const users = store.get<Record<string, { password: string; profile: Profile }>>("users", {});
  const u = users[email.toLowerCase()];
  if (!u || u.password !== password) throw new Error("Email or password is incorrect.");
  return { email: email.toLowerCase(), profile: u.profile };
}

/** Create account, step 1: emails the code (the same email has a sign-in link). The profile keeps the name and mobile. */
export async function requestSignUpCode(email: string, profile?: Profile): Promise<void> {
  const b = await backend();
  if (b) return b.sendSignUpCode(email, profile && detailsOnly(profile));
  await wait(800);
  void email;
}

/** Create account, step 2: checks the code, sets the password and saves the profile; then the photo is uploaded. */
export async function verifySignUp(email: string, password: string, code: string, profile: Profile): Promise<Account> {
  const b = await backend();
  if (b) {
    const account = fromBackend(await b.completeSignUp(email, password, code, detailsOnly(profile)));
    if (profile.avatar_url?.startsWith("data:")) {
      try {
        const url = await b.uploadAvatar(await photoFile(profile.avatar_url));
        await b.saveProfile(account.email, { ...detailsOnly(account.profile), avatar_url: url });
        account.profile = { ...account.profile, avatar_url: url };
      } catch {
        // The account is ready; the photo can be added again in My account → Profile.
      }
    }
    return account;
  }
  await wait(800);
  if (!/^\d{6}(\d{2})?$/.test(code)) throw new Error("Enter the 6 or 8 digit code from your email.");
  const users = store.get<Record<string, { password: string; profile: Profile }>>("users", {});
  users[email.toLowerCase()] = { password, profile };
  store.set("users", users);
  return { email: email.toLowerCase(), profile };
}

/** Forgot password: email a code, check it, set the new password (which signs out). */
export async function requestResetCode(email: string) {
  const b = await backend();
  if (b) return b.sendPasswordResetCode(email);
  await wait(800);
  void email;
}
export async function verifyResetCode(code: string) {
  const b = await backend();
  if (b) return b.verifyPasswordResetCode(code);
  await wait(600);
  if (!/^\d{6}(\d{2})?$/.test(code)) throw new Error("Enter the 6 or 8 digit code from your email.");
}
export async function updatePassword(email: string, password: string) {
  const b = await backend();
  if (b) return b.setNewPassword(email, password);
  await wait(700);
  const users = store.get<Record<string, { password: string; profile: Profile }>>("users", {});
  if (users[email.toLowerCase()]) {
    users[email.toLowerCase()].password = password;
    store.set("users", users);
  }
}

/**
 * Saves the profile and default address, and returns it as saved. A new photo (a data: address from
 * the picker) is uploaded first and saved as its address; a photo taken away (`previous` had one) is
 * removed and saved as "".
 */
export async function saveProfile(email: string, profile: Profile, previous?: Profile): Promise<Profile> {
  const b = await backend();
  if (b) {
    let photo = profile.avatar_url ?? "";
    if (photo.startsWith("data:")) photo = await b.uploadAvatar(await photoFile(photo));
    else if (!photo && previous?.avatar_url) await b.removeAvatar();
    await b.saveProfile(email, { ...detailsOnly(profile), avatar_url: photo });
    return { ...profile, avatar_url: photo || null };
  }
  const users = store.get<Record<string, { password: string; profile: Profile }>>("users", {});
  if (users[email]) {
    users[email].profile = profile;
    store.set("users", users);
  }
  return profile;
}

const REQUIRED: [keyof Profile, string][] = [
  ["full_name", "Full name"], ["mobile", "Mobile"], ["address_line1", "Address line 1"],
  ["city", "City"], ["state", "State"], ["pincode", "PIN code"],
];

/** Labels of the profile fields still needed before paying (an empty list: ready). */
export async function checkoutMissingFields(profile: Profile): Promise<string[]> {
  const b = await backend();
  if (b) return b.missingCheckoutFields(detailsOnly(profile));
  return REQUIRED.filter(([k]) => !String(profile[k] ?? "").trim()).map(([, l]) => l);
}

let liveShipping: Promise<ShippingSettings | null> | null = null;

/** Shipping fee and cash-on-delivery rules from Admin → Shipping, loaded once per visit (null while the backend is not set up). */
export function loadShippingSettings(): Promise<ShippingSettings | null> {
  liveShipping ??= backend()
    .then((b) => (b ? b.getShippingSettings() : null))
    .catch(() => {
      liveShipping = null; // try again next time
      return null;
    });
  return liveShipping;
}

/* Minis packs: the backend keeps each chosen perfume as a line such as "2 × SCARLET". */
const packLine = (l: PackScent) => (l.qty > 1 ? `${l.qty} × ${l.name}` : l.name);
function packScent(line: string): PackScent {
  const m = line.match(/^(\d+)\s*[×x]\s*(.+)$/);
  const name = (m ? m[2] : line).trim();
  const qty = m ? Number(m[1]) : 1;
  return { product_id: products.find((p) => p.name.toLowerCase() === name.toLowerCase())?.id ?? "", name, qty };
}

/** An order from the backend in the storefront's shape. Product pictures stay the site's own. */
function toOrder(o: import("./meraki-backend").Order): Order {
  const local = products.find((p) => p.slug === o.product_slug) ?? products.find((p) => p.id === o.product_id);
  return {
    id: o.id,
    order_number: o.order_number,
    created_at: o.created_at,
    product_id: local?.id ?? o.product_id ?? "",
    product_slug: o.product_slug,
    product_name: o.product_name,
    product_image: local?.image_url ?? o.product_image ?? "",
    size_label: o.size_label || null,
    pack_scents: o.pack_scents.length ? o.pack_scents.map(packScent) : null,
    price: o.price,
    discount: o.discount,
    shipping: o.shipping,
    total: o.total,
    payment_method: o.payment_method,
    status: o.status,
    status_label: o.status_label,
    tracking: o.tracking.map((t) => ({ at: t.at, label: t.label, ...(t.location ? { location: t.location } : {}) })),
    courier_name: o.courier_name,
    awb_code: o.awb_code,
    tracking_url: o.tracking_url,
    expected_delivery: o.expected_delivery,
  };
}

export type OrderInput = Omit<Order, "id" | "order_number" | "created_at" | "status" | "tracking"> & { coupon_code?: string | null };

/**
 * Places the order. With the backend: "razorpay" opens Razorpay and resolves once paid and checked;
 * "cod" places it straight away. The server prices it, so the returned `total` is what was charged.
 * Throws the backend's error: `dismissed` when Razorpay was closed without paying, code
 * "profile_incomplete" with `missing` when address fields are needed. Simulated without it.
 */
/**
 * The store's database must list the size the customer chose. When a product has only one size there,
 * the connector uses that size whatever was picked, so a 100 ml order would be charged the 50 ml price.
 * Stop before payment instead, with a message the checkout shows.
 */
async function checkSizeOnSale(b: Backend, slug: string | undefined, sizeLabel: string | null) {
  const ml = Number(sizeLabel?.match(/(\d+(?:\.\d+)?)\s*ml\b/i)?.[1]);
  if (!slug || !ml) return;
  const { data } = await b.getSupabase().from("products").select("size_ml,size_options").eq("slug", slug).maybeSingle();
  if (!data) return; // the connector reports a missing product itself
  const options = Array.isArray(data.size_options) ? (data.size_options as { ml?: unknown }[]) : [];
  const sizes = [data.size_ml, ...options.map((x) => x?.ml)].map(Number);
  if (!sizes.includes(ml)) {
    throw new b.BackendError("size_not_found", `The ${ml} ml size can't be ordered online yet. Please choose another size, or message us on WhatsApp.`);
  }
}

export async function createOrder(email: string, o: OrderInput): Promise<Order> {
  const b = await backend();
  if (b) {
    const slug = o.product_slug ?? products.find((p) => p.id === o.product_id)?.slug;
    await checkSizeOnSale(b, slug, o.size_label);
    const order = await b.placeOrder(email, {
      product_id: o.product_id,
      product_slug: slug,
      product_name: o.product_name,
      product_image: o.product_image,
      size_label: o.size_label,
      pack_scents: o.pack_scents?.length ? o.pack_scents.map(packLine) : null,
      price: o.price,
      discount: o.discount,
      shipping: o.shipping,
      total: o.total,
      payment_method: o.payment_method,
      coupon_code: o.coupon_code ?? null,
    });
    return toOrder(order);
  }
  await wait(1400);
  const now = new Date();
  const rest: Partial<OrderInput> = { ...o };
  delete rest.coupon_code; // the sample keeps no coupons on its orders
  const order: Order = {
    ...(rest as Omit<OrderInput, "coupon_code">),
    id: crypto.randomUUID(),
    order_number: `MB${now.getFullYear().toString().slice(2)}${String(Math.floor(Math.random() * 90000) + 10000)}`,
    created_at: now.toISOString(),
    status: o.payment_method === "cod" ? "cod_pending" : "paid",
    tracking: [{ at: now.toISOString(), label: o.payment_method === "cod" ? "Order placed (cash on delivery)" : "Payment received" }],
  };
  const all = store.get<Record<string, Order[]>>("orders", {});
  all[email] = [order, ...(all[email] ?? [])];
  store.set("orders", all);
  return order;
}

/**
 * True when the whole cart can be paid for in one order. The store's server learns this with its next update
 * (checkout-create-order, see README); until then the cart offers its products one by one. The sample shop always can.
 */
export async function cartOrdersReady(): Promise<boolean> {
  if (!(await backend())) return true;
  return (await import("./cart-order")).cartOrdersReady();
}

export interface CartOrderInput {
  items: CheckoutItem[];
  price: number;
  discount: number;
  shipping: number;
  total: number;
  payment_method: "razorpay" | "cod";
  coupon_code: string | null;
}

/** Places one order for several products, with the same outcomes as createOrder. Resolves with what was charged. */
export async function createCartOrder(email: string, o: CartOrderInput): Promise<{ total: number }> {
  const b = await backend();
  // as the store's server writes it: "OSM (100 ml) × 2 + SCARLET (50 ml)"
  const name = o.items.map((i) => `${displayName(i.product)}${itemSize(i) && !i.pack ? ` (${itemSize(i)})` : ""}${i.qty > 1 ? ` × ${i.qty}` : ""}`).join(" + ");
  if (b) {
    const { placeCartOrder } = await import("./cart-order");
    return placeCartOrder({
      items: o.items.map((i) => ({
        slug: i.product.slug,
        ml: i.product.size_options[i.optionIndex]?.ml ?? null,
        qty: i.qty,
        ...(i.pack?.length ? { scents: i.pack.map(packLine) } : {}),
      })),
      description: name, total: o.total, payment_method: o.payment_method, coupon_code: o.coupon_code,
    });
  }
  const first = o.items[0].product;
  return createOrder(email, {
    product_id: first.id, product_slug: first.slug, product_name: name, product_image: first.image_url,
    size_label: `${unitsIn(o.items)} items`, pack_scents: null,
    price: o.price, discount: o.discount, shipping: o.shipping, total: o.total, payment_method: o.payment_method, coupon_code: o.coupon_code,
  });
}

/** The signed-in customer's orders, newest first, with courier tracking. */
export async function getOrders(email: string): Promise<Order[]> {
  const b = await backend();
  if (b) return (await b.listOrders(email)).map(toOrder);
  return store.get<Record<string, Order[]>>("orders", {})[email] ?? [];
}

/**
 * Calls back with the fresh order list whenever an order changes (payment confirmed, courier booked,
 * shipped, delivered). Returns a function that stops it. Without the backend it rereads this
 * browser's sample orders when another tab changes them, and every 20 seconds.
 */
export function watchOrders(onChange: (orders: Order[]) => void, email: string): () => void {
  let stop: (() => void) | null = null;
  let stopped = false;
  void backend().then((b) => {
    if (stopped) return;
    if (b) {
      stop = b.watchOrders((list) => onChange(list.map(toOrder)));
      return;
    }
    const reread = () => onChange(store.get<Record<string, Order[]>>("orders", {})[email] ?? []);
    const t = setInterval(reread, 20000);
    const onStorage = (e: StorageEvent) => e.key === "meraki:orders" && reread();
    window.addEventListener("storage", onStorage);
    stop = () => { clearInterval(t); window.removeEventListener("storage", onStorage); };
  });
  return () => {
    stopped = true;
    stop?.();
  };
}
