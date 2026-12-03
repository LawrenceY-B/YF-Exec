import { Attendee } from "@/models/admin";
import { differenceInYears, format, isValid, parseISO } from "date-fns";

type Details = Record<string, unknown>;

export const nameOf = (d: Details) =>
  [d.firstName, d.otherNames, d.surname].filter((x) => typeof x === "string" && x.trim()).join(" ") || "Unnamed";

export const genderOf = (d: Details) =>
  d.gender === "Male" || d.gender === "Female" ? (d.gender as "Male" | "Female") : "Not stated";

export function ageOf(d: Details, on = new Date()): number | null {
  if (typeof d.dob === "string") {
    const dob = parseISO(d.dob);
    if (isValid(dob)) return differenceInYears(on, dob);
  }
  const age = Number(d.age);
  return Number.isFinite(age) && age > 0 ? age : null;
}

export const AGE_GROUPS = ["Under 18", "18–21", "22–25", "26–30", "31 and over"] as const;

export function ageGroup(age: number | null) {
  if (age === null) return null;
  if (age < 18) return AGE_GROUPS[0];
  if (age <= 21) return AGE_GROUPS[1];
  if (age <= 25) return AGE_GROUPS[2];
  if (age <= 30) return AGE_GROUPS[3];
  return AGE_GROUPS[4];
}

export function ageBreakdown(attendees: Attendee[]) {
  const counts = new Map<string, number>(AGE_GROUPS.map((g) => [g, 0]));
  let unknown = 0;
  for (const a of attendees) {
    const group = ageGroup(ageOf(a.details));
    if (group) counts.set(group, (counts.get(group) ?? 0) + 1);
    else unknown++;
  }
  return { rows: AGE_GROUPS.map((label) => ({ label, value: counts.get(label) ?? 0 })), unknown };
}

/** Registrations per day, with the running total. */
export function timeline(attendees: Attendee[]) {
  const perDay = new Map<string, number>();
  for (const a of attendees) {
    const day = format(parseISO(a.submittedAt), "yyyy-MM-dd");
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
  }
  let total = 0;
  return [...perDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, count]) => ({ day, count, total: (total += count) }));
}

export const yes = (value: unknown) => typeof value === "string" && value.trim().toLowerCase().startsWith("yes");

export const formatCedis = (amount: number) => `GH¢ ${amount.toLocaleString("en-GH", { maximumFractionDigits: 0 })}`;
