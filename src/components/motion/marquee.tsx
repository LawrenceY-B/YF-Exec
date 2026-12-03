"use client";

import { gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { useLenis } from "lenis/react";
import { useRef } from "react";

/** Infinite marquee whose speed and direction follow scroll velocity. */
export function Marquee({ items, speed = 60 }: { items: string[]; speed?: number }) {
  const root = useRef<HTMLDivElement>(null);
  const tween = useRef<gsap.core.Tween | null>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      tween.current = gsap.to("[data-track]", {
        xPercent: -50,
        ease: "none",
        repeat: -1,
        duration: (root.current?.querySelector("[data-track]")?.scrollWidth ?? 2000) / 2 / speed,
      });
    },
    { scope: root, dependencies: [speed] }
  );

  useLenis(({ velocity, direction }) => {
    const t = tween.current;
    if (!t) return;
    const boost = 1 + Math.min(Math.abs(velocity) / 8, 4);
    gsap.to(t, { timeScale: (direction < 0 ? -1 : 1) * boost, duration: 0.4, overwrite: true });
  });

  const row = [...items, ...items];
  return (
    <div ref={root} aria-hidden className="border-border overflow-hidden border-y py-5 select-none">
      <div data-track className="flex w-max">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0">
            {row.map((item, i) => (
              <span key={`${copy}-${i}`} className="flex items-center text-[clamp(2rem,5vw,4.5rem)] leading-none">
                <span className={i % 2 ? "font-display italic" : "font-semibold tracking-tight"}>{item}</span>
                <span className="text-ember mx-8 text-[0.5em]">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
