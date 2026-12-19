"use client";

import { Magnetic } from "@/components/motion/magnetic";
import { SplitChars } from "@/components/motion/split-chars";
import { EASE_OUT, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { useCampStepperStore } from "@/store/camp-stepper.store";
import { useCampStore } from "@/store/camp.store";
import { ArrowRightIcon, ArrowUpRightIcon, CheckIcon, CopyIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

const payment = {
  number: "024 866 8011",
  accountName: "Basil Mawufemor Kwame Baka",
  network: "MTN",
  amount: "₵200",
};

export default function SuccessPage() {
  const router = useRouter();
  const root = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);
  const resetStepper = useCampStepperStore((s) => s.resetStepper);
  const prospectusUrl = useCampStore((s) => s.campQuestionData?.prospectusUrl);
  const email = useCampStore((s) => s.campSubmissionData?.details.email);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap
        .timeline({ defaults: { ease: EASE_OUT } })
        .from("[data-ring]", { scale: 0.6, autoAlpha: 0, duration: 0.5 })
        .fromTo("[data-check]", { strokeDashoffset: 60 }, { strokeDashoffset: 0, duration: 0.4 }, "-=0.3")
        .from("[data-char]", { yPercent: 115, duration: 0.5, stagger: 0.02 }, "-=0.4")
        .from("[data-fade]", { y: 12, autoAlpha: 0, duration: 0.4, stagger: 0.05 }, "-=0.4");
    },
    { scope: root }
  );

  const handleNewRegistration = () => {
    resetStepper();
    router.push("/camp-registration");
  };

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(payment.number.replace(/\s/g, ""));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section ref={root} className="flex min-h-svh flex-col justify-center px-5 pt-28 pb-12 md:px-10 md:pt-24">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-16">
        <div className="lg:col-span-6">
          <div className="flex items-center gap-4">
            <div
              data-ring
              className="border-ember text-ember grid size-12 shrink-0 place-items-center rounded-full border md:size-16"
            >
              <svg viewBox="0 0 24 24" className="size-6 md:size-7" fill="none" aria-hidden>
                <path
                  data-check
                  d="M5 12.5l4.5 4.5L19 7.5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="60"
                />
              </svg>
            </div>
            <h1 className="text-[clamp(3rem,10vw,8rem)] leading-[0.85] font-semibold tracking-[-0.05em]">
              <SplitChars text="You’re in." />
            </h1>
          </div>
          <p data-fade className="font-display text-ember mt-2 text-[clamp(1.75rem,4vw,3.25rem)] italic">
            See you at camp.
          </p>
        </div>

        <div
          data-fade
          className="border-ember/50 bg-card/80 w-full max-w-xl rounded-2xl border p-5 md:p-6 lg:col-span-6 lg:justify-self-end"
        >
          <p className="text-eyebrow text-ember">Next step · Pay your camp fee</p>
          <p className="mt-2 text-sm leading-relaxed">
            Send <span className="font-semibold">{payment.amount}</span> by Mobile Money to complete your registration.
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
            <div className="col-span-2">
              <dt className="text-eyebrow text-muted-foreground">Momo number</dt>
              <dd className="mt-1 flex items-center gap-3">
                <span className="text-2xl font-semibold tabular-nums">{payment.number}</span>
                <button
                  type="button"
                  onClick={copyNumber}
                  className="border-border hover:bg-foreground hover:text-background inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors"
                >
                  {copied ? <CheckIcon className="size-3.5" /> : <CopyIcon className="size-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-eyebrow text-muted-foreground">Account name</dt>
              <dd className="mt-1 font-medium">{payment.accountName}</dd>
            </div>
            <div>
              <dt className="text-eyebrow text-muted-foreground">Network</dt>
              <dd className="mt-1 font-medium">{payment.network}</dd>
            </div>
            <div>
              <dt className="text-eyebrow text-muted-foreground">Amount</dt>
              <dd className="mt-1 font-medium tabular-nums">{payment.amount}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div data-fade className="bg-foreground/80 mt-10 h-px w-full max-w-3xl" />

      <p data-fade className="text-muted-foreground mt-8 max-w-xl leading-relaxed">
        Your registration has been submitted. We’ve sent a confirmation email
        {email ? (
          <>
            {" "}
            to <span className="text-foreground font-medium">{email}</span>
          </>
        ) : null}{" "}
        with everything you need to know, including these payment details.
      </p>
      <p data-fade className="text-muted-foreground mt-3 max-w-xl text-sm leading-relaxed">
        Please check your inbox. If it isn’t there in a few minutes, look in your spam or promotions folder.
      </p>

      {prospectusUrl ? (
        <a
          data-fade
          href={prospectusUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-ember group mt-4 inline-flex w-fit items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
        >
          Read the camp prospectus
          <ArrowUpRightIcon className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </a>
      ) : null}

      <div data-fade className="mt-10">
        <Magnetic strength={0.2}>
          <button
            type="button"
            onClick={handleNewRegistration}
            className="group bg-foreground text-background focus-visible:ring-ember/40 relative inline-flex h-14 items-center gap-3 overflow-hidden rounded-full pr-2 pl-7 font-medium focus-visible:ring-4 focus-visible:outline-none"
          >
            <span className="bg-ember absolute inset-0 origin-bottom scale-y-0 transition-transform duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-y-100" />
            <span className="relative">Register another person</span>
            <span className="bg-background text-foreground relative grid size-10 place-items-center rounded-full">
              <ArrowRightIcon className="size-4 transition-transform duration-500 group-hover:-rotate-45" />
            </span>
          </button>
        </Magnetic>
      </div>
    </section>
  );
}
