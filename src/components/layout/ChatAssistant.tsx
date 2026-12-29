"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { useStore } from "@/lib/store";
import { chatCopy } from "@/lib/assistant/facts";
import { exampleQuestions } from "@/lib/assistant/catalogue";
import {
  backChips, fallbackTurn, giftTurn, greetingTurn, menuChips, partAsText, quizTurn, stepTurn, typedTurn, whatsappFor,
  type Chip, type ChipAction, type Ctx, type QuizState, type Turn,
} from "@/lib/assistant/script";
import { CloseIcon, MinusIcon, SendIcon, WhatsAppIcon } from "../ui/Icons";
import { useLenis } from "../motion/SmoothScroll";
import { ChatLauncher } from "../assistant/ChatLauncher";
import { ChatMessage, type Msg } from "../assistant/ChatMessage";

/**
 * The chat assistant (brief: "Chat assistant"). Scripted: every reply comes from src/lib/assistant/script.ts.
 * If the server has AI answers switched on (see .env.example), typed questions the script cannot answer go
 * to /api/assistant, and those replies are labelled "AI answer".
 *
 * Minimise keeps the conversation (for this browser session); Close ends it.
 */

const SAVE_KEY = "meraki:chat";
type Saved = { v: 1; msgs: Msg[]; chips: Chip[]; quiz: QuizState; seq: number };

/** Asked once per page load, and only when the chat first opens. */
let aiStatus: Promise<boolean> | null = null;
const aiEnabled = () =>
  (aiStatus ??= fetch("/api/assistant", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : { enabled: false }))
    .then((j: { enabled?: boolean }) => !!j?.enabled)
    .catch(() => false));

export function ChatAssistant() {
  const { chatOpen, chatIntent, openChat, closeChat, products, shipping, searchOpen, checkout, viewing } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [chips, setChips] = useState<Chip[]>([]);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState("");
  const [unread, setUnread] = useState(false);
  const [ai, setAi] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [phone, setPhone] = useState(false);
  const [vv, setVv] = useState<{ h: number; b: number } | null>(null);

  const quiz = useRef<QuizState>({});
  const seq = useRef(0);
  const restoredUpTo = useRef(0);
  const gen = useRef(0); // bumped on Close: replies still on their way from an ended chat are dropped
  const timers = useRef<number[]>([]);
  const msgsRef = useRef(msgs);
  msgsRef.current = msgs;
  const typingRef = useRef(typing);
  typingRef.current = typing;
  const openRef = useRef(chatOpen);
  openRef.current = chatOpen;
  const returnFocus = useRef(false);

  const panel = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);

  const lenis = useLenis();
  const reduce = !!useReducedMotion();
  const copy = chatCopy(shipping);
  const pathname = usePathname();
  const onProduct = pathname.startsWith("/product/") || !!viewing; // or a perfume opened in the shop
  const pageProduct = useMemo(
    () => viewing ?? (onProduct ? products.find((p) => `/product/${p.slug}` === pathname) ?? null : null),
    [viewing, onProduct, pathname, products],
  );
  const examples = useMemo(() => exampleQuestions(products), [products]);
  const bySlug = useMemo(() => new Map(products.map((p) => [p.slug, p])), [products]);
  const find = useCallback((slug: string) => bySlug.get(slug), [bySlug]);
  const ctx = (): Ctx => ({ products, shipping, quiz: quiz.current, pageProduct });

  /* ---------- session history ---------- */

  useEffect(() => {
    try {
      const s = JSON.parse(sessionStorage.getItem(SAVE_KEY) ?? "null") as Saved | null;
      if (s?.v === 1 && Array.isArray(s.msgs) && s.msgs.length) {
        seq.current = Math.max(s.seq ?? 0, ...s.msgs.map((m) => m.id));
        restoredUpTo.current = seq.current;
        quiz.current = s.quiz ?? {};
        setMsgs(s.msgs);
        // a reply that was still "typing" when the page changed is lost: offer the menu again
        setChips(Array.isArray(s.chips) && s.chips.length ? s.chips : menuChips());
      }
    } catch {
      /* storage blocked or corrupt: start fresh */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (msgs.length) sessionStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, msgs, chips, quiz: quiz.current, seq: seq.current } satisfies Saved));
      else sessionStorage.removeItem(SAVE_KEY);
    } catch {
      /* full or blocked */
    }
  }, [hydrated, msgs, chips]);

  /* ---------- talking ---------- */

  const push = useCallback((m: Omit<Msg, "id">) => {
    setMsgs((all) => [...all, { ...m, id: ++seq.current }]);
    if (m.from === "bot" && !openRef.current) setUnread(true);
  }, []);

  /** Shows a turn's parts one by one after a short "typing" beat, then its chips. */
  const play = useCallback((turn: Turn, then?: () => void) => {
    const g = gen.current;
    if (turn.quiz) quiz.current = turn.quiz;
    if (!turn.parts.length) { setChips(turn.chips); then?.(); return; }
    setTyping(true);
    setChips([]);
    let delay = 450;
    turn.parts.forEach((p, i) => {
      timers.current.push(window.setTimeout(() => {
        if (g !== gen.current) return;
        push({ from: "bot", ...p });
        if (i === turn.parts.length - 1) {
          setTyping(false);
          setChips(turn.chips);
          then?.();
        }
      }, delay));
      delay += 650;
    });
  }, [push]);

  const ask = async (raw: string) => {
    const text = raw.replace(/\s+/g, " ").trim().slice(0, 300);
    if (!text) return;
    const history = msgsRef.current.slice(-8).map((m) => ({
      role: m.from === "user" ? "user" : "assistant",
      text: m.from === "user" ? m.text ?? "" : partAsText(m, products),
    }));
    push({ from: "user", text });
    const c = ctx();
    const scripted = typedTurn(text, c);
    if (scripted) return play(scripted);
    if (!(await aiEnabled())) return play(fallbackTurn(c));

    const g = gen.current;
    setTyping(true);
    setChips([]);
    try {
      const r = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history }),
      });
      const j = (await r.json().catch(() => null)) as { enabled?: boolean; reply?: string; products?: string[] } | null;
      if (g !== gen.current) return;
      if (r.status === 503 && j?.enabled === false) { aiStatus = Promise.resolve(false); setAi(false); }
      if (r.ok && j?.reply) {
        const cards = (j.products ?? []).filter((s) => bySlug.has(s)).slice(0, 3);
        push({ from: "bot", text: j.reply, products: cards.length ? cards : undefined, ai: true });
        setTyping(false);
        setChips(backChips());
        return;
      }
    } catch {
      /* offline or the route failed: the script's own answer follows */
    }
    if (g !== gen.current) return;
    setTyping(false);
    play(fallbackTurn(c));
  };

  const act = (a: ChipAction) => {
    const c = ctx();
    switch (a.kind) {
      case "step": return play(stepTurn(a.step, c));
      case "quiz": return play(quizTurn(a.key, a.value, c));
      case "gift": return play(giftTurn(a.who, c));
      case "ask": return void ask(a.text);
    }
  };

  const pick = (chip: Chip) => {
    if (chip.action.kind !== "ask") push({ from: "user", text: chip.label });
    act(chip.action);
  };

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const v = input;
    setInput("");
    void ask(v);
  };

  /* ---------- open, minimise, close ---------- */

  useEffect(() => {
    if (!chatOpen) return;
    setUnread(false);
    aiEnabled().then(setAi);
    const fresh = msgsRef.current.length === 0 && !typingRef.current;
    const quizNow = () => { push({ from: "user", text: "Suggest a perfume" }); play(stepTurn("quiz", ctx())); };
    if (fresh) play(greetingTurn(ctx()), chatIntent === "quiz" ? quizNow : undefined);
    else if (chatIntent === "quiz") quizNow();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatOpen]);

  const minimise = useCallback((focusBack = true) => {
    returnFocus.current = focusBack;
    closeChat();
  }, [closeChat]);

  const end = useCallback(() => {
    gen.current += 1;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    quiz.current = {};
    setMsgs([]);
    setChips([]);
    setTyping(false);
    setInput("");
    setUnread(false);
    try { sessionStorage.removeItem(SAVE_KEY); } catch { /* blocked */ }
    returnFocus.current = true;
    closeChat();
  }, [closeChat]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  // Search and checkout open above the page: the chat steps aside (its conversation stays).
  useEffect(() => {
    if ((searchOpen || checkout) && openRef.current) minimise(false);
  }, [searchOpen, checkout, minimise]);

  /* ---------- layout: phone sheet, keyboard, scroll lock ---------- */

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const on = () => setPhone(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // On phones the chat is a sheet over the page: the page stays still behind it.
  useEffect(() => {
    if (!chatOpen || !phone) return;
    lenis?.stop();
    return () => lenis?.start();
  }, [chatOpen, phone, lenis]);

  // Keep the sheet above the on-screen keyboard.
  useEffect(() => {
    const v = window.visualViewport;
    if (!chatOpen || !phone || !v) { setVv(null); return; }
    const on = () => setVv({ h: Math.round(v.height), b: Math.max(0, Math.round(window.innerHeight - v.height - v.offsetTop)) });
    on();
    v.addEventListener("resize", on);
    v.addEventListener("scroll", on);
    return () => { v.removeEventListener("resize", on); v.removeEventListener("scroll", on); };
  }, [chatOpen, phone]);

  // Focus moves into the chat when it opens, and back to the launcher when the visitor closes it.
  useEffect(() => {
    if (chatOpen) {
      const id = window.setTimeout(() => {
        if (window.matchMedia("(pointer: fine)").matches) field.current?.focus({ preventScroll: true });
        else panel.current?.focus({ preventScroll: true });
      }, 80);
      return () => window.clearTimeout(id);
    }
    if (returnFocus.current) {
      returnFocus.current = false;
      const id = window.setTimeout(() => launcher.current?.focus({ preventScroll: true }), 60);
      return () => window.clearTimeout(id);
    }
  }, [chatOpen]);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [msgs, typing, chips, chatOpen, reduce]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      minimise();
      return;
    }
    // On phones the sheet is modal: Tab cycles inside it.
    if (e.key === "Tab" && phone && panel.current) {
      const els = [...panel.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled])")].filter((x) => x.offsetParent !== null);
      if (!els.length) return;
      const first = els[0], last = els[els.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };

  const asked = msgs.some((m) => m.from === "user");
  const wa = whatsappFor({ pageProduct });
  const sheet = phone && vv ? { height: vv.h - 10, bottom: vv.b } : undefined;

  return (
    <>
      <ChatLauncher ref={launcher} hidden={chatOpen} unread={unread} raised={onProduct} onOpen={() => openChat("menu")} />

      <AnimatePresence>
        {chatOpen && phone && (
          <motion.div
            key="chat-scrim"
            aria-hidden
            onClick={() => minimise()}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="fixed inset-0 z-[84] bg-ink/35"
          />
        )}
        {chatOpen && (
          <motion.div
            key="chat-panel"
            ref={panel}
            role="dialog"
            aria-modal={phone || undefined}
            aria-labelledby="chat-title"
            aria-describedby="chat-subtitle"
            tabIndex={-1}
            data-lenis-prevent
            onKeyDown={onKeyDown}
            initial={reduce ? { opacity: 0 } : phone ? { y: "100%" } : { opacity: 0, y: 20, scale: 0.97 }}
            animate={reduce ? { opacity: 1 } : phone ? { y: 0 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : phone ? { y: "100%" } : { opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: reduce ? 0.18 : phone ? 0.5 : 0.42, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: "100% 100%", ...sheet }}
            className="fixed inset-x-0 bottom-0 z-[85] flex h-[calc(100svh-10px)] flex-col overflow-hidden border-t border-line bg-paper shadow-[0_-24px_60px_-30px_rgba(42,27,20,0.45)] outline-none sm:inset-x-auto sm:bottom-6 sm:right-6 sm:h-[min(680px,calc(100svh-3rem))] sm:w-[400px] sm:border sm:shadow-[0_40px_90px_-40px_rgba(42,27,20,0.45)] md:bottom-8 md:right-8 md:h-[min(700px,calc(100svh-4rem))] md:w-[412px]"
          >
            <header className="relative shrink-0 border-b border-line bg-champagne">
              <span aria-hidden className="stripes block h-[5px] [--stripe:5px]" />
              <div className="flex items-center gap-3.5 py-3.5 pl-4 pr-2.5 sm:pl-5">
                <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink ring-1 ring-gold/70">
                  <Image src="/brand/emblem.webp" alt="" width={265} height={289} sizes="48px" quality={90} className="h-6 w-auto" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 id="chat-title" className="font-display text-[1.3rem] leading-tight text-ink">{copy.title}</h2>
                  <p id="chat-subtitle" className="text-pretty text-[0.72rem] leading-snug text-muted">{ai ? copy.subtitleAi : copy.subtitle}</p>
                </div>
                <HeadButton label="Minimise chat" title="Minimise (keeps this chat)" onClick={() => minimise()}><MinusIcon size={18} /></HeadButton>
                <HeadButton label="Close chat" title="Close (ends this chat)" onClick={end}><CloseIcon size={18} /></HeadButton>
              </div>
            </header>

            <div ref={scroller} className="flex-1 overflow-y-auto overscroll-contain bg-paper px-4 py-5">
              <div role="log" aria-live="polite" aria-relevant="additions" aria-label="Conversation" className="space-y-3">
                {msgs.map((m) => (
                  <motion.div
                    key={m.id}
                    initial={m.id <= restoredUpTo.current || reduce ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <ChatMessage m={m} find={find} onNavigate={() => minimise(false)} />
                  </motion.div>
                ))}
              </div>
              {typing && (
                <div role="status" className="mt-3 flex w-fit items-center gap-1.5 border border-line bg-porcelain px-4 py-3.5">
                  <span className="sr-only">Meraki Blends is typing</span>
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      aria-hidden
                      className="h-1.5 w-1.5 rounded-full bg-gold"
                      animate={reduce ? { opacity: 0.7 } : { y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
                      transition={reduce ? undefined : { duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
                    />
                  ))}
                </div>
              )}
              {chips.length > 0 && !typing && (
                <div role="group" aria-label="Suggested replies" className="flex flex-wrap justify-end gap-2 pt-4">
                  {chips.map((c, i) => (
                    <motion.button
                      key={`${c.label}-${i}`}
                      type="button"
                      initial={reduce ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04, duration: 0.35 }}
                      onClick={() => pick(c)}
                      className="border border-line-strong bg-paper px-4 py-2 text-[0.82rem] text-ink transition-colors duration-500 hover:border-ink hover:bg-ink hover:text-paper focus-visible:border-ink focus-visible:bg-ink focus-visible:text-paper"
                    >
                      {c.label}
                    </motion.button>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={send} className="shrink-0 border-t border-line bg-porcelain px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
              {!asked && examples.length > 0 && (
                // py-1 leaves room for the focus outline, which a scrolling row would otherwise clip
                <div className="no-scrollbar -mx-4 mb-1.5 flex items-center gap-2 overflow-x-auto px-4 py-1">
                  <span className="shrink-0 text-[0.58rem] font-semibold uppercase tracking-[0.22em] text-faint">Try</span>
                  {examples.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void ask(q)}
                      className="shrink-0 whitespace-nowrap border border-line bg-paper px-3 py-1.5 text-[0.74rem] text-ink-soft transition-colors duration-500 hover:border-ink hover:text-ink focus-visible:border-ink"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
              {/* The box shows focus (as the site's .field-box does); the global outline is kept off the input and drawn inside Send. */}
              <div className="flex items-center border border-line-strong bg-paper pl-4 transition-[border-color,box-shadow] duration-500 focus-within:border-ink focus-within:shadow-[0_0_0_3px_rgb(166_128_63/0.14)]">
                <input
                  ref={field}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={copy.placeholder}
                  aria-label={copy.placeholder}
                  maxLength={300}
                  autoComplete="off"
                  enterKeyHint="send"
                  style={{ outline: "none" }}
                  className="h-12 min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-faint sm:text-sm"
                />
                <button
                  type="submit"
                  aria-label="Send"
                  disabled={!input.trim()}
                  style={{ outlineOffset: -5, outlineColor: "var(--color-gold-light)" }}
                  className="grid h-12 w-12 shrink-0 place-items-center bg-ink text-paper transition-colors duration-500 hover:bg-burgundy focus-visible:bg-burgundy disabled:opacity-40"
                >
                  <SendIcon size={16} />
                </button>
              </div>
              <a href={wa} target="_blank" rel="noopener noreferrer" className="mt-2.5 flex items-center justify-center gap-2 text-[0.74rem] text-muted transition-colors hover:text-ink focus-visible:text-ink">
                <WhatsAppIcon size={14} className="text-[#1f9d55]" /> {copy.personLink}
              </a>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function HeadButton({ label, title, onClick, children }: { label: string; title: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={title}
      className={clsx(
        "grid h-10 w-10 shrink-0 place-items-center border border-transparent text-ink transition-colors duration-500",
        "hover:border-line-strong hover:bg-paper focus-visible:bg-paper",
      )}
    >
      {children}
    </button>
  );
}
