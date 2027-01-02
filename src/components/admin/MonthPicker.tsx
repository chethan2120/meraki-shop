"use client";

import clsx from "clsx";
import { dateKey, dateOf, monthName } from "@/lib/sales";
import { ChevronDown } from "../ui/Icons";

/** Chooses a month from a list, newest first. */
export function MonthPicker({ value, months, onChange, label = "Month", className }: { value: Date; months: Date[]; onChange: (m: Date) => void; label?: string; className?: string }) {
  const key = dateKey(value);
  // an address can name a month before the first sale: keep it in the list, so the box never shows another month
  const list = months.some((m) => dateKey(m) === key) ? months : [...months, value];
  return (
    <span className={clsx("relative inline-flex items-center", className)}>
      <select
        aria-label={label}
        value={key}
        onChange={(e) => { const m = dateOf(e.target.value); if (m) onChange(m); }}
        className="min-h-11 w-full cursor-pointer appearance-none border border-line-strong bg-paper py-2 pl-3.5 pr-9 text-[0.85rem] text-ink transition-colors duration-300 hover:border-ink"
      >
        {list.map((m) => <option key={dateKey(m)} value={dateKey(m)}>{monthName(m)}</option>)}
      </select>
      <ChevronDown size={15} className="pointer-events-none absolute right-3 text-ink-soft" />
    </span>
  );
}
