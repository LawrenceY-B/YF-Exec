"use client";

import { cardClass, inputClass, primaryButton } from "@/components/admin/admin-ui";
import { TabletOnly } from "@/components/admin/tablet-only";
import { SplitChars } from "@/components/motion/split-chars";
import { ThemeToggle } from "@/components/site-header";
import { EASE_OUT, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { sendSignInCode, verifySignInCode } from "@/services/api/admin.api";
import { isStaff, useAdminSession } from "@/store/admin-session.store";
import { ArrowLeftIcon, ArrowRightIcon, HourglassIcon, LoaderCircleIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

const RESEND_SECONDS = 30;

function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { signIn, signOut, isValid, user, hydrated, expired } = useAdminSession();

  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<{ name?: string } | null>(params.get("denied") ? {} : null);
  const [cooldown, setCooldown] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (hydrated && isValid() && isStaff(user?.role)) router.replace("/admin");
  }, [hydrated, isValid, user, router]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap
        .timeline({ defaults: { ease: EASE_OUT } })
        .from("[data-char]", { yPercent: 115, duration: 1.2, stagger: 0.03 })
        .from("[data-fade]", { y: 24, autoAlpha: 0, duration: 1, stagger: 0.08 }, "-=0.9");
    },
    { scope: root }
  );

  const requestCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!email.trim()) return setError("Enter your email address");
    setBusy(true);
    setError(null);
    try {
      await sendSignInCode(email.trim());
      setStep("code");
      setCode("");
      setCooldown(RESEND_SECONDS);
      setTimeout(() => codeRef.current?.focus(), 50);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send the code");
    } finally {
      setBusy(false);
    }
  };

  const verify = async (value = code) => {
    if (value.length !== 6) return setError("Enter the 6-digit code from your email");
    setBusy(true);
    setError(null);
    try {
      const token = await verifySignInCode(email.trim(), value);
      const session = signIn(token);
      if (!isStaff(session?.role)) {
        signOut();
        setPending({ name: session?.name.split(" ")[0] });
        return;
      }
      router.replace("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "That code didn't work");
      setCode("");
      codeRef.current?.focus();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div ref={root} className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col justify-between px-5 pt-6 pb-10 md:px-10">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-3">
            <Image src="/images/logo.png" alt="" width={32} height={32} />
            <span className="text-eyebrow">LIC Youth Fellowship</span>
          </span>
          <span className="lg:hidden">
            <ThemeToggle />
          </span>
        </div>
        <h1 className="mt-16 text-[clamp(3.5rem,9vw,8.5rem)] leading-[0.85] font-semibold tracking-[-0.05em] lg:mt-0">
          <SplitChars text="Exec" />
          <br />
          <span className="font-display text-ember font-normal italic">
            <SplitChars text="sign in" />
          </span>
        </h1>
        <p data-fade className="text-muted-foreground mt-6 max-w-sm text-sm leading-relaxed">
          Manage camp registration forms, publish them when registration opens, and keep an eye on sign-ups.
        </p>
      </div>

      <div className="flex items-center justify-center px-5 pb-16 md:px-10 lg:pb-0">
        <div data-fade className={cn(cardClass, "w-full max-w-md p-6 md:p-10")}>
          <div className="mb-8 hidden justify-end lg:flex">
            <ThemeToggle />
          </div>

          {expired && !error ? (
            <p className="bg-ember/10 text-foreground mb-6 rounded-2xl px-4 py-3 text-sm">
              Your session ended. Sign in again to continue.
            </p>
          ) : null}

          {pending ? (
            <div role="status">
              <span className="border-ember text-ember grid size-12 place-items-center rounded-full border">
                <HourglassIcon className="size-5" />
              </span>
              <h2 className="font-display mt-5 text-4xl leading-tight">
                {pending.name ? `Almost there, ${pending.name}` : "Waiting for approval"}
              </h2>
              <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                Your account is set up, but a super admin still needs to give it exec access. Let them know you&apos;ve
                signed up, then sign in again once they&apos;ve approved you.
              </p>
              <button
                type="button"
                onClick={() => {
                  setPending(null);
                  setStep("email");
                  setCode("");
                }}
                className={cn(primaryButton, "mt-8 h-12 w-full text-base")}
              >
                Back to sign in
              </button>
            </div>
          ) : step === "email" ? (
            <form onSubmit={requestCode} noValidate>
              <label htmlFor="email" className="text-eyebrow text-muted-foreground">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={cn(inputClass, "mt-3")}
              />
              <p className="text-muted-foreground mt-3 text-xs">
                We&apos;ll email you a 6-digit code. No password needed.
              </p>
              {error ? (
                <p role="alert" className="text-destructive mt-4 text-sm">
                  {error}
                </p>
              ) : null}
              <button type="submit" disabled={busy} className={cn(primaryButton, "mt-8 h-14 w-full text-base")}>
                {busy ? <LoaderCircleIcon className="size-4 animate-spin" /> : null}
                Send code
                {!busy ? <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" /> : null}
              </button>
              <p className="text-muted-foreground mt-5 text-center text-sm">
                New to the exec?{" "}
                <Link href="/admin/sign-up" className="text-ember font-medium underline-offset-4 hover:underline">
                  Create an account
                </Link>
              </p>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                verify();
              }}
              noValidate
            >
              <button
                type="button"
                onClick={() => {
                  setStep("email");
                  setError(null);
                }}
                className="text-muted-foreground hover:text-foreground mb-6 inline-flex items-center gap-1.5 text-sm"
              >
                <ArrowLeftIcon className="size-4" /> {email}
              </button>
              <label htmlFor="code" className="text-eyebrow text-muted-foreground block">
                6-digit code
              </label>
              <input
                ref={codeRef}
                id="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={6}
                value={code}
                onChange={(e) => {
                  const next = e.target.value.replace(/\D/g, "").slice(0, 6);
                  setCode(next);
                  if (next.length === 6 && !busy) verify(next);
                }}
                placeholder="••••••"
                className={cn(inputClass, "mt-3 h-16 text-center font-mono text-2xl tracking-[0.6em]")}
              />
              <p className="text-muted-foreground mt-3 text-xs">
                Check your inbox. The code expires after 5 minutes.{" "}
                <button
                  type="button"
                  disabled={cooldown > 0 || busy}
                  onClick={() => requestCode()}
                  className="text-ember disabled:text-muted-foreground font-medium underline-offset-4 hover:underline disabled:no-underline"
                >
                  {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
                </button>
              </p>
              {error ? (
                <p role="alert" className="text-destructive mt-4 text-sm">
                  {error}
                </p>
              ) : null}
              <button type="submit" disabled={busy} className={cn(primaryButton, "mt-8 h-14 w-full text-base")}>
                {busy ? <LoaderCircleIcon className="size-4 animate-spin" /> : null}
                Sign in
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <TabletOnly>
      <Suspense>
        <SignInForm />
      </Suspense>
    </TabletOnly>
  );
}
