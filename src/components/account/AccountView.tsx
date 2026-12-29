"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import clsx from "clsx";
import { useStore } from "@/lib/store";
import { getOrders, watchOrders } from "@/lib/api";
import { formatAmount, relatedProducts, signaturePicks } from "@/lib/catalog";
import { lookFor } from "@/lib/data/style";
import type { Order, OrderStatus, Profile } from "@/lib/types";
import { SplitText } from "../motion/SplitText";
import { Reveal } from "../motion/Reveal";
import { useLenis } from "../motion/SmoothScroll";
import { ProductCard } from "../shop/ProductCard";
import { packText } from "../shop/PackPicker";
import { SmartImage } from "../ui/SmartImage";
import { ArtImage } from "../ui/ArtImage";
import { Eyebrow } from "../ui/SectionHeading";
import { ArrowRight, BagIcon, ChevronDown, HeartIcon, UserIcon } from "../ui/Icons";
import { Avatar, AvatarPicker } from "./AvatarPicker";
import { Field, Notice } from "./Field";
import { validateProfile } from "./AuthView";

const ease = [0.22, 1, 0.36, 1] as const;
const curtain = [0.76, 0, 0.24, 1] as const;

const SECTIONS = [
  { id: "account-orders", label: "Orders", icon: BagIcon },
  { id: "account-wishlist", label: "Wishlist", icon: HeartIcon },
  { id: "account-profile", label: "Profile", icon: UserIcon },
];

export function AccountView() {
  const { ready, account, signOut, wishlist } = useStore();
  const router = useRouter();
  const lenis = useLenis();
  const [active, setActive] = useState(SECTIONS[0].id);
  const [orders, setOrders] = useState<Order[] | null>(null); // null until the first list arrives

  useEffect(() => {
    if (ready && !account) router.replace("/account/login");
  }, [ready, account, router]);

  // Orders, kept fresh: courier updates arrive without a refresh.
  const email = account?.email;
  useEffect(() => {
    if (!email) return;
    let alive = true;
    getOrders(email).then(
      (list) => { if (alive) setOrders(list); },
      () => { if (alive) setOrders((o) => o ?? []); },
    );
    const stop = watchOrders(setOrders, email);
    return () => { alive = false; stop(); };
  }, [email]);

  // Land on #account-orders / #account-wishlist once the page has content.
  useEffect(() => {
    if (!ready || !account) return;
    const hash = window.location.hash;
    if (!hash) return;
    const t = setTimeout(() => {
      const el = document.querySelector<HTMLElement>(hash);
      if (!el) return;
      if (lenis) lenis.scrollTo(el, { offset: -120, duration: 1.4 });
      else el.scrollIntoView({ behavior: "smooth" });
    }, 450);
    return () => clearTimeout(t);
  }, [ready, account, lenis]);

  // Mark the side-nav item for the section in view.
  useEffect(() => {
    if (!account) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-35% 0px -55% 0px" },
    );
    SECTIONS.forEach((s) => { const el = document.getElementById(s.id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [account]);

  const go = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    history.replaceState(null, "", `#${id}`);
    if (lenis) lenis.scrollTo(el, { offset: -120, duration: 1.3 });
    else el.scrollIntoView({ behavior: "smooth" });
  };

  if (!ready || !account || !orders) {
    return (
      <div className="container-lux grid min-h-[60vh] place-items-center" role="status" aria-label="Loading">
        <span className="relative block h-px w-28 overflow-hidden bg-line">
          <span className="absolute inset-y-0 left-0 w-1/2 animate-[shimmer_1.5s_var(--ease-soft)_infinite] bg-gold" />
        </span>
      </div>
    );
  }

  const name = account.profile.full_name || account.email;
  const counts: Record<string, number | undefined> = { "account-orders": orders.length, "account-wishlist": wishlist.length };

  return (
    <div className="relative">
      {/* ---------- masthead ---------- */}
      <section className="container-lux pt-8 md:pt-14">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <Reveal><Eyebrow>Meraki Blends</Eyebrow></Reveal>
            <SplitText as="h1" immediate delay={0.1} text="My *Account*" className="display t-1 mt-7" />
          </div>
          <Reveal delay={0.25} className="lg:col-span-5 lg:pb-3">
            <p className="lead max-w-md">Manage your Meraki Blends profile, wishlist, and orders.</p>
          </Reveal>
        </div>

        {/* the member's card: a strip of the label's stripes, the portrait, the name */}
        <Reveal delay={0.35}>
          <div className="mt-12 grid border border-line bg-paper sm:grid-cols-[auto_minmax(0,1fr)_auto]">
            <span aria-hidden className="stripes hidden w-[72px] sm:block" />
            <div className="flex min-w-0 items-center gap-5 p-5 sm:gap-6 sm:px-8 sm:py-7">
              <Avatar src={account.profile.avatar_url} name={name} size={64} framed />
              <div className="min-w-0">
                <p className="truncate font-display text-[1.65rem] leading-tight text-ink sm:text-[2rem]">{name}</p>
                <p className="mt-1 truncate text-[0.82rem] text-muted">{account.email}</p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-8 border-t border-line bg-porcelain px-5 py-4 sm:justify-end sm:border-l sm:border-t-0 sm:px-8">
              <dl className="flex gap-8">
                <Stat k="Orders" v={orders.length} />
                <Stat k="Wishlist" v={wishlist.length} />
              </dl>
              <button onClick={() => { signOut(); router.push("/"); }} className="btn btn-outline btn-sm">Sign out</button>
            </div>
          </div>
        </Reveal>
      </section>

      <div className="container-lux grid gap-12 pb-16 pt-14 lg:grid-cols-12 lg:gap-10 lg:pt-20">
        {/* ---------- contents ---------- */}
        <aside className="lg:col-span-3">
          <nav aria-label="Account" className="lg:sticky lg:top-32">
            {/* phones and tablets: a row of square chips */}
            <div className="no-scrollbar -mx-[var(--gutter)] flex gap-2 overflow-x-auto px-[var(--gutter)] lg:hidden">
              {SECTIONS.map((s) => (
                <button key={s.id} onClick={() => go(s.id)} aria-current={active === s.id ? "true" : undefined} className={clsx("chip shrink-0", active === s.id && "chip-on")}>
                  <s.icon size={15} />
                  {s.label}
                </button>
              ))}
            </div>
            {/* desktop: a numbered index with an ink marker beside the section in view */}
            <ol className="hidden border-t border-line lg:block">
              {SECTIONS.map((s, i) => (
                <li key={s.id} className="border-b border-line">
                  <button onClick={() => go(s.id)} aria-current={active === s.id ? "true" : undefined} className="group relative flex w-full items-center gap-4 py-4 pl-5 pr-2 text-left">
                    {active === s.id && <motion.span layoutId="account-nav" className="absolute inset-y-0 left-0 w-[2px] bg-ink" transition={{ duration: 0.6, ease: curtain }} />}
                    <span className="numeral w-6 text-[1rem] leading-none">{`0${i + 1}`}</span>
                    <span className={clsx("flex-1 text-[0.66rem] font-semibold uppercase tracking-[0.26em] transition-colors duration-500", active === s.id ? "text-ink" : "text-muted group-hover:text-ink")}>{s.label}</span>
                    {counts[s.id] ? <span className="text-[0.72rem] tabular-nums text-muted">{counts[s.id]}</span> : null}
                    <ArrowRight size={14} className={clsx("transition-all duration-500", active === s.id ? "translate-x-0 text-ink opacity-100" : "-translate-x-2 opacity-0")} />
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <div className="min-w-0 space-y-28 lg:col-span-9 lg:space-y-32">
          <OrdersSection orders={orders} />
          <WishlistSection />
          <ProfileSection />
        </div>
      </div>
    </div>
  );
}

function Stat({ k, v }: { k: string; v: number }) {
  return (
    <div>
      <dt className="text-[0.58rem] font-semibold uppercase tracking-[0.26em] text-muted">{k}</dt>
      <dd className="font-display text-[1.6rem] leading-none tabular-nums text-ink">{v}</dd>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Orders                                                           */
/* ---------------------------------------------------------------- */

const STATUS: Record<OrderStatus, { label: string; dot: string }> = {
  paid: { label: "Paid", dot: "#a6803f" },
  confirming: { label: "Paid", dot: "#a6803f" },
  cod_pending: { label: "Cash on delivery", dot: "#a6803f" },
  processing: { label: "Being prepared", dot: "#a6803f" },
  packed: { label: "Packed", dot: "#6a5591" },
  shipped: { label: "Shipped", dot: "#2f5f86" },
  out_for_delivery: { label: "Out for delivery", dot: "#2f5f86" },
  delivered: { label: "Delivered", dot: "#496348" },
  cancelled: { label: "Cancelled", dot: "#9b3b2e" },
  returned: { label: "Returned", dot: "#9b3b2e" },
};

const STAGES = ["Ordered", "Packed", "Shipped", "Out for delivery", "Delivered"];
const stageIndex = (s: OrderStatus) =>
  ({ paid: 0, confirming: 0, cod_pending: 0, processing: 0, packed: 1, shipped: 2, out_for_delivery: 3, delivered: 4, cancelled: 0, returned: 0 })[s] ?? 0;

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

function OrdersSection({ orders }: { orders: Order[] }) {
  const [showOlder, setShowOlder] = useState(false);
  const recent = orders.slice(0, 3);
  const older = orders.slice(3);

  return (
    <section id="account-orders" className="scroll-mt-32">
      <SectionTitle index="01" title="Orders" intro="Follow each order from payment to your doorstep. Courier updates appear here automatically — no need to refresh." />
      {orders.length === 0 ? (
        <Reveal>
          <div className="grid overflow-hidden border border-line bg-paper sm:grid-cols-[minmax(0,15rem)_1fr]">
            {/* a wide OSM scene in the phone's 16:9 band, a square one in the tall side panel: the whole bottle shows in both */}
            <div className="relative aspect-[16/9] overflow-hidden bg-champagne sm:aspect-auto sm:h-full sm:min-h-[260px]">
              <ArtImage desktop="/images/campaign/osm-square.webp" mobile="/images/page-hero/osm-mid.webp" alt="" sizes="(max-width: 640px) 114vw, 300px" className="img-develop" />
            </div>
            <div className="flex flex-col items-start justify-center p-8 sm:p-12">
              <span className="grid h-12 w-12 place-items-center border border-gold-light text-gold-deep"><BagIcon size={20} /></span>
              <p className="display t-3 mt-6">No orders yet.</p>
              <Link href="/shop" className="btn btn-primary mt-8">Browse the shop <ArrowRight size={15} /></Link>
            </div>
          </div>
        </Reveal>
      ) : (
        <div className="space-y-5">
          {recent.map((o, i) => <OrderCard key={o.id} order={o} delay={i * 0.08} />)}
          {older.length > 0 && (
            <div className="pt-3">
              <button onClick={() => setShowOlder((v) => !v)} aria-expanded={showOlder} className="group flex w-full items-center justify-between border-y border-line py-5 text-left">
                <span className="text-[0.68rem] font-semibold uppercase tracking-[0.26em] text-ink">Earlier orders ({older.length})</span>
                <span className="grid h-9 w-9 place-items-center border border-line transition-colors duration-500 group-hover:border-ink">
                  <ChevronDown size={16} className={clsx("transition-transform duration-500", showOlder && "rotate-180")} />
                </span>
              </button>
              <AnimatePresence initial={false}>
                {showOlder && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.6, ease }} className="overflow-hidden">
                    <div className="space-y-5 pt-5">{older.map((o) => <OrderCard key={o.id} order={o} compact />)}</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function StatusTag({ status }: { status: OrderStatus }) {
  const st = STATUS[status] ?? STATUS.paid;
  return (
    <span className="inline-flex items-center gap-2 border border-line-strong px-2.5 py-1 text-[0.58rem] font-bold uppercase tracking-[0.22em] text-ink">
      <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: st.dot }} />
      {st.label}
    </span>
  );
}

function OrderCard({ order: o, delay = 0, compact }: { order: Order; delay?: number; compact?: boolean }) {
  const { products } = useStore();
  const [open, setOpen] = useState(!compact);
  const stage = stageIndex(o.status);
  const cancelled = o.status === "cancelled" || o.status === "returned";
  const slug = products.find((p) => p.id === o.product_id)?.slug;
  const tint = slug ? lookFor(slug).tint : undefined;

  return (
    <Reveal delay={delay} y={24}>
      <article className="border border-line bg-paper transition-colors duration-500 hover:border-line-strong">
        <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-4 p-4 text-left sm:gap-6 sm:p-5">
          <SmartImage src={o.product_image} alt={o.product_name} sizes="88px" tone={tint} className="aspect-[4/5] w-[68px] shrink-0 sm:w-[84px]" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="text-[0.6rem] font-semibold uppercase tracking-[0.24em] text-muted">Order {o.order_number}</p>
              <StatusTag status={o.status} />
            </div>
            <p className="name-caps mt-2.5 line-clamp-3 text-[1.05rem] leading-snug [overflow-wrap:anywhere] sm:text-[1.2rem]">{o.product_name}</p>
            <p className="mt-1 text-[0.82rem] text-muted">{[o.size_label, when(o.created_at)].filter(Boolean).join(" · ")}</p>
            {o.pack_scents?.length ? <p className="mt-1 text-[0.78rem] leading-snug text-ink-soft">{packText(o.pack_scents)}</p> : null}
          </div>
          <div className="shrink-0 text-right">
            <p className="font-display text-[1.3rem] leading-none tabular-nums text-ink sm:text-[1.55rem]">{formatAmount(o.total)}</p>
            <p className="mt-1.5 text-[0.72rem] text-muted">{o.payment_method === "cod" ? "Cash on delivery" : "Paid online"}</p>
          </div>
          <span className="hidden h-10 w-10 shrink-0 place-items-center border border-line text-ink sm:grid">
            <ChevronDown size={16} className={clsx("transition-transform duration-500", open && "rotate-180")} />
          </span>
        </button>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.6, ease }} className="overflow-hidden">
              <div className="border-t border-line px-4 pb-7 pt-8 sm:px-7">
                {!cancelled && <Stages stage={stage} />}

                <div className={clsx("grid gap-8 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]", !cancelled && "mt-10")}>
                  {/* Tracking events, newest first */}
                  <div>
                    <p className="eyebrow mb-5">Tracking updates</p>
                    <ul className="relative space-y-5 border-l border-line pl-6">
                      {[...o.tracking].reverse().map((t, i) => (
                        <li key={i} className="relative">
                          <span aria-hidden className={clsx("absolute -left-[28px] top-[0.55rem] h-[7px] w-[7px] rotate-45", i === 0 ? "bg-gold" : "bg-sand")} />
                          <p className={clsx("text-[0.93rem] leading-snug", i === 0 ? "text-ink" : "text-ink-soft")}>{t.label}{t.location ? ` · ${t.location}` : ""}</p>
                          <p className="mt-1 text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-muted">{when(t.at)}</p>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Totals */}
                  <dl className="self-start bg-porcelain p-5 text-[0.88rem] sm:p-6">
                    <Row k="Product price" v={formatAmount(o.price)} />
                    {o.discount > 0 && <Row k="Discount" v={`− ${formatAmount(o.discount)}`} />}
                    <Row k="Shipping" v={o.shipping ? formatAmount(o.shipping) : "Free"} />
                    <div className="mt-3 flex items-baseline justify-between border-t border-line pt-4">
                      <dt className="text-[0.62rem] font-semibold uppercase tracking-[0.26em] text-ink">Total</dt>
                      <dd className="font-display text-[1.6rem] leading-none tabular-nums text-ink">{formatAmount(o.total)}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </article>
    </Reveal>
  );
}

/** The five stages across the card: lozenges on a hairline, gilded up to where the parcel is. */
function Stages({ stage }: { stage: number }) {
  const last = STAGES.length - 1;
  return (
    <ol className="relative grid grid-cols-5" aria-label="Order progress">
      <span aria-hidden className="absolute left-[10%] right-[10%] top-[7px] h-px bg-line" />
      <motion.span
        aria-hidden
        className="absolute left-[10%] top-[7px] h-px origin-left bg-gold"
        style={{ width: `${(stage / last) * 80}%` }}
        initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1.4, ease: curtain }}
      />
      {STAGES.map((s, i) => (
        <motion.li
          key={s}
          initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.1 + i * 0.1, duration: 0.7, ease }}
          className="relative flex flex-col items-center text-center"
          aria-current={i === stage ? "step" : undefined}
        >
          <span
            className={clsx(
              "relative z-10 block h-[15px] w-[15px] rotate-45 border transition-colors",
              i < stage ? "border-gold bg-gold" : i === stage ? "border-ink bg-ink" : "border-line-strong bg-paper",
            )}
          >
            {i === stage && <span aria-hidden className="absolute -inset-[5px] animate-ping border border-gold/60 [animation-duration:2.6s]" />}
          </span>
          <span className={clsx("mt-4 px-1 text-[0.54rem] font-semibold uppercase leading-snug tracking-[0.12em] sm:text-[0.6rem] sm:tracking-[0.2em]", i <= stage ? "text-ink" : "text-faint")}>{s}</span>
        </motion.li>
      ))}
    </ol>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between py-1 text-ink-soft"><dt>{k}</dt><dd className="tabular-nums text-ink">{v}</dd></div>;
}

/* ---------------------------------------------------------------- */
/* Wishlist                                                         */
/* ---------------------------------------------------------------- */

function WishlistSection() {
  const { wishlist, products } = useStore();
  const saved = useMemo(() => wishlist.map((id) => products.find((p) => p.id === id)).filter(Boolean) as typeof products, [wishlist, products]);

  const suggestions = useMemo(() => {
    if (!saved.length) return signaturePicks(products, 4);
    const seen = new Set(saved.map((p) => p.id));
    const out: typeof products = [];
    for (const p of saved) {
      for (const r of relatedProducts(products, p, 6)) {
        if (!seen.has(r.id)) { seen.add(r.id); out.push(r); }
      }
    }
    return (out.length ? out : signaturePicks(products, 8).filter((p) => !saved.includes(p))).slice(0, 4);
  }, [saved, products]);

  return (
    <section id="account-wishlist" className="scroll-mt-32">
      <SectionTitle index="02" title="Wishlist" intro="Items you save while browsing (heart on the product page)." count={saved.length || undefined} />
      {saved.length === 0 ? (
        <Reveal>
          <div className="flex flex-col items-start gap-6 border border-dashed border-line-strong bg-porcelain p-8 sm:flex-row sm:items-center sm:p-10">
            <span className="grid h-12 w-12 shrink-0 place-items-center border border-gold-light bg-paper text-gold-deep"><HeartIcon size={20} /></span>
            <p className="font-display text-[1.45rem] leading-snug text-ink sm:text-[1.7rem]">Nothing saved yet. Open a product and tap the heart.</p>
          </div>
        </Reveal>
      ) : (
        <motion.div layout className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6">
          <AnimatePresence>
            {saved.map((p) => (
              <motion.div key={p.id} layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.6, ease }}>
                <ProductCard product={p} sizes="(max-width: 768px) 50vw, 25vw" />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* You might also like */}
      <div className="mt-24">
        <div className="mb-10 flex flex-col gap-5 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <SplitText as="h3" text="You might also *like*" className="display t-3" />
            <p className="mt-3 max-w-xl text-ink-soft">
              {saved.length ? "Inspired by your wishlist — similar collections, categories, and fragrance families." : "Discover more from the shop while you build your wishlist."}
            </p>
          </div>
          <Link href="/shop" className="link-lux shrink-0 self-start md:self-end">Browse the full shop <ArrowRight size={14} /></Link>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-4 md:gap-x-6">
          {suggestions.map((p, i) => (
            <Reveal key={p.id} delay={i * 0.07} y={28}>
              <ProductCard product={p} sizes="(max-width: 768px) 50vw, 20vw" />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- */
/* Profile                                                          */
/* ---------------------------------------------------------------- */

function ProfileSection() {
  const { account, updateProfile } = useStore();
  const [p, setP] = useState<Profile>(account!.profile);
  const [errors, setErrors] = useState<Partial<Record<keyof Profile, string>>>({});
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => setP(account!.profile), [account]);

  const set = (k: keyof Profile) => (e: React.ChangeEvent<HTMLInputElement>) => { setSaved(false); setP({ ...p, [k]: e.target.value }); };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateProfile(p);
    setErrors(err);
    if (Object.keys(err).length || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      await updateProfile(p); // a new or removed photo is uploaded or removed here too
      setSaved(true);
      setTimeout(() => setSaved(false), 6000);
    } catch (x) {
      setSaveError((x as Error).message);
    }
    setSaving(false);
  };

  return (
    <section id="account-profile" className="scroll-mt-32">
      <SectionTitle index="03" title="Profile & default address" />
      <Reveal>
        <form onSubmit={save} noValidate className="grid border border-line bg-paper lg:grid-cols-[17rem_minmax(0,1fr)]">
          {/* portrait */}
          <div className="border-b border-line bg-porcelain p-6 sm:p-8 lg:border-b-0 lg:border-r">
            <AvatarPicker
              layout="stack"
              size={112}
              value={p.avatar_url}
              name={p.full_name}
              onChange={(v) => { setSaved(false); setP({ ...p, avatar_url: v }); }}
            />
          </div>

          {/* details */}
          <div className="p-6 sm:p-10">
            <div className="grid gap-8 sm:grid-cols-2">
              <Field label="Full name" name="p-full_name" autoComplete="name" value={p.full_name} onChange={set("full_name")} error={errors.full_name} />
              <Field label="Mobile" name="p-mobile" type="tel" inputMode="tel" autoComplete="tel" value={p.mobile} onChange={set("mobile")} error={errors.mobile} />
              <Field className="sm:col-span-2" label="Address line 1" name="p-address_line1" autoComplete="address-line1" value={p.address_line1} onChange={set("address_line1")} error={errors.address_line1} />
              <Field className="sm:col-span-2" label="Address line 2 (optional)" name="p-address_line2" autoComplete="address-line2" value={p.address_line2} onChange={set("address_line2")} />
              <Field label="City" name="p-city" autoComplete="address-level2" value={p.city} onChange={set("city")} error={errors.city} />
              <Field label="State" name="p-state" autoComplete="address-level1" value={p.state} onChange={set("state")} error={errors.state} />
              <Field label="PIN code" name="p-pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} value={p.pincode} onChange={set("pincode")} error={errors.pincode} />
              <Field label="Country" name="p-country" autoComplete="country-name" value={p.country} onChange={set("country")} />
            </div>
            <div className="mt-10 flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center">
              <button type="submit" className="btn btn-primary shrink-0">Save profile</button>
              <AnimatePresence>{saved && <Notice tone="success"><strong className="font-semibold">Saved.</strong> Your profile and default address are updated.</Notice>}</AnimatePresence>
              <AnimatePresence>{saveError && <Notice tone="error">{saveError}</Notice>}</AnimatePresence>
            </div>
          </div>
        </form>
      </Reveal>
    </section>
  );
}

function SectionTitle({ index, title, intro, count }: { index: string; title: string; intro?: ReactNode; count?: number }) {
  return (
    <header className="mb-10">
      <div className="flex items-end gap-5 border-b border-line pb-6">
        <span className="numeral pb-[0.35em] text-[1.25rem] leading-none">{index}</span>
        <div className="flex min-w-0 items-baseline gap-3">
          <SplitText as="h2" text={title} className="display t-2" />
          {count != null && <span className="font-display text-[1.6rem] italic leading-none text-gold">({count})</span>}
        </div>
      </div>
      {intro && <Reveal delay={0.1}><p className="mt-5 max-w-2xl text-ink-soft">{intro}</p></Reveal>}
    </header>
  );
}
