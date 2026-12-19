import {
  Attendee,
  AttendeeSummary,
  BuilderMeta,
  CampDocsOverview,
  CreateFormStart,
  ExecUser,
  FormDetail,
  FormStructure,
  FormSummary,
  RoomInput,
  RoomPlan,
  RoomRules,
  StructureProblem,
  TemplateSummary,
} from "@/models/admin";
import { ApiError, getApiUrl, request } from "./http";

const AUTH = "/v1/admin/auth";
const FORMS = "/v1/admin/forms";
export const FORM_ID = "camp-registration";

const json = (body: unknown) => JSON.stringify(body);

export const sendSignInCode = (email: string) =>
  request(`${AUTH}/signin-email`, { method: "POST", body: json({ email }) });

export const registerExec = (details: { name: string; email: string; phone: string }) =>
  request(`${AUTH}/register`, { method: "POST", body: json(details) });

export async function verifyEmail(token: string, userid: string) {
  const qs = new URLSearchParams({ token, userid });
  return request<{ alreadyVerified?: boolean }>(`${AUTH}/verify?${qs}`);
}

export async function listUsers(token: string): Promise<ExecUser[]> {
  const res = await request<ExecUser[]>(`${AUTH}/getusers`, { token });
  return res.data ?? [];
}

export const changeUserRole = (token: string, userId: string, role: "ADMIN" | "USER") =>
  request(`${AUTH}/users/${encodeURIComponent(userId)}/role`, { method: "PUT", token, body: json({ role }) });

export async function verifySignInCode(email: string, otp: string): Promise<string> {
  const res = await request(`${AUTH}/verify-otp`, { method: "POST", body: json({ email, otp }) });
  const token = res.token;
  if (typeof token !== "string") throw new Error("Sign-in failed: no token returned");
  return token;
}

export async function listForms(token: string): Promise<FormSummary[]> {
  const res = await request<FormSummary[]>(`${FORMS}/?formId=${FORM_ID}`, { token });
  return res.data ?? [];
}

export async function getForm(token: string, year: number): Promise<FormDetail> {
  const res = await request<FormDetail>(`${FORMS}/${FORM_ID}/${year}`, { token });
  return res.data!;
}

export async function listTemplates(token: string): Promise<TemplateSummary[]> {
  const res = await request<TemplateSummary[]>(`${FORMS}/templates`, { token });
  return res.data ?? [];
}

export async function createForm(token: string, year: number, start: CreateFormStart) {
  const body: Record<string, unknown> = { formId: FORM_ID, year };
  if (start.kind === "template") body.templateId = start.templateId;
  if (start.kind === "copy") body.copyFromYear = start.copyFromYear;
  return request<FormDetail>(FORMS, { method: "POST", token, body: json(body) });
}

export type LifecycleAction = "publish" | "close" | "unpublish";

export const changeFormStatus = (token: string, year: number, action: LifecycleAction) =>
  request<FormDetail>(`${FORMS}/${FORM_ID}/${year}/${action}`, { method: "POST", token });

export const deleteForm = (token: string, year: number) =>
  request(`${FORMS}/${FORM_ID}/${year}`, { method: "DELETE", token });

export async function getBuilderMeta(token: string): Promise<BuilderMeta> {
  const res = await request<BuilderMeta>(`${FORMS}/meta`, { token });
  return res.data!;
}

export async function saveForm(token: string, year: number, schema: FormStructure, version: number) {
  const res = await request<FormDetail>(`${FORMS}/${FORM_ID}/${year}`, {
    method: "PUT",
    token,
    body: json({ schema, version }),
  });
  return res.data!;
}

export async function validateForm(token: string, schema: FormStructure) {
  const res = await request<{ schema: FormStructure; warnings: StructureProblem[] }>(`${FORMS}/validate`, {
    method: "POST",
    token,
    body: json({ formId: FORM_ID, schema }),
  });
  return res.data!;
}

export async function setSchedule(
  token: string,
  year: number,
  schedule: {
    opensAt: string | null;
    closesAt: string | null;
    eventStartsOn?: string | null;
    eventEndsOn?: string | null;
    minAge?: number | null;
  },
  version: number
) {
  const res = await request<FormDetail>(`${FORMS}/${FORM_ID}/${year}/schedule`, {
    method: "PUT",
    token,
    body: json({ ...schedule, version }),
  });
  return res.data!;
}

export async function getAttendees(token: string, year: number) {
  const res = await request<{ summary: AttendeeSummary; attendees: Attendee[] }>(`/camp/${year}/attendees`, { token });
  const data = res.data!;
  return { ...data, attendees: data.attendees.map((a) => ({ ...a, details: a.details ?? {} })) };
}

async function download(token: string, path: string, filename: string, init: RequestInit = {}) {
  const res = await fetch(`${getApiUrl()}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, ...(init.body ? { "Content-Type": "application/json" } : {}) },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(
      body.message || `Download failed (${res.status})`,
      res.status,
      body.responseCode,
      body.errors ?? []
    );
  }
  const url = URL.createObjectURL(await res.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export const downloadAttendees = (token: string, year: number) =>
  download(token, `/camp/${year}/attendees/export`, `camp-${year}-registrations.xlsx`);

const DOCS = (year: number) => `/camp/${year}/docs`;

export async function getDocsOverview(token: string, year: number) {
  return (await request<CampDocsOverview>(DOCS(year), { token })).data!;
}

export async function planRooms(token: string, year: number, rooms: RoomInput[], rules: RoomRules) {
  return (await request<RoomPlan>(`${DOCS(year)}/rooms`, { method: "POST", token, body: json({ rooms, rules }) }))
    .data!;
}

export const downloadDoc = (token: string, year: number, doc: "health" | "attendance") =>
  download(token, `${DOCS(year)}/${doc}?format=xlsx`, `camp-${year}-${doc}.xlsx`);

export const downloadRooms = (token: string, year: number, rooms: RoomInput[], rules: RoomRules) =>
  download(token, `${DOCS(year)}/rooms?format=xlsx`, `camp-${year}-rooms.xlsx`, {
    method: "POST",
    body: json({ rooms, rules }),
  });
