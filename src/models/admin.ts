import { CampForm } from "@/models/camp-form";

export type StaffRole = "SUPER_ADMIN" | "ADMIN" | "USER";
export type FormStatus = "draft" | "published" | "closed";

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
}

export interface FormDetail extends FormSummary {
  schema: Omit<CampForm, "year" | "formId">;
  warnings: string[];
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
