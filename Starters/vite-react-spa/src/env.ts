import { z } from "zod";

const schema = z.object({
  VITE_API_URL: z.union([z.url(), z.literal("")]).default(""),
  VITE_APP_NAME: z.string().default("My SPA"),
  MODE: z.string(),
  DEV: z.boolean(),
});

const parsed = schema.safeParse(import.meta.env);
if (!parsed.success) {
  throw new Error(`Invalid environment:\n${z.prettifyError(parsed.error)}`);
}

export const env = parsed.data;
