"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { shippingCopy, useStore } from "@/lib/store";
import { BACKEND_LIVE, checkoutMissingFields, createCartOrder, createOrder, validateCoupon } from "@/lib/api";
import { itemSize, lineKey, subtotalOf, toLine, unitPrice, unitsIn, type CheckoutItem } from "@/lib/cart";
import { displayName, formatAmount, formatPrice } from "@/lib/catalog";
import { lookFor } from "@/lib/data/style";
import type { Coupon, Profile } from "@/lib/types";
import { CloseIcon, CheckIcon, ShieldIcon, CashIcon } from "../ui/Icons";
import { SmartImage } from "../ui/SmartImage";
import { packText } from "./PackPicker";
import { PreviewNote } from "../ui/PreviewNote";
import { waLink } from "@/lib/data/site";
import { savePendingCheckout, signInHref, takePendingCheckout } from "@/lib/pendingCheckout";
import { useLenis } from "../motion/SmoothScroll";

const ease = [0.22, 1, 0.36, 1] as const;
const curtain = [0.76, 0, 0.24, 1] as const;
/** The fields the address needs before paying, at a glance; the store's own check (checkoutMissingFields) follows. */
const REQUIRED: [keyof Profile, string][] = [
  ["full_name", "Full name"], ["mobile", "Mobile"], ["address_line1", "Address line 1"],
  ["city", "City"], ["state", "State"], ["pincode", "PIN code"],
];
const roundPaise = (n: number) => Math.round(n * 100) / 100;

type Phase = "form" | "paying" | "done" | "failed" | "signed-out" | "size-off";

/**
 * Checkout for one product (Buy now) or for the whole cart, on a square paper sheet with the label's stripe along its top.
 *
 * Paying needs an account (the store's server refuses an order without a signed-in customer). A
 * signed-out visitor's choice is kept while they sign in (pendingCheckout.ts), and checkout opens
 * again with it on the same page when they come back.
 */
export function CheckoutModal() {
  const { checkout, closeCheckout, checkoutItems, account, ready, products, updateProfile, shipping } = useStore();
  const pathname = usePathname();
  const lenis = useLenis();
  const open = !!checkout;

  // back from signing in: reopen checkout with the kept choice
  useEffect(() => {
    if (!ready || !account || checkout) return;
    const kept = takePendingCheckout(pathname);
    if (!kept) return;
    const items = kept.items.flatMap(({ slug, ...rest }) => {
      const product = products.find((x) => x.slug === slug);
      return product ? [{ product, ...rest }] : [];
    });
    if (items.length) checkoutItems(items, kept.fromCart);
  }, [ready, account, checkout, pathname, products, checkoutItems]);

  const keepAndSignIn = () => {
    if (checkout) keepCheckout(checkout, pathname);
    closeCheckout();
  };

  useEffect(() => {
    if (open) lenis?.stop(); else lenis?.start();
  }, [open, lenis]);

  return (
    <AnimatePresence>
      {open && checkout && (
        <motion.div className="fixed inset-0 z-[95] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}>
          <div className="absolute inset-0 bg-ink/45" onClick={closeCheckout} />
          <motion.div
            role="dialog" aria-modal aria-label="Checkout"
            data-lenis-prevent
            initial={{ y: 70, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }}
            transition={{ duration: 0.75, ease: curtain }}
            className="relative max-h-[94vh] w-full max-w-[580px] overflow-y-auto bg-paper sm:max-h-[90vh] sm:border sm:border-line"
          >
            <div aria-hidden className="stripes sticky top-0 z-10 h-1.5 [--stripe:5px]" />
            <button onClick={closeCheckout} className="absolute right-4 top-5 z-10 grid h-10 w-10 place-items-center border border-line bg-paper transition-colors duration-300 hover:border-ink sm:right-6 sm:top-7" aria-label="Close checkout">
              <CloseIcon size={18} />
            </button>
            <div className="px-6 pb-8 pt-7 sm:px-10 sm:pb-10 sm:pt-10">
              {!account ? (
                <div className="py-6 text-center">
                  <span className="mx-auto mb-6 grid h-14 w-14 place-items-center border border-gold/40 bg-gold-pale/60 text-gold-deep"><ShieldIcon size={24} /></span>
                  <h2 className="display t-3">Account required</h2>
                  <p className="mx-auto mt-4 max-w-sm text-ink-soft">To buy on Meraki Blends you need a free account. We use it for secure checkout, your delivery address, and order history after payment.</p>
                  <Link href={signInHref(pathname)} onClick={keepAndSignIn} className="btn btn-primary mt-8">Sign in or create account</Link>
                  <p className="mx-auto mt-4 max-w-xs text-sm text-muted">We&apos;ll bring you straight back here, with your choice kept.</p>
                </div>
              ) : (
                <CheckoutBody key={checkout.items.map(keyOf).join()} shippingFree={shippingCopy(shipping).free} onProfile={updateProfile} />
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Keeps what checkout was open for while the customer signs in. */
function keepCheckout(c: { items: CheckoutItem[]; fromCart: boolean }, path: string) {
  savePendingCheckout({ path, fromCart: c.fromCart, items: c.items.map((i) => ({ slug: i.product.slug, optionIndex: i.optionIndex, qty: i.qty, pack: i.pack })) });
}
const keyOf = (i: CheckoutItem) => lineKey(toLine(i.product, i.optionIndex, i.qty, i.pack));

function CheckoutBody({ onProfile }: { shippingFree: boolean; onProfile: (p: Profile) => Promise<void> }) {
  const store = useStore();
  const { shipping, closeCheckout, signOut, toast, removeFromCart, setCartQty, cart } = store;
  // The sheet stays on screen for its closing animation after the store has cleared the checkout (and,
  // on sign-out, the account). Keep the last values so those last frames never read an empty checkout.
  const kept = useRef({ checkout: store.checkout!, account: store.account! });
  if (store.checkout) kept.current.checkout = store.checkout;
  if (store.account) kept.current.account = store.account;
  const { checkout, account } = kept.current;
  const pathname = usePathname();
  const router = useRouter();
  const { items } = checkout;
  const units = unitsIn(items);
  const single = units === 1 ? items[0] : null; // one bottle goes the store's usual way; more go as one cart order
  const price = subtotalOf(items);
  const profile = account.profile;
  const copy = shippingCopy(shipping);

  const [editing, setEditing] = useState(false);
  const [addr, setAddr] = useState(profile);
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [checking, setChecking] = useState(false);
  const [method, setMethod] = useState<"razorpay" | "cod">("razorpay");
  const [phase, setPhase] = useState<Phase>("form");
  const [confirmedTotal, setConfirmedTotal] = useState<number | null>(null);
  const [failText, setFailText] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // The server's arithmetic: the discount keeps paise, the total is rounded to the paisa.
  const discount = coupon ? Math.round(price * coupon.percent_off) / 100 : 0;
  const fee = copy.fee;
  const total = roundPaise(price - discount + fee);
  const codAllowed = shipping.cod_enabled && (shipping.cod_limit == null || total <= shipping.cod_limit);
  useEffect(() => { if (!codAllowed && method === "cod") setMethod("razorpay"); }, [codAllowed, method]);

  const quick = useMemo(() => REQUIRED.filter(([k]) => !String(profile[k] ?? "").trim()).map(([, l]) => l), [profile]);
  const [checked, setChecked] = useState<{ profile: Profile; missing: string[] } | null>(null);
  useEffect(() => {
    let alive = true;
    checkoutMissingFields(profile).then((m) => { if (alive) setChecked({ profile, missing: m }); }, () => {});
    return () => { alive = false; };
  }, [profile]);
  const missing = checked?.profile === profile ? checked.missing : quick;

  const apply = async () => {
    if (!code.trim()) return setCouponMsg({ ok: false, text: "Enter a coupon code." });
    setChecking(true);
    const c = await validateCoupon(code);
    setChecking(false);
    if (c) { setCoupon(c); setCouponMsg({ ok: true, text: `Coupon applied — ${c.percent_off}% off!` }); }
    else { setCoupon(null); setCouponMsg({ ok: false, text: "Invalid or expired coupon code." }); }
  };

  const pay = async () => {
    setPhase("paying");
    setNotice(null);
    try {
      // With the store's backend this opens Razorpay (or places the COD order) and resolves once it is paid or placed.
      const sums = { price, discount, shipping: fee, total, payment_method: method, coupon_code: coupon?.code ?? null };
      const order = single
        ? await createOrder(account.email, {
            product_id: single.product.id, product_slug: single.product.slug, product_name: displayName(single.product), product_image: single.product.image_url,
            size_label: itemSize(single), pack_scents: single.pack?.length ? single.pack : null, ...sums,
          })
        : await createCartOrder(account.email, { items, ...sums });
      if (checkout.fromCart) {
        // what was bought leaves the cart; one bottle of several bought on its own leaves the rest
        if (single) {
          const inCart = cart.find((c) => c.key === keyOf(single));
          if (inCart && inCart.qty > 1) setCartQty(inCart.key, inCart.qty - 1);
          else removeFromCart([keyOf(single)]);
        } else removeFromCart(items.map(keyOf));
      }
      // The server prices the order; if that differs from what was shown, say so.
      if (Math.abs(order.total - total) >= 0.01) setConfirmedTotal(order.total);
      setPhase("done");
    } catch (e) {
      const err = e as { dismissed?: boolean; code?: string; missing?: string[]; message?: string };
      if (err.dismissed) {
        // The customer closed Razorpay without paying: take them home and say so.
        closeCheckout();
        toast({ title: "Payment cancelled", body: `You closed the payment window, so no order was placed. ${checkout.fromCart ? "Your cart is still here." : "You can buy again anytime."}` });
        router.push("/");
        return;
      }
      if (err.code === "not_signed_in") return setPhase("signed-out"); // the session ended while the sheet was open
      if (err.code === "size_not_found") return setPhase("size-off"); // stopped before any payment: this size has no online price yet
      if (err.code === "profile_incomplete" && err.missing?.length) {
        setChecked({ profile, missing: err.missing });
        return setPhase("form");
      }
      setFailText(BACKEND_LIVE && err.message ? err.message : null);
      setPhase("failed");
    }
  };

  const saveAddress = async () => {
    try {
      await onProfile(addr);
      setNotice(null);
    } catch (e) {
      setNotice((e as Error).message);
    }
    setEditing(false);
  };

  if (phase === "done")
    return (
      <div className="py-6 text-center">
        <motion.span
          initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 16 }}
          className="mx-auto mb-6 grid h-16 w-16 place-items-center bg-ink text-paper"
        >
          <CheckIcon size={28} />
        </motion.span>
        <h2 className="display t-3">{method === "cod" ? "Order placed" : "Payment received"}</h2>
        <p className="mx-auto mt-4 max-w-sm text-ink-soft">
          {method === "cod" ? "Pay in cash when your parcel arrives. Your order will appear in My account shortly." : "We're confirming it with Razorpay. Your order will appear in My account shortly."}
        </p>
        {confirmedTotal !== null && (
          <p className="mx-auto mt-5 max-w-sm border border-gold/35 bg-gold-pale/50 p-3 text-sm text-ink-soft">
            <span className="font-semibold text-ink">Price updated</span> · New total {formatAmount(confirmedTotal)}
          </p>
        )}
        <Link href="/account#account-orders" onClick={closeCheckout} className="btn btn-primary mt-8">My orders</Link>
      </div>
    );

  if (phase === "signed-out")
    return (
      <div className="py-6 text-center">
        <h2 className="display t-3">Please sign in again</h2>
        <p className="mx-auto mt-4 max-w-sm text-ink-soft">Your session has ended, so nothing was charged. Sign in and we&apos;ll bring you back to finish this order.</p>
        <Link
          href={signInHref(pathname)}
          onClick={() => {
            keepCheckout(checkout, pathname);
            signOut(); // clears the ended session here too, so the sign-in page asks again
            closeCheckout();
          }}
          className="btn btn-primary mt-8"
        >
          Sign in again
        </Link>
      </div>
    );

  if (phase === "size-off" && single)
    return (
      <div className="py-6 text-center">
        <h2 className="display t-3">This size isn’t online yet</h2>
        <p className="mt-4 text-ink-soft">
          {displayName(single.product)} in {itemSize(single)} can’t be bought online just yet. No payment was taken. Choose another size, or order this one on WhatsApp.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button onClick={closeCheckout} className="btn btn-primary">Choose another size</button>
          <a href={waLink(`Hello Meraki Blends, I would like to order ${displayName(single.product)} in ${itemSize(single)}.`)} target="_blank" rel="noopener noreferrer" className="btn btn-outline">Order on WhatsApp</a>
        </div>
      </div>
    );

  if (phase === "failed")
    return (
      <div className="py-6 text-center">
        <h2 className="display t-3">Payment failed</h2>
        <p className="mt-4 text-ink-soft">{failText ?? "Try again or contact support."}</p>
        <button onClick={() => setPhase("form")} className="btn btn-primary mt-8">Try again</button>
      </div>
    );

  return (
    <div>
      <p className="eyebrow pr-14">Checkout</p>
      <h2 className="display mt-3 pr-14 text-[clamp(1.7rem,3vw,2.2rem)] leading-[1.1]">{single ? `Buy now: ${displayName(single.product)}` : `Your cart: ${units} items`}</h2>

      <ul className="mt-7 border-y border-line">
        {items.map((i) => (
          <li key={keyOf(i)} className="flex items-center gap-4 border-b border-line py-4 last:border-b-0">
            <SmartImage src={i.product.image_url} alt={displayName(i.product)} sizes="80px" tone={lookFor(i.product.slug).tint} className="h-20 w-20 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="name-caps truncate text-[0.92rem]">{displayName(i.product)}</p>
              {itemSize(i) && <p className="mt-1 text-sm text-muted">Size: {itemSize(i)}</p>}
              {i.pack && <p className="mt-1 text-sm leading-snug text-muted">Perfumes: <span className="text-ink-soft">{packText(i.pack)}</span></p>}
              <p className="text-sm text-muted">Quantity {i.qty}</p>
            </div>
            <p className="font-display text-[1.25rem] tabular-nums text-ink">{formatPrice(unitPrice(i) * i.qty)}</p>
          </li>
        ))}
      </ul>

      {/* Ship to */}
      <section className="border-b border-line py-6">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="eyebrow">Ship to</h3>
          <button onClick={() => setEditing((v) => !v)} className="ulink text-[0.62rem] font-semibold uppercase tracking-[0.22em] text-gold-deep transition-colors hover:text-ink">{editing ? "Cancel" : "Edit address"}</button>
        </div>
        {!editing ? (
          <address className="mt-3 not-italic leading-relaxed text-ink-soft">
            <span className="block text-ink">{profile.full_name || "—"}</span>
            {[profile.address_line1, profile.address_line2].filter(Boolean).join(", ")}<br />
            {[profile.city, profile.state, profile.pincode].filter(Boolean).join(", ")}{profile.country ? `, ${profile.country}` : ""}
            {profile.mobile && <span className="block">{profile.mobile}</span>}
          </address>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3">
            {([
              ["address_line1", "Address line 1", 2], ["address_line2", "Address line 2 (optional)", 2],
              ["city", "City", 1], ["state", "State", 1], ["pincode", "PIN code", 1], ["country", "Country", 1],
            ] as const).map(([k, l, span]) => (
              <input key={k} aria-label={l} placeholder={l} value={addr[k] ?? ""} onChange={(e) => setAddr({ ...addr, [k]: e.target.value })} className={clsx("field-box", span === 2 && "col-span-2")} />
            ))}
            <button onClick={saveAddress} className="btn btn-outline col-span-2 mt-1">Save to profile</button>
          </div>
        )}
        {(missing.length > 0 || notice) && !editing && (
          <div className="mt-4 border-l-2 border-danger/60 bg-danger/[0.05] p-3.5 text-sm text-ink-soft">
            {notice ?? <>Add the following in My account → Profile before paying: {missing.join(", ")}.</>}{" "}
            <Link href="/account" onClick={closeCheckout} className="text-gold-deep underline underline-offset-2">Open My account</Link>
          </div>
        )}
      </section>

      {/* Coupon */}
      <section className="border-b border-line py-6">
        <h3 className="eyebrow">Have a coupon code?</h3>
        <div className="mt-3 flex gap-2">
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. MERAKI20" aria-label="Coupon code" className="field-box flex-1 uppercase tracking-wider" />
          <button onClick={apply} disabled={checking} className="btn btn-outline !min-h-0 !px-6">{checking ? "…" : "Apply"}</button>
        </div>
        <AnimatePresence>
          {couponMsg && (
            <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className={clsx("mt-2.5 text-sm", couponMsg.ok ? "text-success" : "text-danger")}>{couponMsg.text}</motion.p>
          )}
        </AnimatePresence>
      </section>

      {/* Payment */}
      <section className="py-6">
        <h3 className="eyebrow">Payment</h3>
        <div className="mt-3 space-y-2">
          <PayOption active={method === "razorpay"} onClick={() => setMethod("razorpay")} icon={<ShieldIcon size={19} />} title="Pay online" text="UPI, cards or net banking via Razorpay" />
          {codAllowed && <PayOption active={method === "cod"} onClick={() => setMethod("cod")} icon={<CashIcon size={19} />} title="Cash on delivery" text="Pay in cash when your parcel arrives." />}
        </div>
      </section>

      {/* Summary */}
      <dl className="space-y-2 border-t border-ink pt-5 text-[0.95rem]">
        <Row k={single ? "Product price" : `Products (${units})`} v={formatAmount(price)} />
        {coupon && <Row k={`Discount (${coupon.percent_off}% off)`} v={`− ${formatAmount(discount)}`} />}
        <Row k="Shipping" v={fee ? formatAmount(fee) : "Free"} />
        <div className="flex items-baseline justify-between border-t border-line pt-4">
          <dt className="font-display text-[1.3rem] text-ink">Total to pay</dt>
          <dd className="font-display text-[1.75rem] tabular-nums text-ink">{formatAmount(total)}</dd>
        </div>
      </dl>

      <PreviewNote className="mt-6">
        No payment is taken and the order does not reach the store until its backend is connected. To order today,{" "}
        <a href={waLink("Hello Meraki Blends, I would like to place an order.")} target="_blank" rel="noopener noreferrer" className="text-ink underline underline-offset-4">message us on WhatsApp</a>.
      </PreviewNote>

      <button onClick={pay} disabled={phase === "paying" || missing.length > 0} className="btn btn-primary mt-7 w-full">
        {phase === "paying" ? (
          <span className="flex items-center gap-3">
            <span aria-hidden className="relative block h-px w-7 overflow-hidden bg-paper/30">
              <span className="absolute inset-y-0 left-0 w-1/2 animate-[shimmer_1.1s_ease-in-out_infinite] bg-paper" />
            </span>
            Processing
          </span>
        ) : method === "cod" ? "Place order (cash on delivery)" : "Pay with Razorpay"}
      </button>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between text-ink-soft">
      <dt>{k}</dt>
      <dd className="tabular-nums text-ink">{v}</dd>
    </div>
  );
}

function PayOption({ active, onClick, icon, title, text }: { active: boolean; onClick: () => void; icon: React.ReactNode; title: string; text: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={clsx(
        "flex w-full items-center gap-4 border p-4 text-left transition-colors duration-500",
        active ? "border-ink bg-porcelain" : "border-line bg-paper hover:border-ink/40",
      )}
    >
      <span className={clsx("grid h-10 w-10 shrink-0 place-items-center transition-colors duration-500", active ? "bg-ink text-paper" : "bg-champagne text-ink-soft")}>{icon}</span>
      <span className="flex-1">
        <span className="block font-semibold text-ink">{title}</span>
        <span className="block text-sm text-muted">{text}</span>
      </span>
      <span className={clsx("grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border transition-colors duration-500", active ? "border-ink" : "border-ink/25")}>
        <motion.span initial={false} animate={{ scale: active ? 1 : 0 }} transition={{ duration: 0.35, ease }} className="h-2 w-2 rounded-full bg-ink" />
      </span>
    </button>
  );
}
