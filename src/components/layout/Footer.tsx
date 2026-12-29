import Link from "next/link";
import Image from "next/image";
import { getShippingSettings } from "@/lib/api";
import { business, waLink } from "@/lib/data/site";
import { linksToLiveType } from "@/lib/catalog";
import { InstagramIcon, LinkedInIcon, WhatsAppIcon, ArrowUpRight } from "../ui/Icons";
import { Reveal } from "../motion/Reveal";

const cols = [
  {
    title: "Shop",
    links: [
      { label: "All perfumes", href: "/perfume" },
      { label: "Perfume for him", href: "/shop?collection=men" },
      { label: "Perfume for her", href: "/shop?collection=women" },
      { label: "Minis", href: "/shop?type=minis" },
      { label: "Soap", href: "/shop?type=soaps" },
      { label: "Candles", href: "/shop?type=candles" },
      { label: "Bulk orders", href: "/bulk-orders" },
    ].filter((l) => linksToLiveType(l.href)), // soaps and candles are off the website for now
  },
  {
    title: "Meraki",
    links: [
      { label: "Our story", href: "/story" },
      { label: "Why Meraki", href: "/why-miraki" },
      { label: "Collections", href: "/collections" },
      { label: "Visit the store", href: "/locations" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "My orders", href: "/account#account-orders" },
      { label: "My account", href: "/account" },
      { label: "Shipping and returns", href: "/refund-policy" },
      { label: "Privacy policy", href: "/privacy-policy" },
      { label: "Terms", href: "/terms" },
    ],
  },
];

/**
 * The footer is dressed as the bottle's label: a band of its black-and-white stripes with the
 * cream cartouche (scooped corners, a double gold rule) holding the mark. Under it, the house line,
 * the three indexes and the shop's contact details; at the foot, the ways to pay, which follow the
 * live cash-on-delivery setting.
 */
export function Footer() {
  const year = new Date().getFullYear();
  const shipping = getShippingSettings();
  const pay = ["UPI", "Cards", "Net banking", ...(shipping.cod_enabled ? ["Cash on delivery"] : [])];
  const socials = [
    { href: business.instagram, label: "Instagram", icon: <InstagramIcon size={17} /> },
    { href: business.linkedin, label: "LinkedIn", icon: <LinkedInIcon size={16} /> },
    { href: waLink(), label: "WhatsApp", icon: <WhatsAppIcon size={17} /> },
  ];

  return (
    <footer className="relative mt-24 bg-champagne md:mt-28">
      {/* the label */}
      <div className="relative">
        <div aria-hidden className="stripes h-[44px] [--stripe:8px] md:h-[56px] md:[--stripe:10px]" />
        <Link
          href="/"
          aria-label="Meraki Blends, home"
          className="absolute left-1/2 top-1/2 block aspect-[320/176] w-[232px] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_16px_26px_rgb(42_27_20/0.14)] md:w-[300px]"
        >
          <Cartouche />
          <Image src="/brand/logo.webp" alt="" width={781} height={527} sizes="200px" className="absolute left-1/2 top-1/2 h-[66%] w-auto -translate-x-1/2 -translate-y-1/2" />
        </Link>
      </div>

      <div className="container-lux pt-24 md:pt-28">
        <Reveal className="mx-auto max-w-md text-center">
          <p className="font-display text-[1.35rem] leading-snug text-ink md:text-[1.5rem]">
            Eau de parfum and minis from our store in Nagpur, delivered across India.
          </p>
          <div className="mt-7 flex justify-center gap-2">
            {socials.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener"
                aria-label={s.label}
                className="grid h-10 w-10 place-items-center border border-line-strong text-ink transition-colors duration-500 hover:border-ink hover:bg-ink hover:text-paper"
              >
                {s.icon}
              </a>
            ))}
          </div>
        </Reveal>

        {/* the indexes */}
        <div className="mt-16 grid grid-cols-2 gap-x-6 gap-y-12 border-t border-line pt-14 md:grid-cols-4 md:gap-x-0">
          {cols.map((c, i) => (
            <Reveal key={c.title} delay={0.05 * i} className="md:border-r md:border-line md:px-8 md:first:pl-0">
              <p className="eyebrow mb-6">{c.title}</p>
              <ul className="space-y-3">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="ulink text-[0.93rem] text-ink-soft transition-colors hover:text-ink">{l.label}</Link>
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
          <Reveal delay={0.15} className="col-span-2 md:col-span-1 md:pl-8">
            <p className="eyebrow mb-6">Contact</p>
            <ul className="space-y-4 text-[0.93rem] text-ink-soft">
              <li>
                <a href={business.mapUrl} target="_blank" rel="noopener" className="group inline-flex items-start gap-2 hover:text-ink">
                  <span>{business.addressLines.map((l) => <span key={l} className="block">{l}</span>)}</span>
                  <ArrowUpRight size={14} className="mt-1 shrink-0 text-gold transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              </li>
              <li className="text-[0.85rem] text-muted">{business.hours}</li>
              <li className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <a href={business.phoneHref} className="ulink hover:text-ink">{business.phone}</a>
                <a href={waLink()} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-gold-deep hover:text-ink">
                  <WhatsAppIcon size={13} /> WhatsApp
                </a>
              </li>
              <li><a href={`mailto:${business.email}`} className="ulink hover:text-ink">{business.email}</a></li>
            </ul>
          </Reveal>
        </div>

        {/* kept clear of the floating WhatsApp and chat buttons on the right */}
        <div className="mt-14 flex flex-col gap-3 border-t border-line py-8 pr-[4.5rem] text-[0.75rem] text-muted md:pr-[5.75rem] lg:flex-row lg:items-center lg:justify-between">
          <p>© {year} Meraki Blends. Payments are processed by Razorpay.</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-ink-soft">
            <span className="sr-only">Ways to pay: </span>
            {pay.map((m, i) => (
              <span key={m} className="flex items-center gap-3">
                {i > 0 && <span aria-hidden className="h-1 w-1 rotate-45 bg-gold" />}
                {m}
              </span>
            ))}
          </p>
          <p>
            {business.credit.text}{" "}
            <a href={business.credit.href} target="_blank" rel="noopener" className="ulink font-semibold text-ink-soft hover:text-ink">
              {business.credit.name}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}

/**
 * The label's cartouche: cream, with scooped corners and a double gold rule. Drawn at one fixed
 * shape (320 × 176) and scaled whole, so the corners never distort.
 */
function Cartouche() {
  const W = 320, H = 176;
  const shape = (x: number, y: number, w: number, h: number, r: number) =>
    `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 0 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 0 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 0 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 0 ${x + r} ${y}Z`;
  return (
    <svg aria-hidden viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full">
      <path d={shape(0.75, 0.75, W - 1.5, H - 1.5, 22)} fill="var(--color-paper)" stroke="var(--color-gold)" strokeWidth="1.5" />
      <path d={shape(9, 9, W - 18, H - 18, 15)} fill="none" stroke="var(--color-gold)" strokeWidth="0.75" opacity="0.8" />
    </svg>
  );
}
