"use client";

import Link from "next/link";
import { Fragment } from "react";
import clsx from "clsx";
import type { Product } from "@/lib/types";
import type { BotPart, LinkAction } from "@/lib/assistant/script";
import { compareRows } from "@/lib/assistant/catalogue";
import { displayName, formatPrice, hasSizes, optionLabel, parseShort, priceLabel, sizeLabel } from "@/lib/catalog";
import { lookFor } from "@/lib/data/style";
import { ArrowUpRight, SparkIcon } from "../ui/Icons";
import { SmartImage } from "../ui/SmartImage";

export type Msg = BotPart & { id: number; from: "bot" | "user" };

type Find = (slug: string) => Product | undefined;

/** One line of the conversation. Product facts (names, sizes, prices) always come from the catalogue. */
export function ChatMessage({ m, find, onNavigate }: { m: Msg; find: Find; onNavigate: () => void }) {
  if (m.from === "user")
    return (
      <div className="flex justify-end">
        <p className="max-w-[86%] break-words bg-ink px-4 py-2.5 text-[0.86rem] leading-relaxed text-paper">
          <span className="sr-only">You: </span>{m.text}
        </p>
      </div>
    );

  const products = (m.products ?? []).map(find).filter((p): p is Product => !!p);
  const pair = m.compare?.map(find);
  return (
    <div className="flex justify-start">
      <div className={clsx("min-w-0 space-y-2", m.compare ? "w-full" : "max-w-[90%]")}>
        {m.text && (
          <div className="border border-line border-l-2 border-l-gold-light bg-porcelain px-4 py-3 text-[0.86rem] leading-relaxed text-ink-soft">
            {m.ai && (
              <span aria-hidden className="mb-1.5 flex items-center gap-1.5 text-[0.58rem] font-semibold uppercase tracking-[0.22em] text-gold-deep">
                <SparkIcon size={11} /> AI answer
              </span>
            )}
            <p className="whitespace-pre-line break-words"><span className="sr-only">{m.ai ? "AI answer: " : "Meraki Blends: "}</span>{m.text}</p>
            {m.facts && m.facts.length > 0 && (
              <dl className="mt-2.5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 border-t border-line pt-2.5">
                {m.facts.map((f) => (
                  <Fragment key={f.label}>
                    <dt className="pt-[3px] text-[0.58rem] font-semibold uppercase tracking-[0.2em] text-muted">{f.label}</dt>
                    <dd className="text-[0.84rem] text-ink">{f.value}</dd>
                  </Fragment>
                ))}
              </dl>
            )}
          </div>
        )}

        {pair && pair[0] && pair[1] && <CompareTable a={pair[0]} b={pair[1]} onNavigate={onNavigate} />}

        {products.length > 0 && (
          <div className="space-y-2">
            {products.map((p) => (
              <Link
                key={p.id}
                href={`/product/${p.slug}`}
                onClick={onNavigate}
                className="group flex items-center gap-3 border border-line bg-paper p-2 pr-4 transition-colors duration-500 hover:border-ink focus-visible:border-ink"
              >
                <SmartImage src={p.image_url} alt={displayName(p)} sizes="64px" tone={lookFor(p.slug).tint} className="h-16 w-14 shrink-0" imgClassName="group-hover:scale-105" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold uppercase tracking-[0.08em] text-ink">{displayName(p)}</p>
                  <p className="truncate text-xs text-muted">{parseShort(p)?.vibe.join(" · ") ?? p.category}</p>
                  {/* every size with its price (50 ml ₹899 · 100 ml ₹1,599), so a budget answer shows the size that fits */}
                  <p className="text-xs tabular-nums text-gold-deep">
                    {hasSizes(p)
                      ? p.size_options.map((o) => `${optionLabel(o, p.size_unit)} ${formatPrice(o.price_aed)}`).join(" · ")
                      : [sizeLabel(p), priceLabel(p)].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <ArrowUpRight size={16} className="shrink-0 text-muted transition-all duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
              </Link>
            ))}
          </div>
        )}

        {m.actions && m.actions.length > 0 && <Actions actions={m.actions} onNavigate={onNavigate} />}
      </div>
    </div>
  );
}

function Actions({ actions, onNavigate }: { actions: LinkAction[]; onNavigate: () => void }) {
  const cls =
    "inline-flex items-center gap-1.5 border border-gold/50 bg-paper px-3.5 py-2 text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-gold-deep transition-colors duration-500 hover:border-ink hover:bg-ink hover:text-paper focus-visible:border-ink focus-visible:bg-ink focus-visible:text-paper";
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      {actions.map((a) =>
        a.external ? (
          <a key={a.label} href={a.href} target="_blank" rel="noopener noreferrer" className={cls}>
            {a.label}<ArrowUpRight size={12} />
          </a>
        ) : (
          <Link key={a.label} href={a.href} onClick={onNavigate} className={cls}>
            {a.label}<ArrowUpRight size={12} />
          </Link>
        ),
      )}
    </div>
  );
}

function CompareTable({ a, b, onNavigate }: { a: Product; b: Product; onNavigate: () => void }) {
  const rows = compareRows(a, b);
  return (
    <div className="overflow-hidden border border-line bg-paper">
      <table className="w-full table-fixed border-collapse text-left text-[0.76rem] leading-snug">
        <caption className="sr-only">{`${displayName(a)} and ${displayName(b)} side by side`}</caption>
        <colgroup>
          <col className="w-[4.4rem]" />
          <col />
          <col />
        </colgroup>
        <thead>
          <tr className="border-b border-line bg-champagne/70">
            <td className="px-2.5 py-2.5" />
            {[a, b].map((p) => (
              <th key={p.slug} scope="col" className="px-2.5 py-2.5 align-bottom">
                <Link href={`/product/${p.slug}`} onClick={onNavigate} className="name-caps break-words text-[0.74rem] text-ink underline decoration-gold/50 underline-offset-4 transition-colors hover:decoration-ink">
                  {displayName(p)}
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-b border-line last:border-0">
              <th scope="row" className="px-2.5 py-2 align-top text-[0.56rem] font-semibold uppercase tracking-[0.18em] text-muted">{r.label}</th>
              <td className="break-words px-2.5 py-2 align-top text-ink-soft">{r.a}</td>
              <td className="break-words px-2.5 py-2 align-top text-ink-soft">{r.b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
