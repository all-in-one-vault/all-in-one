import { env } from "@/env";

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** Thin fetch wrapper: JSON in/out, throws ApiError on non-2xx, supports AbortSignal from Query. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${env.VITE_API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init.headers },
    credentials: "include",
  });
  if (!res.ok) throw new ApiError(res.status, (await res.text()) || res.statusText);
  return (res.status === 204 ? undefined : await res.json()) as T;
}
