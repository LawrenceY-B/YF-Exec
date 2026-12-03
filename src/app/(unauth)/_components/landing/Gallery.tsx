"use client";

import { gallery } from "@/content/landing";
import { EASE_OUT, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useRef, useState } from "react";
import { GalleryImage } from "./GalleryImage";

function HoverList() {
  const root = useRef<HTMLDivElement>(null);
  const floater = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const move = useRef<((e: PointerEvent) => void) | null>(null);

  useGSAP(
    () => {
      const el = floater.current;
      if (!el || prefersReducedMotion() || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
      gsap.set(el, { xPercent: -50, yPercent: -50, scale: 0.6, autoAlpha: 0 });
      const xTo = gsap.quickTo(el, "x", { duration: 0.7, ease: "power3.out" });
      const yTo = gsap.quickTo(el, "y", { duration: 0.7, ease: "power3.out" });
      const rTo = gsap.quickTo(el, "rotation", { duration: 0.9, ease: "power3.out" });
      let lastX = 0;
      move.current = (e: PointerEvent) => {
        xTo(e.clientX);
        yTo(e.clientY);
        rTo(gsap.utils.clamp(-12, 12, (e.clientX - lastX) * 0.6));
        lastX = e.clientX;
      };
      const list = root.current!;
      const enter = () => gsap.to(el, { scale: 1, autoAlpha: 1, duration: 0.6, ease: EASE_OUT });
      const leave = () => {
        gsap.to(el, { scale: 0.6, autoAlpha: 0, duration: 0.4, ease: "power2.in" });
        setActive(null);
      };
      const onMove = (e: PointerEvent) => move.current?.(e);
      list.addEventListener("pointerenter", enter);
      list.addEventListener("pointerleave", leave);
      list.addEventListener("pointermove", onMove);
      return () => {
        list.removeEventListener("pointerenter", enter);
        list.removeEventListener("pointerleave", leave);
        list.removeEventListener("pointermove", onMove);
      };
    },
    { scope: root }
  );

  return (
    <div ref={root} className="relative">
      <ul className="border-border border-t">
        {gallery.map((item, i) => (
          <li key={item.title} onPointerEnter={() => setActive(i)} className="border-border border-b">
            <div
              className={cn(
                "grid grid-cols-[2.5rem_1fr_auto] items-center gap-4 py-6 transition-opacity duration-500 md:grid-cols-[4rem_1fr_10rem_5rem] md:py-8",
                active !== null && active !== i && "opacity-25"
              )}
            >
              <span className="text-eyebrow text-muted-foreground tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              <span
                className={cn(
                  "text-[clamp(2rem,6vw,5.5rem)] leading-none font-semibold tracking-[-0.04em] transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)]",
                  active === i && "font-display text-ember translate-x-3 font-normal italic"
                )}
              >
                {item.title}
              </span>
              <span className="text-muted-foreground hidden text-sm md:block">{item.tag}</span>
              <span className="text-eyebrow text-muted-foreground hidden text-right tabular-nums md:block">
                {item.year}
              </span>
              <GalleryImage
                item={item}
                sizes="96px"
                className="size-16 rounded-xl md:hidden [@media(hover:hover)_and_(pointer:fine)]:hidden"
              />
            </div>
          </li>
        ))}
      </ul>

      <div
        ref={floater}
        aria-hidden
        className="pointer-events-none fixed top-0 left-0 z-30 hidden h-[26rem] w-[20rem] overflow-hidden rounded-[1.5rem] shadow-2xl [@media(hover:hover)_and_(pointer:fine)]:block"
        style={{ visibility: "hidden" }}
      >
        {gallery.map((item, i) => (
          <div
            key={item.title}
            className={cn(
              "absolute inset-0 transition-[clip-path,transform] duration-700 ease-[cubic-bezier(0.19,1,0.22,1)]",
              active === i ? "scale-100 [clip-path:inset(0_0_0_0)]" : "scale-110 [clip-path:inset(100%_0_0_0)]"
            )}
          >
            <GalleryImage item={item} sizes="320px" className="size-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

function Mosaic() {
  const root = useRef<HTMLDivElement>(null);
  const columns = [
    gallery.filter((_, i) => i % 3 === 0),
    gallery.filter((_, i) => i % 3 === 1),
    gallery.filter((_, i) => i % 3 === 2),
  ];

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      [-12, 10, -6].forEach((distance, i) =>
        gsap.fromTo(
          `[data-col="${i}"]`,
          { yPercent: -distance / 2 },
          {
            yPercent: distance,
            ease: "none",
            scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true },
          }
        )
      );
    },
    { scope: root }
  );

  return (
    <div ref={root} className="mt-24 grid grid-cols-2 gap-4 overflow-hidden py-16 md:mt-32 md:grid-cols-3 md:gap-6">
      {columns.map((col, c) => (
        <div key={c} data-col={c} className={cn("flex flex-col gap-4 md:gap-6", c === 2 && "hidden md:flex")}>
          {col.map((item, i) => (
            <figure key={item.title} className="group">
              <GalleryImage
                item={item}
                sizes="(min-width: 768px) 33vw, 50vw"
                className={cn(
                  "w-full rounded-[1.25rem] transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-[0.98]",
                  (i + c) % 2 ? "aspect-[3/4]" : "aspect-[4/5]"
                )}
              />
              <figcaption className="text-muted-foreground mt-3 flex justify-between text-xs">
                <span>{item.title}</span>
                <span className="tabular-nums">{item.year}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      ))}
    </div>
  );
}

export function Gallery() {
  return (
    <section id="gallery" aria-labelledby="gallery-title" className="px-5 py-24 md:px-10 md:py-36">
      <div className="mb-14 flex flex-wrap items-end justify-between gap-6 md:mb-20">
        <div>
          <p className="text-eyebrow text-muted-foreground">Life together</p>
          <h2
            id="gallery-title"
            className="mt-3 text-[clamp(3rem,8vw,7rem)] leading-[0.9] font-semibold tracking-[-0.05em]"
          >
            Moments <span className="font-display text-ember font-normal italic">we share</span>
          </h2>
        </div>
        <p className="text-muted-foreground max-w-sm text-sm leading-relaxed">
          Camps, worship nights, outreach and ordinary Sundays. A few of the moments that make this fellowship feel like
          home.
        </p>
      </div>
      <HoverList />
      <Mosaic />
    </section>
  );
}
