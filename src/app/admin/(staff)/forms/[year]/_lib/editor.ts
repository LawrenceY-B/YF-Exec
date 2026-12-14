import { supportsExclusive } from "@/lib/exclusive-options";
import { BuilderField, BuilderSection, FieldType, FormStructure, StructureProblem } from "@/models/admin";
import { CampForm } from "@/models/camp-form";

export type EditorField = BuilderField & { key: string };
export type EditorSection = Omit<BuilderSection, "fields"> & { key: string; fields: EditorField[] };
export type EditorForm = Omit<FormStructure, "sections"> & { sections: EditorSection[] };

export const FIELD_TYPE_LABEL: Record<FieldType, string> = {
  text: "Short answer",
  textarea: "Paragraph",
  number: "Number",
  date: "Date",
  datetime: "Date & time",
  email: "Email",
  tel: "Phone",
  radio: "Single choice",
  select: "Dropdown",
  checkbox: "Checkboxes",
  multiselect: "Multiple choice",
};

const newKey = () => crypto.randomUUID();

export function toEditor(schema: FormStructure): EditorForm {
  return {
    formTitle: schema.formTitle ?? "",
    description: schema.description ?? "",
    prospectusUrl: schema.prospectusUrl ?? "",
    sections: schema.sections.map((s) => ({
      ...s,
      description: s.description ?? "",
      key: newKey(),
      fields: s.fields.map((f) => ({ ...f, key: newKey() })),
    })),
  };
}

const clean = <T extends object>(obj: T) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== "")) as T;

const withoutKey = <T extends { key: string }>(obj: T): Omit<T, "key"> => {
  const copy: Partial<T> = { ...obj };
  delete copy.key;
  return copy as Omit<T, "key">;
};

const exclusiveFor = (field: BuilderField) => {
  if (!supportsExclusive(field.type)) return undefined;
  const options = new Set((field.options ?? []).map((o) => o.trim()));
  const kept = [...new Set((field.exclusiveOptions ?? []).map((o) => o.trim()))].filter((o) => options.has(o));
  return kept.length ? kept : undefined;
};

export function toPayload(form: EditorForm, optionTypes: Set<FieldType>): FormStructure {
  return clean({
    formTitle: form.formTitle.trim(),
    description: form.description,
    prospectusUrl: form.prospectusUrl?.trim(),
    sections: form.sections.map((section) =>
      clean({
        ...withoutKey(section),
        fields: section.fields.map((field) =>
          clean({
            ...withoutKey(field),
            required: !!field.required,
            options: optionTypes.has(field.type)
              ? (field.options ?? []).map((o) => o.trim()).filter(Boolean)
              : undefined,
            exclusiveOptions: exclusiveFor(field),
          })
        ),
      })
    ),
  });
}

export const newField = (type: FieldType, hasOptions: boolean): EditorField => ({
  key: newKey(),
  id: "",
  label: "",
  type,
  required: false,
  ...(hasOptions ? { options: ["Option 1", "Option 2"] } : {}),
});

export const newSection = (): EditorSection => ({
  key: newKey(),
  id: "",
  title: "New section",
  description: "",
  fields: [],
});

export function problemTarget(problem: StructureProblem, form: EditorForm): string | null {
  const m = problem.path.match(/^sections\.(\d+)(?:\.fields\.(\d+))?/);
  if (m) {
    const section = form.sections[Number(m[1])];
    if (!section) return null;
    return m[2] !== undefined ? (section.fields[Number(m[2])]?.key ?? section.key) : section.key;
  }
  for (const s of form.sections) {
    const f = s.fields.find((x) => x.id === problem.path);
    if (f) return f.key;
  }
  return null;
}

export const stripQuotes = (s: string) => s.replace(/"/g, "");

export function toPreview(form: EditorForm, year: number, optionTypes: Set<FieldType>): CampForm {
  const temp = (key: string) => `new_${key.replace(/-/g, "").slice(0, 12)}`;
  return {
    year,
    formId: "camp-registration",
    formTitle: form.formTitle,
    description: form.description ?? "",
    prospectusUrl: form.prospectusUrl || undefined,
    sections: form.sections.map((s) => ({
      id: s.id || temp(s.key),
      title: s.title,
      description: s.description ?? "",
      fields: s.fields.map((f) => ({
        id: f.id || temp(f.key),
        label: f.label || "Untitled question",
        type: f.type,
        required: !!f.required,
        description: f.description || undefined,
        placeholder: f.placeholder || undefined,
        link: f.link || undefined,
        showIf: f.showIf,
        options: optionTypes.has(f.type) ? (f.options ?? []).map((o) => o.trim()).filter(Boolean) : undefined,
        exclusiveOptions: exclusiveFor(f),
      })),
    })),
  };
}
