import { CELL_GROUP, IS_LIC_MEMBER, YES_NO_OPTIONS } from "@/models/camp-form";

type Values = Record<string, unknown>;

const includes = (value: unknown, option: string) => Array.isArray(value) && value.includes(option);

/**
 * Fields that only apply when another answer has a particular value.
 * When the condition is met the field is shown and becomes required;
 * otherwise it is hidden and its value is cleared.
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

export const isConditionalField = (fieldId: string) => fieldId in CONDITIONAL_FIELDS;

/** True when a conditional field's condition is met (non-conditional fields are always active). */
export const isFieldActive = (fieldId: string, values: Values) => {
  const condition = CONDITIONAL_FIELDS[fieldId];
  return condition ? condition(values) : true;
};

export const isEmptyValue = (value: unknown) =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && value.trim() === "") ||
  (Array.isArray(value) && value.length === 0);
