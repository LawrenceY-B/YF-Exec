"use client";

import { supportsExclusive } from "@/lib/exclusive-options";
import { cn } from "@/lib/utils";
import { FieldType } from "@/models/admin";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronDownIcon,
  GripVerticalIcon,
  LockIcon,
  PlusIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { EditorField, FIELD_TYPE_LABEL } from "../_lib/editor";

const label = "text-eyebrow text-muted-foreground mb-2 block";
const input =
  "bg-card/70 border-input w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-[border-color,box-shadow] focus-visible:border-ember focus-visible:ring-ember/20 focus-visible:ring-4 disabled:opacity-60";

type Props = {
  field: EditorField;
  open: boolean;
  onToggle: () => void;
  onChange: (patch: Partial<EditorField>) => void;
  onDelete: () => void;
  onMove: (sectionKey: string) => void;
  sections: { key: string; title: string }[];
  sectionKey: string;
  fieldTypes: { type: FieldType; hasOptions: boolean }[];
  /** Earlier saved questions with options, which this one can depend on. */
  controllers: { id: string; label: string; options: string[] }[];
  isCore: boolean;
  isLocked: boolean;
  problems: string[];
  tourTarget?: boolean;
};

export function FieldCard({
  field,
  open,
  onToggle,
  onChange,
  onDelete,
  onMove,
  sections,
  sectionKey,
  fieldTypes,
  controllers,
  isCore,
  isLocked,
  problems,
  tourTarget,
}: Props) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: field.key,
  });
  const hasOptions = fieldTypes.find((t) => t.type === field.type)?.hasOptions ?? false;
  const cantRetype = isCore || isLocked;
  const cantDelete = isCore || isLocked;
  const options = field.options ?? [];
  const exclusive = field.exclusiveOptions ?? [];
  const multiChoice = supportsExclusive(field.type);

  const setOptions = (next: string[]) => onChange({ options: next });
  const renameOption = (i: number, text: string) =>
    onChange({
      options: options.map((o, j) => (j === i ? text : o)),
      exclusiveOptions: exclusive.map((x) => (x === options[i] ? text : x)),
    });
  const removeOption = (i: number) =>
    onChange({
      options: options.filter((_, j) => j !== i),
      exclusiveOptions: exclusive.filter((x) => x !== options[i]),
    });
  const toggleExclusive = (option: string) =>
    onChange({
      exclusiveOptions: exclusive.includes(option) ? exclusive.filter((x) => x !== option) : [...exclusive, option],
    });
  const showIf = field.showIf;
  const controller = showIf ? controllers.find((c) => c.id === showIf.fieldId) : undefined;
  const toggleShowIfOption = (option: string) => {
    if (!showIf) return;
    const anyOf = showIf.anyOf.includes(option) ? showIf.anyOf.filter((o) => o !== option) : [...showIf.anyOf, option];
    onChange({ showIf: { ...showIf, anyOf } });
  };
  const moveOption = (i: number, dir: -1 | 1) => {
    const next = [...options];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    setOptions(next);
  };

  return (
    <li
      ref={setNodeRef}
      data-tour={tourTarget ? "question" : undefined}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "border-border bg-background/70 rounded-2xl border backdrop-blur transition-shadow",
        isDragging && "relative z-10 shadow-2xl",
        problems.length && "border-destructive/60"
      )}
    >
      <div className="flex items-center gap-2 p-2 pr-3">
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Drag to reorder "${field.label || "Untitled question"}"`}
          className="text-muted-foreground hover:text-foreground grid size-9 shrink-0 cursor-grab touch-none place-items-center rounded-xl active:cursor-grabbing"
        >
          <GripVerticalIcon className="size-4" />
        </button>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <span className="min-w-0 flex-1">
            <span className={cn("block truncate text-sm font-medium", !field.label && "text-muted-foreground italic")}>
              {field.label || "Untitled question"}
              {field.required ? <span className="text-ember ml-1">*</span> : null}
            </span>
            <span className="text-muted-foreground flex items-center gap-2 text-xs">
              {FIELD_TYPE_LABEL[field.type]}
              {field.id ? (
                <span className="font-mono opacity-70">· {field.id}</span>
              ) : (
                <span className="opacity-70">· new</span>
              )}
            </span>
          </span>
          {isCore ? (
            <span className="text-eyebrow bg-foreground/5 flex items-center gap-1 rounded-full px-2 py-1">
              <LockIcon className="size-3" /> Core
            </span>
          ) : isLocked ? (
            <span className="text-eyebrow bg-foreground/5 flex items-center gap-1 rounded-full px-2 py-1">
              <LockIcon className="size-3" /> Answered
            </span>
          ) : null}
          <ChevronDownIcon className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")} />
        </button>
      </div>

      {problems.length ? (
        <ul className="text-destructive -mt-1 px-4 pb-3 text-xs">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      ) : null}

      {open ? (
        <div className="border-border grid gap-4 border-t p-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className={label} htmlFor={`${field.key}-label`}>
              Question
            </label>
            <input
              id={`${field.key}-label`}
              className={input}
              value={field.label}
              maxLength={500}
              placeholder="What do you want to ask?"
              onChange={(e) => onChange({ label: e.target.value })}
            />
          </div>

          <div>
            <label className={label} htmlFor={`${field.key}-type`}>
              Answer type
            </label>
            <select
              id={`${field.key}-type`}
              className={cn(input, "appearance-none")}
              value={field.type}
              disabled={cantRetype}
              onChange={(e) => {
                const type = e.target.value as FieldType;
                const nextHasOptions = fieldTypes.find((t) => t.type === type)?.hasOptions;
                onChange({
                  type,
                  options: nextHasOptions ? (options.length ? options : ["Option 1", "Option 2"]) : undefined,
                });
              }}
            >
              {fieldTypes.map((t) => (
                <option key={t.type} value={t.type}>
                  {FIELD_TYPE_LABEL[t.type]}
                </option>
              ))}
            </select>
            {cantRetype ? (
              <p className="text-muted-foreground mt-1.5 text-xs">
                {isCore ? "Registration depends on this question." : "People have already answered this question."}
              </p>
            ) : null}
          </div>

          <div className="flex items-end">
            <label className="border-border flex h-[42px] w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 text-sm">
              Required
              <input
                type="checkbox"
                className="accent-ember size-4"
                checked={!!field.required}
                onChange={(e) => onChange({ required: e.target.checked })}
              />
            </label>
          </div>

          <div className="md:col-span-2">
            <label className={label} htmlFor={`${field.key}-desc`}>
              Help text
            </label>
            <textarea
              id={`${field.key}-desc`}
              className={cn(input, "min-h-16 resize-y")}
              value={field.description ?? ""}
              maxLength={2000}
              placeholder="Shown under the question (optional)"
              onChange={(e) => onChange({ description: e.target.value })}
            />
          </div>

          {hasOptions ? (
            <div className="md:col-span-2">
              <span className={label}>Options</span>
              <ul className="space-y-2">
                {options.map((opt, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <input
                      aria-label={`Option ${i + 1}`}
                      className={input}
                      value={opt}
                      maxLength={200}
                      onChange={(e) => renameOption(i, e.target.value)}
                    />
                    {multiChoice ? (
                      <button
                        type="button"
                        aria-pressed={exclusive.includes(opt)}
                        onClick={() => toggleExclusive(opt)}
                        title="When ticked, this must be the only answer"
                        className={cn(
                          "shrink-0 rounded-full border px-2.5 py-1 text-xs whitespace-nowrap transition-colors",
                          exclusive.includes(opt)
                            ? "border-foreground bg-foreground text-background"
                            : "border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                        )}
                      >
                        Only answer
                      </button>
                    ) : null}
                    <button
                      type="button"
                      aria-label="Move option up"
                      disabled={i === 0}
                      onClick={() => moveOption(i, -1)}
                      className="hover:bg-foreground/5 grid size-9 shrink-0 place-items-center rounded-lg disabled:opacity-30"
                    >
                      <ArrowUpIcon className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Move option down"
                      disabled={i === options.length - 1}
                      onClick={() => moveOption(i, 1)}
                      className="hover:bg-foreground/5 grid size-9 shrink-0 place-items-center rounded-lg disabled:opacity-30"
                    >
                      <ArrowDownIcon className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Remove option"
                      disabled={options.length <= 1}
                      onClick={() => removeOption(i)}
                      className="hover:bg-destructive/10 hover:text-destructive grid size-9 shrink-0 place-items-center rounded-lg disabled:opacity-30"
                    >
                      <XIcon className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => setOptions([...options, `Option ${options.length + 1}`])}
                className="text-ember mt-2 inline-flex items-center gap-1 text-sm font-medium"
              >
                <PlusIcon className="size-3.5" /> Add option
              </button>
              {multiChoice ? (
                <p className="text-muted-foreground mt-2 text-xs">
                  Mark an option <strong>Only answer</strong> (like &ldquo;All the days&rdquo; or &ldquo;None&rdquo;) so
                  it can&apos;t be ticked together with other options.
                </p>
              ) : null}
            </div>
          ) : (
            <div className="md:col-span-2">
              <label className={label} htmlFor={`${field.key}-ph`}>
                Placeholder
              </label>
              <input
                id={`${field.key}-ph`}
                className={input}
                value={field.placeholder ?? ""}
                maxLength={200}
                placeholder="Example answer shown in the empty box (optional)"
                onChange={(e) => onChange({ placeholder: e.target.value })}
              />
            </div>
          )}

          <div className="md:col-span-2">
            <label className={label} htmlFor={`${field.key}-link`}>
              Link
            </label>
            <input
              id={`${field.key}-link`}
              type="url"
              className={input}
              value={field.link ?? ""}
              placeholder="https://… (optional, e.g. a WhatsApp group)"
              onChange={(e) => onChange({ link: e.target.value })}
            />
          </div>

          <div className="md:col-span-2">
            <label className={label} htmlFor={`${field.key}-showif`}>
              Show this question
            </label>
            <select
              id={`${field.key}-showif`}
              className={cn(input, "appearance-none")}
              value={showIf?.fieldId ?? ""}
              onChange={(e) =>
                onChange({ showIf: e.target.value ? { fieldId: e.target.value, anyOf: [] } : undefined })
              }
            >
              <option value="">Always</option>
              {showIf && !controller ? (
                <option value={showIf.fieldId}>Only when &ldquo;{showIf.fieldId}&rdquo; is answered with…</option>
              ) : null}
              {controllers.map((c) => (
                <option key={c.id} value={c.id}>
                  Only when &ldquo;{c.label}&rdquo; is answered with…
                </option>
              ))}
            </select>
            {showIf && controller ? (
              <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Answers that show this question">
                {controller.options.map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={showIf.anyOf.includes(option)}
                    onClick={() => toggleShowIfOption(option)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs transition-colors",
                      showIf.anyOf.includes(option)
                        ? "border-foreground bg-foreground text-background"
                        : "border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                    )}
                  >
                    {option}
                  </button>
                ))}
              </div>
            ) : null}
            <p className="text-muted-foreground mt-1.5 text-xs">
              {showIf
                ? "Hidden until one of the selected answers is picked. If it's required, it's only required when shown."
                : "Make this a follow-up: it can depend on a saved question with options that comes before it."}
            </p>
          </div>

          <div className="border-border flex flex-wrap items-center justify-between gap-3 border-t pt-4 md:col-span-2">
            <label className="text-muted-foreground flex items-center gap-2 text-xs">
              Move to
              <select
                className="border-input bg-card/70 rounded-lg border px-2 py-1.5 text-xs"
                value={sectionKey}
                onChange={(e) => onMove(e.target.value)}
              >
                {sections.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.title || "Untitled section"}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={onDelete}
              disabled={cantDelete}
              title={
                cantDelete
                  ? isCore
                    ? "Core questions can't be deleted"
                    : "Answered questions can't be deleted"
                  : undefined
              }
              className="text-destructive hover:bg-destructive/10 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium disabled:opacity-40"
            >
              <Trash2Icon className="size-3.5" /> Delete question
            </button>
          </div>
        </div>
      ) : null}
    </li>
  );
}
