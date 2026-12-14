"use client";

import AnimatedBackground from "@/app/(unauth)/camp-registration/_components/AnimatedBackground";
import CampForm from "@/app/(unauth)/camp-registration/_components/CampForm";
import CampStepper from "@/components/camp-stepper";
import { LinkedText } from "@/components/linked-text";
import { PREVIEW_MESSAGE, PREVIEW_READY } from "@/lib/form-preview";
import { CampForm as CampFormData } from "@/models/camp-form";
import { CampFormProvider } from "@/services/context/camp-form.context";
import { useCampStepperStore } from "@/store/camp-stepper.store";
import { useCampStore } from "@/store/camp.store";
import { ArrowUpRightIcon, EyeIcon } from "lucide-react";
import { useEffect, useState } from "react";

export default function FormPreviewPage() {
  const [form, setForm] = useState<CampFormData | null>(null);
  const currentStep = useCampStepperStore((s) => s.currentStep);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== PREVIEW_MESSAGE) return;
      const next = e.data.form as CampFormData;
      useCampStore.setState({
        campQuestionData: next,
        campYear: next.year,
        loading: false,
        error: null,
        notOpen: false,
      });
      const { currentStep: step } = useCampStepperStore.getState();
      useCampStepperStore.setState({
        section: next.sections,
        totalSteps: next.sections.length,
        currentStep: Math.min(step, Math.max(next.sections.length - 1, 0)),
      });
      setForm(next);
    };
    window.addEventListener("message", onMessage);
    window.parent?.postMessage({ type: PREVIEW_READY }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    document.getElementById("preview-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [currentStep]);

  if (!form) {
    return (
      <div role="status" className="text-eyebrow text-muted-foreground grid min-h-svh place-items-center">
        Waiting for the editor…
      </div>
    );
  }

  const section = form.sections[currentStep];
  const formKey = `${currentStep}-${section?.fields.map((f) => `${f.id}:${f.type}`).join(",")}`;

  return (
    <>
      <AnimatedBackground />
      <div className="bg-foreground text-background sticky top-0 z-40 flex items-center justify-center gap-2 py-2 text-xs font-medium">
        <EyeIcon className="size-3.5" /> Preview. Answers here aren&apos;t saved or sent.
      </div>
      <main className="px-4 pt-10 pb-16 sm:px-5 md:px-10 md:pt-16">
        <header className="max-w-3xl">
          <p className="text-eyebrow text-muted-foreground">Annual Youth Camp — {form.year}</p>
          <h1 className="font-display mt-3 text-4xl leading-tight md:text-6xl">{form.formTitle || "Untitled form"}</h1>
          {form.description ? (
            <p className="text-muted-foreground mt-3 max-w-prose leading-relaxed whitespace-pre-line">
              <LinkedText text={form.description} />
            </p>
          ) : null}
          {form.prospectusUrl ? (
            <a
              href={form.prospectusUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-ember mt-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
            >
              Read the camp prospectus <ArrowUpRightIcon className="size-4" />
            </a>
          ) : null}
        </header>

        {form.sections.length === 0 ? (
          <p className="text-muted-foreground mt-12">This form has no sections yet.</p>
        ) : (
          <section id="preview-form" className="mt-12 grid scroll-mt-12 gap-10 md:mt-16 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-5">
              <CampStepper />
            </div>
            <div className="border-border bg-background/55 rounded-[1.75rem] border p-5 shadow-[0_30px_80px_-40px_rgb(0_0_0/0.35)] backdrop-blur-xl md:p-10 lg:col-span-7">
              <CampFormProvider preview>
                <CampForm key={formKey} />
              </CampFormProvider>
            </div>
          </section>
        )}
      </main>
    </>
  );
}
