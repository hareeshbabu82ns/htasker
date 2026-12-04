"use client";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

const tz = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api/v1${path}`, {
    method,
    headers: { "content-type": "application/json", "x-timezone": tz() },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "same-origin",
  });
  if (res.status === 204) return undefined as T;
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const message = typeof data === "object" && data !== null && "error" in data && typeof data.error === "string" ? data.error : res.statusText;
    const details = typeof data === "object" && data !== null && "details" in data ? data.details : undefined;
    const fieldErrors = extractFieldErrors(details);
    throw new ApiError(res.status, fieldErrors === null ? message : `${message}: ${fieldErrors}`, details);
  }
  return data as T;
}

function extractFieldErrors(details: unknown): string | null {
  if (typeof details !== "object" || details === null || !("fieldErrors" in details)) return null;
  const fe = details.fieldErrors;
  if (typeof fe !== "object" || fe === null) return null;
  const parts = Object.entries(fe).flatMap(([k, v]) => (Array.isArray(v) && v.length > 0 ? [`${k} ${String(v[0])}`] : []));
  return parts.length === 0 ? null : parts.join(", ");
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body ?? {}),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  del: (path: string) => request<void>("DELETE", path),
};
