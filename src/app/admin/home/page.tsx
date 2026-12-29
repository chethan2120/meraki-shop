"use client";

import { useMemo, useState } from "react";
import { readContent, writeContent } from "@/lib/adminContent";
import { uploadFilm } from "@/lib/adminUpload";
import { FAMILY_OPTIONS, displayName, linksToLiveType, slugify } from "@/lib/catalog";
import { CONTENT_KEYS, readHero, readMedia, readTiles, type HeroEdit } from "@/lib/content";
import { groundFrom, startingSlides } from "@/lib/data/hero";
import { categoryTiles, homepageMedia, posterFor } from "@/lib/data/site";
import { lookFor } from "@/lib/data/style";
import { useStore } from "@/lib/store";
import type { CategoryTile, HomepageMedia, OfferPicture, Product } from "@/lib/types";
import { Badge, ErrorNote, Loading, PageHead, Toggle, useLoad } from "@/components/admin/ui";
import { Area, Block, PhotoChoice, RowTools, SaveBar, Select, Text, Thumb, UploadButton, move, useDraft } from "@/components/admin/edit";
import { Spinner } from "@/components/account/Field";
import { PlusIcon } from "@/components/ui/Icons";

const TABS = [
  ["slides", "Big slides"],
  ["categories", "Categories"],
  ["banners", "Offer banners"],
  ["films", "Films"],
] as const;
type Tab = (typeof TABS)[number][0];

const startingTiles = () => categoryTiles.filter((t) => linksToLiveType(t.href) && t.is_active);

export default function HomePageEditor() {
  const { data, error, loading, reload } = useLoad(() => readContent());
  const [tab, setTab] = useState<Tab>("slides");
  return (
    <div className="space-y-8">
      <PageHead
        eyebrow="Website"
        title={<>Home <em className="text-gold-deep">page</em></>}
        help="Pick a part, change it, and press Save. Visitors see it within seconds. Every part has a way back to how the website started."
      >
        <a href="/" target="_blank" rel="noopener" className="btn btn-outline btn-sm">See the home page</a>
      </PageHead>
      <div role="group" aria-label="Parts of the home page" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
        {TABS.map(([k, l]) => <button key={k} type="button" onClick={() => setTab(k)} aria-pressed={tab === k} className="chip shrink-0 whitespace-nowrap">{l}</button>)}
      </div>
      {loading && !data ? <Loading label="Loading the home page" /> : error ? <ErrorNote error={error} retry={reload} /> : data && (
        // each part stays in place while another is open, so a half-made change is not lost
        <>
          <div hidden={tab !== "slides"}><Slides saved={readHero(data.get(CONTENT_KEYS.hero)) ?? startingSlides()} /></div>
          <div hidden={tab !== "categories"}><Categories saved={readTiles(data.get(CONTENT_KEYS.tiles)) ?? startingTiles()} /></div>
          <div hidden={tab !== "banners"}><Banners saved={readMedia(data.get(CONTENT_KEYS.media), homepageMedia)} /></div>
          <div hidden={tab !== "films"}><Films saved={readMedia(data.get(CONTENT_KEYS.media), homepageMedia)} /></div>
        </>
      )}
    </div>
  );
}

const Restore = ({ onClick }: { onClick: () => void }) => (
  <button type="button" onClick={onClick} className="ulink text-[0.8rem] text-ink-soft">Back to how the website started</button>
);

/* ---------- slides ---------- */

function Slides({ saved }: { saved: HeroEdit[] }) {
  const { products } = useStore();
  const perfumes = products.filter((p) => p.image_url);
  const e = useDraft(saved, async (v) => {
    if (!v.some((s) => s.active)) throw new Error("Keep at least one slide switched on.");
    await writeContent(CONTENT_KEYS.hero, JSON.stringify(v) === JSON.stringify(startingSlides()) ? null : { slides: v });
  });
  const patch = (i: number, p: Partial<HeroEdit>) => e.setDraft((l) => l.map((s, j) => (j === i ? { ...s, ...p } : s)));
  const start = startingSlides();

  const add = () => {
    const p = perfumes.find((x) => !e.draft.some((s) => s.slug === x.slug)) ?? perfumes[0];
    if (p) e.setDraft((l) => [...l, { id: `s${Date.now().toString(36)}`, slug: p.slug, active: true, title: "", tagline: "", text: "", photo: null, color: null }]);
  };

  return (
    <Block title="Big slides" help="The large pictures at the top of the home page, in this order. Each one is about one product: its notes, price and button are filled in for you.">
      <ul className="space-y-5">
        {e.draft.map((s, i) => {
          const p = products.find((x) => x.slug === s.slug);
          const own = start.find((x) => x.slug === s.slug);
          return (
            <li key={s.id} className="border border-line p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-3 font-semibold text-ink">
                  <span className="numeral text-gold-deep">{i + 1}</span> {s.title || (p && displayName(p)) || s.slug}
                  {!s.active && <Badge>Off</Badge>}{!p && <Badge tone="amber">Product hidden</Badge>}
                </p>
                <RowTools i={i} count={e.draft.length} name={`slide ${i + 1}`} onMove={(to) => e.setDraft(move(e.draft, i, to))} onRemove={e.draft.length > 1 ? () => e.setDraft(e.draft.filter((_, j) => j !== i)) : undefined} />
              </div>
              <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
                <div>
                  <SlidePicture slide={s} product={p} own={!!own} />
                  <div className="mt-3 space-y-2">
                    <PhotoChoice folder="home" minWidth={1200} label="Own photo" onPick={(photo, color) => patch(i, { photo, color })} />
                    {s.photo && <button type="button" onClick={() => patch(i, { photo: null, color: null })} className="ulink text-[0.8rem] text-ink-soft">Use the usual photo</button>}
                  </div>
                </div>
                <div className="grid content-start gap-4">
                  <Select
                    label="Product"
                    value={s.slug}
                    onChange={(slug) => { const o = start.find((x) => x.slug === slug); patch(i, { slug, title: o?.title ?? "", tagline: o?.tagline ?? "", text: o?.text ?? "", photo: null, color: null }); }}
                    options={[...(p ? [] : [[s.slug, `${s.slug} (hidden)`] as const]), ...perfumes.map((x) => [x.slug, displayName(x)] as const)]}
                  />
                  <Text label="Title" max={60} value={s.title} onChange={(title) => patch(i, { title })} placeholder={p?.name} help="Left empty: the product's name." />
                  <Text label="Line under the title" max={90} value={s.tagline} onChange={(tagline) => patch(i, { tagline })} />
                  <Area label="Text" max={260} rows={3} value={s.text} onChange={(text) => patch(i, { text })} />
                  <Toggle on={s.active} onChange={(active) => patch(i, { active })} label="Show this slide" />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {e.draft.length < 8 && <button type="button" onClick={add} className="btn btn-outline btn-sm mt-5"><PlusIcon size={13} /> Add a slide</button>}
      <SaveBar dirty={e.dirty} busy={e.busy} onSave={e.commit} onUndo={e.undo} flash={e.flash.node} label="Save slides">
        {JSON.stringify(e.draft) !== JSON.stringify(start) && <Restore onClick={() => e.setDraft(startingSlides())} />}
      </SaveBar>
    </Block>
  );
}

/** A small picture of the slide: its photo on the background the website mixes for it. */
function SlidePicture({ slide: s, product: p, own }: { slide: HeroEdit; product?: Product; own: boolean }) {
  const ground = groundFrom(s.color ?? lookFor(s.slug).mood).colors;
  const usual = own && !s.photo;
  return (
    <div className="p-3" style={{ background: usual ? "var(--color-champagne)" : ground.solid }}>
      <Thumb src={s.photo ?? p?.image_url ?? null} className="aspect-[4/5] w-full !bg-transparent" sizes="220px" />
      <p className="mt-2 text-center text-[0.68rem]" style={{ color: usual ? "var(--color-muted)" : ground.ink }}>{usual ? "Usual campaign photo" : "Your background"}</p>
    </div>
  );
}

/* ---------- where a category or banner leads ---------- */

const LINKS: (readonly [string, string])[] = [
  ["/shop", "The whole shop"],
  ["/shop?type=perfume", "All perfumes"],
  ["/shop?collection=women", "Perfumes for her"],
  ["/shop?collection=men", "Perfumes for him"],
  ["/shop?collection=unisex", "Unisex perfumes"],
  ...FAMILY_OPTIONS.map((f) => [`/shop?family=${f.value}`, `${f.label} perfumes`] as const),
  ["/shop?type=minis", "Minis packs"],
  ["/bulk-orders", "Bulk orders page"],
  ["/collections", "Collections page"],
  ["/contact", "Contact page"],
];

function LinkChoice({ label, value, onChange, extra = [] }: { label: string; value: string; onChange: (href: string) => void; extra?: (readonly [string, string])[] }) {
  const { products } = useStore();
  const options = [...extra, ...LINKS, ...products.map((p) => [`/product/${p.slug}`, `Product: ${displayName(p)}`] as const)];
  return <Select label={label} value={value} onChange={onChange} options={options.some(([v]) => v === value) ? options : [[value, value], ...options]} />;
}

/* ---------- categories ---------- */

const PICKED = "picked";

function Categories({ saved }: { saved: CategoryTile[] }) {
  const { products } = useStore();
  const e = useDraft(saved, async (v) => {
    if (v.some((t) => !t.label.trim())) throw new Error("Give every category a name.");
    if (v.some((t) => !t.image_url)) throw new Error("Give every category a photo.");
    if (v.some((t) => t.kind === "product_list" && !t.product_slugs?.length)) throw new Error("Tick at least one product for a category with its own list.");
    const used = new Set<string>();
    const tiles = v.map((t, i) => {
      // a new category's page address comes from its name; one that is on the website keeps its address
      let slug = saved.some((x) => x.id === t.id) ? t.slug : slugify(t.label) || `category-${i + 1}`;
      while (used.has(slug)) slug += "-2";
      used.add(slug);
      return { ...t, slug, label: t.label.trim(), sort_order: i, href: t.kind === "product_list" ? `/shop/category/${slug}` : t.href };
    });
    await writeContent(CONTENT_KEYS.tiles, JSON.stringify(v) === JSON.stringify(startingTiles()) ? null : { tiles });
    return tiles;
  });
  const patch = (i: number, p: Partial<CategoryTile>) => e.setDraft((l) => l.map((t, j) => (j === i ? { ...t, ...p } : t)));
  const tick = (i: number, slug: string) => e.setDraft((l) => l.map((t, j) => {
    const now = t.product_slugs ?? [];
    return j === i ? { ...t, product_slugs: now.includes(slug) ? now.filter((x) => x !== slug) : [...now, slug] } : t;
  }));
  const add = () => e.setDraft((l) => [...l, { id: `tile-${Date.now().toString(36)}`, slug: "", label: "", image_url: "", href: "/shop?type=perfume", kind: "shop_filter", sort_order: l.length, is_active: true, empty_message: null }]);

  return (
    <Block title="Categories" help="“Shop by category” on the home page. Each one opens part of the shop, or a list of products you pick yourself.">
      <ul className="space-y-5">
        {e.draft.map((t, i) => {
          const picked = t.kind === "product_list";
          return (
            <li key={t.id} className="border border-line p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-3 font-semibold text-ink"><span className="numeral text-gold-deep">{i + 1}</span> {t.label || "New category"} {!t.is_active && <Badge>Off</Badge>}</p>
                <RowTools i={i} count={e.draft.length} name={t.label || "category"} onMove={(to) => e.setDraft(move(e.draft, i, to))} onRemove={e.draft.length > 1 ? () => e.setDraft(e.draft.filter((_, j) => j !== i)) : undefined} />
              </div>
              <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[11rem_minmax(0,1fr)]">
                <div>
                  <Thumb src={t.image_url || null} className="aspect-[4/5] w-44 lg:w-full" sizes="180px" />
                  <div className="mt-3"><PhotoChoice folder="home" minWidth={900} label="New photo" onPick={(image_url) => patch(i, { image_url })} /></div>
                </div>
                <div className="grid content-start gap-4">
                  <Text label="Name" max={40} value={t.label} onChange={(label) => patch(i, { label })} placeholder="e.g. Office wear" />
                  <LinkChoice
                    label="Opens"
                    value={picked ? PICKED : t.href}
                    extra={[[PICKED, "A list I pick myself"]]}
                    onChange={(v) => patch(i, v === PICKED ? { kind: "product_list", product_slugs: t.product_slugs ?? [] } : { kind: v.startsWith("/shop") ? "shop_filter" : "anchor", href: v, product_slugs: undefined })}
                  />
                  {picked && (
                    <fieldset>
                      <legend className="field-label mb-2">Products in it</legend>
                      <div className="flex flex-wrap gap-2">
                        {products.map((p) => {
                          const on = !!t.product_slugs?.includes(p.slug);
                          return (
                            <button key={p.slug} type="button" aria-pressed={on} className="chip !px-3 !py-2 !tracking-[0.08em]" onClick={() => tick(i, p.slug)}>
                              {displayName(p)}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  )}
                  <Toggle on={t.is_active} onChange={(is_active) => patch(i, { is_active })} label="Show this category" />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {e.draft.length < 10 && <button type="button" onClick={add} className="btn btn-outline btn-sm mt-5"><PlusIcon size={13} /> Add a category</button>}
      <SaveBar dirty={e.dirty} busy={e.busy} onSave={e.commit} onUndo={e.undo} flash={e.flash.node} label="Save categories">
        {JSON.stringify(e.draft) !== JSON.stringify(startingTiles()) && <Restore onClick={() => e.setDraft(startingTiles())} />}
      </SaveBar>
    </Block>
  );
}

/* ---------- banners and films: one saved row, two tabs ---------- */

/** Saves only this tab's fields over the newest saved ones, so the two tabs never undo each other. */
async function saveMedia(part: Partial<HomepageMedia>): Promise<void> {
  const now = readMedia((await readContent(CONTENT_KEYS.media)).get(CONTENT_KEYS.media), homepageMedia);
  const next = { ...now, ...part };
  await writeContent(CONTENT_KEYS.media, JSON.stringify(next) === JSON.stringify(homepageMedia) ? null : next);
}

const SLOTS = [
  ["offer_category", "After the categories"],
  ["offer_top", "After “Made to last”"],
  ["offer_mid", "After the minis packs"],
] as const;

function Banners({ saved }: { saved: HomepageMedia }) {
  const e = useDraft(useMemo(() => ({ offer_category: saved.offer_category, offer_top: saved.offer_top, offer_mid: saved.offer_mid }), [saved]), async (v) => {
    if (Object.values(v).some((o) => o && !o.alt.trim())) throw new Error("Write what each banner says, for customers who cannot see it.");
    await saveMedia(v);
  });
  const patch = (k: (typeof SLOTS)[number][0], o: OfferPicture | null) => e.setDraft((d) => ({ ...d, [k]: o }));
  return (
    <Block title="Offer banners" help="Finished pictures with the offer written on them, in up to three places. A place with no banner is not shown at all. A wide picture (about 2100 × 900) suits best; it is always shown whole.">
      <ul className="space-y-5">
        {SLOTS.map(([k, label]) => {
          const o = e.draft[k];
          return (
            <li key={k} className="border border-line p-4 sm:p-5">
              <p className="flex items-center gap-3 font-semibold text-ink">{label} {!o && <Badge>Empty</Badge>}</p>
              {o && <Thumb src={o.image} className="mt-4 aspect-[21/9] w-full max-w-xl" sizes="580px" />}
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <UploadButton folder="home" minWidth={1600} label={o ? "Change the banner" : "Upload a banner"} onDone={(u) => patch(k, { image: u.url, href: o?.href ?? "/shop", alt: o?.alt ?? "" })} />
                {o && <button type="button" onClick={() => patch(k, null)} className="ulink text-[0.82rem] text-ink-soft">Take it off</button>}
              </div>
              {o && (
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <Text label="What the banner says" max={200} value={o.alt} onChange={(alt) => patch(k, { ...o, alt })} placeholder="e.g. Diwali offer: 20% off with DIWALI20" />
                  <LinkChoice label="A tap opens" value={o.href} onChange={(href) => patch(k, { ...o, href })} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <SaveBar dirty={e.dirty} busy={e.busy} onSave={e.commit} onUndo={e.undo} flash={e.flash.node} label="Save banners" />
    </Block>
  );
}

const FILMS = [
  ["story_video", "Our story", "On the home page."],
  ["why_meraki_video", "Why Meraki", "On the Why Meraki page."],
  ["locations_video", "Locations", "On the Locations page."],
] as const;

function Films({ saved }: { saved: HomepageMedia }) {
  const e = useDraft(useMemo(() => ({ story_video: saved.story_video, why_meraki_video: saved.why_meraki_video, locations_video: saved.locations_video }), [saved]), saveMedia);
  return (
    <Block title="Films" help="Short silent films. Use an MP4 under 50 MB; 10 to 30 seconds is plenty.">
      <ul className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {FILMS.map(([k, label, where]) => (
          <li key={k} className="border border-line p-4">
            <p className="font-semibold text-ink">{label}</p>
            <p className="mt-1 text-[0.82rem] text-muted">{where}</p>
            <video key={e.draft[k]} src={e.draft[k] ?? undefined} poster={posterFor(e.draft[k])} controls muted playsInline preload="none" className="mt-4 aspect-video w-full bg-ink object-contain" />
            <FilmButton onDone={(url) => e.setDraft((d) => ({ ...d, [k]: url }))} />
            {e.draft[k] !== homepageMedia[k] && <button type="button" onClick={() => e.setDraft((d) => ({ ...d, [k]: homepageMedia[k] }))} className="ulink mt-3 text-[0.8rem] text-ink-soft">Use the original film</button>}
          </li>
        ))}
      </ul>
      <SaveBar dirty={e.dirty} busy={e.busy} onSave={e.commit} onUndo={e.undo} flash={e.flash.node} label="Save films" />
    </Block>
  );
}

function FilmButton({ onDone }: { onDone: (url: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const take = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      onDone(await uploadFilm(file));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
      input.value = "";
    }
  };
  return (
    <div className="mt-3">
      <label className="btn btn-outline btn-sm cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
        {busy ? <span className="flex items-center gap-2"><Spinner /> Uploading</span> : <><PlusIcon size={13} /> New film</>}
        <input type="file" accept="video/mp4,video/webm" disabled={busy} className="sr-only" onChange={(ev) => void take(ev.currentTarget)} />
      </label>
      {error && <p role="alert" className="mt-2 text-[0.8rem] text-danger">{error}</p>}
    </div>
  );
}
