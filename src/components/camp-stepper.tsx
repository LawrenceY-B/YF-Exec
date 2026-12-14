"use client";

import { LinkedText } from "@/components/linked-text";
import { EASE_OUT, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useCampStepperStore } from "@/store/camp-stepper.store";
import { useCampStore } from "@/store/camp.store";
import { CheckIcon } from "lucide-react";
import { useEffect, useRef } from "react";

const pad = (n: number) => String(n).padStart(2, "0");

const CampStepper = () => {
  const { section, currentStep, goToStep, getSections } = useCampStepperStore();
  const { campQuestionData } = useCampStore();
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (campQuestionData && !section) {
      getSections(campQuestionData.sections);
    }
  }, [campQuestionData, section, getSections]);

  const total = section?.length ?? 0;
  const current = section?.[currentStep];

  useGSAP(
    () => {
      if (!total) return;
      const progress = (currentStep + 1) / total;
      if (prefersReducedMotion()) {
        gsap.set("[data-progress-x]", { scaleX: progress });
        gsap.set("[data-progress-y]", { scaleY: progress });
        return;
      }
      gsap.to("[data-progress-x]", { scaleX: progress, duration: 1.2, ease: EASE_OUT });
      gsap.to("[data-progress-y]", { scaleY: progress, duration: 1.2, ease: EASE_OUT });
      gsap.fromTo("[data-roll]", { yPercent: 100 }, { yPercent: 0, duration: 0.9, ease: EASE_OUT });
      gsap.fromTo(
        "[data-step-title]",
        { y: 20, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.9, ease: EASE_OUT, delay: 0.05 }
      );
    },
    { scope: root, dependencies: [currentStep, total] }
  );

  if (!section || total === 0 || !current) return null;

  return (
    <aside ref={root} aria-label="Registration progress" className="lg:sticky lg:top-28 lg:self-start">
      <p className="text-eyebrow text-muted-foreground">Step</p>
      <div className="mt-2 flex items-end gap-3 leading-none">
        <span className="inline-block overflow-hidden">
          <span
            data-roll
            className="inline-block text-[clamp(4.5rem,9vw,8.5rem)] font-semibold tracking-[-0.06em] tabular-nums"
          >
            {pad(currentStep + 1)}
          </span>
        </span>
        <span className="font-display text-muted-foreground pb-[0.6em] text-2xl italic md:text-3xl">
          / {pad(total)}
        </span>
      </div>

      <div data-step-title className="mt-6 max-w-md">
        <h2 className="font-display text-4xl leading-[1.05] md:text-5xl">{current.title}</h2>
        {current.description ? (
          <p className="text-muted-foreground mt-3 text-sm leading-relaxed whitespace-pre-line md:text-base">
            <LinkedText text={current.description} />
          </p>
        ) : null}
      </div>

      <div className="bg-border relative mt-8 h-px w-full lg:hidden">
        <div data-progress-x className="bg-ember absolute inset-0 origin-left" style={{ transform: "scaleX(0)" }} />
      </div>

      <nav aria-label="Form sections" className="relative mt-12 hidden pl-6 lg:block">
        <div className="bg-border absolute top-1 bottom-1 left-0 w-px">
          <div data-progress-y className="bg-ember absolute inset-0 origin-top" style={{ transform: "scaleY(0)" }} />
        </div>
        <ol className="space-y-1">
          {section.map((sec, index) => {
            const isActive = index === currentStep;
            const isCompleted = index < currentStep;
            return (
              <li key={sec.id}>
                <button
                  type="button"
                  onClick={() => goToStep(index)}
                  disabled={!isCompleted}
                  aria-current={isActive ? "step" : undefined}
                  className={cn(
                    "group flex w-full items-center gap-4 rounded-lg py-2 text-left transition-colors duration-300",
                    "focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none",
                    isActive ? "text-foreground" : "text-muted-foreground",
                    isCompleted ? "hover:text-foreground cursor-pointer" : "cursor-default"
                  )}
                >
                  <span className="text-eyebrow w-6 tabular-nums">
                    {isCompleted ? <CheckIcon className="text-ember size-3.5" /> : pad(index + 1)}
                  </span>
                  <span
                    className={cn(
                      "text-sm transition-transform duration-500 ease-[cubic-bezier(0.19,1,0.22,1)]",
                      isActive && "translate-x-1 font-medium",
                      isCompleted && "group-hover:translate-x-1"
                    )}
                  >
                    {sec.title}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
    </aside>
  );
};

export default CampStepper;
