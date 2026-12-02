import type { z } from 'zod';

import { env } from '@/config/env';
import { KEYS, secureStorage } from '@/lib/secure-storage';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status; // 0 = network, timeout or bad response shape
  }
}

// Token cached in memory after the first secure-store read. SessionProvider keeps it in sync.
let cachedToken: string | null | undefined;

export function setCachedToken(token: string | null): void {
  cachedToken = token;
}

async function getToken(): Promise<string | null> {
  if (cachedToken === undefined) {
    cachedToken = await secureStorage.get(KEYS.authToken);
  }
  return cachedToken;
}

export type ApiInit = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeoutMs?: number;
};

export async function apiFetch<T>(path: string, schema: z.ZodType<T>, init: ApiInit = {}): Promise<T> {
  const { method = 'GET', body, headers = {}, signal, timeoutMs = 15_000 } = init;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  signal?.addEventListener('abort', () => controller.abort()); // TanStack Query cancellation

  const token = await getToken();
  const finalHeaders: Record<string, string> = { Accept: 'application/json', ...headers };
  if (body !== undefined) finalHeaders['Content-Type'] = 'application/json';
  if (token) finalHeaders.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${env.apiUrl}${path}`, {
      method,
      headers: finalHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    clearTimeout(timer);
    const aborted = error instanceof Error && error.name === 'AbortError';
    throw new ApiError(0, aborted ? `Request timed out or was cancelled: ${path}` : `Network error: ${path}`);
  }
  clearTimeout(timer);

  if (!response.ok) {
    throw new ApiError(response.status, `HTTP ${response.status} for ${path}`);
  }

  const json: unknown = response.status === 204 ? null : await response.json();
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    throw new ApiError(0, `Unexpected response shape for ${path}`);
  }
  return parsed.data;
}
