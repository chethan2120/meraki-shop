import type { AdminOrder } from "./admin";

/** The part of an order the sales figures need. */
export type Sale = Pick<
  AdminOrder,
  "id" | "order_number" | "created_at" | "product_name" | "size_label" | "quantity" | "amount_paise" | "payment_status" | "fulfilment_status" | "ship_name" | "ship_city"
>;
export const SALE_COLUMNS = "id,order_number,created_at,product_name,size_label,quantity,amount_paise,payment_status,fulfilment_status,ship_name,ship_city";

/** What every sales figure in the admin counts: paid or cash on delivery, and not cancelled or returned. */
export const counts = (o: Pick<Sale, "payment_status" | "fulfilment_status">) =>
  (o.payment_status === "paid" || o.payment_status === "cod") && o.fulfilment_status !== "cancelled" && o.fulfilment_status !== "returned";

/* ---------- days, weeks and months ---------- */

export type By = "day" | "week" | "month";

/** The first moment of the day, week (Monday) or month a date falls in. */
export function startOf(by: By, d: Date): Date {
  const [y, m, day] = [d.getFullYear(), d.getMonth(), d.getDate()];
  if (by === "month") return new Date(y, m, 1);
  return new Date(y, m, by === "week" ? day - ((d.getDay() + 6) % 7) : day);
}

/** The start of the period `n` after (or, below zero, before) the one that starts at `d`. */
export function step(by: By, d: Date, n: number): Date {
  const [y, m, day] = [d.getFullYear(), d.getMonth(), d.getDate()];
  return by === "month" ? new Date(y, m + n, 1) : new Date(y, m, day + n * (by === "week" ? 7 : 1));
}

const two = (n: number) => String(n).padStart(2, "0");
/** A date as 2027-01-31, in this computer's own time. */
export const dateKey = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
/** The date a key names, or null when it is not one. */
export function dateOf(key: string | null): Date | null {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(key ?? "");
  const d = m && new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d && dateKey(d) === key ? d : null;
}

const say = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-IN", o);
export const monthName = (d: Date) => say(d, { month: "long", year: "numeric" });

/** "21 Dec – 27 Dec 2026", or "28 Dec 2026 – 3 Jan 2027" when the year changes in between. */
const spanName = (from: Date, to: Date) =>
  `${say(from, { day: "numeric", month: "short", ...(from.getFullYear() !== to.getFullYear() && { year: "numeric" }) })} – ${say(to, { day: "numeric", month: "short", year: "numeric" })}`;

/** "Friday, 1 January", "28 Dec 2026 – 3 Jan 2027" or "January 2027". */
export function periodName(by: By, d: Date): string {
  if (by === "month") return monthName(d);
  if (by === "day") return say(d, { weekday: "long", day: "numeric", month: "long" });
  return spanName(d, new Date(d.getFullYear(), d.getMonth(), d.getDate() + 6));
}

/** All the time a page of the report covers, in words. */
export function pageName(by: By, starts: Date[]): string {
  const from = starts[starts.length - 1], to = starts[0];
  if (by === "day") return monthName(to);
  return by === "month" ? `${monthName(from)} – ${monthName(to)}` : spanName(from, new Date(to.getFullYear(), to.getMonth(), to.getDate() + 6));
}

/** How many weeks or months one page of the report lists. */
const ROWS = 12;

/** One page of the report: a month's days, twelve weeks or twelve months, newest first and never past today. */
export interface Page {
  starts: Date[];
  /** Where the pages before and after this one end. `later` is null on the newest page. */
  earlier: Date;
  later: Date | null;
}
export function pageOf(by: By, at: Date, now: Date): Page {
  const newest = startOf(by, now);
  if (by === "day") {
    const month = startOf("month", at > now ? now : at);
    const next = step("month", month, 1);
    const last = next > now ? newest : step("day", next, -1);
    return { starts: Array.from({ length: last.getDate() }, (_, i) => step("day", last, -i)), earlier: step("month", month, -1), later: next > now ? null : next };
  }
  const top = startOf(by, at > now ? now : at);
  const later = step(by, top, ROWS);
  return {
    starts: Array.from({ length: ROWS }, (_, i) => step(by, top, -i)),
    earlier: step(by, top, -ROWS),
    later: top >= newest ? null : later > newest ? newest : later,
  };
}

/** Every month from the first sale to this one, newest first. */
export function monthsSince(sales: Sale[], now: Date): Date[] {
  const first = startOf("month", new Date(sales.reduce((t, s) => Math.min(t, new Date(s.created_at).getTime()), now.getTime())));
  const out: Date[] = [];
  for (let m = startOf("month", now); m >= first; m = step("month", m, -1)) out.push(m);
  return out;
}

/* ---------- sums ---------- */

export interface Sums { orders: number; items: number; online: number; cod: number; total: number }
export function sumUp(sales: Sale[]): Sums {
  const s: Sums = { orders: sales.length, items: 0, online: 0, cod: 0, total: 0 };
  for (const o of sales) {
    s.items += o.quantity ?? 1;
    s[o.payment_status === "cod" ? "cod" : "online"] += o.amount_paise;
    s.total += o.amount_paise;
  }
  return s;
}

/** Sales by the day, week or month they were ordered in (the keys are `dateKey` of its start). */
export function groupBy(by: By, sales: Sale[]): Map<string, Sale[]> {
  const out = new Map<string, Sale[]>();
  for (const o of sales) {
    const k = dateKey(startOf(by, new Date(o.created_at)));
    const l = out.get(k);
    if (l) l.push(o);
    else out.set(k, [o]);
  }
  return out;
}
