export const MULTI_CHOICE_TYPES = ["checkbox", "multiselect"] as const;

export const supportsExclusive = (type: string) => (MULTI_CHOICE_TYPES as readonly string[]).includes(type);

export function toggleChoice(selected: string[], option: string, checked: boolean, exclusive: string[] = []) {
  if (!checked) return selected.filter((v) => v !== option);
  if (exclusive.includes(option)) return [option];
  return [...selected.filter((v) => !exclusive.includes(v)), option];
}

export const exclusiveConflict = (selected: string[], exclusive: string[] = []) =>
  selected.length > 1 ? selected.find((v) => exclusive.includes(v)) : undefined;
