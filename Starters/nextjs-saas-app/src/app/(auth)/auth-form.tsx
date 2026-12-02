"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { signIn, signUp } from "@/lib/auth-client";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const next = useSearchParams().get("next") ?? "/dashboard";
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    setError(null);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const name = String(formData.get("name") ?? "");

    startTransition(async () => {
      const result =
        mode === "sign-up"
          ? await signUp.email({ email, password, name: name || email.split("@")[0] || "User" })
          : await signIn.email({ email, password });
      if (result.error) {
        setError(result.error.message ?? "Something went wrong");
        return;
      }
      // Only allow internal redirects.
      router.push(next.startsWith("/") && !next.startsWith("//") ? (next as "/dashboard") : "/dashboard");
      router.refresh();
    });
  }

  return (
    <Card className="w-full max-w-sm space-y-4">
      <div className="space-y-1">
        <CardTitle>{mode === "sign-up" ? "Create your account" : "Welcome back"}</CardTitle>
        <CardDescription>{mode === "sign-up" ? "Free plan, no card." : "Sign in to continue."}</CardDescription>
      </div>
      <form action={onSubmit} className="space-y-3">
        {mode === "sign-up" && <Input name="name" placeholder="Name" autoComplete="name" />}
        <Input name="email" type="email" placeholder="you@example.com" autoComplete="email" required />
        <Input
          name="password"
          type="password"
          placeholder="Password (10+ characters)"
          autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
          minLength={10}
          required
        />
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Please wait…" : mode === "sign-up" ? "Sign up" : "Sign in"}
        </Button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        {mode === "sign-up" ? (
          <>Have an account? <Link className="underline" href="/sign-in">Sign in</Link></>
        ) : (
          <>New here? <Link className="underline" href="/sign-up">Create an account</Link></>
        )}
      </p>
    </Card>
  );
}
