"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import clsx from "clsx";
import { submitEnquiry } from "@/lib/api";
import { business, waLink } from "@/lib/data/site";
import { useShow } from "../motion/useShow";
import { ArrowRight } from "../ui/Icons";
import { PreviewNote } from "../ui/PreviewNote";

type Values = { name: string; phone: string; email: string; message: string };
type Errors = Partial<Record<keyof Values, string>>;

const empty: Values = { name: "", phone: "", email: "", message: "" };
const ease = [0.22, 1, 0.36, 1] as const;

function validate(v: Values): Errors {
  const e: Errors = {};
  if (!v.name.trim()) e.name = "Please enter your name.";
  const digits = v.phone.replace(/[\s\-()]/g, "").replace(/^(\+?91|0)(?=\d{10}$)/, "");
  if (!v.phone.trim()) e.phone = "Please enter your phone number.";
  else if (!/^[6-9]\d{9}$/.test(digits)) e.phone = "Please enter a 10-digit mobile number.";
  if (!v.email.trim()) e.email = "Please enter your email address.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = "Please check your email address.";
  if (!v.message.trim()) e.message = "Please write your message.";
  return e;
}

/**
 * The contact form used on Visit us, Contact and Bulk orders. Each message is saved as an enquiry
 * under `subject`; `hint` says what to write, and `waText` starts the WhatsApp message offered instead.
 */
export function ContactForm({
  source, subject = "Contact form", hint = "A perfume you are curious about, an order, a bulk order or a visit", waText,
}: { source: string; subject?: string; hint?: string; waText?: string }) {
  // field ids from the source ("/contact" → "cf-contact"): letters, digits and dashes only
  const fid = `cf-${source.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "")}`;
  const [v, setV] = useState<Values>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const box = useRef<HTMLDivElement>(null);
  const show = useShow();

  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const next = { ...v, [k]: e.target.value };
    setV(next);
    if (touched) setErrors(validate(next));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    const errs = validate(v);
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = Object.keys(errs)[0];
      document.getElementById(`${fid}-${first}`)?.focus();
      return;
    }
    setState("sending");
    try {
      await submitEnquiry({ source, subject, product: null, name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim(), message: v.message.trim() });
      setState("sent");
      show(() => box.current, { need: 320, wide: true }); // the thank-you takes the form's place, and the button was at its foot
    } catch {
      setState("failed");
    }
  };

  const reset = () => { setV(empty); setErrors({}); setTouched(false); setState("idle"); };

  return (
    <div ref={box} className="relative">
      <AnimatePresence mode="wait" initial={false}>
        {state === "sent" ? (
          <motion.div
            key="sent"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.8, ease }}
            className="flex flex-col items-start border border-line bg-porcelain p-8 sm:p-12"
            role="status"
          >
            <DrawnCheck />
            <p className="display t-3 mt-8">Thank you, we have your message.</p>
            <p className="mt-3 max-w-md text-ink-soft">We usually reply within a day. For anything urgent, call or WhatsApp us.</p>
            <button type="button" onClick={reset} className="btn btn-outline mt-9">Send another message</button>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            noValidate
            onSubmit={submit}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.6, ease }}
            className="grid gap-x-5 gap-y-6 sm:grid-cols-2"
          >
            <Field id={`${fid}-name`} label="Name" value={v.name} onChange={set("name")} error={errors.name} autoComplete="name" />
            <Field id={`${fid}-phone`} label="Phone number" hint="10-digit mobile number" value={v.phone} onChange={set("phone")} error={errors.phone} type="tel" inputMode="tel" autoComplete="tel" />
            <Field id={`${fid}-email`} label="Email address" value={v.email} onChange={set("email")} error={errors.email} type="email" autoComplete="email" className="sm:col-span-2" />
            <Field id={`${fid}-message`} label="Message" hint={hint} value={v.message} onChange={set("message")} error={errors.message} textarea className="sm:col-span-2" />

            <div className="mt-2 flex flex-col items-start gap-4 sm:col-span-2 sm:flex-row sm:items-center sm:gap-7">
              <button type="submit" disabled={state === "sending"} className="btn btn-primary sm:min-w-[15rem]">
                {state === "sending" ? (
                  <span className="flex items-center gap-3"><span aria-hidden className="h-3.5 w-3.5 animate-spin rounded-full border border-paper/40 border-t-paper" /> Sending</span>
                ) : (
                  <>Send message <ArrowRight size={14} /></>
                )}
              </button>
              <p className="text-[0.82rem] text-muted">We usually reply within a day.</p>
            </div>
            <PreviewNote className="sm:col-span-2">
              Messages sent here do not reach the store until its backend is connected. For now,{" "}
              <a href={waLink(waText)} target="_blank" rel="noopener noreferrer" className="text-ink underline underline-offset-4">message us on WhatsApp</a> or call{" "}
              <a href={business.phoneHref} className="whitespace-nowrap text-ink underline underline-offset-4">{business.phone}</a>.
            </PreviewNote>
            <AnimatePresence>
              {state === "failed" && (
                <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="alert" className="border-l-2 border-danger pl-4 text-sm text-danger sm:col-span-2">
                  Could not send your message. Please try again, or call us.
                </motion.p>
              )}
            </AnimatePresence>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

/** A square gold mark whose tick draws itself. */
function DrawnCheck() {
  return (
    <span className="grid h-16 w-16 place-items-center border border-gold text-gold-deep">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <motion.path d="m5 12.5 4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, delay: 0.25, ease }} />
      </svg>
    </span>
  );
}

/**
 * A square field: the label set small inside the box, the entry beneath it.
 * Focus darkens the frame and draws a gold rule along its foot.
 */
function Field({
  id, label, hint, error, textarea, className, ...rest
}: {
  id: string; label: string; hint?: string; error?: string; textarea?: boolean; className?: string;
  value: string; onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  type?: string; inputMode?: "tel" | "email" | "text"; autoComplete?: string;
}) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(" ") || undefined;
  const common = {
    id,
    "aria-invalid": !!error,
    "aria-describedby": describedBy,
    value: rest.value,
    onChange: rest.onChange,
    // the frame around the field shows focus, so the field's own outline is not needed
    style: { outline: "none" },
    className: "block w-full bg-transparent px-4 pb-3.5 pt-1.5 text-[1rem] text-ink sm:px-5",
  };
  return (
    <div className={clsx("group/field relative", className)}>
      <div
        className={clsx(
          "relative border bg-paper transition-colors duration-500",
          error ? "border-danger/60" : "border-line-strong hover:border-ink/40 focus-within:border-ink",
        )}
      >
        <label
          htmlFor={id}
          className={clsx(
            "block px-4 pt-3.5 text-[0.6rem] font-semibold uppercase tracking-[0.26em] transition-colors duration-500 sm:px-5",
            error ? "text-danger" : "text-muted group-focus-within/field:text-gold-deep",
          )}
        >
          {label}
        </label>
        {textarea ? (
          <textarea rows={5} {...common} className={clsx(common.className, "resize-none")} />
        ) : (
          <input type={rest.type ?? "text"} inputMode={rest.inputMode} autoComplete={rest.autoComplete} {...common} />
        )}
        <span aria-hidden className="pointer-events-none absolute inset-x-0 -bottom-px h-[2px] origin-left scale-x-0 bg-gold transition-transform duration-700 ease-[var(--ease-curtain)] group-focus-within/field:scale-x-100" />
      </div>
      {hint && <p id={`${id}-hint`} className="mt-2 text-[0.75rem] text-muted">{hint}</p>}
      <AnimatePresence>
        {error && (
          <motion.p id={`${id}-err`} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 text-[0.75rem] text-danger">
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
