"use client";

import clsx from "clsx";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Spinner } from "../account/Field";
import { ArrowRight } from "../ui/Icons";

/** The heading of an admin page: a small label, a serif title, one line of help, and its buttons. */
export function PageHead({ eyebrow, title, help, children }: { eyebrow: string; title: React.ReactNode; help?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-7">
      <div className="max-w-2xl">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display mt-3 text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.02]">{title}</h1>
        {help && <p className="mt-3 text-[0.95rem] leading-relaxed text-ink-soft">{help}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </header>
  );
}

/**
 * A figure. With `to`, the whole card opens that page (`says` names it for screen readers); `control` is something
 * to press inside such a card, like a list of months, and stays above the link.
 */
export function Stat({ label, value, note, tone, small, to, says, control }: {
  label: string; value: React.ReactNode; note?: React.ReactNode; tone?: "gold" | "alert"; small?: boolean; to?: string; says?: string; control?: React.ReactNode;
}) {
  return (
    <div
      className={clsx(
        "panel group relative flex flex-col", small ? "p-4 sm:p-6" : "p-6", tone === "gold" && "bg-gold-pale/45", tone === "alert" && "border-burgundy/30 bg-burgundy-pale/60",
        to && "transition-[border-color,box-shadow] duration-300 hover:border-ink hover:shadow-[0_18px_40px_-28px_rgb(42_27_20/0.45)]",
      )}
    >
      {to && <Link href={to} aria-label={says ?? label} className="absolute inset-0" />}
      <p className="field-label flex items-center justify-between gap-3">{label}{to && <ArrowRight size={15} className="shrink-0 text-gold-deep transition-transform duration-500 group-hover:translate-x-1" />}</p>
      <p className={clsx("display mt-4 leading-none tabular-nums", small ? "text-[1.55rem] sm:text-[2rem]" : "text-[2.4rem]")}>{value}</p>
      {note && <p className="mt-3 text-[0.82rem] text-muted">{note}</p>}
      {control && <div className="relative mt-4 w-full">{control}</div>}
    </div>
  );
}

const BADGE = {
  ink: "bg-ink text-paper",
  gold: "bg-gold-pale text-gold-deep",
  green: "bg-[#e7eee5] text-success",
  red: "bg-[#f6e4e0] text-danger",
  grey: "bg-porcelain text-muted",
  amber: "bg-amber-pale text-amber",
} as const;

export function Badge({ tone = "grey", children }: { tone?: keyof typeof BADGE; children: React.ReactNode }) {
  return <span className={clsx("inline-flex items-center whitespace-nowrap px-2.5 py-1 font-sans text-[0.62rem] font-semibold uppercase tracking-[0.16em]", BADGE[tone])}>{children}</span>;
}

/** An on/off switch with its label. */
export function Toggle({ on, onChange, label, help, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; help?: string; disabled?: boolean }) {
  return (
    <label className={clsx("flex cursor-pointer items-start justify-between gap-6 py-4", disabled && "cursor-not-allowed opacity-50")}>
      <span>
        <span className="block font-medium text-ink">{label}</span>
        {help && <span className="mt-1 block text-[0.85rem] leading-relaxed text-muted">{help}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!on)}
        className={clsx("relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors duration-300", on ? "bg-ink" : "bg-sand")}
      >
        <span className={clsx("absolute left-0 top-1 h-5 w-5 rounded-full bg-paper shadow transition-transform duration-300", on ? "translate-x-6" : "translate-x-1")} />
      </button>
    </label>
  );
}

/** A small labelled input for admin forms (a square box, numbers right-aligned when it is a number). */
export function Input({ label, className, ...input }: React.InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  const field = <input {...input} className={clsx("field-box !py-2.5", input.type === "number" && "tabular-nums", !label && className)} />;
  if (!label) return field;
  return (
    <label className={clsx("block", className)}>
      <span className="field-label mb-2">{label}</span>
      {field}
    </label>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="panel grid min-h-40 place-items-center p-10 text-center text-ink-soft">{children}</div>;
}

export function Loading({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-16 text-sm text-muted" role="status">
      <Spinner /> {label}…
    </div>
  );
}

export function ErrorNote({ error, retry }: { error: string; retry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-4 border-l-2 border-danger bg-[#f8ece8] px-5 py-4 text-[0.9rem] text-danger">
      <span>{error}</span>
      {retry && <button onClick={retry} className="btn btn-outline btn-sm">Try again</button>}
    </div>
  );
}

/** Loads data for a page, with loading and error states and a reload. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const loadRef = useRef(load);
  loadRef.current = load;
  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await loadRef.current());
    } catch (e) {
      setError((e as Error).message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- reload again when the caller's inputs change
  useEffect(() => { void reload(); }, [reload, ...deps]);
  return { data, setData, error, loading, reload };
}

/** A short-lived message after an action ("Saved", or what went wrong). */
export function useFlash() {
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((ok: boolean, text: string) => {
    setFlash({ ok, text });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setFlash(null), ok ? 3500 : 9000);
  }, []);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const node = flash ? (
    <p role={flash.ok ? "status" : "alert"} className={clsx("text-[0.85rem]", flash.ok ? "text-success" : "text-danger")}>{flash.text}</p>
  ) : null;
  return { show, node };
}
