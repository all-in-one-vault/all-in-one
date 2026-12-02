import { desc, eq } from "drizzle-orm";
import { CreateProjectForm } from "@/components/create-project-form";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { db } from "@/db";
import { project } from "@/db/schema";
import { requireUser } from "@/lib/session";
import { deleteProject } from "./actions";

export const metadata = { title: "Projects" };

export default async function DashboardPage() {
  const user = await requireUser();
  const projects = await db
    .select()
    .from(project)
    .where(eq(project.userId, user.id))
    .orderBy(desc(project.createdAt));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Projects</h1>
        <p className="text-sm text-muted-foreground">Signed in as {user.name}</p>
      </div>
      <CreateProjectForm />
      {projects.length === 0 ? (
        <Card>
          <CardTitle>No projects yet</CardTitle>
          <CardDescription className="mt-2">Create your first project above.</CardDescription>
        </Card>
      ) : (
        <ul className="space-y-2" aria-label="Projects">
          {projects.map((p) => (
            <li key={p.id} className="flex items-center justify-between rounded-lg border px-4 py-3">
              <span>{p.name}</span>
              <form action={deleteProject}>
                <input type="hidden" name="id" value={p.id} />
                <Button variant="ghost" size="sm" type="submit">
                  Delete
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
