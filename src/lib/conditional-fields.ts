import { CELL_GROUP, Field, IS_LIC_MEMBER, YES_NO_OPTIONS } from "@/models/camp-form";

type Values = Record<string, unknown>;

const includes = (value: unknown, option: string) => Array.isArray(value) && value.includes(option);

/**
 * Follow-up questions of forms made before `showIf` existed (Camp 2026). Shown only when the
 * condition holds, and then always required. Forms with `showIf` rules don't need these.
 */
export const CONDITIONAL_FIELDS: Record<string, (values: Values) => boolean> = {
  allergyDetails: (v) => v.allergies === YES_NO_OPTIONS.YES,
  conditionDetails: (v) => v.conditions === YES_NO_OPTIONS.YES,
  otherChurch: (v) => v.homeChurch === IS_LIC_MEMBER.OTHER_CHURCH,
  supportAmount: (v) => v.support === YES_NO_OPTIONS.YES,
  bibleStudyGroupName: (v) => includes(v.cellGroup, CELL_GROUP.BIBLE_STUDY),
  careCellGroupName: (v) => includes(v.cellGroup, CELL_GROUP.CARE_CELL),
  areaFellowshipName: (v) => includes(v.cellGroup, CELL_GROUP.AREA_FELLOWSHIP),
};

/** The form uses showIf rules, so the legacy list above doesn't apply to it. */
const usesShowIf = (fields: Field[]) => fields.some((f) => f.showIf);

/** A follow-up question: shown only for some answers. */
export const isConditional = (field: Field, fields: Field[]) =>
  !!field.showIf || (!usesShowIf(fields) && field.id in CONDITIONAL_FIELDS);

/** Whether a conditional question counts as required while it's shown. */
export const isRequiredWhenShown = (field: Field, fields: Field[]) =>
  field.showIf ? !!field.required : !!field.required || (!usesShowIf(fields) && field.id in CONDITIONAL_FIELDS);

/**
 * The ids of the questions shown for these answers. `fields` is every question of the form, in order;
 * a question whose controlling question is hidden is hidden too. Matches the backend's visibleFieldIds.
 */
export const visibleFieldIds = (fields: Field[], values: Values): Set<string> => {
  const legacy = !usesShowIf(fields);
  const visible = new Set<string>();
  for (const f of fields) {
    if (f.showIf) {
      if (!visible.has(f.showIf.fieldId)) continue;
      const answer = values[f.showIf.fieldId];
      const given = Array.isArray(answer) ? answer : [answer];
      if (f.showIf.anyOf.some((o) => given.includes(o))) visible.add(f.id);
    } else if (legacy && CONDITIONAL_FIELDS[f.id]) {
      if (CONDITIONAL_FIELDS[f.id](values)) visible.add(f.id);
    } else {
      visible.add(f.id);
    }
  }
  return visible;
};

export const isEmptyValue = (value: unknown) =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && value.trim() === "") ||
  (Array.isArray(value) && value.length === 0);
