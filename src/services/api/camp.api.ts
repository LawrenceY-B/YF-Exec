import { ICampRegistration, IGetQuestionsResponse } from "@/models/camp-form";

export type ApiFieldError = { path: string; message: string };

/** Error from the backend, carrying its HTTP status, response code and any per-field errors. */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public responseCode?: string,
    public errors: ApiFieldError[] = []
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type ApiResponse<T = unknown> = {
  success: boolean;
  responseCode: string;
  message: string;
  data?: T;
  errors?: ApiFieldError[];
};

const getApiUrl = () => {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) throw new Error("API URL is not defined");
  return apiUrl;
};

async function request<T>(path: string, init?: RequestInit): Promise<ApiResponse<T>> {
  let res: Response;
  try {
    res = await fetch(`${getApiUrl()}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new ApiError("We couldn't reach the server. Check your connection and try again", 0);
  }

  let body: ApiResponse<T> | null = null;
  try {
    body = await res.json();
  } catch {
    // Non-JSON body; handled below.
  }

  if (!res.ok || !body || body.success === false) {
    throw new ApiError(
      body?.message || `Request failed (${res.status})`,
      res.status,
      body?.responseCode,
      body?.errors ?? []
    );
  }
  return body;
}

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
