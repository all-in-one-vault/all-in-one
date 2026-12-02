import { Suspense } from "react";
import { AuthForm } from "../auth-form";

export const metadata = { title: "Sign up" };

export default function SignUpPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <Suspense>
        <AuthForm mode="sign-up" />
      </Suspense>
    </main>
  );
}
