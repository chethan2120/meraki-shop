"use client";

import clsx from "clsx";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { listSales, rupees, when } from "@/lib/admin";
import { counts, dateKey, dateOf, groupBy, monthsSince, pageName, pageOf, periodName, startOf, sumUp, type By, type Sale, type Sums } from "@/lib/sales";
import { download, toCsv } from "@/lib/csv";
import { Badge, ErrorNote, Loading, PageHead, Stat, useLoad } from "@/components/admin/ui";
import { MonthPicker } from "@/components/admin/MonthPicker";
import { ArrowLeft, ArrowRight, ChevronDown } from "@/components/ui/Icons";

const VIEWS: { by: By; label: string; now: string; unit: string }[] = [
  { by: "day", label: "Every day", now: "Today", unit: "Day" },
  { by: "week", label: "Every week", now: "This week", unit: "Week" },
  { by: "month", label: "Every month", now: "This month", unit: "Month" },
];
const num = (n: number) => n.toLocaleString("en-IN");
const plural = (n: number, one: string) => `${num(n)} ${one}${n === 1 ? "" : "s"}`;
/** Rupees as a bare number, so a spreadsheet can add them up. */
const bare = (paise: number) => String(paise / 100);

export default function ReportsPage() {
  return <Suspense fallback={<Loading />}><Report /></Suspense>;
}

/**
 * Sales by day, week or month. What is open is in the address (?by=week&at=2026-12-28), so the overview can link
 * to a month and a reload stays where it was.
 */
function Report() {
  const params = useSearchParams();
  const { data, error, loading, reload } = useLoad(listSales);
  const [open, setOpen] = useState<string | null>(null);

  const view = VIEWS.find((v) => v.by === params.get("by")) ?? VIEWS[0];
  const by = view.by;
  const now = new Date();
  const page = pageOf(by, dateOf(params.get("at")) ?? now, now);
  const newestRow = page.starts[0], oldestRow = page.starts[page.starts.length - 1];

  const sales = useMemo(() => (data ?? []).filter(counts), [data]);
  const groups = useMemo(() => groupBy(by, sales), [by, sales]);
  const months = monthsSince(sales, now);
  const rows = page.starts.map((start) => { const list = groups.get(dateKey(start)) ?? []; return { start, key: dateKey(start), list, sums: sumUp(list) }; });
  const all = sumUp(rows.flatMap((r) => r.list));
  const shownKeys = new Set(rows.map((r) => r.key));
  const leftOut = (data ?? []).filter((o) => !counts(o) && shownKeys.has(dateKey(startOf(by, new Date(o.created_at))))).length;
  const moreBefore = sales.some((o) => new Date(o.created_at) < oldestRow);

  const go = (next: By, at?: Date) => {
    setOpen(null);
    window.history.replaceState(null, "", `/admin/reports?by=${next}${at ? `&at=${dateKey(at)}` : ""}`);
  };
  const range = pageName(by, page.starts);

  const save = () => download(`meraki-sales-every-${by}-${dateKey(oldestRow)}-to-${dateKey(newestRow)}.csv`, toCsv(
    [view.unit, "Starts on", "Orders", "Items", "Paid online (₹)", "Cash on delivery (₹)", "Sales (₹)"],
    [...rows.map((r) => [periodName(by, r.start), r.key, r.sums] as const), ["Total", "", all] as const]
      .map(([name, key, s]) => [name, key, String(s.orders), String(s.items), bare(s.online), bare(s.cod), bare(s.total)]),
  ));

  return (
    <div className="space-y-8">
      <PageHead eyebrow="Shop" title={<>Sales <em className="text-gold-deep">report</em></>} help="What the shop sold every day, every week and every month. Tap a line to see its orders.">
        <button onClick={save} disabled={!data} className="btn btn-primary btn-sm">Download list</button>
        <button onClick={reload} className="btn btn-outline btn-sm">Refresh</button>
      </PageHead>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="group" aria-label="Show sales for" className="grid grid-cols-3 gap-2 max-sm:w-full sm:flex">
          {VIEWS.map((v) => <button key={v.by} onClick={() => go(v.by)} aria-pressed={v.by === by} className="chip min-h-11 justify-center whitespace-nowrap max-sm:!px-1 max-sm:!tracking-[0.04em] sm:!px-3.5">{v.label}</button>)}
        </div>
        <div className="flex items-center gap-2 max-sm:w-full max-sm:justify-between">
          <button onClick={() => go(by, page.earlier)} disabled={!moreBefore} aria-label={by === "day" ? "Month before" : "Earlier"} className="grid h-11 w-11 shrink-0 place-items-center border border-line-strong bg-paper text-ink transition-colors duration-300 hover:border-ink disabled:opacity-35"><ArrowLeft size={16} /></button>
          {by === "day"
            ? <MonthPicker value={startOf("month", newestRow)} months={months} onChange={(m) => go("day", m)} className="max-sm:flex-1" />
            : <p className="px-2 text-center text-[0.88rem] text-ink" aria-live="polite">{range}</p>}
          <button onClick={() => page.later && go(by, page.later)} disabled={!page.later} aria-label={by === "day" ? "Month after" : "Later"} className="grid h-11 w-11 shrink-0 place-items-center border border-line-strong bg-paper text-ink transition-colors duration-300 hover:border-ink disabled:opacity-35"><ArrowRight size={16} /></button>
        </div>
      </div>

      {loading && !data ? <Loading label="Loading sales" /> : error ? <ErrorNote error={error} retry={reload} /> : data && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <Stat small label="Sales" value={rupees(all.total)} note={range} tone={all.total ? "gold" : undefined} />
            <Stat small label="Orders" value={num(all.orders)} note={plural(all.items, "item")} />
            <Stat small label="Paid online" value={rupees(all.online)} note="Through Razorpay" />
            <Stat small label="Cash on delivery" value={rupees(all.cod)} note="Counted when ordered" />
          </div>

          <section className="panel" aria-label={`Sales ${view.label.toLowerCase()}, ${range}`}>
            <div aria-hidden className={clsx(GRID, "hidden border-b border-line py-3.5 lg:grid")}>
              {[view.unit, "Orders", "Items", "Paid online", "Cash on delivery", "Sales"].map((h, i) => <span key={h} className={clsx("field-label", i && "text-right")}>{h}</span>)}
              <span />
            </div>
            <ul className="divide-y divide-line">
              {rows.map((r) => (
                <Row key={r.key} name={periodName(by, r.start)} badge={r.start.getTime() === startOf(by, now).getTime() ? view.now : null} sums={r.sums} list={r.list}
                  open={open === r.key} onToggle={() => setOpen(open === r.key ? null : r.key)} onDays={by === "month" ? () => go("day", r.start) : undefined} />
              ))}
            </ul>
          </section>

          <p className="text-[0.82rem] leading-relaxed text-muted">
            Sales are what customers pay, shipping included, on the day they ordered.{" "}
            {leftOut ? `${plural(leftOut, "cancelled or returned order")} from this time ${leftOut === 1 ? "is" : "are"} left out.` : "Cancelled and returned orders are left out."}
          </p>
        </>
      )}
    </div>
  );
}

const GRID = "grid-cols-[minmax(0,1.7fr)_4rem_4rem_repeat(3,minmax(0,1fr))_1rem] items-center gap-5 px-6";

function Row({ name, badge, sums: s, list, open, onToggle, onDays }: { name: string; badge: string | null; sums: Sums; list: Sale[]; open: boolean; onToggle: () => void; onDays?: () => void }) {
  const none = !s.orders;
  const title = <span className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className={none ? "text-muted" : "text-ink"}>{name}</span>{badge && <Badge tone="gold">{badge}</Badge>}</span>;
  return (
    <li>
      <button onClick={onToggle} disabled={none} aria-expanded={none ? undefined : open} className={clsx("block w-full text-left transition-colors duration-300", none ? "cursor-default" : "hover:bg-porcelain/60", open && "bg-porcelain/60")}>
        {/* phones and tablets: two lines */}
        <span className="flex items-center justify-between gap-4 px-5 py-3.5 lg:hidden">
          <span className="min-w-0">
            {title}
            {!none && <span className="mt-1 block text-[0.8rem] text-muted">{plural(s.orders, "order")} · {plural(s.items, "item")}</span>}
          </span>
          <span className="flex shrink-0 items-center gap-3">
            <span className={clsx("tabular-nums", none ? "text-muted" : "font-semibold text-ink")}>{rupees(s.total)}</span>
            <ChevronDown size={15} className={clsx("text-muted transition-transform duration-300", open && "rotate-180", none && "invisible")} />
          </span>
        </span>
        <span className={clsx(GRID, "hidden py-3.5 tabular-nums lg:grid", none && "text-muted")}>
          {title}
          {[num(s.orders), num(s.items), rupees(s.online), rupees(s.cod)].map((v, i) => <span key={i} className={clsx("text-right text-[0.92rem]", !none && "text-ink-soft")}>{v}</span>)}
          <span className={clsx("text-right", !none && "font-semibold text-ink")}>{rupees(s.total)}</span>
          <ChevronDown size={15} className={clsx("text-muted transition-transform duration-300", open && "rotate-180", none && "invisible")} />
        </span>
      </button>
      {open && !none && (
        <div className="border-t border-line bg-porcelain/35 px-5 py-4 sm:px-6">
          {onDays && <button onClick={onDays} className="btn btn-outline btn-sm mb-3">See {name} day by day</button>}
          <ul className="divide-y divide-line">
            {list.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders?order=${o.id}`} className="group flex items-center justify-between gap-4 py-3">
                  <span className="min-w-0">
                    <span className="block truncate text-[0.95rem] text-ink group-hover:text-gold-deep">{o.ship_name || "—"} <span className="text-muted">· {o.product_name}{o.size_label ? ` ${o.size_label.split(" · ")[0]}` : ""}</span></span>
                    <span className="mt-0.5 block text-[0.78rem] text-muted">{o.order_number || o.id.slice(0, 8)} · {when(o.created_at)}{o.ship_city ? ` · ${o.ship_city}` : ""}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className="tabular-nums text-ink">{rupees(o.amount_paise)}</span>
                    <Badge tone={o.payment_status === "paid" ? "green" : "amber"}>{o.payment_status === "paid" ? "Paid" : "COD"}</Badge>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}
