import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in | Investment Management" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <div className="brand-gradient hidden items-center justify-center text-3xl font-bold text-white lg:flex">
        Batch Invest
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-6">
          <h1 className="text-2xl font-bold">Sign in</h1>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
