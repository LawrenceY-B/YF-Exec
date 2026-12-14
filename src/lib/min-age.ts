import { parseISO } from "date-fns";

export const ageOn = (dob: string, on: Date) => {
  const birth = parseISO(dob);
  if (isNaN(birth.getTime())) return null;
  let years = on.getFullYear() - birth.getFullYear();
  if (on.getMonth() < birth.getMonth() || (on.getMonth() === birth.getMonth() && on.getDate() < birth.getDate()))
    years--;
  return years;
};

export const tooYoung = (dob: unknown, minAge?: number | null) => {
  if (!minAge || typeof dob !== "string" || !dob) return false;
  const age = ageOn(dob, new Date());
  return age !== null && age < minAge;
};

export const latestBirthDate = (minAge: number) => {
  const today = new Date();
  return new Date(today.getFullYear() - minAge, today.getMonth(), today.getDate());
};

export const minAgeMessage = (minAge: number) => `Campers must be ${minAge} years or older`;
