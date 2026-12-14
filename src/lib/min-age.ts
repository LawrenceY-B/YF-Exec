import { format, parseISO } from "date-fns";

export const ageOn = (dob: string, on: Date) => {
  const birth = parseISO(dob);
  if (isNaN(birth.getTime())) return null;
  let years = on.getFullYear() - birth.getFullYear();
  if (on.getMonth() < birth.getMonth() || (on.getMonth() === birth.getMonth() && on.getDate() < birth.getDate()))
    years--;
  return years;
};

const ageDay = (eventStartsOn?: string | null) => (eventStartsOn ? parseISO(eventStartsOn) : new Date());

export const tooYoung = (dob: unknown, minAge?: number | null, eventStartsOn?: string | null) => {
  if (!minAge || typeof dob !== "string" || !dob) return false;
  const age = ageOn(dob, ageDay(eventStartsOn));
  return age !== null && age < minAge;
};

export const latestBirthDate = (minAge: number, eventStartsOn?: string | null) => {
  const day = ageDay(eventStartsOn);
  return new Date(day.getFullYear() - minAge, day.getMonth(), day.getDate());
};

export const minAgeMessage = (minAge: number, eventStartsOn?: string | null) =>
  `You must be at least ${minAge} years old ${eventStartsOn ? "by the first day of camp" : "to register"}`;

export const minAgeHint = (minAge: number, eventStartsOn?: string | null) =>
  `Campers must be ${minAge} or older${
    eventStartsOn ? `, born on or before ${format(latestBirthDate(minAge, eventStartsOn), "d MMMM yyyy")}` : ""
  }.`;
