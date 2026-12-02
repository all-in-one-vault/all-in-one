"use server";

import { and, count, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { billing, project } from "@/db/schema";
import { requireUser } from "@/lib/session";

const FREE_PROJECT_LIMIT = 3;

const CreateProject = z.object({
  name: z.string().trim().min(1, "Name is required").max(80, "80 characters max"),
});

export type ActionState = { ok: boolean; message?: string };

export async function createProject(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();

  const parsed = CreateProject.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid input" };

  const [plan] = await db.select({ plan: billing.plan }).from(billing).where(eq(billing.userId, user.id));
  if ((plan?.plan ?? "free") === "free") {
    const [row] = await db.select({ n: count() }).from(project).where(eq(project.userId, user.id));
    if ((row?.n ?? 0) >= FREE_PROJECT_LIMIT) {
      return { ok: false, message: `Free plan allows ${FREE_PROJECT_LIMIT} projects. Upgrade for more.` };
    }
  }

  await db.insert(project).values({ userId: user.id, name: parsed.data.name });
  revalidatePath("/dashboard");
  return { ok: true, message: "Project created" };
}

const DeleteProject = z.object({ id: z.uuid() });

export async function deleteProject(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = DeleteProject.safeParse({ id: formData.get("id") });
  if (!parsed.success) return;
  // Ownership check is in the WHERE clause: users can only delete their own rows.
  await db.delete(project).where(and(eq(project.id, parsed.data.id), eq(project.userId, user.id)));
  revalidatePath("/dashboard");
}
