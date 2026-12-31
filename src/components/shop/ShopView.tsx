"use client";

import { useSearchParams } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { useStore } from "@/lib/store";
import {
  FAMILY_OPTIONS, FOR_OPTIONS, PRICE_OPTIONS, SKIN_OPTIONS, SORT_OPTIONS, STYLE_OPTIONS, TYPE_OPTIONS,
  byType, facetCount, filterProducts, isLiveType, parseShopQuery, queryToString, shopHeading, sortProducts,
  type FilterKey, type ProductType, type ShopQuery,
} from "@/lib/catalog";
import { bottleCutout, lineUp } from "@/lib/data/scents";
import { ShopLine } from "../perfume/ShopLine";
import { openingSize } from "../perfume/parts";
import { ProductCard, ProductCardSkeleton } from "./ProductCard";
import { ProductDetail } from "./ProductDetail";
import { ProductMore } from "./ProductMore";
import { useLineAbove } from "./useLineAbove";
import { useOpenScent } from "./useOpenScent";
import { Breadcrumb } from "../ui/Breadcrumb";
import { SplitText } from "../motion/SplitText";
import { Reveal } from "../motion/Reveal";
import { useLenis } from "../motion/SmoothScroll";
import { useShow } from "../motion/useShow";
import { ChevronDown, CloseIcon, FilterIcon } from "../ui/Icons";

const ease = [0.22, 1, 0.36, 1] as const;
const curtain = [0.76, 0, 0.24, 1] as const;
const pad = (n: number) => String(n).padStart(2, "0");

const GROUPS: { key: FilterKey; title: string; options: readonly { value: string; label: string }[] }[] = [
  { key: "type", title: "Category", options: TYPE_OPTIONS },
  { key: "collection", title: "For", options: FOR_OPTIONS },
  { key: "price", title: "Price", options: PRICE_OPTIONS },
  { key: "family", title: "Fragrance family", options: FAMILY_OPTIONS },
  // soap and candle filters only while those lines are on the website (LIVE_TYPES in catalog.ts)
  ...(isLiveType("soaps") ? [{ key: "skin" as const, title: "Skin type", options: SKIN_OPTIONS }] : []),
  ...(isLiveType("candles") ? [{ key: "style" as const, title: "Candle style", options: STYLE_OPTIONS }] : []),
];

function labelFor(key: FilterKey, value: string) {
  return GROUPS.find((g) => g.key === key)?.options.find((o) => o.value === value)?.label ?? value;
}

export function ShopView() {
  const { products, ready, setViewing } = useStore();
  const params = useSearchParams();
  const lenis = useLenis();
  const urlQuery = useMemo(() => parseShopQuery(new URLSearchParams(params.toString())), [params]);
  const [q, setQ] = useState<ShopQuery>(urlQuery);
  const [drawer, setDrawer] = useState(false);
  const { line, ticking } = useLineAbove(urlQuery);

  // the line-up above the shop: a bottle opened there has its details in place of the shop, until it is closed
  const bottles = useMemo(() => lineUp(products).filter((p) => bottleCutout(p)), [products]);
  const scent = useOpenScent(bottles);
  const opened = bottles[scent.at] ?? null;
  const [size, setSize] = useState<{ slug: string; sel: number } | null>(null);
  const sel = !opened ? 0 : size?.slug === opened.slug ? size.sel : openingSize(opened);
  const onSel = (i: number) => opened && setSize({ slug: opened.slug, sel: i });
  useEffect(() => {
    setViewing(opened);
    return () => setViewing(null);
  }, [opened, setViewing]);

  // URL is the source of truth; follow it on back/forward and on links into the shop.
  useEffect(() => setQ(urlQuery), [urlQuery]);

  useEffect(() => {
    if (drawer) lenis?.stop(); else lenis?.start();
    if (!drawer) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [drawer, lenis]);

  const commit = (next: ShopQuery) => {
    setQ(next);
    ticking(next);
    chose.current = true;
    // Only the address changes: every product is here already. (router.replace would ask the server again, and Next.js 15
    // then shows the loading outline and jumps to the top of the page, whatever `scroll` says.)
    window.history.replaceState(null, "", `/shop${queryToString(next)}`);
  };

  const toggle = (key: FilterKey, value: string) => {
    const cur = q[key] as string[];
    commit({ ...q, [key]: cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value] });
  };
  const clearAll = () => commit({ ...q, type: [], collection: [], family: [], skin: [], style: [], price: [], q: "" });
  const showType = (t: ProductType | null) =>
    commit({ ...q, type: t ? [t] : [], collection: [], family: [], skin: [], style: [], price: [], q: "" });

  const list = useMemo(() => sortProducts(filterProducts(products, q), q.sort), [products, q]);

  // a filter or sort chosen from far down the list: glide up to where the results start; on a phone, also down to their first row
  const results = useRef<HTMLDivElement>(null);
  const chose = useRef(false);
  const show = useShow();
  useEffect(() => {
    if (!chose.current) return;
    chose.current = false;
    const el = results.current;
    if (!el) return;
    if (el.getBoundingClientRect().top >= 0) return show(() => el, { need: 340 });
    if (lenis) lenis.scrollTo(el, { duration: 0.9, force: true });
    else el.scrollIntoView();
  }, [list, lenis, show]);

  const heading = shopHeading(q);
  const active = GROUPS.flatMap((g) => (q[g.key] as string[]).map((v) => ({ key: g.key, value: v })));
  const status: "loading" | "error" | "ok" = !ready && products.length === 0 ? "loading" : products.length === 0 ? "error" : "ok";

  const crumbs = [{ label: "Home", href: "/" }, heading.crumb ? { label: "Shop", href: "/shop" } : { label: "Shop" }, ...(heading.crumb ? [{ label: heading.crumb }] : [])];

  const index = TYPE_OPTIONS.map((o) => ({ ...o, n: byType(products, o.value).length }));

  const filters = <FilterGroups q={q} onToggle={toggle} products={products} />;

  return (
    <>
      {(line || opened) && status === "ok" && (
        <ShopLine perfumes={bottles} open={scent.at} onOpen={scent.open} onClose={scent.close} sel={sel} onSel={onSel} />
      )}
      {opened ? (
        <div id="details" key={opened.slug}>
          <ProductDetail product={opened} size={{ sel, onSel }} heading="h2" />
          <ProductMore product={opened} all={products} />
        </div>
      ) : <>
      {/* Masthead: the title, its count, and the shop's four houses as an index */}
      <section className="relative">
        <div className="container-lux pt-8 md:pt-12">
          <Reveal><Breadcrumb items={crumbs} /></Reveal>

          <div className="mt-10 grid gap-6 md:mt-14 lg:grid-cols-12 lg:items-end lg:gap-16">
            <div className="lg:col-span-8">
              <div className="flex items-start gap-3 md:gap-5">
                <SplitText key={heading.title} as="h1" text={heading.title} immediate delay={0.1} className="display t-1 text-balance" />
                <AnimatePresence mode="popLayout" initial={false}>
                  {status === "ok" && (
                    <motion.span
                      key={list.length}
                      aria-hidden
                      initial={{ y: 14, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -14, opacity: 0 }}
                      transition={{ duration: 0.6, ease }}
                      className="numeral mt-[0.3em] shrink-0 text-[clamp(1.05rem,1.8vw,1.7rem)] leading-none tabular-nums"
                    >
                      {pad(list.length)}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </div>
            <div className="lg:col-span-4 lg:pb-3">
              {heading.intro && <Reveal key={heading.intro} delay={0.25}><p className="lead max-w-md">{heading.intro}</p></Reveal>}
            </div>
          </div>

          <Reveal delay={0.3} className="mt-10 md:mt-14">
            <nav aria-label="Shop by category" className="no-scrollbar -mx-[var(--gutter)] overflow-x-auto px-[var(--gutter)]">
              <ul className="flex min-w-max items-end gap-8 border-b border-line md:gap-12">
                <IndexItem label="All" n={products.length} active={q.type.length === 0} onClick={() => showType(null)} />
                {index.map((o) => (
                  <IndexItem key={o.value} label={o.label} n={o.n} active={q.type.length === 1 && q.type[0] === o.value} onClick={() => showType(o.value)} />
                ))}
              </ul>
            </nav>
          </Reveal>
        </div>
      </section>

      <div className="container-lux grid gap-10 pt-8 lg:grid-cols-[250px_1fr] lg:gap-14 lg:pt-10 xl:grid-cols-[272px_1fr] xl:gap-20">
        {/* Desktop filters */}
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="no-scrollbar sticky top-[calc(var(--header-h)+1.5rem)] max-h-[calc(100vh-var(--header-h)-3rem)] xl:top-[calc(var(--header-h)+3rem)] xl:max-h-[calc(100vh-var(--header-h)-4.5rem)] overflow-y-auto pb-10 pr-3" data-lenis-prevent>
            <div className="flex min-h-9 items-center justify-between border-b border-ink pb-3">
              <p className="eyebrow eyebrow-ink">Filters</p>
              <AnimatePresence>
                {active.length > 0 && (
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }}
                    onClick={clearAll}
                    className="ulink text-[0.6rem] font-semibold uppercase tracking-[0.24em] text-gold-deep transition-colors hover:text-ink"
                  >
                    Clear all
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
            {filters}
          </div>
        </aside>

        <div ref={results} className="min-w-0 scroll-mt-32">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
            <div className="flex items-center gap-4">
              <button type="button" onClick={() => setDrawer(true)} className="btn btn-outline btn-sm lg:hidden">
                <FilterIcon size={15} /> Filters{active.length ? ` (${active.length})` : ""}
              </button>
              <motion.p
                key={list.length}
                initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                className="text-[0.64rem] font-semibold uppercase tracking-[0.26em] text-muted"
                aria-live="polite"
              >
                {list.length} {list.length === 1 ? "product" : "products"}
              </motion.p>
            </div>
            <label className="relative flex items-center gap-3">
              <span className="hidden text-[0.6rem] font-semibold uppercase tracking-[0.26em] text-muted sm:inline">Sort</span>
              <select
                value={q.sort}
                onChange={(e) => commit({ ...q, sort: e.target.value })}
                className="appearance-none border border-line-strong bg-paper py-2.5 pl-4 pr-10 text-[0.84rem] text-ink transition-colors duration-300 hover:border-ink focus:border-ink focus:outline-none"
                aria-label="Sort products"
              >
                {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-3.5 text-ink" />
            </label>
          </div>

          {/* Active filters */}
          <AnimatePresence initial={false}>
            {(active.length > 0 || q.q) && (
              <motion.div
                initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.5, ease }}
                className="overflow-hidden"
              >
                <div className="flex flex-wrap items-center gap-2 pt-5">
                  <LayoutGroup>
                    {q.q && (
                      <motion.button layout type="button" key="q" onClick={() => commit({ ...q, q: "" })} className="chip">
                        “{q.q}” <CloseIcon size={12} />
                      </motion.button>
                    )}
                    {active.map((a) => (
                      <motion.button
                        layout
                        type="button"
                        key={a.key + a.value}
                        initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }}
                        onClick={() => toggle(a.key, a.value)}
                        className="chip"
                        aria-label={`Remove filter ${labelFor(a.key, a.value)}`}
                      >
                        {labelFor(a.key, a.value)} <CloseIcon size={12} />
                      </motion.button>
                    ))}
                    <motion.button
                      layout
                      type="button"
                      onClick={clearAll}
                      className="ulink ml-2 text-[0.6rem] font-semibold uppercase tracking-[0.24em] text-gold-deep transition-colors hover:text-ink"
                    >
                      Clear all
                    </motion.button>
                  </LayoutGroup>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Grid */}
          <div className="pt-10">
            {status === "loading" ? (
              <div>
                <p className="sr-only">Loading products…</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-14 sm:gap-x-6 lg:grid-cols-3 lg:gap-x-7">
                  {Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)}
                </div>
              </div>
            ) : status === "error" ? (
              <p className="mx-auto max-w-lg py-28 text-center font-display text-[1.6rem] leading-snug text-ink-soft">
                We could not load the products. Please refresh the page or try again in a few minutes.
              </p>
            ) : list.length === 0 ? (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }} className="py-24 text-center md:py-32">
                <span aria-hidden className="stripes mx-auto mb-10 block h-2.5 w-16 [--stripe:4px]" />
                <p className="mx-auto max-w-xl font-display text-[clamp(1.5rem,2.4vw,2.2rem)] leading-snug text-ink">
                  Nothing matches these filters. Remove a filter or two to see more.
                </p>
                <button type="button" onClick={clearAll} className="btn btn-primary mt-10">Clear all filters</button>
              </motion.div>
            ) : (
              <motion.ul layout className="relative grid grid-cols-2 gap-x-4 gap-y-14 sm:gap-x-6 lg:grid-cols-3 lg:gap-x-7 lg:gap-y-20">
                <AnimatePresence mode="popLayout" initial={false}>
                  {list.map((p, i) => (
                    <motion.li
                      key={p.id}
                      layout
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.8, ease, delay: Math.min(i, 8) * 0.04 }}
                    >
                      <ProductCard product={p} actions priority={!line && i < 3} sizes="(max-width: 1024px) 50vw, 28vw" />
                    </motion.li>
                  ))}
                </AnimatePresence>
              </motion.ul>
            )}
          </div>
        </div>
      </div>

      </>}

      {/* Phone filter panel: a full-height paper sheet */}
      <AnimatePresence>
        {drawer && (
          <motion.div className="fixed inset-0 z-[75] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}>
            <div className="absolute inset-0 bg-ink/30" onClick={() => setDrawer(false)} />
            <motion.div
              role="dialog" aria-modal aria-label="Filters"
              initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.75, ease: curtain }}
              className="absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col bg-paper"
            >
              <div aria-hidden className="stripes h-1.5 shrink-0 [--stripe:5px]" />
              <div className="flex items-start justify-between gap-4 border-b border-line px-6 pb-5 pt-6">
                <div>
                  <h2 className="display t-3">Filters</h2>
                  <p className="mt-2 max-w-xs text-[0.88rem] leading-relaxed text-muted">Narrow the products by category, price and more. The list updates as you tick.</p>
                </div>
                <button type="button" onClick={() => setDrawer(false)} className="grid h-11 w-11 shrink-0 place-items-center border border-line transition-colors duration-300 hover:border-ink" aria-label="Close filters">
                  <CloseIcon size={18} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-6" data-lenis-prevent>{filters}</div>
              <div className="flex gap-3 border-t border-line px-6 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
                <button type="button" onClick={clearAll} className="btn btn-outline flex-1 px-4">Clear all</button>
                <button type="button" onClick={() => setDrawer(false)} className="btn btn-primary flex-[1.4] px-4">Show {list.length} products</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/** One entry of the category index under the title: a Didone word with its count set as a gold superscript. */
function IndexItem({ label, n, active, onClick }: { label: string; n: number; active: boolean; onClick: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={clsx(
          "group relative flex items-start gap-1.5 pb-4 font-display text-[1.3rem] leading-none transition-colors duration-500 md:text-[1.55rem]",
          active ? "text-ink" : "text-faint hover:text-ink",
        )}
      >
        {label}
        <span className="numeral text-[0.72rem] leading-none tabular-nums">{n}</span>
        <span
          aria-hidden
          className={clsx(
            "absolute inset-x-0 -bottom-px h-px origin-left bg-ink transition-transform duration-700 ease-[var(--ease-curtain)]",
            active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
          )}
        />
      </button>
    </li>
  );
}

function FilterGroups({ q, onToggle, products }: { q: ShopQuery; onToggle: (k: FilterKey, v: string) => void; products: ReturnType<typeof useStore>["products"] }) {
  return (
    <div>
      {GROUPS.map((g) => (
        <FilterGroup
          key={g.key}
          title={g.title}
          selected={(q[g.key] as string[]).length}
          defaultOpen={g.key === "type" || g.key === "collection" || (q[g.key] as string[]).length > 0 || g.key === "price"}
          // Choosing a category opens the group that narrows it further.
          forceOpen={(g.key === "skin" && q.type.includes("soaps")) || (g.key === "style" && q.type.includes("candles")) || (g.key === "family" && q.type.includes("perfume"))}
        >
          <ul className="pb-5">
            {g.options.map((o) => {
              const checked = (q[g.key] as string[]).includes(o.value);
              const n = facetCount(products, q, g.key, o.value);
              return (
                <li key={o.value}>
                  <label
                    className={clsx(
                      "group flex cursor-pointer items-center gap-3.5 py-[0.42rem] text-[0.9rem] transition-colors duration-300",
                      n === 0 && !checked ? "text-faint" : "text-ink-soft hover:text-ink",
                    )}
                  >
                    <input type="checkbox" checked={checked} onChange={() => onToggle(g.key, o.value)} className="peer sr-only" />
                    <span
                      className={clsx(
                        "grid h-[15px] w-[15px] shrink-0 place-items-center border transition-colors duration-300 peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold",
                        checked ? "border-ink bg-ink" : "border-ink/30 bg-paper group-hover:border-ink",
                      )}
                    >
                      <motion.svg viewBox="0 0 12 12" width="9" height="9" initial={false} animate={{ opacity: checked ? 1 : 0 }}>
                        <motion.path
                          d="M2 6.5 5 9l5-6"
                          fill="none"
                          stroke="var(--color-paper)"
                          strokeWidth="1.7"
                          strokeLinecap="square"
                          initial={false}
                          animate={{ pathLength: checked ? 1 : 0 }}
                          transition={{ duration: 0.3 }}
                        />
                      </motion.svg>
                    </span>
                    <span className="flex-1">{o.label}</span>
                    <span className="text-[0.7rem] tabular-nums text-faint">{n}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </FilterGroup>
      ))}
    </div>
  );
}

function FilterGroup({
  title, children, defaultOpen, forceOpen, selected,
}: { title: string; children: React.ReactNode; defaultOpen?: boolean; forceOpen?: boolean; selected: number }) {
  const [open, setOpen] = useState(!!defaultOpen || !!forceOpen);
  useEffect(() => { if (forceOpen) setOpen(true); }, [forceOpen]);
  return (
    <div className="border-b border-line">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center justify-between gap-4 py-[1.1rem] text-left">
        <span className="flex items-baseline gap-2.5">
          <span className="text-[0.64rem] font-semibold uppercase tracking-[0.24em] text-ink">{title}</span>
          {selected > 0 && <span className="numeral text-[0.92rem] leading-none">{selected}</span>}
        </span>
        <span aria-hidden className="relative block h-2.5 w-2.5 shrink-0">
          <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-ink" />
          <span className={clsx("absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-ink transition-transform duration-500 ease-[var(--ease-lux)]", open && "scale-y-0")} />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.5, ease }}
            className="overflow-hidden"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
