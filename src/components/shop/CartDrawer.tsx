"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { shippingCopy, useStore } from "@/lib/store";
import { cartOrdersReady } from "@/lib/api";
import { ORDER_MAX, cartText, itemSize, lineMax, subtotalOf, unitPrice, unitsIn, type CartItem } from "@/lib/cart";
import { displayName, formatPrice } from "@/lib/catalog";
import { lookFor } from "@/lib/data/style";
import { waLink } from "@/lib/data/site";
import { ArrowRight, BagIcon, CloseIcon, MinusIcon, PlusIcon, WhatsAppIcon } from "../ui/Icons";
import { SmartImage } from "../ui/SmartImage";
import { packText } from "./PackPicker";
import { useLenis } from "../motion/SmoothScroll";

/**
 * The cart: a sheet of paper that slides in from the right, over a plain veil (nothing is blurred behind it, so it
 * moves freely on any phone). Its foot always shows the total and the way to pay.
 */
export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, setCartQty, removeFromCart, checkoutItems, shipping } = useStore();
  const pathname = usePathname();
  const lenis = useLenis();
  const closeBtn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const cameFrom = useRef<HTMLElement | null>(null);
  const units = unitsIn(cart);
  const subtotal = subtotalOf(cart);
  const copy = shippingCopy(shipping);

  useEffect(() => setCartOpen(false), [pathname, setCartOpen]);

  useEffect(() => {
    if (!cartOpen) return;
    lenis?.stop();
    cameFrom.current = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => closeBtn.current?.focus({ preventScroll: true }), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return setCartOpen(false);
      if (e.key !== "Tab" || !panel.current) return;
      // keep Tab inside the sheet while it is open
      const all = panel.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
      const first = all[0], last = all[all.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      lenis?.start();
      cameFrom.current?.focus?.({ preventScroll: true });
    };
  }, [cartOpen, lenis, setCartOpen]);

  // Several bottles in one payment need the store's server to take a list (see api.ts). Asked as soon as the cart needs it, before it is opened.
  const [together, setTogether] = useState<boolean | null>(null);
  const several = units > 1;
  useEffect(() => {
    if (!several || together !== null) return;
    let alive = true;
    void cartOrdersReady().then((ok) => { if (alive) setTogether(ok); });
    return () => { alive = false; };
  }, [several, together]);
  const oneByOne = several && together === false;
  const tooMany = units > ORDER_MAX;

  return (
    <AnimatePresence>
      {cartOpen && (
        <motion.div key="cart" className="fixed inset-0 z-[80]" initial="shut" animate="open" exit="shut">
          <motion.div
            aria-hidden
            onClick={() => setCartOpen(false)}
            className="absolute inset-0 bg-ink/40"
            variants={{ shut: { opacity: 0 }, open: { opacity: 1 } }}
            transition={{ duration: 0.35 }}
          />
          <motion.div
            ref={panel}
            role="dialog" aria-modal aria-label="Your cart"
            data-lenis-prevent
            className="absolute inset-y-0 right-0 flex w-full max-w-[460px] flex-col bg-paper"
            variants={{ shut: { x: "100%" }, open: { x: "0%" } }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <div aria-hidden className="stripes h-1.5 shrink-0 [--stripe:5px]" />
            <div className="flex shrink-0 items-center justify-between border-b border-line px-6 py-5 sm:px-8">
              <h2 className="display t-3">
                Your cart {units > 0 && <span className="ml-1 font-sans text-[0.8rem] tracking-normal text-muted">{units} {units === 1 ? "item" : "items"}</span>}
              </h2>
              <button ref={closeBtn} onClick={() => setCartOpen(false)} aria-label="Close the cart" className="-mr-1 grid h-10 w-10 place-items-center border border-line transition-colors duration-300 hover:border-ink">
                <CloseIcon size={18} />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="grid flex-1 place-items-center px-8 text-center">
                <div>
                  <span className="mx-auto grid h-16 w-16 place-items-center border border-gold/40 bg-gold-pale/60 text-gold-deep"><BagIcon size={26} /></span>
                  <p className="mt-6 font-display text-[1.5rem] leading-tight text-ink">Your cart is empty</p>
                  <p className="mx-auto mt-2 max-w-[17rem] text-ink-soft">Pick a perfume you like and it will wait for you here.</p>
                  <Link href="/perfume" onClick={() => setCartOpen(false)} className="btn btn-primary mt-7">See the perfumes</Link>
                  <Link href="/account#account-orders" onClick={() => setCartOpen(false)} className="link-lux mx-auto mt-7 !flex w-fit">My orders</Link>
                </div>
              </div>
            ) : (
              <>
                <ul className="flex-1 overflow-y-auto overscroll-contain px-6 sm:px-8">
                  {cart.map((i) => (
                    <Line key={i.key} item={i} onQty={(q) => setCartQty(i.key, q)} onRemove={() => removeFromCart([i.key])} onBuy={oneByOne ? () => checkoutItems([{ ...i, qty: 1 }], true) : undefined} />
                  ))}
                </ul>

                <div className="shrink-0 border-t border-ink bg-porcelain px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 sm:px-8">
                  <dl className="space-y-1.5 text-[0.95rem] text-ink-soft">
                    <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums text-ink">{formatPrice(subtotal)}</dd></div>
                    <div className="flex justify-between"><dt>Shipping</dt><dd className="tabular-nums text-ink">{copy.fee ? `${formatPrice(copy.fee)} per order` : "Free"}</dd></div>
                  </dl>
                  {tooMany ? (
                    <>
                      <p className="mt-4 text-[0.88rem] leading-snug text-ink-soft">One order can hold up to {ORDER_MAX} items. For more, our team will gladly help with a bulk order.</p>
                      <Link href="/bulk-orders" onClick={() => setCartOpen(false)} className="btn btn-primary mt-4 w-full">Bulk orders</Link>
                    </>
                  ) : oneByOne ? (
                    <>
                      <p className="mt-4 text-[0.88rem] leading-snug text-ink-soft">
                        Online payment takes one item at a time for now. Use Buy now beside each one, or send us the whole cart on WhatsApp.
                      </p>
                      <a href={waLink(`Hello Meraki Blends, I would like to order:\n${cartText(cart)}\nTotal: ${formatPrice(subtotal)} plus shipping.`)} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-4 w-full">
                        <WhatsAppIcon size={17} /> Order on WhatsApp
                      </a>
                    </>
                  ) : (
                    <>
                      <div className="mt-3 flex items-baseline justify-between border-t border-line pt-3">
                        <span className="font-display text-[1.25rem] text-ink">Total</span>
                        <span className="font-display text-[1.6rem] tabular-nums text-ink">{formatPrice(subtotal + copy.fee)}</span>
                      </div>
                      <button type="button" onClick={() => checkoutItems(cart, true)} disabled={several && together === null} className="btn btn-primary mt-4 w-full">
                        Checkout <ArrowRight size={15} />
                      </button>
                    </>
                  )}
                  <div className="mt-4 flex items-center justify-between text-[0.8rem]">
                    <button onClick={() => setCartOpen(false)} className="ulink text-ink-soft hover:text-ink">Keep shopping</button>
                    <Link href="/account#account-orders" onClick={() => setCartOpen(false)} className="ulink text-ink-soft hover:text-ink">My orders</Link>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Line({ item: i, onQty, onRemove, onBuy }: { item: CartItem; onQty: (q: number) => void; onRemove: () => void; onBuy?: () => void }) {
  const p = i.product;
  const name = displayName(p);
  const step = "grid h-9 w-9 place-items-center text-ink transition-colors duration-300 hover:bg-champagne disabled:opacity-30";
  return (
    <li className="flex gap-4 border-b border-line py-5 last:border-b-0">
      <Link href={`/product/${p.slug}`} className="block shrink-0">
        <SmartImage src={p.image_url} alt={name} sizes="96px" tone={lookFor(p.slug).tint} className="h-24 w-24" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link href={`/product/${p.slug}`} className="name-caps block text-[0.95rem] hover:text-burgundy">{name}</Link>
            <p className="mt-0.5 text-[0.84rem] text-muted">{itemSize(i)}</p>
            {i.pack && <p className="mt-0.5 text-[0.8rem] leading-snug text-ink-soft">{packText(i.pack)}</p>}
          </div>
          <p className="shrink-0 font-display text-[1.1rem] tabular-nums text-ink">{formatPrice(unitPrice(i) * i.qty)}</p>
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-3">
          <div className="flex items-center border border-line-strong" role="group" aria-label={`Quantity of ${name}`}>
            <button type="button" onClick={() => onQty(i.qty - 1)} disabled={i.qty <= 1} aria-label={`One less ${name}`} className={step}><MinusIcon size={14} /></button>
            <span aria-live="polite" className="w-7 text-center text-[0.9rem] tabular-nums text-ink">{i.qty}</span>
            <button type="button" onClick={() => onQty(i.qty + 1)} disabled={i.qty >= lineMax(p)} aria-label={`One more ${name}`} className={step}><PlusIcon size={14} /></button>
          </div>
          <div className="flex items-center gap-4 text-[0.8rem]">
            <button type="button" onClick={onRemove} aria-label={`Remove ${name} from the cart`} className="ulink text-muted hover:text-ink">Remove</button>
            {onBuy && <button type="button" onClick={onBuy} aria-label={`Buy ${name} now`} className="ulink font-semibold text-burgundy">Buy now</button>}
          </div>
        </div>
      </div>
    </li>
  );
}
