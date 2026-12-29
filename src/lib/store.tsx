"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  BACKEND_LIVE, getCurrentAccount, loadShippingSettings, localStore, onAccountChange, saveProfile, signOut as endSession, type Account,
} from "./api";
import { lineKey, lineMax, readLines, resolveCart, toLine, unitsIn, type CartItem, type CartLine, type CheckoutItem } from "./cart";
import type { PackScent, Product, Profile, ShippingSettings } from "./types";
import { addWishes, loadWishlist, removeWish } from "./wishlist";

export interface Toast {
  id: number;
  title: string;
  body?: string;
  action?: { label: string; href?: string; onClick?: () => void };
}

export type ChatIntent = "menu" | "quiz" | null;

interface StoreValue {
  products: Product[];
  shipping: ShippingSettings;
  ready: boolean;

  account: Account | null;
  setAccount: (a: Account | null) => void;
  /** Saves the profile and default address; rejects with a message ready to show when the store cannot save it. */
  updateProfile: (p: Profile) => Promise<void>;
  signOut: () => void;

  wishlist: string[];
  isWished: (id: string) => boolean;
  toggleWish: (p: Product, opts?: { silent?: boolean }) => boolean;

  toasts: Toast[];
  toast: (t: Omit<Toast, "id">) => void;
  dismissToast: (id: number) => void;

  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  menuOpen: boolean;
  setMenuOpen: (v: boolean) => void;
  /** The perfume opened at the top of the shop, so the chat and WhatsApp buttons know it as they do on its product page. */
  viewing: Product | null;
  setViewing: (p: Product | null) => void;
  chatOpen: boolean;
  chatIntent: ChatIntent;
  openChat: (intent?: ChatIntent) => void;
  closeChat: () => void;

  /** The cart, kept in this browser (see cart.ts). */
  cart: CartItem[];
  cartCount: number;
  addToCart: (product: Product, optionIndex: number, pack?: PackScent[]) => void;
  setCartQty: (key: string, qty: number) => void;
  removeFromCart: (keys: string[]) => void;
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;

  /** What checkout is open for: one product from Buy now, or the cart. */
  checkout: { items: CheckoutItem[]; fromCart: boolean } | null;
  openCheckout: (product: Product, optionIndex: number, pack?: PackScent[]) => void;
  checkoutItems: (items: CheckoutItem[], fromCart: boolean) => void;
  closeCheckout: () => void;
}

const Ctx = createContext<StoreValue | null>(null);

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore must be used inside <StoreProvider>");
  return v;
}

export function StoreProvider({ products, shipping: fixedShipping, children }: { products: Product[]; shipping: ShippingSettings; children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [account, setAccountState] = useState<Account | null>(null);
  const [liveShipping, setLiveShipping] = useState<ShippingSettings | null>(null);
  const shipping = liveShipping ?? fixedShipping;
  const [wishMap, setWishMap] = useState<Record<string, string[]>>({});
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [viewing, setViewing] = useState<Product | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatIntent, setChatIntent] = useState<ChatIntent>(null);
  const [checkout, setCheckout] = useState<StoreValue["checkout"]>(null);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const toastId = useRef(0);

  // Who is signed in: with the store's backend, its session (kept by Supabase in this browser, and
  // followed across tabs); without it, the sample session in localStorage.
  useEffect(() => {
    setWishMap(localStore.get<Record<string, string[]>>("wishlists", {}));
    let alive = true;
    getCurrentAccount()
      .then((a) => { if (alive) setAccountState(a); }, () => {})
      .finally(() => { if (alive) setReady(true); });
    const stop = onAccountChange((a) => setAccountState(a));
    // a heart pressed in another open tab (each perfume opens in its own) shows here too
    const other = (e: StorageEvent) => { if (e.key === "meraki:wishlists") setWishMap(localStore.get<Record<string, string[]>>("wishlists", {})); };
    window.addEventListener("storage", other);
    void loadShippingSettings().then((s) => { if (alive && s) setLiveShipping(s); });
    return () => { alive = false; stop(); window.removeEventListener("storage", other); };
  }, []);

  const setAccount = useCallback((a: Account | null) => {
    setAccountState(a);
    if (!BACKEND_LIVE) localStore.set("session", a);
  }, []);

  const updateProfile = useCallback(async (p: Profile) => {
    if (!account) return;
    const saved = await saveProfile(account.email, p, account.profile);
    setAccount({ ...account, profile: saved });
  }, [account, setAccount]);

  const signOut = useCallback(() => {
    setAccount(null);
    void endSession();
  }, [setAccount]);

  const email = account?.email ?? null;
  const wishlist = useMemo(() => (email ? wishMap[email] ?? [] : []), [email, wishMap]);

  /** Changes the list this browser shows. It is kept in the browser too, so hearts are right at once on the next visit. */
  const writeWish = useCallback((change: (ids: string[]) => string[]) => {
    if (!email) return;
    setWishMap((m) => {
      const next = { ...m, [email]: change(m[email] ?? []) };
      localStore.set("wishlists", next);
      return next;
    });
  }, [email]);

  const toast = useCallback((t: Omit<Toast, "id">) => {
    const id = ++toastId.current;
    setToasts((all) => [...all.slice(-2), { ...t, id }]);
    setTimeout(() => setToasts((all) => all.filter((x) => x.id !== id)), 5200);
  }, []);
  const dismissToast = useCallback((id: number) => setToasts((all) => all.filter((x) => x.id !== id)), []);

  // The wishlist belongs to the account: it is read from the store database on sign-in and whenever the customer comes
  // back to this tab, so a product saved on their phone shows on their computer.
  const wishSaves = useRef(0); // saves on their way to the database
  const wishQueue = useRef<Promise<void>>(Promise.resolve()); // they go one after another, so "saved" then "removed" ends removed
  const wishTurn = useRef(0); // moves on with every heart pressed, so a list read before it is not shown after it
  const wishLast = useRef(new Map<string, number>()); // the latest press for each product
  const lastSync = useRef(0);
  const syncWishes = useCallback(async () => {
    if (!BACKEND_LIVE || !email || wishSaves.current) return;
    lastSync.current = Date.now();
    const turn = wishTurn.current;
    try {
      let slugs = await loadWishlist();
      if (!slugs) return;
      // once per account on each browser: products saved here before wishlists were kept in the account move into it
      const moved = localStore.get<string[]>("wishlists-moved", []);
      if (!moved.includes(email)) {
        const here = (localStore.get<Record<string, string[]>>("wishlists", {})[email] ?? [])
          .map((id) => products.find((p) => p.id === id)?.slug)
          .filter((s): s is string => !!s && !slugs!.includes(s));
        if (here.length) {
          await addWishes([...here].reverse());
          slugs = [...here, ...slugs];
        }
        localStore.set("wishlists-moved", [...moved, email]);
      }
      if (turn !== wishTurn.current || wishSaves.current) return; // a heart was pressed meanwhile: what it did stands
      const ids = slugs.map((s) => products.find((p) => p.slug === s)?.id).filter((id): id is string => !!id);
      writeWish(() => ids);
    } catch {
      // offline, or the database did not answer: the list kept in this browser stays
    }
  }, [email, products, writeWish]);

  useEffect(() => {
    void syncWishes();
    const back = () => {
      if (document.visibilityState === "visible" && Date.now() - lastSync.current > 15_000) void syncWishes();
    };
    document.addEventListener("visibilitychange", back);
    window.addEventListener("focus", back);
    return () => {
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("focus", back);
    };
  }, [syncWishes]);

  /** Shows the change at once, saves it to the account, and takes it back with a message if it could not be saved. */
  const setWish = useCallback((p: Product, on: boolean) => {
    const apply = (add: boolean) => writeWish((ids) => (add ? [p.id, ...ids.filter((x) => x !== p.id)] : ids.filter((x) => x !== p.id)));
    apply(on);
    if (!BACKEND_LIVE) return;
    const turn = ++wishTurn.current;
    wishLast.current.set(p.id, turn);
    wishSaves.current += 1;
    wishQueue.current = wishQueue.current
      .then(() => (on ? addWishes([p.slug]) : removeWish(p.slug)))
      .catch(() => {
        if (wishLast.current.get(p.id) === turn) apply(!on);
        toast({ title: "Not saved", body: "Your wishlist could not be saved just now. Please check your internet and try again." });
      })
      .finally(() => { wishSaves.current -= 1; });
  }, [writeWish, toast]);

  const signInPrompt = useCallback(() => {
    toast({ title: "Sign in to wishlist", body: "Create a free account to save favourites.", action: { label: "Open sign in", href: "/account/login" } });
  }, [toast]);

  const toggleWish = useCallback((p: Product, opts?: { silent?: boolean }) => {
    if (!account) {
      signInPrompt();
      return false;
    }
    const has = wishlist.includes(p.id);
    setWish(p, !has);
    if (!opts?.silent) toast(has ? { title: "Removed", body: "Taken off your wishlist." } : { title: "Saved", body: "Added to your wishlist." });
    return !has;
  }, [account, wishlist, setWish, toast, signInPrompt]);

  // The cart: read once the page is running (so the server's HTML and the first render agree), and kept in step
  // with the shop's other open tabs.
  useEffect(() => {
    const read = () => setLines(readLines(localStore.get<unknown>("cart", [])));
    read();
    const other = (e: StorageEvent) => { if (e.key === "meraki:cart" || e.key === null) read(); };
    window.addEventListener("storage", other);
    return () => window.removeEventListener("storage", other);
  }, []);
  const cart = useMemo(() => resolveCart(lines, products), [lines, products]);
  const cartCount = unitsIn(cart);
  const writeCart = useCallback((next: CartLine[]) => {
    setLines(next);
    try {
      localStore.set("cart", next);
    } catch {
      // storage is full or blocked: the cart still works until the page is closed
    }
  }, []);

  const addToCart = useCallback((p: Product, optionIndex: number, pack?: PackScent[]) => {
    const line = toLine(p, optionIndex, 1, pack);
    const key = lineKey(line);
    const has = lines.find((l) => lineKey(l) === key);
    if (has && has.qty >= lineMax(p)) {
      return toast({
        title: "That is the most for now",
        body: `Your cart already has ${has.qty} of these. For more, see bulk orders.`,
        action: { label: "Bulk orders", href: "/bulk-orders" },
      });
    }
    writeCart(has ? lines.map((l) => (l === has ? { ...l, qty: l.qty + 1 } : l)) : [...lines, line]);
    const size = p.size_options[optionIndex]?.ml;
    toast({
      title: "Added to your cart",
      body: [p.pack_label ? `${p.name} (${p.pack_label})` : p.name, size && p.size_options.length > 1 ? `${size} ml` : null].filter(Boolean).join(", "),
      action: { label: "View cart", onClick: () => setCartOpen(true) },
    });
  }, [lines, writeCart, toast]);
  const setCartQty = useCallback((key: string, qty: number) => {
    writeCart(qty < 1 ? lines.filter((l) => lineKey(l) !== key) : lines.map((l) => (lineKey(l) === key ? { ...l, qty } : l)));
  }, [lines, writeCart]);
  const removeFromCart = useCallback((keys: string[]) => writeCart(lines.filter((l) => !keys.includes(lineKey(l)))), [lines, writeCart]);

  const openCheckout = useCallback<StoreValue["openCheckout"]>((product, optionIndex, pack) => setCheckout({ items: [{ product, optionIndex, pack, qty: 1 }], fromCart: false }), []);
  const checkoutItems = useCallback<StoreValue["checkoutItems"]>((items, fromCart) => { setCartOpen(false); setCheckout({ items, fromCart }); }, []);
  const closeCheckout = useCallback(() => setCheckout(null), []);

  const value: StoreValue = {
    products, shipping, ready,
    account, setAccount, updateProfile, signOut,
    wishlist, isWished: (id) => wishlist.includes(id), toggleWish,
    toasts, toast, dismissToast,
    searchOpen, setSearchOpen, menuOpen, setMenuOpen,
    viewing, setViewing,
    chatOpen, chatIntent,
    openChat: (intent = "menu") => { setChatIntent(intent); setChatOpen(true); setMenuOpen(false); },
    closeChat: () => setChatOpen(false),
    cart, cartCount, addToCart, setCartQty, removeFromCart, cartOpen, setCartOpen,
    checkout, openCheckout, checkoutItems, closeCheckout,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/* ---------- shipping copy derived from live settings ---------- */

export function shippingCopy(s: ShippingSettings) {
  const { formatPrice } = { formatPrice: (n: number) => `₹${new Intl.NumberFormat("en-IN").format(n)}` };
  const free = !s.shipping_enabled || s.shipping_fee === 0;
  const codLimit = s.cod_limit ? formatPrice(s.cod_limit) : null;
  return {
    free,
    fee: free ? 0 : s.shipping_fee,
    feeText: free ? "Free" : formatPrice(s.shipping_fee),
    flat: free ? "Shipping is free on every order." : `Shipping is a flat ${formatPrice(s.shipping_fee)} per order.`,
    announceDelivery: free ? "Free delivery across India" : "Delivery across India in 5–7 business days",
    announceCod: !s.cod_enabled ? null : codLimit ? `Cash on delivery on orders up to ${codLimit}` : "Cash on delivery on every order",
    cod: !s.cod_enabled ? null : codLimit ? `Cash on delivery is available on orders up to ${codLimit}.` : "Cash on delivery is available on every order.",
    codYes: codLimit ? `Yes, on orders up to ${codLimit}.` : "Yes, on every order.",
    codLimit,
  };
}
