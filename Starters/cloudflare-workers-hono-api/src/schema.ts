import { z } from "zod";

export const FeedbackInput = z.object({
  app: z.string().trim().min(1).max(64).regex(/^[a-z0-9][a-z0-9-]*$/, "lowercase slug"),
  kind: z.enum(["bug", "idea", "praise", "other"]),
  message: z.string().trim().min(3).max(4000),
  email: z.email().max(254).optional(),
  appVersion: z.string().max(32).optional(),
});
export type FeedbackInput = z.infer<typeof FeedbackInput>;

export const ListQuery = z.object({
  app: z.string().min(1).max(64),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  cursor: z.string().max(200).optional(),
});

export type FeedbackRow = {
  id: string;
  app: string;
  kind: string;
  message: string;
  email: string | null;
  app_version: string | null;
  created_at: number;
};

/** Opaque keyset cursor: "<created_at>.<id>" base64url-encoded. */
export function encodeCursor(row: Pick<FeedbackRow, "created_at" | "id">): string {
  return btoa(`${row.created_at}.${row.id}`).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export function decodeCursor(cursor: string): { createdAt: number; id: string } | null {
  try {
    const raw = atob(cursor.replaceAll("-", "+").replaceAll("_", "/"));
    const dot = raw.indexOf(".");
    const createdAt = Number(raw.slice(0, dot));
    const id = raw.slice(dot + 1);
    return dot > 0 && Number.isSafeInteger(createdAt) && id ? { createdAt, id } : null;
  } catch {
    return null;
  }
}
