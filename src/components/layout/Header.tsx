"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { useStore } from "@/lib/store";
import { linksToLiveType } from "@/lib/catalog";
import { Logo } from "../ui/Logo";
import { BagIcon, ChevronDown, HeartIcon, MenuIcon, SearchIcon, UserIcon, ArrowRight } from "../ui/Icons";
import { SmartImage } from "../ui/SmartImage";
import { Avatar } from "../account/AvatarPicker";

export const shopLinks = [
  { label: "For him", href: "/shop?collection=men" },
  { label: "For her", href: "/shop?collection=women" },
  { label: "Minis", href: "/shop?type=minis" },
  { label: "Soaps", href: "/shop?type=soaps" },
  { label: "Candles", href: "/shop?type=candles" },
].filter((l) => linksToLiveType(l.href)); // soaps and candles are off the website for now

export const mainNav = [
  { label: "Home", href: "/" },
  { label: "Shop all", href: "/shop", children: shopLinks },
  // the Perfume page (/perfume) is hidden from here for now; its line-up is in Shop all
  { label: "Why Meraki", href: "/why-miraki" },
  { label: "Bulk orders", href: "/bulk-orders" },
  { label: "Our story", href: "/story" },
  { label: "Visit us", href: "/locations" },
];

/** The six links either side of the mark: three on the left, three on the right before the icons. */
const navLeft = mainNav.slice(0, 3);
const navRight = mainNav.slice(3);

const megaCards = [
  { label: "Perfume for him", href: "/shop?collection=men", img: "/images/editorial/midnight-saffron-far.webp" },
  { label: "Perfume for her", href: "/shop?collection=women", img: "/images/editorial/scarlet.webp" },
  { label: "Perfume minis", href: "/shop?type=minis", img: "/images/products/meraki-perfume-minis-pack-of-12-0.webp" },
];

/**
 * A masthead: the gold mark centred between two rows of small-caps links, in the manner of a
 * fashion house. It condenses as the page scrolls (the mark eases smaller; the bar's height never
 * changes), steps aside while reading downward, and returns on the way back up.
 *
 * Its own touches: the logo's foil shine, a soft gold light that follows the pointer across the bar,
 * a small gold spark over the link under the pointer and the current page's, and a gold trail along
 * the foot of the bar that fills as the page is read.
 *
 * The shop menu opens on hover, or from the small arrow button beside "Shop all" (keyboard:
 * Enter or Space opens it and moves into it; Escape closes it and returns to the button; leaving
 * the header closes it).
 */
export function Header() {
  const { wishlist, cartCount, setCartOpen, setSearchOpen, setMenuOpen, account } = useStore();
  const pathname = usePathname();
  const { scrollY, scrollYProgress } = useScroll();
  const reduce = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [mega, setMega] = useState(false);
  const [viaKeys, setViaKeys] = useState(false);
  const last = useRef(0);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const panelRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useMotionValueEvent(scrollY, "change", (y) => {
    setScrolled(y > 40);
    const down = y > last.current;
    if (Math.abs(y - last.current) > 4) setHidden(down && y > 520 && !mega);
    last.current = y;
  });

  useEffect(() => setMega(false), [pathname]);

  // opened from the keyboard: step into the panel once it is there
  useEffect(() => {
    if (!mega || !viaKeys) return;
    const t = setTimeout(() => panelRef.current?.querySelector<HTMLAnchorElement>("a")?.focus(), 40);
    return () => clearTimeout(t);
  }, [mega, viaKeys]);

  // Escape closes the panel and hands focus back to its button
  useEffect(() => {
    if (!mega) { setViaKeys(false); return; }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMega(false);
      toggleRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mega]);

  const openMega = () => { clearTimeout(closeTimer.current); setMega(true); };
  const closeMega = () => { closeTimer.current = setTimeout(() => setMega(false), 160); };
  const toggleMega = (e: React.MouseEvent) => {
    clearTimeout(closeTimer.current);
    setViaKeys(e.detail === 0); // a click made with Enter or Space carries no pointer detail
    setMega((m) => !m);
  };
  // the gold light: its position is written straight onto the bar, so moving the pointer re-renders nothing
  const moveLight = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--gx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--gy", `${e.clientY - r.top}px`);
    e.currentTarget.dataset.lit = "1";
  };
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href.split(/[?#]/)[0]));

  return (
    <motion.header
      className="sticky top-0 z-40"
      animate={{ y: hidden ? "-100%" : "0%" }}
      transition={{ duration: reduce ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
      onBlur={(e) => {
        if (mega && !e.currentTarget.contains(e.relatedTarget as Node | null)) setMega(false);
      }}
    >
      <div
        onPointerMove={moveLight}
        onPointerLeave={(e) => { delete e.currentTarget.dataset.lit; }}
        className={clsx(
          "header-bar relative border-b transition-[background-color,border-color,box-shadow] duration-500",
          scrolled || mega ? "border-line bg-paper/[0.98]" : "border-transparent bg-paper",
          // the soft shadow only while the bar is on screen, so none shows above the page when it steps aside
          (scrolled || mega) && !hidden && "shadow-[0_12px_32px_-24px_rgb(42_27_20/0.45)]",
        )}
      >
        {/* one row: four links · the mark · two links and the icons (search beside the wishlist).
            The row keeps its height when the page scrolls (only the mark eases smaller),
            so nothing below it ever jumps. */}
        <span aria-hidden className="header-glow" />
        <div className="relative mx-auto grid h-[76px] w-full max-w-[2400px] grid-cols-[1fr_auto_1fr] items-center px-4 lg:px-[calc(var(--gutter)*0.4+0.5rem)] xl:h-[100px]">
          <div className="flex min-w-0 items-center justify-between gap-4">
            <div className="flex items-center">
              <button onClick={() => setMenuOpen(true)} className="-ml-2.5 grid h-11 w-11 place-items-center text-ink xl:hidden" aria-label="Open menu">
                <MenuIcon size={25} />
              </button>
            </div>
            <NavList items={navLeft} className="pr-[clamp(1.5rem,3vw,3.5rem)]" isActive={isActive} mega={mega} openMega={openMega} closeMega={closeMega} toggleMega={toggleMega} toggleRef={toggleRef} />
          </div>

          <Logo
            priority
            className={clsx(
              "h-[64px] origin-center transition-transform duration-700 ease-[var(--ease-lux)] xl:h-[92px]",
              scrolled ? "scale-[0.85]" : "scale-100",
            )}
          />

          <div className="flex min-w-0 items-center justify-between gap-4">
            <NavList items={navRight} className="pl-[clamp(1.5rem,3vw,3.5rem)]" isActive={isActive} mega={mega} openMega={openMega} closeMega={closeMega} toggleMega={toggleMega} toggleRef={toggleRef} />
            <div className="ml-auto flex items-center justify-end gap-0.5 sm:gap-1">
              <IconBtn label="Search" onClick={() => setSearchOpen(true)}><SearchIcon /></IconBtn>
              <IconBtn label={`Wishlist, ${wishlist.length} saved`} href="/account#account-wishlist" className="hidden sm:grid">
                <HeartIcon />
                <Count n={wishlist.length} />
              </IconBtn>
              <IconBtn label={`Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`} onClick={() => setCartOpen(true)}>
                <BagIcon />
                <Count n={cartCount} />
              </IconBtn>
              <IconBtn label={account ? "My account" : "Sign in"} href={account ? "/account" : "/account/login"} className="-mr-2.5 hidden md:grid">
                {/* signed in: the customer's photo, or their initials */}
                {account ? <Avatar src={account.profile.avatar_url || null} name={account.profile.full_name || account.email} size={30} className="xl:scale-110" /> : <UserIcon />}
              </IconBtn>
            </div>
          </div>
        </div>

        {/* the scent trail: fills as the page is read */}
        <motion.span
          aria-hidden
          style={{ scaleX: scrollYProgress }}
          className="pointer-events-none absolute inset-x-0 -bottom-px h-[2px] origin-left bg-[linear-gradient(90deg,var(--color-gold-light),var(--color-gold)_55%,var(--color-gold-deep))]"
        />

        {/* a light veil over the page while the shop panel is open; a click on it closes the panel */}
        <AnimatePresence>
          {mega && (
            <motion.div
              key="veil"
              aria-hidden
              onClick={() => setMega(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.45 }}
              className="absolute inset-x-0 top-full hidden h-[100svh] bg-ink/[0.10] xl:block"
            />
          )}
        </AnimatePresence>

        {/* the shop panel */}
        <AnimatePresence>
          {mega && (
            <motion.div
              ref={panelRef}
              id="shop-menu"
              role="region"
              aria-label="Shop all"
              onMouseEnter={openMega}
              onMouseLeave={closeMega}
              initial={{ clipPath: "inset(0 0 100% 0)" }}
              animate={{ clipPath: "inset(0 0 0% 0)" }}
              exit={{ clipPath: "inset(0 0 100% 0)" }}
              transition={{ duration: reduce ? 0 : 0.55, ease: [0.76, 0, 0.24, 1] }}
              className="absolute inset-x-0 top-full hidden border-b border-line bg-paper xl:block"
            >
              <div className="container-lux grid grid-cols-12 gap-10 py-12">
                <div className="col-span-4 border-r border-line pr-10">
                  <p className="eyebrow mb-7">Shop all</p>
                  <ul>
                    {shopLinks.map((l, i) => (
                      <motion.li key={l.href} initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.04, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
                        <Link href={l.href} className="group flex items-center justify-between border-b border-line/70 py-3">
                          <span className="font-display text-[1.75rem] leading-tight text-ink transition-[color,transform] duration-500 group-hover:translate-x-2 group-hover:text-burgundy group-focus-visible:translate-x-2 group-focus-visible:text-burgundy">{l.label}</span>
                          <ArrowRight size={16} className="-translate-x-3 text-gold opacity-0 transition-all duration-500 group-hover:translate-x-0 group-hover:opacity-100" />
                        </Link>
                      </motion.li>
                    ))}
                  </ul>
                  <Link href="/shop" className="link-lux mt-9">Shop everything <ArrowRight size={14} /></Link>
                </div>
                <div className="col-span-8 grid grid-cols-3 gap-6">
                  {megaCards.map((t, i) => (
                    <motion.div key={t.href} initial={reduce ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 + i * 0.06, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
                      <Link href={t.href} className="group block">
                        <SmartImage src={t.img} alt={t.label} sizes="300px" className="aspect-[4/5]" imgClassName="transition-transform duration-[1600ms] group-hover:scale-[1.06]" />
                        <p className="mt-4 flex items-center justify-between text-[0.66rem] font-semibold uppercase tracking-[0.24em] text-ink">
                          {t.label}
                          <ArrowRight size={14} className="text-gold transition-transform duration-500 group-hover:translate-x-1" />
                        </p>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <style>{`
        .nav-link{position:relative;display:inline-flex;white-space:nowrap;padding:.75rem 0;font-size:.74rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:var(--color-ink-soft);transition:color .5s var(--ease-lux)}
        @media (min-width:1536px){.nav-link{font-size:.8rem;letter-spacing:.22em}}
        @media (min-width:1800px){.nav-link{font-size:.86rem}}
        .nav-link:hover,.nav-link.is-active{color:var(--color-ink)}
        .nav-link::after{content:"";position:absolute;left:50%;right:50%;bottom:.4rem;height:1px;background:var(--color-gold);transition:left .6s var(--ease-lux),right .6s var(--ease-lux)}
        .nav-link:hover::after,.nav-link:focus-visible::after,.nav-link.is-active::after{left:0;right:0}
        .nav-link:focus-visible{outline:none;color:var(--color-ink)}
        .nav-link::before{content:"";position:absolute;left:50%;top:-.15rem;width:9px;height:9px;margin-left:-4.5px;background:var(--color-gold);clip-path:polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%);transform:scale(0) rotate(-90deg);transition:transform .6s var(--ease-lux)}
        .nav-link:hover::before,.nav-link:focus-visible::before,.nav-link.is-active::before{transform:scale(1) rotate(0)}
        .header-glow{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .7s var(--ease-lux);background:radial-gradient(240px circle at var(--gx,50%) var(--gy,50%),rgb(216 193 148/.3),rgb(216 193 148/.08) 45%,transparent 70%)}
        .header-bar[data-lit] > .header-glow{opacity:1}
      `}</style>
    </motion.header>
  );
}

function NavList({
  items, className, isActive, mega, openMega, closeMega, toggleMega, toggleRef,
}: {
  items: typeof mainNav; className?: string; isActive: (href: string) => boolean; mega: boolean; openMega: () => void; closeMega: () => void;
  toggleMega: (e: React.MouseEvent) => void; toggleRef: React.RefObject<HTMLButtonElement | null>;
}) {
  return (
    <nav aria-label={items[0]?.href === "/" ? "Main" : "More"} className={clsx("hidden xl:block", className)}>
      <ul className="flex items-center gap-6 2xl:gap-10 min-[1800px]:gap-12">
        {items.map((item) =>
          "children" in item && item.children ? (
            <li key={item.label} onMouseEnter={openMega} onMouseLeave={closeMega} className="relative flex items-center">
              <Link href={item.href} className={clsx("nav-link", isActive(item.href) && "is-active")}>{item.label}</Link>
              <button
                ref={toggleRef}
                type="button"
                onClick={toggleMega}
                aria-expanded={mega}
                aria-controls="shop-menu"
                aria-label={mega ? "Close the shop menu" : "Open the shop menu"}
                className="-mr-1.5 ml-0.5 grid h-9 w-7 place-items-center text-ink-soft transition-colors duration-500 hover:text-ink"
              >
                <ChevronDown size={14} className={clsx("transition-transform duration-500", mega && "rotate-180")} />
              </button>
            </li>
          ) : (
            <li key={item.label}>
              <Link href={item.href} className={clsx("nav-link", isActive(item.href) && "is-active")}>{item.label}</Link>
            </li>
          ),
        )}
      </ul>
    </nav>
  );
}

/** The small round count on the wishlist and cart icons; it pops when the number changes. */
function Count({ n }: { n: number }) {
  return (
    <AnimatePresence>
      {n > 0 && (
        <motion.span
          key={n}
          initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
          className="absolute right-0.5 top-1 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-burgundy px-1 text-[0.58rem] font-bold leading-none text-paper xl:right-1 xl:top-1.5"
        >
          {n}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

function IconBtn({ children, label, href, onClick, className }: { children: React.ReactNode; label: string; href?: string; onClick?: () => void; className?: string }) {
  const cls = clsx(
    "relative grid h-11 w-11 place-items-center text-ink transition-colors duration-500 hover:text-gold-deep xl:h-12 xl:w-12",
    "[&>svg]:h-[22px] [&>svg]:w-[22px] xl:[&>svg]:h-[25px] xl:[&>svg]:w-[25px]",
    className,
  );
  return href ? (
    <Link href={href} aria-label={label} className={cls}>{children}</Link>
  ) : (
    <button onClick={onClick} aria-label={label} className={cls}>{children}</button>
  );
}
