export interface ErrorEnvelope {
  code: string;
  message: string;
  field?: string;
  request_id?: string;
}

export class ApiError extends Error {
  status: number;
  code: string;
  field?: string;
  requestId?: string;
  retryAfter?: number;

  constructor(status: number, code: string, message: string, options?: { field?: string; requestId?: string; retryAfter?: number }) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.field = options?.field;
    this.requestId = options?.requestId;
    this.retryAfter = options?.retryAfter;
  }
}

export const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiError(0, "NETWORK", "Cannot reach the server. Check your connection.");
  }
  if (response.status === 204) {
    return undefined as T;
  }
  const text = await response.text();
  let body: unknown = undefined;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = undefined;
    }
  }
  if (!response.ok) {
    const envelope = (body ?? {}) as Partial<ErrorEnvelope>;
    const retryAfter = Number(response.headers.get("Retry-After") ?? "");
    throw new ApiError(response.status, envelope.code ?? "HTTP_ERROR", envelope.message ?? response.statusText, {
      field: envelope.field,
      requestId: envelope.request_id,
      retryAfter: Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
    });
  }
  return body as T;
}

export function jsonBody(value: unknown): string {
  return JSON.stringify(value);
}
