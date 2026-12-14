import { Field, ShowIf } from "@/models/camp-form";

export type StaffRole = "SUPER_ADMIN" | "ADMIN" | "USER";
export type FormStatus = "draft" | "published" | "closed";
export type RegistrationState = "draft" | "scheduled" | "open" | "ended" | "closed";

export interface SessionUser {
  userId: string;
  name: string;
  email: string;
  role: StaffRole;
  exp: number;
}

export interface FormSummary {
  formId: string;
  year: number;
  status: FormStatus;
  version: number;
  title: string;
  submissions: number;
  createdBy?: string;
  updatedBy?: string;
  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string | null;
  opensAt: string | null;
  closesAt: string | null;
  eventStartsOn: string | null;
  eventEndsOn: string | null;
  minAge?: number | null;
  registrationState: RegistrationState;
}

export type FieldType = Field["type"];

export interface BuilderField {
  id?: string;
  label: string;
  type: FieldType;
  required?: boolean;
  description?: string;
  placeholder?: string;
  options?: string[];
  exclusiveOptions?: string[];
  link?: string;
  showIf?: ShowIf;
}

export interface BuilderSection {
  id?: string;
  title: string;
  description?: string;
  fields: BuilderField[];
}

export interface FormStructure {
  formTitle: string;
  description?: string;
  prospectusUrl?: string;
  sections: BuilderSection[];
}

export interface StructureProblem {
  path: string;
  message: string;
}

export interface FormDetail extends FormSummary {
  schema: FormStructure;
  warnings: StructureProblem[];
}

export interface BuilderMeta {
  fieldTypes: { type: FieldType; hasOptions: boolean }[];
  coreFields: Record<string, { id: string; type: FieldType; label: string }[]>;
  limits: {
    sections: number;
    fieldsPerSection: number;
    options: number;
    labelLength: number;
    descriptionLength: number;
    optionLength: number;
  };
}

export interface TemplateSummary {
  templateId: string;
  name: string;
  description?: string;
  builtIn: boolean;
  createdBy?: string;
  updatedAt?: string;
  sections: number;
  fields: number;
}

export type CreateFormStart =
  { kind: "template"; templateId: string } | { kind: "copy"; copyFromYear: number } | { kind: "blank" };

export interface ExecUser {
  user_id: string;
  name: string;
  email: string;
  phone: string;
  role: StaffRole;
  isVerified: boolean;
  createdAt?: string;
}

export interface Attendee {
  formId: string;
  year: number;
  details: Record<string, unknown>;
  submittedAt: string;
}

export interface AttendeeSummary {
  total: number;
  male: number;
  female: number;
  notStated: number;
  minors: { total: number; male: number; female: number };
  firstTimers: number;
  medicalConditions: number;
  allergies: number;
  needSupport: number;
  supportRequested: number;
  licMembers: number;
  otherChurch: number;
  joinedWhatsApp: number;
  availability: { option: string; count: number }[];
}

export interface CampDocsOverview {
  registrations: { total: number; male: number; female: number; notStated: number };
  health: { people: number; conditions: number; allergies: number };
  days: { key: string; label: string }[];
  daysSource: "event" | "availability" | "none";
  eventStartsOn: string | null;
  eventEndsOn: string | null;
  roomRules: RoomRules;
  roomLimits: { maxRooms: number; minCapacity: number; maxCapacity: number };
}

export interface RoomRules {
  minOlderPerRoom: number;
  olderThanAge: number;
}

export interface RoomInput {
  name: string;
  capacity: number;
  gender: "Male" | "Female";
}

export interface RoomPlan {
  title: string;
  rules: RoomRules;
  summary: Record<string, { people: number; beds: number; rooms: number }>;
  rooms: {
    name: string;
    gender: "Male" | "Female";
    capacity: number;
    occupants: { name: string; age: number | null; phone: string; older: boolean }[];
    free: number;
    meetsRules: boolean;
  }[];
  unplaced: { name: string; gender: string; age: number | null; phone: string; reason: string }[];
  warnings: string[];
}
