"use client";

import { Magnetic } from "@/components/motion/magnetic";
import { EASE_OUT, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { ArrowRightIcon, ArrowUpRightIcon } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";

const LINE = "Whoever you are and however you got here, there’s a seat saved for you.";

export function Welcome() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.fromTo(
        "[data-word]",
        { opacity: 0.12 },
        {
          opacity: 1,
          stagger: 0.08,
          ease: "none",
          scrollTrigger: { trigger: "[data-statement]", start: "top 80%", end: "bottom 45%", scrub: true },
        }
      );
      gsap.from("[data-fade]", {
        y: 30,
        autoAlpha: 0,
        duration: 1,
        stagger: 0.1,
        ease: EASE_OUT,
        scrollTrigger: { trigger: "[data-fade]", start: "top 90%" },
      });
    },
    { scope: root }
  );

  return (
    <section ref={root} aria-labelledby="welcome-title" className="px-5 pt-24 pb-10 md:px-10 md:pt-36">
      <p className="text-eyebrow text-muted-foreground">A warm welcome</p>
      <h2 id="welcome-title" className="sr-only">
        Welcome to the LIC Youth Fellowship
      </h2>
      <p
        data-statement
        aria-label={LINE}
        className="font-display mt-6 max-w-6xl text-[clamp(2.5rem,6.5vw,6rem)] leading-[1.02] tracking-[-0.02em]"
      >
        {LINE.split(" ").map((word, i) => (
          <span key={i} data-word aria-hidden className={word === "seat" ? "text-ember" : undefined}>
            {word}{" "}
          </span>
        ))}
      </p>

      <div className="mt-14 grid gap-10 md:mt-20 md:grid-cols-12">
        <div data-fade className="text-muted-foreground space-y-4 leading-relaxed md:col-span-5 md:col-start-2">
          <p>
            The LIC Youth Fellowship is a community of young people at Legon Interdenominational Church, growing in
            faith and doing life together.
          </p>
          <p>
            Whether you&apos;ve been around for years or you&apos;re visiting for the first time, come as you are. Join
            us at camp, find a cell group, and make friends who&apos;ll walk with you.
          </p>
        </div>
        <div data-fade className="flex flex-wrap items-start gap-3 md:col-span-5 md:col-start-8 md:justify-end">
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
          <a
            href="https://licfamily.org.gh/"
            target="_blank"
            rel="noopener noreferrer"
            className="border-border hover:bg-foreground hover:text-background focus-visible:ring-ember/40 inline-flex h-14 items-center gap-2 rounded-full border px-6 font-medium transition-colors focus-visible:ring-4 focus-visible:outline-none"
          >
            Visit LIC <ArrowUpRightIcon className="size-4" />
          </a>
        </div>
      </div>

      <footer className="border-border text-eyebrow text-muted-foreground mt-24 flex flex-col justify-between gap-3 border-t pt-8 md:mt-36 md:flex-row">
        <span>Legon Interdenominational Church — Youth Fellowship</span>
        <span>© {new Date().getFullYear()}</span>
      </footer>
    </section>
  );
}
