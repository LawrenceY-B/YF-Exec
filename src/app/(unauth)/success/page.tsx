"use client";

import { Magnetic } from "@/components/motion/magnetic";
import { SplitChars } from "@/components/motion/split-chars";
import { EASE_OUT, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { useCampStepperStore } from "@/store/camp-stepper.store";
import { useCampStore } from "@/store/camp.store";
import { ArrowRightIcon, ArrowUpRightIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef } from "react";

const payment = {
  number: "059 183 9204",
  accountName: "Nana Kwadwo Adu-Tetebo",
  network: "MTN",
  amount: "₵200",
};

export default function SuccessPage() {
  const router = useRouter();
  const root = useRef<HTMLElement>(null);
  const resetStepper = useCampStepperStore((s) => s.resetStepper);
  const prospectusUrl = useCampStore((s) => s.campQuestionData?.prospectusUrl);
  const email = useCampStore((s) => s.campSubmissionData?.details.email);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap
        .timeline({ defaults: { ease: EASE_OUT } })
        .from("[data-ring]", { scale: 0.6, autoAlpha: 0, duration: 1.2 })
        .fromTo("[data-check]", { strokeDashoffset: 60 }, { strokeDashoffset: 0, duration: 0.9 }, "-=0.7")
        .from("[data-char]", { yPercent: 115, rotate: 5, duration: 1.2, stagger: 0.04 }, "-=0.6")
        .from("[data-fade]", { y: 20, autoAlpha: 0, duration: 0.9, stagger: 0.08 }, "-=0.9");
    },
    { scope: root }
  );

  const handleNewRegistration = () => {
    resetStepper();
    router.push("/camp-registration");
  };

  return (
    <section ref={root} className="flex min-h-svh flex-col justify-center px-5 pt-24 pb-12 md:px-10">
      <div data-ring className="border-ember text-ember mb-10 grid size-20 place-items-center rounded-full border">
        <svg viewBox="0 0 24 24" className="size-9" fill="none" aria-hidden>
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

      <h1 className="text-[clamp(3.5rem,12vw,11rem)] leading-[0.85] font-semibold tracking-[-0.05em]">
        <SplitChars text="You’re in." />
      </h1>
      <p data-fade className="font-display text-ember mt-2 text-[clamp(2rem,5vw,4rem)] italic">
        See you at camp.
      </p>

      <div data-fade className="bg-foreground/80 mt-10 h-px w-full max-w-3xl" />

      <p data-fade className="text-muted-foreground mt-8 max-w-xl leading-relaxed">
        Your registration has been submitted. We’ve sent a confirmation email
        {email ? (
          <>
            {" "}
            to <span className="text-foreground font-medium">{email}</span>
          </>
        ) : null}{" "}
        with everything you need to know.
      </p>
      <p data-fade className="text-muted-foreground mt-3 max-w-xl text-sm leading-relaxed">
        Please check your inbox. If it isn’t there in a few minutes, look in your spam or promotions folder.
      </p>

      <div data-fade className="border-border bg-card/60 mt-8 w-full max-w-xl rounded-2xl border p-6">
        <p className="text-eyebrow text-muted-foreground">Pay your camp fee</p>
        <p className="mt-2 text-sm leading-relaxed">
          Send <span className="font-semibold">{payment.amount}</span> by Mobile Money to complete your registration.
        </p>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2">
          {[
            ["Momo number", payment.number],
            ["Account name", payment.accountName],
            ["Network", payment.network],
            ["Amount", payment.amount],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-eyebrow text-muted-foreground">{label}</dt>
              <dd className="mt-1 text-lg font-medium tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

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
