"use client";

import CampStepper from "@/components/camp-stepper";
import { Marquee } from "@/components/motion/marquee";
import { formatDay, formatWhen } from "@/lib/schedule";
import { RegistrationClosed } from "@/services/api/camp.api";
import { CampFormProvider } from "@/services/context/camp-form.context";
import { useCampStepperStore } from "@/store/camp-stepper.store";
import { useCampStore } from "@/store/camp.store";
import { useLenis } from "lenis/react";
import { ArrowDownIcon, RotateCcwIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import CampForm from "./CampForm";
import CampHero from "./CampHero";

function StartButton() {
  const lenis = useLenis();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const form = document.getElementById("register");
    if (!form) return;
    const observer = new IntersectionObserver(([entry]) =>
      setShow(!entry.isIntersecting && entry.boundingClientRect.top > 0)
    );
    observer.observe(form);
    return () => observer.disconnect();
  }, []);

  const start = () => {
    const form = document.getElementById("register");
    if (!form) return;
    if (lenis) lenis.scrollTo(form, { offset: -24, duration: 1.4 });
    else form.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <button
      type="button"
      onClick={start}
      aria-hidden={!show}
      tabIndex={show ? 0 : -1}
      className={`bg-foreground text-background focus-visible:ring-ember/40 fixed bottom-5 left-1/2 z-30 inline-flex h-12 -translate-x-1/2 items-center gap-2 rounded-full px-6 text-sm font-medium shadow-2xl transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] focus-visible:ring-4 focus-visible:outline-none ${show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"}`}
    >
      Start registration
      <ArrowDownIcon className="size-4" />
    </button>
  );
}

function Loader() {
  return (
    <div role="status" className="fixed inset-0 z-50 grid place-items-center">
      <div className="flex flex-col items-center gap-5">
        <span className="font-display text-4xl italic">Preparing your form</span>
        <span className="bg-border relative h-px w-48 overflow-hidden">
          <span className="bg-ember absolute inset-y-0 left-0 w-1/3 animate-[loader_1.4s_cubic-bezier(0.65,0,0.35,1)_infinite]" />
        </span>
      </div>
      <style>{`@keyframes loader{0%{transform:translateX(-100%)}100%{transform:translateX(300%)}}`}</style>
    </div>
  );
}

function closedCopy(closed: RegistrationClosed | null) {
  if (closed?.reason === "not_open_yet" && closed.opensAt) {
    return {
      title: "Registration opens soon.",
      body: `Camp registration opens on ${formatWhen(closed.opensAt)}. Come back then to save your spot.`,
    };
  }
  if (closed?.reason === "ended" && closed.closedAt) {
    return {
      title: "Registration has closed.",
      body: `Camp registration closed on ${formatDay(closed.closedAt)}. If you still need to register, please contact the Youth Fellowship executives.`,
    };
  }
  return {
    title: "Registration isn’t open.",
    body: "Keep an eye on Youth Fellowship announcements. The form will appear here when registration opens.",
  };
}

function ErrorState({
  message,
  notOpen,
  closed,
  onRetry,
}: {
  message: string;
  notOpen: boolean;
  closed: RegistrationClosed | null;
  onRetry: () => void;
}) {
  const copy = closedCopy(closed);
  return (
    <section className="flex min-h-svh flex-col items-start justify-center px-5 md:px-10">
      <p className="text-eyebrow text-muted-foreground">{notOpen ? "Camp registration" : "Something went wrong"}</p>
      <h1 className="font-display mt-4 max-w-3xl text-5xl leading-[1.02] md:text-7xl">
        {notOpen ? copy.title : "We couldn’t load the registration form."}
      </h1>
      <p className="text-muted-foreground mt-4 max-w-prose">
        {notOpen
          ? copy.body
          : `${message.replace(/\.$/, "")}. Please try again, or contact the Youth Fellowship executives if this keeps happening.`}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onRetry}
          className="bg-foreground text-background focus-visible:ring-ember/40 inline-flex h-12 items-center gap-2 rounded-full px-6 font-medium focus-visible:ring-4 focus-visible:outline-none"
        >
          <RotateCcwIcon className="size-4" />
          {notOpen ? "Check again" : "Try again"}
        </button>
        <Link
          href="/"
          className="border-border hover:bg-foreground hover:text-background inline-flex h-12 items-center rounded-full border px-6 font-medium transition-colors"
        >
          Back to home
        </Link>
      </div>
    </section>
  );
}

export default function CampRegistrationContent() {
  const { campQuestionData, loading, error, notOpen, closed, fetchCampQuestions } = useCampStore();
  const currentStep = useCampStepperStore((s) => s.currentStep);
  const lenis = useLenis();
  const previousStep = useRef(currentStep);

  useEffect(() => {
    fetchCampQuestions();
  }, [fetchCampQuestions]);

  useEffect(() => {
    if (previousStep.current === currentStep) return;
    previousStep.current = currentStep;
    if (lenis) lenis.scrollTo("#register", { offset: -24, duration: 1.1 });
    else document.getElementById("register")?.scrollIntoView({ behavior: "smooth" });
  }, [currentStep, lenis]);

  if (loading && !campQuestionData) return <Loader />;

  if (notOpen || error || !campQuestionData) {
    return (
      <ErrorState
        message={error || "The form is unavailable right now"}
        notOpen={notOpen}
        closed={closed}
        onRetry={fetchCampQuestions}
      />
    );
  }

  return (
    <>
      <CampHero
        year={campQuestionData.year}
        title={campQuestionData.formTitle}
        description={campQuestionData.description}
        sectionCount={campQuestionData.sections.length}
        prospectusUrl={campQuestionData.prospectusUrl}
        closesAt={campQuestionData.closesAt}
        eventStartsOn={campQuestionData.eventStartsOn}
        eventEndsOn={campQuestionData.eventEndsOn}
      />

      <StartButton />

      <Marquee items={["Register now", `Camp ${campQuestionData.year}`, "LIC Youth Fellowship", "Come as you are"]} />

      <section
        id="register"
        aria-label="Registration form"
        className="grid gap-10 px-4 py-16 sm:px-5 md:px-10 md:py-28 lg:grid-cols-12 lg:gap-16"
      >
        <div className="lg:col-span-5">
          <CampStepper />
        </div>
        <div className="border-border bg-background/55 rounded-[1.75rem] border p-5 shadow-[0_30px_80px_-40px_rgb(0_0_0/0.35)] backdrop-blur-xl md:p-10 lg:col-span-7">
          <CampFormProvider>
            <CampForm key={currentStep} />
          </CampFormProvider>
        </div>
      </section>

      <footer className="text-eyebrow text-muted-foreground flex flex-col justify-between gap-2 px-5 pb-8 md:flex-row md:px-10">
        <span>Legon Interdenominational Church — Youth Fellowship</span>
        <span>© {new Date().getFullYear()}</span>
      </footer>
    </>
  );
}
