"use client";

import { cardClass, inputClass, primaryButton } from "@/components/admin/admin-ui";
import { SplitChars } from "@/components/motion/split-chars";
import { ThemeToggle } from "@/components/site-header";
import { EASE_OUT, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { registerExec } from "@/services/api/admin.api";
import { ArrowRightIcon, CheckIcon, LoaderCircleIcon, MailIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";

type Fields = { name: string; email: string; phone: string };

const normalisePhone = (phone: string) => phone.replace(/[\s()-]/g, "");

function validate({ name, email, phone }: Fields) {
  const errors: Partial<Record<keyof Fields, string>> = {};
  const trimmed = name.trim();
  if (trimmed.length < 3) errors.name = "Enter your full name";
  else if (trimmed.length > 30) errors.name = "Keep it to 30 characters";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = "Enter a valid email address";
  if (!/^(?:\+233\d{9}|0\d{9})$/.test(normalisePhone(phone))) errors.phone = "Use a Ghana number, e.g. 024 123 4567";
  return errors;
}

const STEPS = [
  { title: "Verify your email", body: "Open the link we've just sent you." },
  { title: "Wait for approval", body: "A super admin will give your account exec access." },
  { title: "Sign in", body: "Use your email. We'll send you a code each time." },
];

export default function SignUpPage() {
  const root = useRef<HTMLDivElement>(null);
  const [fields, setFields] = useState<Fields>({ name: "", email: "", phone: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof Fields | "form", string>>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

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

  const set = (key: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setFields((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((x) => ({ ...x, [key]: undefined }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = validate(fields);
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await registerExec({
        name: fields.name.trim(),
        email: fields.email.trim(),
        phone: normalisePhone(fields.phone),
      });
      setDone(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Couldn't create your account";
      setErrors({
        form: /already in use/i.test(message)
          ? "That email or phone number already has an account. Try signing in instead."
          : message,
      });
    } finally {
      setBusy(false);
    }
  };

  const field = (key: keyof Fields, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={key} className="text-eyebrow text-muted-foreground">
        {label}
      </label>
      <input
        id={key}
        value={fields[key]}
        onChange={set(key)}
        aria-invalid={!!errors[key]}
        aria-describedby={errors[key] ? `${key}-error` : undefined}
        className={cn(inputClass, "mt-2", errors[key] && "border-destructive")}
        {...props}
      />
      {errors[key] ? (
        <p id={`${key}-error`} className="text-destructive mt-1.5 text-sm">
          {errors[key]}
        </p>
      ) : null}
    </div>
  );

  return (
    <div ref={root} className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col justify-between px-5 pt-6 pb-10 md:px-10">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <Image src="/images/logo.png" alt="" width={32} height={32} />
            <span className="text-eyebrow">LIC Youth Fellowship</span>
          </Link>
          <span className="lg:hidden">
            <ThemeToggle />
          </span>
        </div>
        <h1 className="mt-16 text-[clamp(3.5rem,9vw,8.5rem)] leading-[0.85] font-semibold tracking-[-0.05em] lg:mt-0">
          <SplitChars text="Join the" />
          <br />
          <span className="font-display text-ember font-normal italic">
            <SplitChars text="exec" />
          </span>
        </h1>
        <p data-fade className="text-muted-foreground mt-6 max-w-sm text-sm leading-relaxed">
          Create an account to help run camp registration. A super admin approves every new exec before they can sign
          in.
        </p>
      </div>

      <div className="flex items-center justify-center px-5 pb-16 md:px-10 lg:pb-0">
        <div data-fade className={cn(cardClass, "w-full max-w-md p-6 md:p-10")}>
          <div className="mb-6 hidden justify-end lg:flex">
            <ThemeToggle />
          </div>

          {done ? (
            <div role="status">
              <span className="border-ember text-ember grid size-12 place-items-center rounded-full border">
                <MailIcon className="size-5" />
              </span>
              <h2 className="font-display mt-5 text-4xl leading-tight">Check your email</h2>
              <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                We sent a verification link to <strong className="text-foreground">{fields.email.trim()}</strong>.
              </p>
              <ol className="mt-8 space-y-5">
                {STEPS.map((step, i) => (
                  <li key={step.title} className="flex gap-4">
                    <span
                      className={cn(
                        "grid size-8 shrink-0 place-items-center rounded-full text-sm font-medium",
                        i === 0 ? "bg-foreground text-background" : "bg-foreground/5 text-muted-foreground"
                      )}
                    >
                      {i + 1}
                    </span>
                    <span>
                      <span className="block text-sm font-medium">{step.title}</span>
                      <span className="text-muted-foreground block text-sm">{step.body}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <Link
                href="/admin/sign-in"
                className="text-muted-foreground hover:text-foreground mt-8 inline-block text-sm underline-offset-4 hover:underline"
              >
                Back to sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="space-y-5">
              {field("name", "Full name", { autoComplete: "name", autoFocus: true, placeholder: "Ama Mensah" })}
              {field("email", "Email", {
                type: "email",
                autoComplete: "email",
                inputMode: "email",
                placeholder: "you@example.com",
              })}
              {field("phone", "Phone", {
                type: "tel",
                autoComplete: "tel",
                inputMode: "tel",
                placeholder: "024 123 4567",
              })}

              {errors.form ? (
                <p role="alert" className="bg-destructive/10 text-destructive rounded-2xl px-4 py-3 text-sm">
                  {errors.form}
                </p>
              ) : null}

              <button type="submit" disabled={busy} className={cn(primaryButton, "h-14 w-full text-base")}>
                {busy ? <LoaderCircleIcon className="size-4 animate-spin" /> : null}
                Create account
                {!busy ? <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" /> : null}
              </button>
              <p className="text-muted-foreground text-center text-sm">
                Already have an account?{" "}
                <Link href="/admin/sign-in" className="text-ember font-medium underline-offset-4 hover:underline">
                  Sign in
                </Link>
              </p>
            </form>
          )}

          {done ? null : (
            <p className="text-muted-foreground mt-6 flex items-start gap-2 text-xs">
              <CheckIcon className="mt-0.5 size-3.5 shrink-0" />
              Your details are only used to manage your exec account.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
