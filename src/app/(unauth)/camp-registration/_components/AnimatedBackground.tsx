"use client";

import { gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { usePathname } from "next/navigation";
import { useRef } from "react";

const STILL_PATHS = ["/camp-registration", "/success"];

export default function AnimatedBackground() {
  const root = useRef<HTMLDivElement>(null);
  const spotlight = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const still = STILL_PATHS.some((p) => pathname.startsWith(p));

  useGSAP(
    () => {
      if (still || prefersReducedMotion()) return;

      gsap.utils.toArray<HTMLElement>("[data-glow]").forEach((glow, i) => {
        gsap.to(glow, {
          xPercent: gsap.utils.random(-25, 25),
          yPercent: gsap.utils.random(-20, 20),
          scale: gsap.utils.random(0.85, 1.2),
          duration: gsap.utils.random(9, 14),
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
          delay: i * 0.8,
        });
      });

      if (!window.matchMedia("(pointer: fine)").matches || !spotlight.current) return;
      const xTo = gsap.quickTo(spotlight.current, "x", { duration: 1.2, ease: "power3.out" });
      const yTo = gsap.quickTo(spotlight.current, "y", { duration: 1.2, ease: "power3.out" });
      const move = (e: PointerEvent) => {
        xTo(e.clientX);
        yTo(e.clientY);
      };
      window.addEventListener("pointermove", move);
      return () => window.removeEventListener("pointermove", move);
    },
    { scope: root, dependencies: [still], revertOnUpdate: true }
  );

  return (
    <div ref={root} aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div
        data-glow
        className="bg-ember-soft absolute -top-[20%] -left-[10%] size-[55vw] rounded-full opacity-40 blur-[120px] dark:opacity-25"
      />
      <div
        data-glow
        className="bg-ember absolute top-[35%] -right-[15%] size-[45vw] rounded-full opacity-20 blur-[140px] dark:opacity-15"
      />
      <div
        data-glow
        className="absolute -bottom-[25%] left-[20%] size-[50vw] rounded-full bg-sky-300 opacity-20 blur-[140px] dark:bg-indigo-700 dark:opacity-20"
      />
      <div
        ref={spotlight}
        className={`bg-ember/20 absolute top-0 left-0 hidden size-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[100px] ${still ? "" : "[@media(pointer:fine)]:block"}`}
      />
      <div className="grain absolute inset-0" />
    </div>
  );
}
