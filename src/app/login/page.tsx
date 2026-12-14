import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Sign in | Investment Club" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-6 shadow-xl shadow-foreground/5 sm:p-8">
        <h1 className="mb-6 text-center text-2xl font-semibold tracking-tight">Sign in</h1>
        <LoginForm />
      </div>
    </main>
  );
}
