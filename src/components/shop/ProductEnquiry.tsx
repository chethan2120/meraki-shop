"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { submitEnquiry } from "@/lib/api";
import { useShow } from "../motion/useShow";
import { ArrowRight, CheckIcon } from "../ui/Icons";

const ease = [0.22, 1, 0.36, 1] as const;

/** "Interested in …?" — saved as an enquiry for the admin. */
export function ProductEnquiry({ productName }: { productName: string }) {
  const [f, setF] = useState({ name: "", email: "", phone: "", message: "" });
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [err, setErr] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const show = useShow();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) return setErr("Please enter your name.");
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return setErr("Please check your email address.");
    setErr(null);
    setState("sending");
    try {
      await submitEnquiry({ source: "product", subject: "Product enquiry", product: productName, name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), message: f.message.trim() });
      setState("sent");
      show(() => box.current, { need: 120, wide: true }); // the thank-you takes the form's place, and the button was at its foot
    } catch {
      setState("error");
    }
  };

  return (
    <div ref={box}>
      <AnimatePresence mode="wait">
        {state === "sent" ? (
          <motion.div key="sent" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }} className="flex items-start gap-5 border-y border-ink/15 py-8">
            <motion.span
              initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }}
              className="grid h-12 w-12 shrink-0 place-items-center bg-ink text-paper"
            >
              <CheckIcon size={20} />
            </motion.span>
            <div>
              <p className="font-display text-[1.9rem] leading-none text-ink">Sent.</p>
              <p className="mt-2 text-ink-soft">Thanks, we&apos;ll contact you shortly.</p>
            </div>
          </motion.div>
        ) : (
          <motion.form key="form" onSubmit={submit} exit={{ opacity: 0, y: -10 }} className="grid gap-x-8 gap-y-7 sm:grid-cols-2" noValidate>
            <label className="block">
              <span className="field-label">Name</span>
              <input className="field" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" required />
            </label>
            <label className="block">
              <span className="field-label">Email</span>
              <input className="field" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" required />
            </label>
            <label className="block sm:col-span-2">
              <span className="field-label">Phone (optional)</span>
              <input className="field" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" />
            </label>
            <label className="block sm:col-span-2">
              <span className="field-label">Message (optional)</span>
              <textarea className="field min-h-24 resize-y" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} rows={3} />
            </label>
            <div className="flex flex-wrap items-center gap-6 pt-2 sm:col-span-2">
              <button type="submit" disabled={state === "sending"} className="btn btn-primary">
                {state === "sending" ? (
                  <span className="flex items-center gap-3">
                    <span aria-hidden className="relative block h-px w-7 overflow-hidden bg-paper/30">
                      <span className="absolute inset-y-0 left-0 w-1/2 animate-[shimmer_1.1s_ease-in-out_infinite] bg-paper" />
                    </span>
                    Sending
                  </span>
                ) : (
                  <>Send enquiry <ArrowRight size={14} /></>
                )}
              </button>
              {(err || state === "error") && <p className="text-sm text-danger" role="alert">{err ?? "Could not send your enquiry. Please try again."}</p>}
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
