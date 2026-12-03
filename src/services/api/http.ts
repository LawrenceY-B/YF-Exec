export type ApiFieldError = { path: string; message: string };

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public responseCode?: string,
    public errors: ApiFieldError[] = [],
    public body: Record<string, unknown> = {}
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type ApiResponse<T = unknown> = {
  success: boolean;
  responseCode?: string;
  message: string;
  data?: T;
  errors?: ApiFieldError[];
  [key: string]: unknown;
};

export const getApiUrl = () => {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) throw new Error("API URL is not defined");
  return apiUrl;
};

let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  onUnauthorized = handler;
};

export async function request<T>(
  path: string,
  init: RequestInit & { token?: string | null } = {}
): Promise<ApiResponse<T>> {
  const { token, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(`${getApiUrl()}${path}`, {
      ...rest,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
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
    if (res.status === 401 && token) onUnauthorized?.();
    throw new ApiError(
      (body?.message || `Request failed (${res.status})`).replace(/"/g, ""),
      res.status,
      body?.responseCode,
      body?.errors ?? [],
      body ?? {}
    );
  }
  return body;
}
