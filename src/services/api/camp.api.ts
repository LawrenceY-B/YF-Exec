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

export default async function getQuestions(): Promise<IGetQuestionsResponse> {
  const years = candidateYears();
  for (const [i, year] of years.entries()) {
    try {
      return (await request(`/camp/get-questions/${year}/camp-registration`)) as IGetQuestionsResponse;
    } catch (error) {
      const notPublished = error instanceof ApiError && error.status === 404;
      if (!notPublished || i === years.length - 1) {
        if (notPublished) {
          throw new ApiError("Registration isn't open right now", 404, error.responseCode);
        }
        throw error;
      }
    }
  }
  throw new ApiError("Registration isn't open right now", 404);
}

export async function submitCampRegistration(data: ICampRegistration) {
  return request("/camp/submit", { method: "POST", body: JSON.stringify(data) });
}
