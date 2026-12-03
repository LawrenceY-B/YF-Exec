"use client";

import { cardClass, dangerButton, primaryButton, secondaryButton } from "@/components/admin/admin-ui";
import { OnboardingTour } from "@/components/admin/onboarding-tour";
import { ScheduleDialog } from "@/components/admin/schedule-dialog";
import { dashboardTour } from "@/components/admin/tours";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { EASE_OUT, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { formatWhen, scheduleSummary, STATE_LABEL, STATE_STYLE } from "@/lib/schedule";
import { cn } from "@/lib/utils";
import { FormSummary, TemplateSummary } from "@/models/admin";
import { changeFormStatus, deleteForm, LifecycleAction, listForms, listTemplates } from "@/services/api/admin.api";
import { ApiError, ApiFieldError } from "@/services/api/http";
import { useAdminSession } from "@/store/admin-session.store";
import { formatDistanceToNow } from "date-fns";
import {
  ArrowUpRightIcon,
  CalendarClockIcon,
  LoaderCircleIcon,
  PencilIcon,
  PlusIcon,
  RotateCcwIcon,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { NewFormDialog } from "./_components/NewFormDialog";

type PendingAction = { form: FormSummary; action: LifecycleAction | "delete" };

function describeAction({ form, action }: PendingAction, live?: FormSummary) {
  const y = form.year;
  switch (action) {
    case "publish":
      return {
        title: `Publish the ${y} form?`,
        body: [
          form.opensAt && new Date(form.opensAt) > new Date()
            ? `It becomes the public registration form, and starts accepting registrations on ${formatWhen(form.opensAt)}.`
            : `It becomes the public registration form and starts accepting registrations straight away.`,
          form.closesAt ? `Registration closes automatically on ${formatWhen(form.closesAt)}.` : null,
          live && live.year !== y
            ? `The ${live.year} form is live right now. Publishing ${y} closes it; its ${live.submissions} registrations are kept.`
            : null,
        ],
        confirm: "Publish",
      };
    case "close":
      return {
        title: `Close registration for ${y}?`,
        body: [
          "The form is hidden from the public and stops accepting registrations.",
          `The ${form.submissions} registrations so far are kept, and you can publish it again later.`,
        ],
        confirm: "Close registration",
      };
    case "unpublish":
      return {
        title: `Move ${y} back to draft?`,
        body: ["It disappears from the public site. Nobody has registered yet, so nothing is lost."],
        confirm: "Move to draft",
      };
    case "delete":
      return {
        title: `Delete the ${y} form?`,
        body: ["This permanently deletes the form and can't be undone."],
        confirm: "Delete form",
      };
  }
}

export default function FormsDashboard() {
  const token = useAdminSession((s) => s.token)!;
  const firstName = useAdminSession((s) => s.user?.name.split(" ")[0] ?? "");
  const [forms, setForms] = useState<FormSummary[] | null>(null);
  const [templates, setTemplates] = useState<TemplateSummary[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [scheduling, setScheduling] = useState<FormSummary | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionErrors, setActionErrors] = useState<{ message: string; errors: ApiFieldError[] } | null>(null);
  const root = useRef<HTMLDivElement>(null);

  const [reloadKey, setReloadKey] = useState(0);
  const load = useCallback(() => {
    setLoadError(null);
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listForms(token), listTemplates(token)])
      .then(([f, t]) => {
        if (cancelled) return;
        setForms(f);
        setTemplates(t);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : "Couldn't load forms");
      });
    return () => {
      cancelled = true;
    };
  }, [token, reloadKey]);

  useGSAP(
    () => {
      if (!forms || prefersReducedMotion()) return;
      gsap.from("[data-row]", { y: 28, autoAlpha: 0, duration: 0.9, stagger: 0.06, ease: EASE_OUT });
    },
    { scope: root, dependencies: [forms === null] }
  );

  const live = forms?.find((f) => f.status === "published");

  const runAction = async () => {
    if (!pending) return;
    const { form, action } = pending;
    setActionBusy(true);
    setActionErrors(null);
    try {
      if (action === "delete") {
        await deleteForm(token, form.year);
        toast.success(`${form.year} form deleted`);
      } else {
        const res = await changeFormStatus(token, form.year, action);
        const closed = Number(res.closedOtherForms) || 0;
        toast.success(res.message, {
          description: closed ? `${closed} other form${closed > 1 ? "s were" : " was"} closed.` : undefined,
        });
      }
      setPending(null);
      load();
    } catch (err) {
      if (err instanceof ApiError && err.errors.length) {
        setActionErrors({ message: err.message, errors: err.errors });
      } else {
        toast.error(err instanceof Error ? err.message : "That didn't work");
        setPending(null);
      }
    } finally {
      setActionBusy(false);
    }
  };

  const copy = pending ? describeAction(pending, live) : null;

  return (
    <div ref={root} className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-eyebrow text-muted-foreground">Camp registration</p>
          <h1 className="mt-2 text-[clamp(3rem,7vw,6rem)] leading-[0.9] font-semibold tracking-[-0.05em]">
            Forms<span className="text-ember">.</span>
          </h1>
        </div>
        <button
          type="button"
          data-tour="new-form"
          onClick={() => setNewOpen(true)}
          disabled={!forms}
          className={cn(primaryButton, "h-12")}
        >
          <PlusIcon className="size-4" /> New form
        </button>
      </div>

      {live ? (
        <div
          data-row
          data-tour="live"
          className={cn(cardClass, "mt-10 flex flex-wrap items-center justify-between gap-4 p-6 md:p-8")}
        >
          <div className="flex items-center gap-4">
            <span className="relative flex size-2.5">
              {live.registrationState === "open" ? (
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />
              ) : null}
              <span
                className={cn(
                  "relative inline-flex size-2.5 rounded-full",
                  live.registrationState === "open"
                    ? "bg-emerald-500"
                    : live.registrationState === "scheduled"
                      ? "bg-sky-500"
                      : "bg-foreground/30"
                )}
              />
            </span>
            <div>
              <p className="text-eyebrow text-muted-foreground">
                {live.registrationState === "open"
                  ? "Live now"
                  : live.registrationState === "scheduled"
                    ? "Published, not open yet"
                    : "Published, registration ended"}
              </p>
              <p className="font-display text-2xl md:text-3xl">{live.title}</p>
              {scheduleSummary(live) ? (
                <p className="text-muted-foreground mt-1 flex items-center gap-1.5 text-sm">
                  <CalendarClockIcon className="size-3.5" /> {scheduleSummary(live)}
                </p>
              ) : null}
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-right">
              <p className="text-4xl font-semibold tracking-tight tabular-nums">{live.submissions}</p>
              <p className="text-eyebrow text-muted-foreground">registrations</p>
            </div>
            <Link href="/camp-registration" target="_blank" className={secondaryButton}>
              View public form <ArrowUpRightIcon className="size-3.5" />
            </Link>
          </div>
        </div>
      ) : forms ? (
        <p data-row className="bg-ember/10 mt-10 rounded-2xl px-5 py-4 text-sm">
          No form is published, so registration is closed on the public site.
        </p>
      ) : null}

      <section aria-label="All forms" className="mt-12">
        {loadError ? (
          <div className={cn(cardClass, "flex flex-col items-start gap-4 p-8")}>
            <p className="text-destructive">{loadError}</p>
            <button type="button" onClick={load} className={secondaryButton}>
              <RotateCcwIcon className="size-3.5" /> Try again
            </button>
          </div>
        ) : !forms ? (
          <div role="status" className="text-muted-foreground flex items-center gap-2 text-sm">
            <LoaderCircleIcon className="size-4 animate-spin" /> Loading forms…
          </div>
        ) : forms.length === 0 ? (
          <div className={cn(cardClass, "p-10 text-center")}>
            <p className="font-display text-3xl">No forms yet</p>
            <p className="text-muted-foreground mt-2 text-sm">
              Create one from the standard camp template to get started.
            </p>
          </div>
        ) : (
          <ul className="border-border divide-border divide-y border-y">
            {forms.map((form, i) => (
              <li
                key={form.year}
                data-tour={i === 0 ? "form-row" : undefined}
                data-row
                className="grid grid-cols-[8.5rem_1fr] items-start gap-x-6 gap-y-3 py-6 lg:grid-cols-[10rem_1fr_auto_auto] lg:items-center"
              >
                <span className="row-span-3 text-5xl leading-none font-semibold tracking-[-0.05em] tabular-nums lg:row-span-1 lg:text-6xl">
                  {form.year}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "text-eyebrow rounded-full px-2.5 py-1 leading-none",
                        STATE_STYLE[form.registrationState]
                      )}
                    >
                      {STATE_LABEL[form.registrationState]}
                    </span>
                    <span className="text-eyebrow text-muted-foreground">v{form.version}</span>
                  </div>
                  <p className="mt-2 font-medium lg:truncate">{form.title}</p>
                  {scheduleSummary(form) ? (
                    <p className="text-foreground/80 mt-1 flex items-center gap-1.5 text-xs">
                      <CalendarClockIcon className="size-3.5" /> {scheduleSummary(form)}
                    </p>
                  ) : null}
                  <p className="text-muted-foreground mt-0.5 text-xs">
                    {form.updatedAt
                      ? `Updated ${formatDistanceToNow(new Date(form.updatedAt), { addSuffix: true })}`
                      : null}
                    {form.updatedBy ? ` by ${form.updatedBy}` : null}
                  </p>
                </div>
                <div className="col-start-2 lg:col-start-auto lg:text-right">
                  <span className="text-2xl font-semibold tabular-nums">{form.submissions}</span>{" "}
                  <span className="text-muted-foreground text-xs">registrations</span>
                </div>
                <div className="col-start-2 flex flex-wrap gap-2 lg:col-start-auto lg:justify-end">
                  <Link
                    href={`/admin/forms/${form.year}`}
                    data-tour={i === 0 ? "edit" : undefined}
                    className={cn(secondaryButton, "bg-foreground text-background")}
                  >
                    <PencilIcon className="size-3.5" /> Edit
                  </Link>
                  <button
                    type="button"
                    className={secondaryButton}
                    onClick={() => setScheduling(form)}
                    data-tour={i === 0 ? "dates" : undefined}
                  >
                    <CalendarClockIcon className="size-3.5" /> Dates
                  </button>
                  {form.status !== "published" ? (
                    <button
                      type="button"
                      className={secondaryButton}
                      onClick={() => setPending({ form, action: "publish" })}
                    >
                      {form.status === "closed" ? "Reopen" : "Publish"}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className={secondaryButton}
                        onClick={() => setPending({ form, action: "close" })}
                      >
                        Close
                      </button>
                      {form.submissions === 0 ? (
                        <button
                          type="button"
                          className={secondaryButton}
                          onClick={() => setPending({ form, action: "unpublish" })}
                        >
                          Unpublish
                        </button>
                      ) : null}
                    </>
                  )}
                  {form.status !== "published" && form.submissions === 0 ? (
                    <button
                      type="button"
                      className={dangerButton}
                      onClick={() => setPending({ form, action: "delete" })}
                    >
                      Delete
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {forms ? <OnboardingTour tourId="dashboard" steps={dashboardTour(firstName)} /> : null}

      {scheduling && token ? (
        <ScheduleDialog
          open

          form={scheduling}

          token={token}

          onOpenChange={(open) => !open && setScheduling(null)}

          onSaved={() => load()}
        />
      ) : null}

      {forms ? (
        <NewFormDialog
          open={newOpen}
          onOpenChange={setNewOpen}
          token={token}
          forms={forms}
          templates={templates}
          onCreated={() => load()}
        />
      ) : null}

      <AlertDialog
        open={!!pending}
        onOpenChange={(open) => {
          if (!open && !actionBusy) {
            setPending(null);
            setActionErrors(null);
          }
        }}
      >
        <AlertDialogContent className="rounded-[1.75rem]">
          {copy ? (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle className="font-display text-3xl font-normal">{copy.title}</AlertDialogTitle>
                <AlertDialogDescription asChild>
                  <div className="space-y-2">
                    {copy.body.filter(Boolean).map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                  </div>
                </AlertDialogDescription>
              </AlertDialogHeader>
              {actionErrors ? (
                <div role="alert" className="bg-destructive/10 rounded-2xl p-4 text-sm">
                  <p className="text-destructive font-medium">{actionErrors.message}</p>
                  <ul className="text-muted-foreground mt-2 list-disc space-y-1 pl-5">
                    {actionErrors.errors.map((e) => (
                      <li key={e.path + e.message}>{e.message.replace(/"/g, "")}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <AlertDialogFooter>
                <AlertDialogCancel className="rounded-full" disabled={actionBusy}>
                  Cancel
                </AlertDialogCancel>
                <button
                  type="button"
                  onClick={runAction}
                  disabled={actionBusy}
                  className={cn(primaryButton, pending?.action === "delete" && "bg-destructive text-white")}
                >
                  {actionBusy ? <LoaderCircleIcon className="size-4 animate-spin" /> : null}
                  {copy.confirm}
                </button>
              </AlertDialogFooter>
            </>
          ) : null}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
