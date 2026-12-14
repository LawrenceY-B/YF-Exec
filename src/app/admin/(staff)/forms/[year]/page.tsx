"use client";

import { cardClass, primaryButton, secondaryButton } from "@/components/admin/admin-ui";
import { OnboardingTour } from "@/components/admin/onboarding-tour";
import { ScheduleDialog } from "@/components/admin/schedule-dialog";
import { editorTour } from "@/components/admin/tours";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { scheduleSummary, STATE_LABEL, STATE_STYLE } from "@/lib/schedule";
import { cn } from "@/lib/utils";
import { BuilderMeta, FieldType, FormDetail, StructureProblem } from "@/models/admin";
import { getBuilderMeta, getForm, saveForm, validateForm } from "@/services/api/admin.api";
import { ApiError } from "@/services/api/http";
import { useAdminSession } from "@/store/admin-session.store";
import { useLeaveGuard } from "@/store/leave-guard.store";
import {
  closestCenter,
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { formatDistanceToNow } from "date-fns";
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  CalendarClockIcon,
  CheckIcon,
  EyeIcon,
  GripVerticalIcon,
  LoaderCircleIcon,
  PlusIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { FieldCard } from "./_components/FieldCard";
import { PreviewPanel } from "./_components/PreviewPanel";
import {
  EditorField,
  EditorForm,
  EditorSection,
  FIELD_TYPE_LABEL,
  newField,
  newSection,
  problemTarget,
  stripQuotes,
  toEditor,
  toPayload,
  toPreview,
} from "./_lib/editor";

const inputClass =
  "bg-card/70 border-input w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-[border-color,box-shadow] focus-visible:border-ember focus-visible:ring-ember/20 focus-visible:ring-4";
const labelClass = "text-eyebrow text-muted-foreground mb-2 block";

type Conflict = { updatedBy?: string; updatedAt?: string };

function useDndSensors() {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
}

function AddQuestion({ meta, onAdd }: { meta: BuilderMeta; onAdd: (type: FieldType, hasOptions: boolean) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="border-border text-muted-foreground hover:text-foreground hover:border-foreground/40 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed py-3 text-sm transition-colors"
        >
          <PlusIcon className="size-4" /> Add question
        </button>
      </PopoverTrigger>
      <PopoverContent align="center" className="w-72 rounded-2xl p-2">
        <p className="text-eyebrow text-muted-foreground px-2 pt-1 pb-2">Answer type</p>
        <div className="grid grid-cols-2 gap-1">
          {meta.fieldTypes.map((t) => (
            <button
              key={t.type}
              type="button"
              onClick={() => {
                onAdd(t.type, t.hasOptions);
                setOpen(false);
              }}
              className="hover:bg-foreground hover:text-background rounded-xl px-3 py-2 text-left text-sm transition-colors"
            >
              {FIELD_TYPE_LABEL[t.type]}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

type SectionProps = {
  section: EditorSection;
  index: number;
  meta: BuilderMeta;
  sections: { key: string; title: string }[];
  /** Every question of the form, in order. */
  allFields: EditorField[];
  openKey: string | null;
  setOpenKey: (key: string | null) => void;
  coreIds: Set<string>;
  lockedIds: Set<string>;
  problemsByKey: Map<string, string[]>;
  onChange: (patch: Partial<EditorSection>) => void;
  onFieldChange: (fieldKey: string, patch: Partial<EditorField>) => void;
  onFieldDelete: (fieldKey: string) => void;
  onFieldMove: (fieldKey: string, toSection: string) => void;
  onAddField: (type: FieldType, hasOptions: boolean) => void;
  onDelete: () => void;
  canDelete: boolean;
};

function SectionCard(props: SectionProps) {
  const { section, index, meta, openKey, setOpenKey, coreIds, lockedIds, problemsByKey } = props;
  // A question can depend on a saved question with options that comes before it.
  const controllersFor = (fieldKey: string) => {
    const before = props.allFields.slice(
      0,
      props.allFields.findIndex((f) => f.key === fieldKey)
    );
    const withOptions = new Set(meta.fieldTypes.filter((t) => t.hasOptions).map((t) => t.type));
    return before
      .filter((f) => f.id && withOptions.has(f.type))
      .map((f) => ({ id: f.id!, label: f.label || f.id!, options: (f.options ?? []).filter((o) => o.trim()) }));
  };
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: section.key,
  });
  const sensors = useDndSensors();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const sectionProblems = problemsByKey.get(section.key) ?? [];

  const onFieldsDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = section.fields.findIndex((f) => f.key === active.id);
    const to = section.fields.findIndex((f) => f.key === over.id);
    props.onChange({ fields: arrayMove(section.fields, from, to) });
  };

  return (
    <section
      id={`section-${section.key}`}
      data-tour={index === 0 ? "section" : undefined}
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(cardClass, "scroll-mt-40 p-5 md:p-6", isDragging && "relative z-20 shadow-2xl")}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Drag to reorder section "${section.title}"`}
          className="text-muted-foreground hover:text-foreground mt-1 grid size-9 shrink-0 cursor-grab touch-none place-items-center rounded-xl active:cursor-grabbing"
        >
          <GripVerticalIcon className="size-4" />
        </button>
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex items-center gap-3">
            <span className="text-eyebrow text-muted-foreground tabular-nums">
              Section {String(index + 1).padStart(2, "0")}
            </span>
            <span className="text-muted-foreground text-xs">
              {section.fields.length} question{section.fields.length === 1 ? "" : "s"}
            </span>
          </div>
          <input
            aria-label="Section title"
            value={section.title}
            maxLength={200}
            onChange={(e) => props.onChange({ title: e.target.value })}
            placeholder="Section title"
            className="font-display focus-visible:border-ember w-full border-b border-transparent bg-transparent text-3xl outline-none"
          />
          <textarea
            aria-label="Section description"
            value={section.description ?? ""}
            maxLength={2000}
            onChange={(e) => props.onChange({ description: e.target.value })}
            placeholder="Short description shown above the questions (optional)"
            className={cn(inputClass, "min-h-14 resize-y")}
          />
          {sectionProblems.map((p) => (
            <p key={p} className="text-destructive text-xs">
              {p}
            </p>
          ))}
        </div>
        <button
          type="button"
          disabled={!props.canDelete}
          onClick={() => (confirmDelete ? props.onDelete() : setConfirmDelete(true))}
          onBlur={() => setConfirmDelete(false)}
          title={props.canDelete ? undefined : "This section has core or answered questions"}
          className={cn(
            "text-destructive hover:bg-destructive/10 inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium disabled:opacity-30",
            confirmDelete && "bg-destructive hover:bg-destructive text-white"
          )}
        >
          <Trash2Icon className="size-3.5" />
          {confirmDelete ? "Click to confirm" : "Delete"}
        </button>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onFieldsDragEnd}>
        <SortableContext items={section.fields.map((f) => f.key)} strategy={verticalListSortingStrategy}>
          <ul className="mt-5 space-y-2">
            {section.fields.map((field, fieldIndex) => (
              <FieldCard
                key={field.key}
                tourTarget={index === 0 && fieldIndex === 0}
                field={field}
                open={openKey === field.key}
                onToggle={() => setOpenKey(openKey === field.key ? null : field.key)}
                onChange={(patch) => props.onFieldChange(field.key, patch)}
                onDelete={() => props.onFieldDelete(field.key)}
                onMove={(to) => props.onFieldMove(field.key, to)}
                sections={props.sections}
                sectionKey={section.key}
                fieldTypes={meta.fieldTypes}
                controllers={controllersFor(field.key)}
                isCore={!!field.id && coreIds.has(field.id)}
                isLocked={!!field.id && lockedIds.has(field.id)}
                problems={problemsByKey.get(field.key) ?? []}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      <div className="mt-3">
        <AddQuestion meta={meta} onAdd={props.onAddField} />
      </div>
    </section>
  );
}

export default function FormEditorPage() {
  const params = useParams<{ year: string }>();
  const year = Number(params.year);
  const token = useAdminSession((s) => s.token)!;

  const [detail, setDetail] = useState<FormDetail | null>(null);
  const [meta, setMeta] = useState<BuilderMeta | null>(null);
  const [form, setForm] = useState<EditorForm | null>(null);
  const [savedJson, setSavedJson] = useState("");
  const [lockedIds, setLockedIds] = useState<Set<string>>(new Set());
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [problems, setProblems] = useState<StructureProblem[]>([]);
  const [warnings, setWarnings] = useState<StructureProblem[]>([]);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const sensors = useDndSensors();

  const optionTypes = useMemo(
    () => new Set(meta?.fieldTypes.filter((t) => t.hasOptions).map((t) => t.type) ?? []),
    [meta]
  );
  const coreIds = useMemo(() => new Set(meta?.coreFields["camp-registration"]?.map((c) => c.id) ?? []), [meta]);
  const payload = useMemo(() => (form && meta ? toPayload(form, optionTypes) : null), [form, meta, optionTypes]);
  const payloadJson = useMemo(() => (payload ? JSON.stringify(payload) : ""), [payload]);
  const dirty = !!payload && payloadJson !== savedJson;
  const previewForm = useMemo(
    () => (previewOpen && form ? toPreview(form, year, optionTypes) : null),
    [previewOpen, form, year, optionTypes]
  );

  useEffect(() => {
    let cancelled = false;
    Promise.all([getForm(token, year), getBuilderMeta(token)])
      .then(([d, m]) => {
        if (cancelled) return;
        const editor = toEditor(d.schema);
        const types = new Set(m.fieldTypes.filter((t) => t.hasOptions).map((t) => t.type));
        setDetail(d);
        setMeta(m);
        setForm(editor);
        setSavedJson(JSON.stringify(toPayload(editor, types)));
        setLockedIds(
          new Set(d.submissions > 0 ? d.schema.sections.flatMap((s) => s.fields.map((f) => f.id ?? "")) : [])
        );
        setWarnings(d.warnings ?? []);
        setProblems([]);
        setConflict(null);
        setLoadError(null);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : "Couldn't load this form");
      });
    return () => {
      cancelled = true;
    };
  }, [token, year, reloadKey]);

  useEffect(() => {
    if (!dirty || !payload) return;
    const t = setTimeout(() => {
      validateForm(token, payload)
        .then((r) => {
          setWarnings(r.warnings ?? []);
          setProblems([]);
        })
        .catch((err) => {
          if (err instanceof ApiError && err.errors.length) setProblems(err.errors);
        });
    }, 700);
    return () => clearTimeout(t);
  }, [payloadJson, dirty, payload, token]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const router = useRouter();
  const [leaveAction, setLeaveAction] = useState<(() => void) | null>(null);
  const [savingToLeave, setSavingToLeave] = useState(false);
  const leaving = useRef(false);
  const guardEntry = useRef(false);

  useEffect(() => {
    if (!dirty) return;
    const ask = (proceed: () => void) => setLeaveAction(() => proceed);
    useLeaveGuard.setState({ guard: ask });

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      const samePage = url.pathname === window.location.pathname;
      if (url.origin !== window.location.origin || (samePage && url.hash)) return;
      e.preventDefault();
      e.stopPropagation();
      ask(() => router.push(url.pathname + url.search));
    };
    document.addEventListener("click", onClick, true);

    // An extra history entry makes the browser's Back land here first, so we can ask.
    if (!guardEntry.current) {
      window.history.pushState(window.history.state, "", window.location.href);
      guardEntry.current = true;
    }
    const onPop = () => {
      if (leaving.current) return;
      window.history.pushState(window.history.state, "", window.location.href);
      ask(() => window.history.go(-2));
    };
    window.addEventListener("popstate", onPop);

    return () => {
      useLeaveGuard.setState({ guard: null });
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
    };
  }, [dirty, router]);

  // Once everything is saved, drop the extra history entry again.
  useEffect(() => {
    if (dirty || !guardEntry.current || leaving.current) return;
    guardEntry.current = false;
    window.history.back();
  }, [dirty]);

  const problemsByKey = useMemo(() => {
    const map = new Map<string, string[]>();
    if (!form) return map;
    for (const p of problems) {
      const key = problemTarget(p, form);
      if (key) map.set(key, [...(map.get(key) ?? []), stripQuotes(p.message)]);
    }
    return map;
  }, [problems, form]);
  const unplacedProblems = form ? problems.filter((p) => !problemTarget(p, form)) : problems;

  if (loadError) {
    return (
      <div className={cn(cardClass, "mx-auto flex max-w-xl flex-col items-start gap-4 p-8")}>
        <p className="text-destructive">{loadError}</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => setReloadKey((k) => k + 1)} className={secondaryButton}>
            <RotateCcwIcon className="size-3.5" /> Try again
          </button>
          <Link href="/admin" className={secondaryButton}>
            Back to forms
          </Link>
        </div>
      </div>
    );
  }

  if (!form || !meta || !detail) {
    return (
      <div role="status" className="text-muted-foreground flex items-center justify-center gap-2 py-24 text-sm">
        <LoaderCircleIcon className="size-4 animate-spin" /> Loading the {year} form…
      </div>
    );
  }

  const update = (fn: (f: EditorForm) => EditorForm) => setForm((f) => (f ? fn(f) : f));
  const updateSection = (key: string, patch: Partial<EditorSection>) =>
    update((f) => ({ ...f, sections: f.sections.map((s) => (s.key === key ? { ...s, ...patch } : s)) }));
  const updateField = (fieldKey: string, patch: Partial<EditorField>) =>
    update((f) => ({
      ...f,
      sections: f.sections.map((s) => ({
        ...s,
        fields: s.fields.map((x) => (x.key === fieldKey ? { ...x, ...patch } : x)),
      })),
    }));
  const deleteField = (fieldKey: string) =>
    update((f) => ({
      ...f,
      sections: f.sections.map((s) => ({ ...s, fields: s.fields.filter((x) => x.key !== fieldKey) })),
    }));
  const moveField = (fieldKey: string, toSection: string) =>
    update((f) => {
      const field = f.sections.flatMap((s) => s.fields).find((x) => x.key === fieldKey);
      if (!field) return f;
      return {
        ...f,
        sections: f.sections.map((s) => {
          const without = s.fields.filter((x) => x.key !== fieldKey);
          return s.key === toSection ? { ...s, fields: [...without, field] } : { ...s, fields: without };
        }),
      };
    });
  const addField = (sectionKey: string, type: FieldType, hasOptions: boolean) => {
    const field = newField(type, hasOptions);
    update((f) => ({
      ...f,
      sections: f.sections.map((s) => (s.key === sectionKey ? { ...s, fields: [...s.fields, field] } : s)),
    }));
    setOpenKey(field.key);
  };
  const isProtected = (field: EditorField) => !!field.id && (coreIds.has(field.id) || lockedIds.has(field.id));

  const onSectionsDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    update((f) => {
      const from = f.sections.findIndex((s) => s.key === active.id);
      const to = f.sections.findIndex((s) => s.key === over.id);
      return { ...f, sections: arrayMove(f.sections, from, to) };
    });
  };

  const save = async (): Promise<boolean> => {
    if (!payload) return false;
    setSaving(true);
    try {
      const saved = await saveForm(token, year, payload, detail.version);
      const merged: EditorForm = {
        ...form,
        sections: form.sections.map((s, i) => ({
          ...s,
          id: saved.schema.sections[i]?.id ?? s.id,
          fields: s.fields.map((x, j) => ({ ...x, id: saved.schema.sections[i]?.fields[j]?.id ?? x.id })),
        })),
      };
      setForm(merged);
      setSavedJson(JSON.stringify(toPayload(merged, optionTypes)));
      setDetail(saved);
      setWarnings(saved.warnings ?? []);
      setProblems([]);
      setConflict(null);
      toast.success(saved.status === "published" ? "Saved. The live form is updated." : "Saved");
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setConflict({
          updatedBy: err.body.updatedBy as string | undefined,
          updatedAt: err.body.updatedAt as string | undefined,
        });
      } else if (err instanceof ApiError && err.errors.length) {
        setProblems(err.errors);
        toast.error(stripQuotes(err.message), { description: "The problems are highlighted on the questions." });
      } else {
        toast.error(err instanceof Error ? err.message : "Couldn't save");
      }
      return false;
    } finally {
      setSaving(false);
    }
  };

  const leave = (action: () => void) => {
    leaving.current = true;
    setLeaveAction(null);
    action();
  };

  const saveAndLeave = async () => {
    const action = leaveAction;
    if (!action) return;
    leaving.current = true;
    setSavingToLeave(true);
    const ok = await save();
    setSavingToLeave(false);
    if (ok) leave(action);
    else {
      leaving.current = false;
      setLeaveAction(null);
    }
  };

  const sectionList = form.sections.map((s) => ({ key: s.key, title: s.title }));
  const allFields = form.sections.flatMap((s) => s.fields);

  return (
    <div className="mx-auto max-w-6xl">
      <div
        data-tour="editor-toolbar"
        className="bg-background/70 border-border sticky top-24 z-30 -mx-3 mb-8 flex flex-wrap items-center justify-between gap-3 rounded-full border px-3 py-2 backdrop-blur-xl"
      >
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/admin"
            aria-label="Back to forms"
            className="hover:bg-foreground hover:text-background grid size-9 shrink-0 place-items-center rounded-full transition-colors"
          >
            <ArrowLeftIcon className="size-4" />
          </Link>
          <span className="text-lg font-semibold tracking-tight tabular-nums">{year}</span>
          <span className={cn("text-eyebrow rounded-full px-2.5 py-1", STATE_STYLE[detail.registrationState])}>
            {STATE_LABEL[detail.registrationState]}
          </span>
          <span className="text-muted-foreground hidden text-xs sm:inline">
            v{detail.version}
            {detail.updatedAt
              ? ` · saved ${formatDistanceToNow(new Date(detail.updatedAt), { addSuffix: true })}${detail.updatedBy ? ` by ${detail.updatedBy}` : ""}`
              : ""}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-muted-foreground flex items-center gap-1.5 text-xs" aria-live="polite">
            {dirty ? (
              <>
                <span className="bg-ember size-1.5 rounded-full" /> Unsaved changes
              </>
            ) : (
              <>
                <CheckIcon className="size-3.5" /> All changes saved
              </>
            )}
          </span>
          <button
            type="button"
            onClick={() => setScheduleOpen(true)}
            title={scheduleSummary(detail) ?? "Set when registration opens and closes"}
            className={cn(secondaryButton, "h-11 px-4 text-sm")}
          >
            <CalendarClockIcon className="size-4" /> Dates
          </button>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            data-tour="preview"
            className={cn(secondaryButton, "h-11 px-4 text-sm")}
          >
            <EyeIcon className="size-4" /> Preview
          </button>
          <button
            type="button"
            onClick={() => save()}
            disabled={!dirty || saving || !!conflict}
            className={primaryButton}
          >
            {saving ? <LoaderCircleIcon className="size-4 animate-spin" /> : null}
            Save
          </button>
        </div>
      </div>

      {conflict ? (
        <div
          role="alert"
          className="bg-destructive/10 mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5"
        >
          <p className="text-sm">
            <strong>{conflict.updatedBy ?? "Someone else"}</strong> saved this form
            {conflict.updatedAt
              ? ` ${formatDistanceToNow(new Date(conflict.updatedAt), { addSuffix: true })}`
              : ""}{" "}
            after you opened it. Reload to get their changes. Your unsaved edits will be lost, so copy anything you need
            first.
          </p>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)} className={secondaryButton}>
            <RotateCcwIcon className="size-3.5" /> Reload
          </button>
        </div>
      ) : null}

      {detail.status === "published" ? (
        <p className="bg-ember/10 mb-6 rounded-2xl px-5 py-4 text-sm">
          This form is <strong>live</strong>. Saved changes appear on the public registration form straight away.
          {detail.submissions > 0
            ? ` ${detail.submissions} people have registered, so questions they answered can't be deleted or change type.`
            : ""}
        </p>
      ) : null}

      {warnings.length || unplacedProblems.length ? (
        <div className="mb-6 space-y-1 rounded-2xl bg-amber-500/10 px-5 py-4 text-sm">
          <p className="flex items-center gap-2 font-medium">
            <AlertTriangleIcon className="size-4" />
            {unplacedProblems.length ? "This form has problems" : "Needed before publishing"}
          </p>
          <ul className="text-muted-foreground list-disc pl-6">
            {[...unplacedProblems, ...warnings].map((w) => (
              <li key={w.path + w.message}>{stripQuotes(w.message)}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
        <aside className="hidden lg:block">
          <nav aria-label="Sections" className="sticky top-44 space-y-1">
            <p className="text-eyebrow text-muted-foreground mb-3">Sections</p>
            {form.sections.map((s, i) => (
              <a
                key={s.key}
                href={`#section-${s.key}`}
                className="hover:bg-foreground/5 flex items-center gap-3 rounded-xl px-3 py-2 text-sm"
              >
                <span className="text-eyebrow text-muted-foreground tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="truncate">{s.title || "Untitled section"}</span>
                <span className="text-muted-foreground ml-auto text-xs tabular-nums">{s.fields.length}</span>
              </a>
            ))}
          </nav>
        </aside>

        <div className="min-w-0 space-y-6">
          <section data-tour="form-details" className={cn(cardClass, "space-y-4 p-5 md:p-6")}>
            <p className="text-eyebrow text-muted-foreground">Form details</p>
            <div>
              <label className={labelClass} htmlFor="formTitle">
                Title
              </label>
              <input
                id="formTitle"
                className={cn(inputClass, "text-base")}
                value={form.formTitle}
                maxLength={200}
                onChange={(e) => update((f) => ({ ...f, formTitle: e.target.value }))}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="formDescription">
                Description
              </label>
              <textarea
                id="formDescription"
                className={cn(inputClass, "min-h-20 resize-y")}
                value={form.description ?? ""}
                maxLength={2000}
                onChange={(e) => update((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="prospectusUrl">
                Prospectus link
              </label>
              <input
                id="prospectusUrl"
                type="url"
                className={inputClass}
                value={form.prospectusUrl ?? ""}
                placeholder="https://… (shown on the form and in the confirmation SMS and email)"
                onChange={(e) => update((f) => ({ ...f, prospectusUrl: e.target.value }))}
              />
            </div>
          </section>

          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onSectionsDragEnd}>
            <SortableContext items={form.sections.map((s) => s.key)} strategy={verticalListSortingStrategy}>
              {form.sections.map((section, i) => (
                <SectionCard
                  key={section.key}
                  section={section}
                  index={i}
                  meta={meta}
                  sections={sectionList}
                  allFields={allFields}
                  openKey={openKey}
                  setOpenKey={setOpenKey}
                  coreIds={coreIds}
                  lockedIds={lockedIds}
                  problemsByKey={problemsByKey}
                  onChange={(patch) => updateSection(section.key, patch)}
                  onFieldChange={updateField}
                  onFieldDelete={deleteField}
                  onFieldMove={moveField}
                  onAddField={(type, hasOptions) => addField(section.key, type, hasOptions)}
                  onDelete={() => update((f) => ({ ...f, sections: f.sections.filter((s) => s.key !== section.key) }))}
                  canDelete={form.sections.length > 1 && !section.fields.some(isProtected)}
                />
              ))}
            </SortableContext>
          </DndContext>

          <button
            type="button"
            disabled={form.sections.length >= meta.limits.sections}
            onClick={() => update((f) => ({ ...f, sections: [...f.sections, newSection()] }))}
            className={cn(secondaryButton, "h-12 w-full rounded-2xl border-dashed text-sm")}
          >
            <PlusIcon className="size-4" /> Add section
          </button>
        </div>
      </div>
      {scheduleOpen ? (
        <ScheduleDialog
          open
          form={detail}
          token={token}
          onOpenChange={setScheduleOpen}
          onSaved={(saved) => setDetail((d) => (d ? { ...d, ...saved, schema: d.schema } : saved))}
        />
      ) : null}
      <OnboardingTour tourId="editor" steps={editorTour(detail.status === "published")} />
      {previewForm ? <PreviewPanel form={previewForm} onClose={() => setPreviewOpen(false)} /> : null}
      <AlertDialog
        open={!!leaveAction}
        onOpenChange={(open) => {
          if (!open && !savingToLeave) setLeaveAction(null);
        }}
      >
        <AlertDialogContent className="rounded-[1.75rem]">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-3xl font-normal">Leave without saving?</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes to the {year} form. If you leave now, they&apos;ll be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:justify-between">
            <AlertDialogCancel className="rounded-full" disabled={savingToLeave}>
              Keep editing
            </AlertDialogCancel>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <button
                type="button"
                disabled={savingToLeave}
                onClick={() => leaveAction && leave(leaveAction)}
                className="text-destructive hover:bg-destructive/10 rounded-full px-4 py-2 text-sm font-medium disabled:opacity-50"
              >
                Discard changes
              </button>
              <button
                type="button"
                disabled={savingToLeave || !!conflict}
                onClick={saveAndLeave}
                className={primaryButton}
              >
                {savingToLeave ? <LoaderCircleIcon className="size-4 animate-spin" /> : null}
                Save and leave
              </button>
            </div>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
