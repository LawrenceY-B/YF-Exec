"use client";

import { primaryButton } from "@/components/admin/admin-ui";
import { DateRangePicker, DateTimePicker } from "@/components/admin/date-pickers";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { timeZoneName } from "@/lib/schedule";
import { cn } from "@/lib/utils";
import { FormDetail, FormSummary } from "@/models/admin";
import { setSchedule } from "@/services/api/admin.api";
import { ApiError } from "@/services/api/http";
import { formatDistanceToNow } from "date-fns";
import { LoaderCircleIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

type Props = {
  form: Pick<FormSummary, "year" | "version" | "opensAt" | "closesAt" | "status"> &
    Partial<Pick<FormSummary, "eventStartsOn" | "eventEndsOn" | "minAge">>;
  token: string;
  onSaved: (form: FormDetail) => void;
  onOpenChange: (open: boolean) => void;
};

function DateChoice({
  legend,
  offLabel,
  onLabel,
  enabled,
  setEnabled,
  value,
  setValue,
  defaultTime,
  error,
  id,
}: {
  legend: string;
  offLabel: string;
  onLabel: string;
  enabled: boolean;
  setEnabled: (on: boolean) => void;
  value: string | null;
  setValue: (v: string) => void;
  defaultTime: { h: number; m: number };
  error?: string;
  id: string;
}) {
  return (
    <fieldset className="mt-6">
      <legend className="text-eyebrow text-muted-foreground">{legend}</legend>
      <div className="mt-2 grid gap-2">
        {[false, true].map((on) => (
          <label
            key={String(on)}
            className={cn(
              "border-border flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-sm transition-colors",
              enabled === on && "border-foreground bg-foreground/[0.04]"
            )}
          >
            <input
              type="radio"
              name={id}
              className="accent-ember"
              checked={enabled === on}
              onChange={() => setEnabled(on)}
            />
            {on ? onLabel : offLabel}
          </label>
        ))}
      </div>
      {enabled ? (
        <div className="mt-2">
          <DateTimePicker id={id} value={value} onChange={setValue} defaultTime={defaultTime} invalid={!!error} />
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-destructive mt-2 text-sm">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

function ScheduleBody({ form, token, onSaved, onOpenChange }: Props) {
  const [opensOn, setOpensOn] = useState(!!form.opensAt);
  const [closesOn, setClosesOn] = useState(!!form.closesAt);
  const [opens, setOpens] = useState<string | null>(form.opensAt);
  const [closes, setCloses] = useState<string | null>(form.closesAt);
  const [campStart, setCampStart] = useState<string | null>(form.eventStartsOn ?? null);
  const [campEnd, setCampEnd] = useState<string | null>(form.eventEndsOn ?? null);
  const [minAge, setMinAge] = useState(form.minAge ? String(form.minAge) : "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const opensAt = opensOn ? opens : null;
    const closesAt = closesOn ? closes : null;
    const next: Record<string, string> = {};
    if (opensOn && !opensAt) next.opensAt = "Pick a date and time";
    if (closesOn && !closesAt) next.closesAt = "Pick a date and time";
    if (opensAt && closesAt && closesAt <= opensAt) next.closesAt = "Registration has to close after it opens";
    if (campStart && !campEnd) next.eventEndsOn = "Pick the last day of camp too";
    if (campStart && campEnd && campEnd < campStart) next.eventEndsOn = "The last day can't be before the first day";
    const age = minAge.trim() ? Number(minAge) : null;
    if (age !== null && (!Number.isInteger(age) || age < 1 || age > 99))
      next.minAge = "Enter a whole number from 1 to 99, or leave it empty";
    const closesChanged = closesAt !== form.closesAt;
    if (closesAt && closesChanged && new Date(closesAt) <= new Date())
      next.closesAt = "This time has passed. To stop registration now, close the form instead.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const saved = await setSchedule(
        token,
        form.year,
        { opensAt, closesAt, eventStartsOn: campStart, eventEndsOn: campEnd, minAge: age },
        form.version
      );
      toast.success("Dates saved");
      onSaved(saved);
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        const by = (err.body.updatedBy as string) || "Someone else";
        const at = err.body.updatedAt as string | undefined;
        setErrors({
          form: `${by} changed this form${at ? ` ${formatDistanceToNow(new Date(at), { addSuffix: true })}` : ""}. Close this and reload to see their changes.`,
        });
      } else if (err instanceof ApiError && err.errors.length) {
        setErrors(Object.fromEntries(err.errors.map((x) => [x.path, x.message.replace(/"/g, "")])));
      } else {
        setErrors({ form: err instanceof Error ? err.message : "Couldn't save the dates" });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <DialogHeader>
        <DialogTitle className="font-display text-3xl font-normal">Dates</DialogTitle>
        <DialogDescription>
          When the {form.year} form starts and stops taking registrations. Times are in {timeZoneName()}.
          {form.status !== "published" ? " Dates only take effect once the form is published." : ""}
        </DialogDescription>
      </DialogHeader>

      <DateChoice
        id="opensAt"
        legend="Opens"
        offLabel="As soon as it's published"
        onLabel="At a set date and time"
        enabled={opensOn}
        setEnabled={setOpensOn}
        value={opens}
        setValue={setOpens}
        defaultTime={{ h: 8, m: 0 }}
        error={errors.opensAt}
      />
      <DateChoice
        id="closesAt"
        legend="Closes"
        offLabel="When someone clicks Close"
        onLabel="At a set date and time"
        enabled={closesOn}
        setEnabled={setClosesOn}
        value={closes}
        setValue={setCloses}
        defaultTime={{ h: 23, m: 59 }}
        error={errors.closesAt}
      />

      <fieldset className="border-border mt-8 border-t pt-6">
        <legend className="sr-only">Camp dates</legend>
        <p className="text-eyebrow text-muted-foreground">Camp dates</p>
        <p className="text-muted-foreground mt-1 text-xs">
          Optional. Shown on the registration form and in the confirmation email. They don&apos;t affect when
          registration is open.
        </p>
        <div className="mt-3">
          <DateRangePicker
            id="eventStartsOn"
            start={campStart}
            end={campEnd}
            onChange={(start, end) => {
              setCampStart(start);
              setCampEnd(end);
            }}
            invalid={!!(errors.eventStartsOn || errors.eventEndsOn)}
          />
          {errors.eventStartsOn || errors.eventEndsOn ? (
            <p role="alert" className="text-destructive mt-2 text-sm">
              {errors.eventStartsOn ?? errors.eventEndsOn}
            </p>
          ) : null}
        </div>
      </fieldset>

      <fieldset className="border-border mt-8 border-t pt-6">
        <legend className="sr-only">Minimum age</legend>
        <label htmlFor="minAge" className="text-eyebrow text-muted-foreground">
          Minimum age
        </label>
        <p className="text-muted-foreground mt-1 text-xs">
          Optional. People younger than this on the day they fill in the form can&apos;t register. Leave empty for no
          limit.
        </p>
        <input
          id="minAge"
          type="number"
          inputMode="numeric"
          min={1}
          max={99}
          value={minAge}
          placeholder="No minimum"
          onChange={(e) => setMinAge(e.target.value)}
          aria-invalid={!!errors.minAge}
          className={cn(
            "bg-card/70 border-input focus-visible:border-ember focus-visible:ring-ember/20 mt-3 w-32 rounded-xl border px-3.5 py-2.5 text-sm outline-none focus-visible:ring-4",
            errors.minAge && "border-destructive"
          )}
        />
        {errors.minAge ? (
          <p role="alert" className="text-destructive mt-2 text-sm">
            {errors.minAge}
          </p>
        ) : null}
      </fieldset>

      {errors.form || errors.version ? (
        <p role="alert" className="bg-destructive/10 text-destructive mt-6 rounded-2xl px-4 py-3 text-sm">
          {errors.form ?? errors.version}
        </p>
      ) : null}

      <DialogFooter className="mt-8">
        <button type="submit" disabled={busy} className={cn(primaryButton, "w-full sm:w-auto")}>
          {busy ? <LoaderCircleIcon className="size-4 animate-spin" /> : null}
          Save dates
        </button>
      </DialogFooter>
    </form>
  );
}

export function ScheduleDialog({ open, ...props }: Props & { open: boolean }) {
  return (
    <Dialog open={open} onOpenChange={props.onOpenChange}>
      <DialogContent
        data-lenis-prevent
        className="max-h-[calc(100svh-2rem)] overflow-y-auto rounded-[1.75rem] sm:max-w-md"
      >
        <ScheduleBody {...props} />
      </DialogContent>
    </Dialog>
  );
}
