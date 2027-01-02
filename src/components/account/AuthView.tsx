"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import clsx from "clsx";
import { useStore } from "@/lib/store";
import { BACKEND_LIVE, GOOGLE_REDIRECT_FLAG, finishGoogleRedirect, requestSignUpCode, signIn, verifySignUp, type Account } from "@/lib/api";
import { forgotPasswordHref, nextAfterSignIn } from "@/lib/pendingCheckout";
import type { Profile } from "@/lib/types";
import { SplitText } from "../motion/SplitText";
import { Reveal } from "../motion/Reveal";
import { Parallax } from "../motion/Parallax";
import { useShow } from "../motion/useShow";
import { ArtImage } from "../ui/ArtImage";
import { PreviewNote as BackendPreviewNote } from "../ui/PreviewNote";
import { Eyebrow } from "../ui/SectionHeading";
import { ArrowLeft, ArrowRight } from "../ui/Icons";
import { Field, Notice, Spinner } from "./Field";
import { AvatarPicker } from "./AvatarPicker";
import { GoogleSignIn } from "./GoogleSignIn";

const ease = [0.22, 1, 0.36, 1] as const;
type Tab = "signin" | "create";

/** A link to the admin portal (/admin) shows on this page only when its address is set (NEXT_PUBLIC_ADMIN_URL). */
const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL;

export const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());

export function validateProfile(p: Profile): Partial<Record<keyof Profile, string>> {
  const err: Partial<Record<keyof Profile, string>> = {};
  if (!p.full_name.trim()) err.full_name = "Please enter your full name.";
  if (p.mobile.replace(/\D/g, "").length < 10) err.mobile = "Enter a mobile number of at least 10 digits.";
  if (!p.address_line1.trim()) err.address_line1 = "Please enter address line 1.";
  if (!p.city.trim()) err.city = "Please enter your city.";
  if (!p.state.trim()) err.state = "Please enter your state.";
  if (!/^\d{6}$/.test(p.pincode.trim())) err.pincode = "Enter a valid 6-digit PIN code.";
  return err;
}

export const emptyProfile: Profile = {
  full_name: "", mobile: "", address_line1: "", address_line2: "", city: "", state: "", pincode: "", country: "India", avatar_url: null,
};

/**
 * The account pages' frame: a portrait of one of the perfumes on the left, held in place
 * while the form scrolls (lg and up), and the form on paper to its right. On phones and tablets
 * the picture becomes a wide band above the form, drawn from `wide`: the same scene as a
 * panorama, so the band shows the whole bottle, cap included, instead of a close crop.
 * Both pictures must show the same scene: they share one alt text.
 */
export function AuthShell({ image, wide, alt, plate, children }: { image: string; wide: string; alt: string; plate: string; children: ReactNode }) {
  return (
    <section className="relative overflow-x-clip">
      <div className="container-lux grid gap-12 pb-24 pt-6 md:gap-14 md:pt-10 lg:grid-cols-12 lg:gap-x-10 lg:pb-32">
        <div className="relative lg:col-span-5">
          <div className="lg:sticky lg:top-[7.25rem]">
            <div className="frame-marks">
              <div
                style={{ "--shut": "inset(0 100% 0 0)", "--open": "1.1s" } as CSSProperties}
                className="curtain relative h-[58vw] max-h-[400px] min-h-[220px] overflow-hidden sm:h-[46vw] lg:h-[calc(100svh-13rem)] lg:max-h-[820px] lg:min-h-[520px]"
              >
                <Parallax speed={0.05} className="absolute inset-0">
                  <div className="relative h-full w-full scale-[1.1] bg-champagne">
                    <ArtImage
                      desktop={image}
                      tablet={wide}
                      mobile={wide}
                      alt={alt}
                      priority
                      sizes="(min-width: 1024px) 60vw, (min-width: 640px) 104vw, 130vw"
                      className="img-develop object-[50%_30%]"
                    />
                  </div>
                </Parallax>
                {/* a paper plate cut into the corner of the picture, like a gallery label */}
                <div className="absolute bottom-0 left-0 bg-paper pr-6 pt-4 sm:pr-9 sm:pt-5">
                  <span aria-hidden className="stripes mb-3.5 block h-[5px] w-20 [--stripe:3px]" />
                  <p className="eyebrow">{plate}</p>
                  <p className="mt-1.5 font-display text-[1.45rem] italic leading-none text-gold-deep sm:text-[1.85rem]">Crafted with soul</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="min-w-0 lg:col-span-6 lg:col-start-7 lg:py-4">{children}</div>
      </div>
    </section>
  );
}

/**
 * After any sign-in: keep the account, say so, and go on to the page in `?next=` (back to checkout
 * when the visitor came from Buy now), else My account.
 */
function useFinishSignIn() {
  const { setAccount, toast } = useStore();
  const router = useRouter();
  return useCallback((acc: Account) => {
    setAccount(acc);
    const first = acc.profile.full_name.trim().split(/\s+/)[0];
    toast({ title: "Signed in", body: first ? `Welcome, ${first}.` : "Welcome to Meraki Blends." });
    router.replace(nextAfterSignIn());
  }, [setAccount, toast, router]);
}

export function AuthView() {
  const { ready, account } = useStore();
  const router = useRouter();
  const finish = useFinishSignIn();
  const [tab, setTab] = useState<Tab>("signin");
  const leaving = useRef(false);

  // Already signed in, or just back from Google's redirect sign-in: move on.
  useEffect(() => {
    if (!ready || !account || leaving.current) return;
    leaving.current = true;
    if (sessionStorage.getItem(GOOGLE_REDIRECT_FLAG)) {
      sessionStorage.removeItem(GOOGLE_REDIRECT_FLAG);
      void finishGoogleRedirect().then((a) => finish(a ?? account), () => finish(account));
    } else {
      router.replace(nextAfterSignIn());
    }
  }, [ready, account, router, finish]);

  return (
    <AuthShell
      image="/images/editorial/scarlet.webp"
      wide="/images/page-hero/scarlet-mid.webp"
      alt="A bottle of Scarlet, its striped label tied with a red bow, among white flowers under a summer sky"
      plate="Meraki Blends"
    >
      <div className="mx-auto w-full max-w-[620px] lg:mx-0">
        <Reveal><Eyebrow>My account</Eyebrow></Reveal>
        <SplitText
          key={tab}
          as="h1"
          immediate
          delay={0.1}
          text={tab === "signin" ? "Welcome *back*" : "Create your *account*"}
          className="display t-1 mt-7 text-balance"
        />
        <Reveal delay={0.25}>
          <p className="lead mt-6 max-w-lg">Sign in to save your wishlist, manage your profile &amp; address, and see order history after you pay.</p>
        </Reveal>

        {/* Tabs: a square, two-part switch; the ink block slides to the chosen side. */}
        <Reveal delay={0.35}>
          <div role="tablist" aria-label="Sign in or create account" className="mt-11 grid grid-cols-2 border border-line-strong p-1">
            {([["signin", "Sign in"], ["create", "Create account"]] as const).map(([k, l]) => (
              <button
                key={k}
                role="tab"
                aria-selected={tab === k}
                onClick={() => setTab(k)}
                className={clsx(
                  "relative isolate h-12 text-[0.66rem] font-semibold uppercase tracking-[0.26em] transition-colors duration-500",
                  tab === k ? "text-paper" : "text-ink-soft hover:text-ink",
                )}
              >
                {tab === k && <motion.span layoutId="auth-tab" className="absolute inset-0 -z-10 bg-ink" transition={{ duration: 0.65, ease: [0.76, 0, 0.24, 1] }} />}
                {l}
              </button>
            ))}
          </div>
        </Reveal>

        <div className="pt-11">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.55, ease }}
            >
              {tab === "signin" ? <SignInForm /> : <CreateAccount />}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-16 grid gap-6 border-t border-line pt-8 sm:grid-cols-2 sm:items-start">
          <Link href="/shop" className="link-lux self-start justify-self-start"><ArrowLeft size={14} /> Continue shopping</Link>
          {ADMIN_URL && (
            <div className="sm:text-right">
              {/* A separate app: a full page load, no prefetch. */}
              <a href={ADMIN_URL} className="text-[0.66rem] font-semibold uppercase tracking-[0.24em] text-ink-soft underline-offset-4 transition-colors hover:text-ink hover:underline">Store admin</a>
              <p className="mt-1.5 text-[0.78rem] text-muted sm:ml-auto sm:max-w-[18rem]">Store admin access is restricted to authorised team accounts.</p>
            </div>
          )}
        </div>
      </div>
    </AuthShell>
  );
}

/* ---------------- Google (GoogleSignIn.tsx) ---------------- */

/** A hairline with a word in the middle, between Google and the email form. */
function OrRule({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-4" role="separator">
      <span aria-hidden className="h-px flex-1 bg-line" />
      <span className="text-[0.62rem] font-semibold uppercase tracking-[0.26em] text-muted">{children}</span>
      <span aria-hidden className="h-px flex-1 bg-line" />
    </div>
  );
}

/* ---------------- Sign in ---------------- */

function SignInForm() {
  const finish = useFinishSignIn();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [forgotHref, setForgotHref] = useState("/account/forgot-password");
  useEffect(() => setForgotHref(forgotPasswordHref()), []); // the address's `?next=` is only known in the browser

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: typeof errors = {};
    if (!emailOk(email)) err.email = "Please enter a valid email address.";
    if (!password) err.password = "Please enter your password.";
    setErrors(err);
    if (Object.keys(err).length) return;
    setBusy(true);
    setFormError(null);
    try {
      finish(await signIn(email, password));
    } catch (x) {
      setFormError((x as Error).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-8">
      <GoogleSignIn context="signin" onSignedIn={finish} rule={<OrRule>or sign in with email</OrRule>} />
      <Field label="Email" name="signin-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
      <div>
        <Field label="Password" name="signin-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
        <div className="mt-3.5 flex justify-end">
          <Link href={forgotHref} className="text-[0.82rem] text-ink-soft underline decoration-gold-light underline-offset-4 transition-colors hover:text-ink hover:decoration-gold">Forgot password?</Link>
        </div>
      </div>
      <AnimatePresence>{formError && <Notice tone="error">{formError}</Notice>}</AnimatePresence>
      <button type="submit" disabled={busy} className="btn btn-primary w-full">
        {busy ? <><Spinner /> Signing in</> : <>Sign in <ArrowRight size={15} /></>}
      </button>
      <BackendPreviewNote>
        Until the store&apos;s backend is connected, accounts are kept in this browser only: sign in with an account created here.
      </BackendPreviewNote>
    </form>
  );
}

/* ---------------- Create account ---------------- */

/** A hairline rule between groups of fields. */
function Rule() {
  return <span aria-hidden className="block h-px w-full bg-line" />;
}

function CreateAccount() {
  const finish = useFinishSignIn();
  const [step, setStep] = useState<"details" | "code" | "link">("details");
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resent, setResent] = useState(false);
  const [useLink, setUseLink] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const show = useShow();
  // each step takes the last one's place, and the long form's button is at its foot: go to where the step starts
  const goTo = (s: typeof step) => {
    setStep(s);
    show(() => box.current, { need: 320, wide: true });
  };

  const set = (k: keyof Profile) => (e: React.ChangeEvent<HTMLInputElement>) => setProfile({ ...profile, [k]: e.target.value });

  const validate = () => {
    const err: Record<string, string> = { ...validateProfile(profile) } as Record<string, string>;
    if (!emailOk(email)) err.email = "Please enter a valid email address.";
    if (password.length < 6) err.password = "Password must be at least 6 characters.";
    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const sendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }
    setBusy(true);
    try {
      await requestSignUpCode(email, profile); // the same email carries the code and a sign-in link
    } catch (x) {
      setBusy(false);
      setErrors({ email: (x as Error).message });
      return;
    }
    setBusy(false);
    goTo(useLink ? "link" : "code");
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setCodeError(null);
    try {
      // The photo is attached once the email is verified.
      finish(await verifySignUp(email, password, code.trim(), { ...profile, avatar_url: avatar }));
    } catch (x) {
      setCodeError((x as Error).message);
      setBusy(false);
    }
  };

  const resend = async () => {
    setResent(false);
    setCodeError(null);
    try {
      await requestSignUpCode(email, profile);
      setResent(true);
    } catch (x) {
      setCodeError((x as Error).message);
    }
  };

  return (
    <div ref={box}>
      <AnimatePresence mode="wait">
        {step === "details" && (
          <motion.form key="details" onSubmit={sendCode} noValidate initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.45, ease }} className="space-y-10">
            <GoogleSignIn context="signup" onSignedIn={finish} rule={<OrRule>or create an account with email</OrRule>} />
            <div className="border border-line bg-porcelain p-5 sm:p-6">
              <AvatarPicker value={avatar} name={profile.full_name} onChange={setAvatar} size={76} label="Profile photo (optional)" hint="JPG, PNG or WebP, up to 2 MB. Uploaded after your email is verified." />
            </div>

            <div className="grid gap-8 sm:grid-cols-2">
              <Field className="sm:col-span-2" label="Full name" name="full_name" autoComplete="name" value={profile.full_name} onChange={set("full_name")} error={errors.full_name} />
              <Field className="sm:col-span-2" label="Mobile (WhatsApp / SMS)" name="mobile" type="tel" inputMode="tel" autoComplete="tel" placeholder="e.g. 9876543210" value={profile.mobile} onChange={set("mobile")} error={errors.mobile} />
            </div>

            <fieldset>
              <legend className="mb-8 flex w-full items-center gap-4">
                <span className="eyebrow shrink-0">Delivery address</span>
                <span aria-hidden className="h-px flex-1 bg-line" />
              </legend>
              <div className="grid gap-8 sm:grid-cols-2">
                <Field className="sm:col-span-2" label="Address line 1" name="address_line1" autoComplete="address-line1" placeholder="House / flat, street" value={profile.address_line1} onChange={set("address_line1")} error={errors.address_line1} />
                <Field className="sm:col-span-2" label="Address line 2 (optional)" name="address_line2" autoComplete="address-line2" value={profile.address_line2} onChange={set("address_line2")} />
                <Field label="City" name="city" autoComplete="address-level2" value={profile.city} onChange={set("city")} error={errors.city} />
                <Field label="State" name="state" autoComplete="address-level1" value={profile.state} onChange={set("state")} error={errors.state} />
                <Field label="PIN code" name="pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} value={profile.pincode} onChange={set("pincode")} error={errors.pincode} />
                <Field label="Country" name="country" autoComplete="country-name" value={profile.country} onChange={set("country")} />
              </div>
            </fieldset>

            <div className="space-y-8">
              <Rule />
              <div className="grid gap-8 sm:grid-cols-2">
                <Field label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
                <Field label="Password" name="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} hint="At least 6 characters." />
              </div>
            </div>

            <div className="space-y-5">
              <button type="submit" disabled={busy} className="btn btn-primary w-full">
                {busy ? <><Spinner /> Sending</> : useLink ? "Send confirmation link" : "Send verification code"}
              </button>
              <p className="text-center text-[0.86rem] text-ink-soft">
                {useLink ? (
                  <>Prefer a code instead? <button type="button" onClick={() => setUseLink(false)} className="text-ink underline decoration-gold-light underline-offset-4 transition-colors hover:decoration-gold">Register with a verification code</button></>
                ) : (
                  <>Prefer a confirmation link instead of a code? <button type="button" onClick={() => setUseLink(true)} className="text-ink underline decoration-gold-light underline-offset-4 transition-colors hover:decoration-gold">Register with email link</button></>
                )}
              </p>
            </div>
          </motion.form>
        )}

        {step === "code" && (
          <motion.form key="code" onSubmit={verify} noValidate initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.5, ease }} className="space-y-8">
            <h2 className="display t-3 text-balance">Enter the code sent to <span className="italic text-gold-deep [overflow-wrap:anywhere]">{email}</span></h2>
            <Field
              variant="box"
              label="Verification code (6 or 8 digits)"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={8}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              error={codeError}
              className="max-w-sm [&_input]:py-3.5 [&_input]:font-display [&_input]:text-[2.1rem] [&_input]:tracking-[0.42em]"
            />
            <PreviewNote />
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={busy || !code} className="btn btn-primary">{busy ? <><Spinner /> Verifying</> : "Verify & create account"}</button>
              <button type="button" onClick={() => { goTo("details"); setCode(""); setCodeError(null); }} className="btn btn-outline"><ArrowLeft size={14} /> Back</button>
              <button type="button" onClick={resend} className="px-3 text-[0.66rem] font-semibold uppercase tracking-[0.24em] text-gold-deep underline-offset-[6px] hover:underline">Resend code</button>
            </div>
            <AnimatePresence>{resent && <Notice tone="success">A new code is on its way to {email}.</Notice>}</AnimatePresence>
          </motion.form>
        )}

        {step === "link" && (
          <motion.div key="link" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.5, ease }} className="space-y-7">
            <h2 className="display t-3">Check your inbox</h2>
            <p className="lead">We send a confirmation link to <span className="text-ink">{email}</span>. Open it to finish creating your account.</p>
            {!BACKEND_LIVE && <Notice tone="info"><strong className="font-semibold text-ink">Preview only:</strong> emails are not sent until the store&apos;s backend is connected. Use a verification code to try sign-up now.</Notice>}
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => { setUseLink(false); goTo("code"); }} className="btn btn-primary">Use a code instead</button>
              <button type="button" onClick={() => goTo("details")} className="btn btn-outline"><ArrowLeft size={14} /> Back</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function PreviewNote() {
  return <BackendPreviewNote>Until the store&apos;s backend is connected, no email is sent and any 6-digit code works.</BackendPreviewNote>;
}
