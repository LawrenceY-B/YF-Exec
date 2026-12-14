import { CELL_GROUP, Field, IS_LIC_MEMBER, YES_NO_OPTIONS } from "@/models/camp-form";

type Values = Record<string, unknown>;

const includes = (value: unknown, option: string) => Array.isArray(value) && value.includes(option);

export const CONDITIONAL_FIELDS: Record<string, (values: Values) => boolean> = {
  allergyDetails: (v) => v.allergies === YES_NO_OPTIONS.YES,
  conditionDetails: (v) => v.conditions === YES_NO_OPTIONS.YES,
  otherChurch: (v) => v.homeChurch === IS_LIC_MEMBER.OTHER_CHURCH,
  supportAmount: (v) => v.support === YES_NO_OPTIONS.YES,
  bibleStudyGroupName: (v) => includes(v.cellGroup, CELL_GROUP.BIBLE_STUDY),
  careCellGroupName: (v) => includes(v.cellGroup, CELL_GROUP.CARE_CELL),
  areaFellowshipName: (v) => includes(v.cellGroup, CELL_GROUP.AREA_FELLOWSHIP),
};

const usesShowIf = (fields: Field[]) => fields.some((f) => f.showIf);

export const isConditional = (field: Field, fields: Field[]) =>
  !!field.showIf || (!usesShowIf(fields) && field.id in CONDITIONAL_FIELDS);

export const isRequiredWhenShown = (field: Field, fields: Field[]) =>
  field.showIf ? !!field.required : !!field.required || (!usesShowIf(fields) && field.id in CONDITIONAL_FIELDS);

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
