import { ICampRegistration, IGetQuestionsResponse } from "@/models/camp-form";
import { ApiError, request } from "./http";

export { ApiError } from "./http";
export type { ApiFieldError } from "./http";

/**
 * Which camp year(s) to try. NEXT_PUBLIC_CAMP_YEAR pins it; otherwise try next year first
 * (registration usually opens the year before camp) and fall back to the current year.
 */
const candidateYears = () => {
  const pinned = Number(process.env.NEXT_PUBLIC_CAMP_YEAR);
  if (pinned) return [pinned];
  const year = new Date().getFullYear();
  return [year + 1, year];
};

export type ClosedReason = "not_open_yet" | "ended" | "not_published";

export type RegistrationClosed = {
  reason: ClosedReason;
  message: string;
  opensAt?: string;
  closedAt?: string;
};

/** Reads why registration isn't open from a 404, if the backend said. */
export function closedInfo(error: unknown): RegistrationClosed | null {
  if (!(error instanceof ApiError) || error.status !== 404) return null;
  const reason = error.body.reason as ClosedReason | undefined;
  return {
    reason: reason ?? "not_published",
    message: error.message,
    opensAt: error.body.opensAt as string | undefined,
    closedAt: error.body.closedAt as string | undefined,
  };
}

const PRIORITY: Record<ClosedReason, number> = { not_open_yet: 0, ended: 1, not_published: 2 };

export default async function getQuestions(): Promise<IGetQuestionsResponse> {
  let best: { error: ApiError; info: RegistrationClosed } | null = null;
  for (const year of candidateYears()) {
    try {
      return (await request(`/camp/get-questions/${year}/camp-registration`)) as IGetQuestionsResponse;
    } catch (error) {
      const info = closedInfo(error);
      if (!info) throw error;
      // Keep the most useful answer: "opens on…" beats "closed on…" beats "not published".
      if (!best || PRIORITY[info.reason] < PRIORITY[best.info.reason]) best = { error: error as ApiError, info };
    }
  }
  throw best?.error ?? new ApiError("Registration isn't open right now", 404);
}

export async function submitCampRegistration(data: ICampRegistration) {
  return request("/camp/submit", { method: "POST", body: JSON.stringify(data) });
}
