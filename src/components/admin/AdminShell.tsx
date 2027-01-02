"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { BACKEND_LIVE } from "@/lib/api";
import { adminSignIn, adminSignOut, getAdminSession, type AdminSession } from "@/lib/admin";
import { Field, Notice, Spinner } from "../account/Field";
import { ArrowRight, CloseIcon, MenuIcon } from "../ui/Icons";

const NAV = [
  { title: null, links: [{ href: "/admin", label: "Overview" }] },
  { title: "Customers", links: [{ href: "/admin/orders", label: "Orders" }, { href: "/admin/enquiries", label: "Enquiries" }] },
  { title: "Shop", links: [{ href: "/admin/products", label: "Products & prices" }, { href: "/admin/coupons", label: "Coupons" }, { href: "/admin/shipping", label: "Shipping & COD" }, { href: "/admin/reports", label: "Report" }] },
  { title: "Website", links: [{ href: "/admin/home", label: "Home page" }, { href: "/admin/pictures", label: "Page pictures" }, { href: "/admin/fonts", label: "Fonts" }] },
];
const LINKS = NAV.flatMap((g) => g.links);

const AdminContext = createContext<{ email: string }>({ email: "" });
export const useAdmin = () => useContext(AdminContext);

/**
 * The admin portal's frame: it signs the admin in, checks the account is on the admin list, and draws the
 * side menu. The checks here only decide what to show: the database itself refuses non-admins.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AdminSession | "loading">("loading");
  const [error, setError] = useState<string | null>(null);

  const check = useCallback(async () => {
    if (!BACKEND_LIVE) return setSession(null);
    try {
      setSession(await getAdminSession());
    } catch (e) {
      setError((e as Error).message);
      setSession(null);
    }
  }, []);
  useEffect(() => { void check(); }, [check]);

  if (session === "loading")
    return (
      <Frame>
        <div className="flex items-center gap-3 text-sm text-muted" role="status"><Spinner /> Opening the admin portal…</div>
      </Frame>
    );

  if (!BACKEND_LIVE)
    return (
      <Frame>
        <Notice tone="info">This copy of the website is not connected to the store database, so the admin portal is off here. Open it on the live website.</Notice>
      </Frame>
    );

  if (!session) return <SignIn onDone={setSession} startError={error} />;

  if (!session.isAdmin)
    return (
      <Frame>
        <p className="eyebrow">Admin portal</p>
        <h1 className="display mt-4 text-[2.4rem] leading-tight">This account is not an admin</h1>
        <p className="mt-4 text-ink-soft">
          You are signed in as <strong className="text-ink">{session.email}</strong>. Only the store&apos;s admin accounts can open this portal.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button onClick={async () => { await adminSignOut(); setSession(null); }} className="btn btn-primary">Sign in with another account</button>
          <Link href="/" className="btn btn-outline">Back to the shop</Link>
        </div>
      </Frame>
    );

  return (
    <AdminContext.Provider value={{ email: session.email }}>
      <Portal email={session.email} onSignOut={async () => { await adminSignOut(); setSession(null); }}>{children}</Portal>
    </AdminContext.Provider>
  );
}

/** A centred card on the champagne ground, for sign-in and notices. */
function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center bg-champagne/60 px-5 py-16">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Image src="/brand/logo.webp" alt="Meraki Blends" width={779} height={529} className="h-24 w-auto" priority />
        </div>
        <div className="panel relative bg-paper p-8 sm:p-10">
          <span aria-hidden className="stripes stripe-band absolute inset-x-0 top-0" />
          <div className="pt-2">{children}</div>
        </div>
      </div>
    </div>
  );
}

function SignIn({ onDone, startError }: { onDone: (s: AdminSession) => void; startError: string | null }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(startError);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      onDone(await adminSignIn(email, password));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Frame>
      <p className="eyebrow">Admin portal</p>
      <h1 className="display mt-4 text-[2.4rem] leading-tight">Welcome <em className="text-gold-deep">back</em></h1>
      <p className="mt-3 text-[0.95rem] text-ink-soft">Sign in with the store&apos;s admin account.</p>
      <form onSubmit={submit} className="mt-8 space-y-6">
        <Field label="Email" name="admin-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Password" name="admin-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <Notice tone="error">{error}</Notice>}
        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy ? <span className="flex items-center gap-3"><Spinner /> Signing in</span> : <>Sign in <ArrowRight size={15} /></>}
        </button>
      </form>
      <p className="mt-6 text-center text-[0.85rem] text-muted">
        <Link href="/account/forgot-password?next=/admin" className="ulink text-ink">Forgot password?</Link>
      </p>
    </Frame>
  );
}

function Portal({ email, onSignOut, children }: { email: string; onSignOut: () => void; children: React.ReactNode }) {
  const path = usePathname() ?? "/admin";
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path === href || path.startsWith(href + "/"));
  const [menu, setMenu] = useState(false); // phones and tablets: the menu opens under the bar
  useEffect(() => { setMenu(false); }, [path]);

  return (
    <div className="min-h-screen bg-porcelain/60 lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      {/* side menu (on phones and tablets, a bar that names the page, with a Menu button) */}
      <aside className="sticky top-0 z-40 flex flex-col border-b border-line bg-chocolate text-paper lg:h-screen lg:border-b-0">
        <div className="flex items-center justify-between gap-4 px-5 py-2.5 lg:block lg:px-7 lg:pb-3 lg:pt-7">
          <Link href="/admin" className="block" aria-label="Admin overview">
            <Image src="/brand/logo.webp" alt="Meraki Blends" width={779} height={529} className="h-12 w-auto lg:h-20" priority />
          </Link>
          <p className="min-w-0 flex-1 truncate text-[0.95rem] lg:hidden">{LINKS.find((l) => active(l.href))?.label}</p>
          <p className="hidden text-[0.6rem] font-semibold uppercase tracking-[0.3em] text-gold-light lg:mt-4 lg:block">Admin portal</p>
          <button type="button" onClick={() => setMenu((v) => !v)} aria-expanded={menu} aria-controls="admin-menu" className="flex min-h-11 items-center gap-2.5 border border-paper/25 px-4 text-[0.72rem] font-semibold uppercase tracking-[0.18em] lg:hidden">
            {menu ? <CloseIcon size={16} /> : <MenuIcon size={16} />} {menu ? "Close" : "Menu"}
          </button>
        </div>
        {/* on a short screen the menu scrolls by itself: the wheel moves it, not the page, and no bar shows */}
        <nav id="admin-menu" aria-label="Admin" data-lenis-prevent className={clsx("no-scrollbar min-h-0 overflow-y-auto overscroll-contain px-3 pb-5 max-lg:max-h-[calc(100dvh-4.5rem)] lg:block lg:flex-1 lg:px-4", !menu && "hidden")}>
          {NAV.map((g) => (
            <div key={g.title ?? "top"} className="pt-3">
              {g.title && <p className="px-4 pb-1 pt-2 text-[0.6rem] font-semibold uppercase tracking-[0.26em] text-gold-light/80">{g.title}</p>}
              {g.links.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={() => setMenu(false)}
                  aria-current={active(n.href) ? "page" : undefined}
                  className={clsx(
                    "relative flex items-center px-4 py-3 text-[0.95rem] tracking-[0.02em] transition-colors duration-300 lg:py-2.5 lg:text-[0.86rem]",
                    active(n.href) ? "bg-paper/10 text-paper" : "text-paper/70 hover:bg-paper/5 hover:text-paper",
                  )}
                >
                  {active(n.href) && <span aria-hidden className="absolute inset-y-2 left-0 w-0.5 bg-gold-light" />}
                  {n.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="hidden border-t border-paper/10 px-7 py-5 lg:block">
          <p className="truncate text-[0.78rem] text-paper/60" title={email}>{email}</p>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[0.72rem] uppercase tracking-[0.2em]">
            <Link href="/" target="_blank" className="text-gold-light hover:text-paper">View shop</Link>
            <button onClick={onSignOut} className="uppercase tracking-[0.2em] text-paper/70 hover:text-paper">Sign out</button>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <div className="mx-auto w-full max-w-6xl px-5 py-9 sm:px-8 lg:px-12 lg:py-12">{children}</div>
        <div className="flex items-center justify-between gap-4 border-t border-line px-5 py-5 text-[0.78rem] text-muted lg:hidden">
          <span className="truncate">{email}</span>
          <span className="flex gap-5">
            <Link href="/" target="_blank" className="ulink text-ink">View shop</Link>
            <button onClick={onSignOut} className="ulink text-ink">Sign out</button>
          </span>
        </div>
      </div>
    </div>
  );
}
