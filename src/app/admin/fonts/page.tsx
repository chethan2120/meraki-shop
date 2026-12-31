"use client";

import clsx from "clsx";
import { readContent, writeContent } from "@/lib/adminContent";
import { BODY_FONTS, CONTENT_KEYS, HEADING_FONTS, HOUSE_FONTS, readFonts, type FontChoice, type FontOption } from "@/lib/content";
import { Badge, ErrorNote, Loading, PageHead, useLoad } from "@/components/admin/ui";
import { Block, SaveBar, useDraft } from "@/components/admin/edit";

/** Every font on offer, so each can be shown in its own letters. Only this page loads them all. */
const ALL = `https://fonts.googleapis.com/css2?${[...new Set([...HEADING_FONTS, ...BODY_FONTS].map((f) => f.css))].map((c) => `family=${c}`).join("&")}&display=swap`;

const stack = (name: string | null, house: "heading" | "body") => (name ? `"${name}", ${house === "heading" ? "serif" : "sans-serif"}` : house === "heading" ? "Fraunces, Georgia, serif" : "Jost, sans-serif");

export default function FontsPage() {
  const { data, error, loading, reload } = useLoad(async () => readFonts((await readContent(CONTENT_KEYS.fonts)).get(CONTENT_KEYS.fonts)));
  return (
    <div className="space-y-8">
      <link rel="stylesheet" href={ALL} precedence="default" />
      <PageHead eyebrow="Website" title="Fonts" help="The lettering of the whole website. Tap a font to try it in the preview, then press Save." />
      {loading && !data ? <Loading label="Loading the fonts" /> : error ? <ErrorNote error={error} retry={reload} /> : data && <Editor saved={data} />}
    </div>
  );
}

function Editor({ saved }: { saved: FontChoice }) {
  const e = useDraft(saved, async (v) => { await writeContent(CONTENT_KEYS.fonts, v.heading || v.body ? v : null); });
  const { heading, body } = e.draft;
  return (
    <>
      <div className="panel p-6 sm:p-9" style={{ fontFamily: stack(body, "body") }}>
        <p className="text-[0.64rem] font-semibold uppercase tracking-[0.26em] text-muted">Preview</p>
        <p className="mt-5 text-[clamp(2rem,4.5vw,3.4rem)] leading-[1.05]" style={{ fontFamily: stack(heading, "heading") }}>Crafted for the moments <em>you remember</em></p>
        <p className="mt-5 max-w-xl text-[1.02rem] leading-relaxed text-ink-soft">Perfumes in 100 ml and 50 ml, and minis packs you fill with the scents you choose. ₹1,599 · Cash on delivery · Delivery across India.</p>
        <span className="btn btn-primary mt-7" aria-hidden>Shop all perfumes</span>
      </div>
      <Block title="Choose the fonts">
        <div className="grid gap-10 lg:grid-cols-2">
          <Choice title="Headings" house={HOUSE_FONTS.heading} kind="heading" options={HEADING_FONTS} value={heading} onChange={(v) => e.setDraft((d) => ({ ...d, heading: v }))} />
          <Choice title="Text and buttons" house={HOUSE_FONTS.body} kind="body" options={BODY_FONTS} value={body} onChange={(v) => e.setDraft((d) => ({ ...d, body: v }))} />
        </div>
        <SaveBar dirty={e.dirty} busy={e.busy} onSave={e.commit} onUndo={e.undo} flash={e.flash.node} label="Save fonts">
          {(heading || body) && <button type="button" onClick={() => e.setDraft({ heading: null, body: null })} className="ulink text-[0.8rem] text-ink-soft">Back to the website&apos;s own fonts</button>}
        </SaveBar>
      </Block>
    </>
  );
}

function Choice({ title, house, kind, options, value, onChange }: { title: string; house: string; kind: "heading" | "body"; options: FontOption[]; value: string | null; onChange: (v: string | null) => void }) {
  const rows: { name: string; note: string; v: string | null }[] = [{ name: house, note: "The website's own font", v: null }, ...options.map((o) => ({ name: o.name, note: o.note, v: o.name }))];
  return (
    <fieldset>
      <legend className="field-label mb-3">{title}</legend>
      <div className="grid gap-2">
        {rows.map((r) => (
          <label key={r.name} className={clsx("flex cursor-pointer items-center gap-4 border px-4 py-3 transition-colors", value === r.v ? "border-ink bg-gold-pale/40" : "border-line hover:border-ink/40")}>
            <input type="radio" name={kind} checked={value === r.v} onChange={() => onChange(r.v)} className="h-4 w-4 accent-[#2a1b14]" />
            <span className="min-w-0 flex-1">
              <span className="block text-[1.25rem] leading-tight text-ink" style={{ fontFamily: stack(r.v, kind) }}>{r.name}</span>
              <span className="mt-0.5 block text-[0.78rem] text-muted">{r.note}</span>
            </span>
            {r.v === null && <Badge>Usual</Badge>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
