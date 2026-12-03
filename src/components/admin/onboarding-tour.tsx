"use client";

import { EASE_OUT, gsap, prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useAdminSession } from "@/store/admin-session.store";
import { ArrowLeftIcon, ArrowRightIcon, XIcon } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

export type TourStep = {
  /** CSS selector of the element to spotlight. Steps without one are shown centred. */
  target?: string;
  title: string;
  body: React.ReactNode;
};

export const OPEN_GUIDE_EVENT = "yf-open-guide";

const PAD = 10;
const CARD_W = 360;

const storageKey = (userId: string, tourId: string) => `yf-tour:${userId}:${tourId}`;

function hasSeen(userId: string | undefined, tourId: string) {
  if (!userId || typeof window === "undefined") return true;
  return localStorage.getItem(storageKey(userId, tourId)) === "done";
}

type Rect = { top: number; left: number; width: number; height: number };

/**
 * Spotlight walkthrough. Opens automatically the first time a user sees `tourId`,
 * and again whenever the header's Guide button fires OPEN_GUIDE_EVENT.
 */
export function OnboardingTour({ tourId, steps }: { tourId: string; steps: TourStep[] }) {
  const userId = useAdminSession((s) => s.user?.userId);
  // Staff pages only render on the client after the session check, so localStorage is safe here.
  const [open, setOpen] = useState(() => !hasSeen(userId, tourId));
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const card = useRef<HTMLDivElement>(null);
  // Targets are in the DOM only after the first commit; re-render once so they're counted.
  const [, setPainted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setPainted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const available = steps.filter((s) => !s.target || document.querySelector(s.target));
  const step = available[Math.min(index, available.length - 1)];
  const last = index >= available.length - 1;

  const finish = useCallback(() => {
    if (userId) localStorage.setItem(storageKey(userId, tourId), "done");
    setOpen(false);
    setIndex(0);
  }, [userId, tourId]);

  useEffect(() => {
    const replay = () => {
      setIndex(0);
      setOpen(true);
    };
    window.addEventListener(OPEN_GUIDE_EVENT, replay);
    return () => window.removeEventListener(OPEN_GUIDE_EVENT, replay);
  }, []);

  // Track the target's position (it moves when the page scrolls or resizes).
  useLayoutEffect(() => {
    if (!open || !step?.target) return;
    const el = document.querySelector<HTMLElement>(step.target);
    if (!el) return;
    el.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    let frame = 0;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setRect({ top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 });
      frame = requestAnimationFrame(measure);
    };
    frame = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(frame);
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    card.current?.focus();
    if (!prefersReducedMotion() && card.current) {
      gsap.fromTo(card.current, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: EASE_OUT });
    }
  }, [open, index]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      if (e.key === "ArrowRight") setIndex((i) => Math.min(i + 1, available.length - 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, finish, available.length]);

  if (!open || !step) return null;

  const spotlight = step.target ? rect : null;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let cardStyle: React.CSSProperties = { left: "50%", top: "50%", transform: "translate(-50%, -50%)" };
  if (spotlight) {
    const below = spotlight.top + spotlight.height + 16;
    const fitsBelow = below + 360 < vh;
    const left = Math.min(Math.max(spotlight.left, 16), vw - CARD_W - 16);
    cardStyle = fitsBelow
      ? { left, top: below }
      : { left, top: Math.max(spotlight.top - 16, 16), transform: "translateY(-100%)" };
  }

  return (
    <div className="fixed inset-0 z-[60]" data-lenis-prevent>
      {spotlight ? (
        <div
          aria-hidden
          className="pointer-events-none fixed rounded-2xl ring-2 ring-[var(--ember)] transition-all duration-300 ease-out"
          style={{ ...spotlight, boxShadow: "0 0 0 9999px rgb(0 0 0 / 0.55)" }}
        />
      ) : (
        <div aria-hidden className="fixed inset-0 bg-black/55" />
      )}
      <div style={{ width: CARD_W, maxWidth: "calc(100vw - 32px)", ...cardStyle }} className="fixed">
        <div
          ref={card}
          role="dialog"
          aria-modal="true"
          aria-labelledby="tour-title"
          tabIndex={-1}
          className="bg-background border-border rounded-3xl border p-6 shadow-2xl outline-none"
        >
          <div className="flex items-start justify-between gap-4">
            <p className="text-eyebrow text-ember">
              {index + 1} of {available.length}
            </p>
            <button
              type="button"
              onClick={finish}
              aria-label="Close guide"
              className="text-muted-foreground hover:text-foreground -mt-1 -mr-1 grid size-8 place-items-center rounded-full"
            >
              <XIcon className="size-4" />
            </button>
          </div>
          <h2 id="tour-title" className="font-display mt-2 text-3xl leading-tight">
            {step.title}
          </h2>
          <div className="text-muted-foreground mt-2 space-y-2 text-sm leading-relaxed">{step.body}</div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <div className="flex gap-1.5" aria-hidden>
              {available.map((_, i) => (
                <span
                  key={i}
                  className={cn(
                    "h-1.5 rounded-full transition-all",
                    i === index ? "bg-ember w-5" : "bg-foreground/15 w-1.5"
                  )}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              {index > 0 ? (
                <button
                  type="button"
                  onClick={() => setIndex((i) => i - 1)}
                  className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm"
                >
                  <ArrowLeftIcon className="size-3.5" /> Back
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finish}
                  className="text-muted-foreground hover:text-foreground rounded-full px-3 py-2 text-sm"
                >
                  Skip
                </button>
              )}
              <button
                type="button"
                onClick={() => (last ? finish() : setIndex((i) => i + 1))}
                className="bg-foreground text-background inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium"
              >
                {last ? "Got it" : "Next"}
                {!last ? <ArrowRightIcon className="size-3.5" /> : null}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
