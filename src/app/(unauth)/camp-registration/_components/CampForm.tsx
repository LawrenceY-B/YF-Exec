"use client";
import { PhoneInput } from "@/components/form/phone-input";
import { Magnetic } from "@/components/motion/magnetic";
import { Calendar } from "@/components/ui/calendar";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { isConditional, isEmptyValue, isRequiredWhenShown, visibleFieldIds } from "@/lib/conditional-fields";
import { toggleChoice } from "@/lib/exclusive-options";
import generateZodSchema from "@/lib/form-schema-generator";
import { latestBirthDate, minAgeMessage } from "@/lib/min-age";
import { EASE_OUT, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Details, Field, Section } from "@/models/camp-form";
import { useCampContext } from "@/services/context/camp-form.context";
import { useCampStepperStore } from "@/store/camp-stepper.store";
import { useCampStore } from "@/store/camp.store";
import { zodResolver } from "@hookform/resolvers/zod";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { format, isValid, parseISO } from "date-fns";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
  LoaderCircleIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { ControllerRenderProps, Resolver, useForm, useWatch } from "react-hook-form";

type Values = Record<string, unknown>;

export const calculateAge = (dateOfBirth: Date): number => {
  const today = new Date();
  let age = today.getFullYear() - dateOfBirth.getFullYear();
  const monthDiff = today.getMonth() - dateOfBirth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dateOfBirth.getDate())) {
    age--;
  }
  return age;
};

const toDate = (value: unknown) => {
  if (typeof value !== "string" || !value) return undefined;
  const date = parseISO(value);
  return isValid(date) ? date : undefined;
};

const fieldControlClass =
  "bg-card/60 h-14 rounded-2xl px-5 text-base shadow-none transition-[border-color,background-color,box-shadow] duration-300 hover:bg-card focus-visible:bg-card focus-visible:border-ember focus-visible:ring-ember/20 focus-visible:ring-4 md:text-base";

const chipClass = cn(
  "border-border bg-card/50 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-5 py-2.5 text-sm",
  "transition-[background-color,color,border-color,transform] duration-300 ease-[cubic-bezier(0.19,1,0.22,1)]",
  "hover:border-foreground/40 active:scale-[0.97]",
  "focus-visible:ring-ember/30 focus-visible:ring-4 focus-visible:outline-none",
  "data-[state=checked]:bg-foreground data-[state=checked]:text-background data-[state=checked]:border-foreground"
);

const toDefaultValue = (field: Field, existing: unknown): string | string[] => {
  if (field.type === "multiselect" || field.type === "checkbox") {
    return Array.isArray(existing) ? existing : [];
  }
  if (typeof existing === "string") return existing;
  if (typeof existing === "number") return String(existing);
  return "";
};

function FieldShell({
  index,
  field,
  required,
  children,
  hint,
}: {
  index: number;
  field: Field;
  required: boolean;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <FormItem data-field className="gap-3">
      <div className="flex items-baseline gap-3">
        <span className="text-eyebrow text-muted-foreground tabular-nums">{String(index).padStart(2, "0")}</span>
        <FormLabel className="block text-base leading-snug font-medium md:text-lg">
          {field.label}
          {required ? (
            <span className="text-ember ml-1" aria-hidden>
              *
            </span>
          ) : null}
        </FormLabel>
      </div>
      {children}
      {field.description ? <FormDescription>{field.description}</FormDescription> : null}
      {hint ? <FormDescription className="text-xs">{hint}</FormDescription> : null}
      {field.link ? (
        <a
          href={field.link}
          target="_blank"
          rel="noopener noreferrer"
          className="text-ember group inline-flex w-fit items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
        >
          Open link
          <ArrowUpRightIcon className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </a>
      ) : null}
      <FormMessage />
    </FormItem>
  );
}

const answerText = (field: Field, value: unknown) => {
  if (Array.isArray(value)) return value.join(", ");
  if (field.type === "date" && toDate(value)) return format(toDate(value)!, "d MMMM yyyy");
  return String(value);
};

function AnswerReview({
  sections,
  answers,
  visible,
  onEdit,
}: {
  sections: Section[];
  answers: Values;
  visible: Set<string>;
  onEdit: (step: number) => void;
}) {
  return (
    <div data-field className="flex flex-col gap-6">
      <div>
        <div role="note" className="border-ember/40 bg-ember/10 rounded-2xl border p-4 md:p-5">
          <p className="text-base font-semibold md:text-lg">You’re not registered yet</p>
          <p className="mt-1 text-sm leading-relaxed">
            Your answers haven’t been sent. Check them below, then tap{" "}
            <span className="font-semibold">Submit registration</span> at the bottom of this page to finish.
          </p>
        </div>
        <p className="text-muted-foreground mt-5 text-sm">
          Open a section to see your answers. If anything is wrong, edit it.
        </p>
      </div>
      {sections.map((section, step) => {
        const rows = section.fields.filter(
          (f) => f.id !== "timestamp" && visible.has(f.id) && !isEmptyValue(answers[f.id])
        );
        if (!rows.length) return null;
        return (
          <details key={section.id} className="group border-border rounded-2xl border">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 md:p-5 [&::-webkit-details-marker]:hidden">
              <span className="text-sm font-medium">{section.title}</span>
              <span className="text-muted-foreground flex items-center gap-2 text-xs">
                {rows.length} {rows.length === 1 ? "answer" : "answers"}
                <ChevronDownIcon className="size-4 transition-transform duration-300 group-open:rotate-180" />
              </span>
            </summary>
            <div className="border-border border-t px-4 pt-3 pb-4 md:px-5 md:pb-5">
              <dl className="grid gap-2.5 text-sm">
                {rows.map((f) => (
                  <div key={f.id} className="grid gap-0.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-4">
                    <dt className="text-muted-foreground">{f.label}</dt>
                    <dd className="break-words">{answerText(f, answers[f.id])}</dd>
                  </div>
                ))}
              </dl>
              <button
                type="button"
                onClick={() => onEdit(step)}
                className="text-ember mt-4 text-sm font-medium underline-offset-4 hover:underline"
              >
                Edit {section.title.toLowerCase()}
              </button>
            </div>
          </details>
        );
      })}
    </div>
  );
}

export default function CampForm() {
  const { campQuestionData } = useCampStore();
  const { updateFormData, submitForm, campFormData, isSubmitting, serverErrors } = useCampContext();
  const { currentStep, totalSteps, nextStep, prevStep, goToStep } = useCampStepperStore();
  const root = useRef<HTMLFormElement>(null);
  const submittedRef = useRef(false);

  const currentSection = campQuestionData?.sections?.[currentStep];
  const isLastStep = currentStep >= totalSteps - 1;

  const allFields = useMemo(() => campQuestionData?.sections.flatMap((s) => s.fields) ?? [], [campQuestionData]);

  const schema = useMemo(
    () =>
      generateZodSchema(
        campQuestionData && currentSection ? { ...campQuestionData, sections: [currentSection] } : campQuestionData,
        allFields,
        (campFormData ?? {}) as Values
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [campQuestionData, currentSection, allFields]
  );

  // This component is keyed by step, so defaults are computed once per step.
  const defaultValues = useMemo(() => {
    const defaults: Record<string, string | string[]> = {};
    currentSection?.fields.forEach((field) => {
      if (field.id === "timestamp") return;
      defaults[field.id] = toDefaultValue(field, campFormData?.[field.id as keyof Details]);
    });
    return defaults;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSection]);

  const form = useForm<Values>({
    resolver: zodResolver(schema) as unknown as Resolver<Values>,
    defaultValues,
  });

  const values = useWatch({ control: form.control }) as Values;
  const visible = useMemo(
    () => visibleFieldIds(allFields, { ...(campFormData as Values | undefined), ...values }),
    [allFields, campFormData, values]
  );
  const hasDob = useMemo(
    () => campQuestionData?.sections.some((s) => s.fields.some((f) => f.id === "dob")) ?? false,
    [campQuestionData]
  );

  useEffect(() => {
    const dob = values.dob;
    if (toDate(dob)) {
      const age = String(calculateAge(toDate(dob)!));
      if (form.getValues("age") !== age) form.setValue("age", age, { shouldValidate: form.formState.isSubmitted });
    }
    currentSection?.fields.forEach((field) => {
      if (isConditional(field, allFields) && !visible.has(field.id)) {
        const current = form.getValues(field.id);
        const empty = Array.isArray(current) ? current.length === 0 : !current;
        if (!empty) form.setValue(field.id, Array.isArray(current) ? [] : "");
        if (form.getFieldState(field.id).error) form.clearErrors(field.id);
      }
    });
  }, [values, visible, allFields, currentSection, form]);

  useEffect(() => {
    const ids = new Set(currentSection?.fields.map((f) => f.id));
    serverErrors.forEach((e) => {
      if (ids.has(e.path)) form.setError(e.path, { type: "server", message: e.message.replace(/"/g, "") });
    });
  }, [serverErrors, currentSection, form]);

  useEffect(() => {
    return () => {
      if (!submittedRef.current) updateFormData(form.getValues() as Partial<Details>);
    };
  }, [form, updateFormData]);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from("[data-field], [data-actions]", {
        y: 12,
        autoAlpha: 0,
        duration: 0.35,
        stagger: 0.02,
        ease: EASE_OUT,
        clearProps: "transform,opacity,visibility",
      });
    },
    { scope: root }
  );

  if (!campQuestionData || !currentSection) {
    return <p className="text-muted-foreground">This section is unavailable.</p>;
  }

  const onSubmit = async (data: Values) => {
    submittedRef.current = true;
    const stepData = data as Partial<Details>;
    if (!isLastStep) {
      updateFormData(stepData);
      nextStep();
      return;
    }
    try {
      await submitForm(stepData);
    } catch {
      submittedRef.current = false;
    }
  };

  const goBack = () => prevStep();

  const minAge = campQuestionData.minAge;
  const fieldHint = (field: Field) => {
    if (field.id === "age" && hasDob) return "Calculated automatically from your date of birth.";
    if (field.id === "dob" && minAge) return `${minAgeMessage(minAge)}.`;
    return undefined;
  };
  const latestDob = minAge ? latestBirthDate(minAge) : new Date();

  const visibleFields = currentSection.fields.filter((field) => field.id !== "timestamp" && visible.has(field.id));

  const renderControl = (field: Field, f: ControllerRenderProps<Values, string>) => {
    const name = field.id;

    switch (field.type) {
      case "tel":
        return (
          <FormControl>
            <PhoneInput
              placeholder={field.placeholder || "Enter phone number"}
              value={(f.value as string) || ""}
              onChange={f.onChange}
              onBlur={f.onBlur}
              name={f.name}
            />
          </FormControl>
        );

      case "textarea":
        return (
          <FormControl>
            <Textarea
              placeholder={field.placeholder || "Type your answer…"}
              {...f}
              value={(f.value as string) || ""}
              data-lenis-prevent
              className={cn(fieldControlClass, "min-h-32 py-4")}
            />
          </FormControl>
        );

      case "number": {
        const isCalculatedAge = name === "age" && hasDob;
        return (
          <FormControl>
            <Input
              type="number"
              inputMode="numeric"
              placeholder={isCalculatedAge ? "Auto-filled" : field.placeholder || "0"}
              {...f}
              value={(f.value as string) || ""}
              readOnly={isCalculatedAge}
              className={cn(fieldControlClass, isCalculatedAge && "bg-muted/60 cursor-not-allowed")}
            />
          </FormControl>
        );
      }

      case "date":
      case "datetime":
        return (
          <Popover>
            <PopoverTrigger asChild>
              <FormControl>
                <button
                  type="button"
                  className={cn(
                    fieldControlClass,
                    "border-input flex w-full items-center border text-left outline-none",
                    !f.value && "text-muted-foreground"
                  )}
                >
                  {toDate(f.value) ? format(toDate(f.value)!, "PPP") : field.placeholder || "Pick a date"}
                  <CalendarIcon className="ml-auto size-4 opacity-60" />
                </button>
              </FormControl>
            </PopoverTrigger>
            <PopoverContent className="w-auto rounded-2xl p-0" align="start">
              <Calendar
                mode="single"
                selected={toDate(f.value)}
                onSelect={(date) => f.onChange(date ? format(date, "yyyy-MM-dd") : "")}
                disabled={(date) => date > (name === "dob" ? latestDob : new Date()) || date < new Date("1900-01-01")}
                captionLayout="dropdown"
                defaultMonth={toDate(f.value) ?? new Date(2005, 0)}
              />
            </PopoverContent>
          </Popover>
        );

      case "radio":
        return (
          <FormControl>
            <RadioGroupPrimitive.Root
              value={(f.value as string) || ""}
              onValueChange={f.onChange}
              className="flex flex-wrap gap-2"
            >
              {field.options?.map((option) => (
                <RadioGroupPrimitive.Item key={option} value={option} className={chipClass}>
                  {option}
                </RadioGroupPrimitive.Item>
              ))}
            </RadioGroupPrimitive.Root>
          </FormControl>
        );

      case "select":
        return (
          <FormControl>
            <div className="relative">
              <select
                name={f.name}
                ref={f.ref}
                onBlur={f.onBlur}
                value={(f.value as string) || ""}
                onChange={(e) => f.onChange(e.target.value)}
                className={cn(
                  fieldControlClass,
                  "border-input w-full cursor-pointer appearance-none border pr-12 outline-none",
                  !f.value && "text-muted-foreground"
                )}
              >
                <option value="" disabled>
                  {field.placeholder || "Choose an option"}
                </option>
                {field.options?.map((option) => (
                  <option key={option} value={option} className="text-foreground">
                    {option}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-5 size-4 -translate-y-1/2 opacity-60" />
            </div>
          </FormControl>
        );

      case "checkbox":
      case "multiselect": {
        const selected = (f.value as string[]) || [];
        return (
          <FormControl>
            <div role="group" className="flex flex-wrap gap-2">
              {field.options?.map((option) => (
                <CheckboxPrimitive.Root
                  key={option}
                  checked={selected.includes(option)}
                  onCheckedChange={(checked) =>
                    f.onChange(toggleChoice(selected, option, checked === true, field.exclusiveOptions))
                  }
                  className={cn(chipClass, "text-left")}
                >
                  <CheckboxPrimitive.Indicator forceMount className="data-[state=unchecked]:hidden">
                    <CheckIcon className="size-3.5" />
                  </CheckboxPrimitive.Indicator>
                  {option}
                </CheckboxPrimitive.Root>
              ))}
            </div>
          </FormControl>
        );
      }

      default:
        return (
          <FormControl>
            <Input
              type={field.type === "email" ? "email" : "text"}
              placeholder={field.placeholder || (field.type === "email" ? "name@example.com" : "Type your answer…")}
              {...f}
              value={(f.value as string) || ""}
              className={fieldControlClass}
            />
          </FormControl>
        );
    }
  };

  return (
    <Form {...form}>
      <form
        ref={root}
        onSubmit={(e) => form.handleSubmit(onSubmit)(e)}
        className="flex flex-col gap-8 md:gap-10"
        id="camp-registration-form"
        noValidate
      >
        {isLastStep && visibleFields.length === 0 ? (
          <AnswerReview
            sections={campQuestionData.sections.slice(0, currentStep)}
            answers={{ ...(campFormData as Values | undefined) }}
            visible={visible}
            onEdit={goToStep}
          />
        ) : null}

        {visibleFields.map((field, i) => (
          <FormField
            key={field.id}
            control={form.control}
            name={field.id}
            render={({ field: f }) => (
              <FieldShell
                index={i + 1}
                field={field}
                required={isConditional(field, allFields) ? isRequiredWhenShown(field, allFields) : !!field.required}
                hint={fieldHint(field)}
              >
                {renderControl(field, f)}
              </FieldShell>
            )}
          />
        ))}

        {isLastStep ? (
          <p data-actions role="status" aria-live="polite" className="text-muted-foreground -mb-4 text-sm">
            {isSubmitting
              ? "Sending your registration. This can take a moment on a slow connection, so please keep this page open."
              : "Your registration is only sent when you tap Submit registration."}
          </p>
        ) : null}

        <div data-actions className="border-border mt-2 flex items-center justify-between gap-4 border-t pt-8">
          {currentStep > 0 ? (
            <button
              type="button"
              onClick={goBack}
              disabled={isSubmitting}
              className="text-muted-foreground hover:text-foreground focus-visible:ring-ember/30 group inline-flex items-center gap-2 rounded-full px-2 py-2 text-sm font-medium transition-colors focus-visible:ring-4 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
            >
              <ArrowLeftIcon className="size-4 transition-transform duration-300 group-hover:-translate-x-1" />
              Back
            </button>
          ) : (
            <span />
          )}

          <Magnetic strength={0.2}>
            <button
              type="submit"
              disabled={isSubmitting}
              className="group bg-foreground text-background focus-visible:ring-ember/40 relative inline-flex h-14 items-center gap-3 overflow-hidden rounded-full pr-2 pl-7 text-base font-medium focus-visible:ring-4 focus-visible:outline-none disabled:cursor-wait disabled:opacity-70"
            >
              <span className="bg-ember absolute inset-0 origin-bottom scale-y-0 transition-transform duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-y-100" />
              <span className="relative">
                {isSubmitting ? "Submitting…" : isLastStep ? "Submit registration" : "Continue"}
              </span>
              <span className="bg-background text-foreground relative grid size-10 place-items-center rounded-full">
                {isSubmitting ? (
                  <LoaderCircleIcon className="size-4 animate-spin" />
                ) : (
                  <ArrowRightIcon className="size-4 transition-transform duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:translate-x-0.5 group-hover:-rotate-45" />
                )}
              </span>
            </button>
          </Magnetic>
        </div>
      </form>
    </Form>
  );
}
