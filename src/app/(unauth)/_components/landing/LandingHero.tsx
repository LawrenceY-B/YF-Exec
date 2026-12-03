"use client";

import { Magnetic } from "@/components/motion/magnetic";
import { SplitChars } from "@/components/motion/split-chars";
import { EASE_IN_OUT, EASE_OUT, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { useLenis } from "lenis/react";
import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";

const WORDS = ["Faith", "Friendship", "Purpose", "Family"];

export function LandingHero() {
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
        .from("[data-char]", { yPercent: 115, rotate: 6, duration: 1.3, stagger: 0.03 }, "-=0.45")
        .from("[data-fade]", { y: 24, autoAlpha: 0, duration: 1, stagger: 0.08 }, "-=1");

      const words = gsap.utils.toArray<HTMLElement>("[data-word]");
      gsap.set(words, { yPercent: 110 });
      gsap.set(words[0], { yPercent: 0 });
      const cycle = gsap.timeline({ repeat: -1, delay: 2.2 });
      words.forEach((word, i) => {
        const next = words[(i + 1) % words.length];
        cycle
          .to(word, { yPercent: -110, duration: 0.8, ease: EASE_IN_OUT }, "+=1.6")
          .fromTo(next, { yPercent: 110 }, { yPercent: 0, duration: 0.8, ease: EASE_IN_OUT }, "<");
      });

      gsap.to("[data-headline]", {
        yPercent: -14,
        autoAlpha: 0.2,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
      });
    },
    { scope: root }
  );

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const scrollToEvents = () =>
    lenis?.scrollTo("#events", { offset: -24, duration: 1.4 }) ?? document.getElementById("events")?.scrollIntoView();

  return (
    <section ref={root} className="relative flex min-h-svh flex-col justify-end px-5 pt-28 pb-10 md:px-10 md:pb-14">
      <div data-curtain aria-hidden className="bg-foreground fixed inset-0 z-50" />

      <p data-fade className="text-eyebrow text-muted-foreground mb-8">
        Legon Interdenominational Church — Youth Fellowship
      </p>

      <h1 data-headline className="leading-[0.84] tracking-[-0.045em]">
        <span className="block text-[clamp(4rem,15vw,15rem)] font-semibold">
          <SplitChars text="Welcome" />
        </span>
        <span className="font-display text-ember block text-[clamp(4.5rem,17vw,17rem)] italic">
          <SplitChars text="home." />
        </span>
      </h1>

      <div className="mt-10 grid gap-8 md:mt-14 md:grid-cols-12 md:items-end">
        <div data-fade className="md:col-span-6">
          <p className="text-eyebrow text-muted-foreground">Come for</p>
          <p className="relative mt-1 h-[1.15em] overflow-hidden text-4xl font-semibold tracking-tight md:text-5xl">
            <span className="sr-only">{WORDS.join(", ")}</span>
            {WORDS.map((w) => (
              <span key={w} data-word aria-hidden className="absolute inset-x-0 top-0">
                {w}
                <span className="text-ember">.</span>
              </span>
            ))}
          </p>
          <p className="text-muted-foreground mt-4 max-w-md leading-relaxed">
            A home for young people at LIC to grow in faith, find real friends and figure out life together.
          </p>
        </div>

        <div data-fade className="flex flex-wrap items-center gap-4 md:col-span-6 md:justify-end">
          <Magnetic strength={0.2}>
            <Link
              href="/camp-registration"
              className="group bg-foreground text-background focus-visible:ring-ember/40 relative inline-flex h-14 items-center gap-3 overflow-hidden rounded-full pr-2 pl-7 font-medium focus-visible:ring-4 focus-visible:outline-none"
            >
              <span className="bg-ember absolute inset-0 origin-bottom scale-y-0 transition-transform duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-y-100" />
              <span className="relative">Register for camp</span>
              <span className="bg-background text-foreground relative grid size-10 place-items-center rounded-full">
                <ArrowRightIcon className="size-4 transition-transform duration-500 group-hover:-rotate-45" />
              </span>
            </Link>
          </Magnetic>
          {/* "What's on" scrolls to the events section; restore with <UpcomingEvents />.
          <button
            type="button"
            onClick={scrollToEvents}
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ember/40 inline-flex h-14 items-center gap-2 rounded-full px-4 font-medium transition-colors focus-visible:ring-4 focus-visible:outline-none"
          >
            What&apos;s on <ArrowDownIcon className="size-4" />
          </button>
          */}
        </div>
      </div>
    </section>
  );
}
