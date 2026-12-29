import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { PageHero } from "@/components/ui/PageHero";
import { SmartImage } from "@/components/ui/SmartImage";
import { Eyebrow } from "@/components/ui/SectionHeading";
import { SplitText } from "@/components/motion/SplitText";
import { Reveal } from "@/components/motion/Reveal";
import { ImageReveal } from "@/components/motion/Parallax";
import { Magnetic } from "@/components/motion/Magnetic";
import { CountUp } from "@/components/brand/CountUp";
import { WordBand } from "@/components/brand/WordBand";
import { ArrowRight } from "@/components/ui/Icons";

export const metadata: Metadata = {
  title: { absolute: "Our Story — Ritika Agrawal & the Soul of Meraki Blends" },
  description:
    "Discover the story of Meraki Blends — founded by Ritika Agrawal, a women-driven luxury fragrance brand built on passion, creativity, and love. Perfumes crafted with soul.",
};

const figures = [
  { to: 15, suffix: "+", label: "Years in corporate leadership before Meraki." },
  { to: 100, suffix: "%", label: "Women-driven company." },
];

/** Each value as an illustration with a bottle of Scarlet (4:5 pictures, shown whole in a 4:5 frame). */
const values = [
  { title: "Passion", text: "Made with love.", image: "/images/values/passion-scarlet.webp", alt: "An illustration of a woman adding drops of oil to a bottle of Scarlet", href: "/product/seductive" },
  { title: "Creativity", text: "Artful blending.", image: "/images/values/creativity-scarlet.webp", alt: "An illustration of a woman smelling a scent strip beside a bottle of Scarlet on her books", href: "/product/seductive" },
  { title: "Authenticity", text: "True to you.", image: "/images/values/authenticity-scarlet.webp", alt: "An illustration of a woman unpacking a bottle of Scarlet from its gift box", href: "/product/seductive" },
];

export default function StoryPage() {
  return (
    <>
      <PageHero
        page="story"
        look="triptych"
        eyebrow="Our story"
        title="Born from *passion* and soul"
        intro="At Meraki Blends, fragrance is more than a product. It is an emotion, a memory and a reflection of who you are. Every blend is made to bring luxury, comfort and confidence into everyday life."
      />

      {/* 01 · The founder */}
      <section className="container-lux py-14 md:py-20">
        <div className="grid gap-16 lg:grid-cols-12 lg:gap-10">
          {/* the founder's photo, shown whole (3:4) and never taller than the screen under the header */}
          <div className="mx-auto w-full max-w-[max(18rem,calc((100svh-var(--header-h)-7rem)*0.75))] lg:sticky lg:top-28 lg:col-span-5 lg:mx-0 lg:self-start">
            <div className="frame-marks">
              <ImageReveal className="relative aspect-[3/4] w-full overflow-hidden">
                <SmartImage src="/images/story/founder.webp" alt="Ritika Agrawal, founder of Meraki Blends" sizes="(max-width: 1024px) 92vw, 40vw" quality={90} className="h-full w-full" />
              </ImageReveal>
            </div>
          </div>

          <div className="lg:col-span-6 lg:col-start-7 lg:pt-14">
            <Reveal className="mb-7"><Eyebrow index="01">The founder</Eyebrow></Reveal>
            <SplitText as="h2" text="Ritika *Agrawal*" className="display t-1" />

            <div className="mt-12 max-w-xl space-y-6 text-[1.06rem] leading-[1.9] text-ink-soft">
              <Reveal>
                <p className="first-letter:float-left first-letter:mr-3 first-letter:mt-1.5 first-letter:font-display first-letter:text-[4.6rem] first-letter:leading-[0.8] first-letter:text-gold-deep">
                  Ritika is a management postgraduate who spent more than fifteen years in corporate work. She left to turn her love of fragrance into a brand of her own, one that celebrates creativity, elegance and authenticity.
                </p>
              </Reveal>
              <Reveal delay={0.1}>
                <p>Meraki Blends is a women-driven company that creates opportunities for women in making, design and leadership. Every perfume is made with care for detail, quality and feeling.</p>
              </Reveal>
            </div>

            <div className="mt-16 grid grid-cols-2 border-y border-line-strong">
              {figures.map((f, i) => (
                <Reveal key={f.label} delay={i * 0.12} className={clsx("py-10", i ? "border-l border-line pl-6 sm:pl-10" : "pr-6")}>
                  <CountUp
                    to={f.to}
                    suffix={f.suffix}
                    className="display block text-[clamp(3.4rem,7vw,6.2rem)] leading-none tracking-[-0.03em]"
                    suffixClassName="italic text-gold"
                  />
                  <p className="mt-5 max-w-[15rem] text-[0.9rem] leading-relaxed text-muted">{f.label}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 02 · The name */}
      <section className="relative overflow-x-clip bg-champagne pb-14 pt-12 md:pb-20 md:pt-16">
        <WordBand words={["Passion", "Creativity", "Authenticity"]} className="mb-10 md:mb-14" />

        <div className="container-lux">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-10">
            <div className="lg:col-span-6">
              <Reveal className="mb-7"><Eyebrow index="02">The name</Eyebrow></Reveal>
              <SplitText as="h2" text="What Meraki *means*" className="display t-1" />
            </div>
            <Reveal delay={0.15} className="lg:col-span-5 lg:col-start-8 lg:pb-2">
              <span aria-hidden className="block h-px w-16 bg-gold" />
              <p className="mt-7 font-display text-[clamp(1.3rem,2vw,1.8rem)] italic leading-[1.45] text-ink-soft">
                Meraki is a Greek word for doing something with soul, creativity and love: putting something of yourself into your work.
              </p>
            </Reveal>
          </div>

          <ol className="mt-12 grid gap-12 sm:grid-cols-3 sm:gap-6 md:mt-14 lg:gap-10">
            {values.map((v, i) => (
              <li key={v.title} className={clsx("group", i === 1 && "sm:mt-10", i === 2 && "sm:mt-20")}>
                <Link href={v.href} className="block" aria-label={`${v.title}: ${v.alt}`}>
                  <ImageReveal delay={i * 0.12} className="relative aspect-[4/5] overflow-hidden">
                    <SmartImage
                      src={v.image}
                      alt={v.alt}
                      sizes="(max-width: 640px) 100vw, 34vw"
                      className="h-full w-full transition-transform duration-[1600ms] ease-[var(--ease-lux)] group-hover:scale-[1.03]"
                    />
                  </ImageReveal>
                </Link>
                <Reveal delay={0.1 + i * 0.12} className="mt-7 grid grid-cols-[2.6rem_1fr] border-t border-ink/15 pt-6">
                  <span aria-hidden className="pt-1.5 font-display text-[1.05rem] italic leading-none text-gold">{["I", "II", "III"][i]}</span>
                  <div>
                    <h3 className="display text-[clamp(1.9rem,2.6vw,2.5rem)] leading-none transition-colors duration-500 group-hover:text-gold-deep">{v.title}</h3>
                    <p className="mt-3 text-ink-soft">{v.text}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 03 · Our promise */}
      <section className="container-lux py-16 md:py-24">
        <div className="mx-auto max-w-5xl text-center">
          <Reveal className="mb-12"><Eyebrow index="03" center>Our promise</Eyebrow></Reveal>
          <figure>
            <Reveal>
              <span aria-hidden className="block font-display text-[clamp(6rem,12vw,9rem)] leading-[0.5] text-gold-light">“</span>
            </Reveal>
            <blockquote className="mt-6">
              <SplitText
                as="p"
                stagger={0.028}
                text="From timeless fragrances to everyday self-care rituals, Meraki Blends is dedicated to crafting experiences that leave a *lasting impression.*"
                className="display text-[clamp(1.9rem,3.7vw,3.4rem)] leading-[1.16] text-balance"
              />
            </blockquote>
            <Reveal delay={0.25}>
              <figcaption className="mt-12 flex items-center justify-center gap-5">
                <span aria-hidden className="stripes h-[7px] w-10 [--stripe:2px]" />
                <span className="text-[0.68rem] font-semibold uppercase tracking-[0.28em] text-ink">Ritika Agrawal, founder</span>
                <span aria-hidden className="stripes h-[7px] w-10 [--stripe:2px]" />
              </figcaption>
            </Reveal>
          </figure>
          <Reveal delay={0.35} className="mt-14 flex flex-wrap justify-center gap-3">
            <Magnetic strength={0.2}><Link href="/shop" className="btn btn-primary">Shop the collection <ArrowRight size={14} /></Link></Magnetic>
            <Magnetic strength={0.2}><Link href="/locations" className="btn btn-outline">Visit the store</Link></Magnetic>
          </Reveal>
        </div>
      </section>
    </>
  );
}
