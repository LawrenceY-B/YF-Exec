"use client";

import { LinkedText } from "@/components/linked-text";
import { Magnetic } from "@/components/motion/magnetic";
import { SplitChars } from "@/components/motion/split-chars";
import { EASE_IN_OUT, EASE_OUT, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { formatCampDates, formatDay } from "@/lib/schedule";
import { useLenis } from "lenis/react";
import { ArrowDownIcon, ArrowUpRightIcon } from "lucide-react";
import { useRef } from "react";

type Props = {
  year: number;
  title: string;
  description: string;
  sectionCount: number;
  prospectusUrl?: string;
  closesAt?: string | null;
  eventStartsOn?: string | null;
  eventEndsOn?: string | null;
};

export default function CampHero({
  year,
  title,
  description,
  sectionCount,
  prospectusUrl,
  closesAt,
  eventStartsOn,
  eventEndsOn,
}: Props) {
  const campDates = formatCampDates(eventStartsOn, eventEndsOn);
  const root = useRef<HTMLElement>(null);
  const lenis = useLenis();

  useGSAP(
    () => {
      if (prefersReducedMotion()) {
        gsap.set("[data-curtain]", { autoAlpha: 0 });
        return;
      }

      const tl = gsap.timeline({ defaults: { ease: EASE_OUT } });
      tl.to("[data-curtain]", { yPercent: -100, duration: 1.1, ease: EASE_IN_OUT })
        .from("[data-char]", { yPercent: 115, rotate: 6, duration: 1.3, stagger: 0.035 }, "-=0.45")
        .from("[data-rule]", { scaleX: 0, transformOrigin: "left", duration: 1.4 }, "-=1.1")
        .from("[data-fade]", { y: 24, autoAlpha: 0, duration: 1, stagger: 0.08 }, "-=1.1");

      gsap.to("[data-headline]", {
        yPercent: -18,
        autoAlpha: 0.15,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
      });
    },
    { scope: root }
  );

  const begin = () =>
    lenis?.scrollTo("#register", { offset: -24, duration: 1.4 }) ??
    document.getElementById("register")?.scrollIntoView();
  const yy = String(year).slice(-2);

  return (
    <section ref={root} className="relative flex min-h-svh flex-col justify-end px-5 pt-28 pb-10 md:px-10 md:pb-14">
      <div data-curtain aria-hidden className="bg-foreground fixed inset-0 z-50" />

      <div
        data-fade
        className="text-eyebrow text-muted-foreground mb-8 flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4 md:mb-10"
      >
        <span>{campDates ? `Youth Camp · ${campDates}` : `Annual Youth Camp — ${year}`}</span>
        <span className="flex items-center gap-2">
          <span className="relative flex size-2">
            <span className="bg-ember absolute inline-flex size-full animate-ping rounded-full opacity-60" />
            <span className="bg-ember relative inline-flex size-2 rounded-full" />
          </span>
          {closesAt ? `Registration open · closes ${formatDay(closesAt)}` : "Registration open"}
        </span>
      </div>

      <h1 data-headline className="leading-[0.82] tracking-[-0.045em]">
        <span className="block text-[clamp(4.25rem,15vw,15rem)] font-semibold">
          <SplitChars text="Youth Camp" />
        </span>
        <span className="font-display text-ember block pr-[0.06em] text-right text-[clamp(4.75rem,17vw,17rem)] italic">
          <SplitChars text={`’${yy}`} className="-mr-[0.2em] pr-[0.2em]" />
        </span>
      </h1>

      <div data-rule className="bg-foreground/80 mt-8 h-px w-full md:mt-12" />

      <div className="mt-8 grid gap-8 md:mt-10 md:grid-cols-12 md:items-end">
        <div className="md:col-span-6 lg:col-span-5">
          <p data-fade className="font-display text-3xl leading-tight md:text-4xl">
            {title}
          </p>
          {description ? (
            <p
              data-fade
              className="text-muted-foreground mt-3 max-w-prose text-sm leading-relaxed whitespace-pre-line md:text-base"
            >
              <LinkedText text={description} />
            </p>
          ) : null}
          {prospectusUrl ? (
            <a
              data-fade
              href={prospectusUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-ember group mt-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
            >
              Read the camp prospectus
              <ArrowUpRightIcon className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          ) : null}
        </div>

        <dl data-fade className="grid grid-cols-2 gap-6 md:col-span-3 md:col-start-8 lg:col-span-2 lg:col-start-9">
          <div>
            <dt className="text-eyebrow text-muted-foreground">Sections</dt>
            <dd className="mt-1 text-2xl font-medium tabular-nums">{String(sectionCount).padStart(2, "0")}</dd>
          </div>
          <div>
            <dt className="text-eyebrow text-muted-foreground">Takes</dt>
            <dd className="mt-1 text-2xl font-medium whitespace-nowrap">~6 min</dd>
          </div>
        </dl>

        <div data-fade className="md:col-span-2 md:col-start-11 md:justify-self-end">
          <Magnetic>
            <button
              type="button"
              onClick={begin}
              className="group bg-foreground text-background focus-visible:ring-ring relative grid size-32 place-items-center overflow-hidden rounded-full text-center focus-visible:ring-2 focus-visible:ring-offset-4 focus-visible:outline-none md:size-36"
            >
              <span className="bg-ember absolute inset-0 translate-y-full rounded-full transition-transform duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:translate-y-0" />
              <span className="relative flex flex-col items-center gap-1 text-sm font-medium">
                Begin
                <br />
                registration
                <ArrowDownIcon className="size-4 transition-transform duration-500 group-hover:translate-y-1" />
              </span>
            </button>
          </Magnetic>
        </div>
      </div>
    </section>
  );
}
