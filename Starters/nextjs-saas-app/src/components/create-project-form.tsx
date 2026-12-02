"use client";

import { useActionState, useEffect, useRef } from "react";
import { type ActionState, createProject } from "@/app/dashboard/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initial: ActionState = { ok: false };

export function CreateProjectForm() {
  const [state, action, pending] = useActionState(createProject, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-2 sm:flex-row sm:items-start">
      <div className="flex-1">
        <Input name="name" placeholder="New project name" aria-label="Project name" maxLength={80} required />
        {state.message && (
          <p role="status" className={state.ok ? "mt-1 text-sm text-muted-foreground" : "mt-1 text-sm text-destructive"}>
            {state.message}
          </p>
        )}
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Adding…" : "Add project"}
      </Button>
    </form>
  );
}
