import type { PackScent } from "./types";

/**
 * Checkout needs an account. When a signed-out visitor presses Buy now (or Checkout in the cart), what they
 * chose (products, sizes, the perfumes in a minis pack) is kept here while they sign in, and checkout opens
 * again on the same page afterwards with the same choice. It is no secret: only what was chosen, kept in this
 * tab (sessionStorage) for half an hour.
 */
const KEY = "meraki:pending-checkout";
const KEEP_MS = 30 * 60 * 1000;

export interface PendingCheckout {
  /** The page it was opened on, where it opens again. */
  path: string;
  items: { slug: string; optionIndex: number; qty: number; pack?: PackScent[] }[];
  fromCart: boolean;
  at: number;
}

export function savePendingCheckout(p: Omit<PendingCheckout, "at">) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...p, at: Date.now() }));
  } catch {
    /* private mode: the visitor chooses again after signing in */
  }
}

/** The choice kept on this page, removed as it is taken; null if there is none or it is too old. */
export function takePendingCheckout(path: string): PendingCheckout | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as PendingCheckout;
    if (Date.now() - p.at > KEEP_MS) {
      sessionStorage.removeItem(KEY);
      return null;
    }
    if (p.path !== path || !Array.isArray(p.items)) return null;
    sessionStorage.removeItem(KEY);
    return p;
  } catch {
    return null;
  }
}

/** The sign-in page, set to come back to `next` (a page of this site) afterwards. */
export const signInHref = (next: string) => `/account/login?next=${encodeURIComponent(next)}`;

/** The same, back to exactly this page: the perfume opened in the shop and its filters too. Only for parts shown after a click. */
export const signInFromHere = () => signInHref(window.location.pathname + window.location.search);

/** Where to go after signing in: the page in `?next=` if it is one of this site's, else My account. */
export function nextAfterSignIn(): string {
  if (typeof window === "undefined") return "/account";
  const next = new URLSearchParams(window.location.search).get("next") ?? "";
  // a path on this site only: no other host ("//…", "/\…"), and not the sign-in page itself
  return /^\/(?![/\\])/.test(next) && !next.startsWith("/account/login") ? next : "/account";
}

/** The forgot-password page, carrying the sign-in page's `?next=` so a checkout isn't lost on the way. */
export function forgotPasswordHref(): string {
  const next = nextAfterSignIn();
  return next === "/account" ? "/account/forgot-password" : `/account/forgot-password?next=${encodeURIComponent(next)}`;
}

/** Where to sign in after a password reset: the admin portal has its own sign-in, everyone else uses the site's. */
export function signInAfterReset(): string {
  const next = nextAfterSignIn();
  if (/^\/admin(\/|$)/.test(next)) return next;
  return next === "/account" ? "/account/login" : signInHref(next);
}

/** The sign-in page's own address with only its `next`, for tidying the address bar. */
export function loginPathKeepingNext(): string {
  const next = new URLSearchParams(window.location.search).get("next");
  return window.location.pathname + (next ? `?next=${encodeURIComponent(next)}` : "");
}
