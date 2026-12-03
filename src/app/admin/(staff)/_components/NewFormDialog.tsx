"use client";

import { inputClass, primaryButton } from "@/components/admin/admin-ui";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { CreateFormStart, FormSummary, TemplateSummary } from "@/models/admin";
import { createForm } from "@/services/api/admin.api";
import { ApiError } from "@/services/api/http";
import { LoaderCircleIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

type StartKind = CreateFormStart["kind"];

type Props = {
  onOpenChange: (open: boolean) => void;
  token: string;
  forms: FormSummary[];
  templates: TemplateSummary[];
  onCreated: (year: number) => void;
};

export function NewFormDialog({ open, ...props }: Props & { open: boolean }) {
  return (
    <Dialog open={open} onOpenChange={props.onOpenChange}>
      <DialogContent className="rounded-[1.75rem] sm:max-w-lg">
        <NewFormBody {...props} />
      </DialogContent>
    </Dialog>
  );
}

function NewFormBody({ onOpenChange, token, forms, templates, onCreated }: Props) {
  const nextYear = Math.max(new Date().getFullYear() + 1, ...forms.map((f) => f.year + 1));
  const [year, setYear] = useState(String(nextYear));
  const [kind, setKind] = useState<StartKind>(forms.length ? "copy" : "template");
  const [templateId, setTemplateId] = useState(
    () =>
      templates.find((t) => t.templateId === "camp-registration-standard")?.templateId ?? templates[0]?.templateId ?? ""
  );
  const [copyFromYear, setCopyFromYear] = useState(forms[0] ? String(forms[0].year) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const y = Number(year);
    if (!/^\d{4}$/.test(year)) return setError("Enter a 4-digit year");
    const start: CreateFormStart =
      kind === "template"
        ? { kind, templateId }
        : kind === "copy"
          ? { kind, copyFromYear: Number(copyFromYear) }
          : { kind };
    setBusy(true);
    setError(null);
    try {
      await createForm(token, y, start);
      toast.success(`Draft for ${y} created`);
      onOpenChange(false);
      onCreated(y);
    } catch (err) {
      setError(err instanceof ApiError || err instanceof Error ? err.message : "Couldn't create the form");
    } finally {
      setBusy(false);
    }
  };

  const options: { kind: StartKind; title: string; body: string; disabled?: boolean }[] = [
    {
      kind: "copy",
      title: "Copy a previous year",
      body: "Start from an earlier form. Its year text is updated for you.",
      disabled: forms.length === 0,
    },
    { kind: "template", title: "Use a template", body: "Start from a saved template, like the standard camp form." },
    {
      kind: "blank",
      title: "Start blank",
      body: "Only the six core questions (name, gender, date of birth, phone, email).",
    },
  ];

  return (
    <form onSubmit={submit} noValidate>
      <DialogHeader>
        <DialogTitle className="font-display text-3xl font-normal">New camp form</DialogTitle>
        <DialogDescription>It starts as a draft. Nobody sees it until you publish it.</DialogDescription>
      </DialogHeader>

      <label htmlFor="year" className="text-eyebrow text-muted-foreground mt-6 block">
        Camp year
      </label>
      <input
        id="year"
        inputMode="numeric"
        value={year}
        onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))}
        className={cn(inputClass, "mt-2")}
      />

      <fieldset className="mt-6">
        <legend className="text-eyebrow text-muted-foreground">Start from</legend>
        <div className="mt-2 grid gap-2">
          {options.map((o) => (
            <label
              key={o.kind}
              className={cn(
                "border-border has-[:checked]:border-foreground has-[:checked]:bg-foreground/[0.04] flex cursor-pointer gap-3 rounded-2xl border p-4 transition-colors",
                o.disabled && "pointer-events-none opacity-40"
              )}
            >
              <input
                type="radio"
                name="start"
                className="accent-ember mt-1"
                checked={kind === o.kind}
                disabled={o.disabled}
                onChange={() => setKind(o.kind)}
              />
              <span className="flex-1">
                <span className="block text-sm font-medium">{o.title}</span>
                <span className="text-muted-foreground block text-xs">{o.body}</span>
                {kind === o.kind && o.kind === "template" ? (
                  <select
                    aria-label="Template"
                    value={templateId}
                    onChange={(e) => setTemplateId(e.target.value)}
                    className="border-input bg-card mt-3 h-10 w-full rounded-xl border px-3 text-sm"
                  >
                    {templates.map((t) => (
                      <option key={t.templateId} value={t.templateId}>
                        {t.name} ({t.fields} questions)
                      </option>
                    ))}
                  </select>
                ) : null}
                {kind === o.kind && o.kind === "copy" ? (
                  <select
                    aria-label="Year to copy"
                    value={copyFromYear}
                    onChange={(e) => setCopyFromYear(e.target.value)}
                    className="border-input bg-card mt-3 h-10 w-full rounded-xl border px-3 text-sm"
                  >
                    {forms.map((f) => (
                      <option key={f.year} value={f.year}>
                        {f.year} — {f.title}
                      </option>
                    ))}
                  </select>
                ) : null}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {error ? (
        <p role="alert" className="text-destructive mt-4 text-sm">
          {error}
        </p>
      ) : null}

      <DialogFooter className="mt-8">
        <button type="submit" disabled={busy} className={cn(primaryButton, "w-full sm:w-auto")}>
          {busy ? <LoaderCircleIcon className="size-4 animate-spin" /> : null}
          Create draft
        </button>
      </DialogFooter>
    </form>
  );
}
