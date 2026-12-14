import type { Metadata } from "next";
import Link from "next/link";
import { findOpenInvitation } from "@/lib/invitation";
import { getCurrentUser } from "@/lib/session";
import { RegisterForm } from "@/components/register-form";

export const metadata: Metadata = { title: "Create account | Investment Club" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  const user = await getCurrentUser();
  const invitation = !user && typeof token === "string" ? await findOpenInvitation(token) : null;

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-6 shadow-xl shadow-foreground/5 sm:p-8">
        <h1 className="mb-6 text-center text-2xl font-semibold tracking-tight">Create your account</h1>
        {user ? (
          <p className="text-center text-sm text-muted-foreground">
            You are signed in as {user.email}. To use an invitation, open the link in a private window or{" "}
            <Link href="/" className="text-primary underline">sign out</Link> first.
          </p>
        ) : invitation ? (
          <RegisterForm token={token as string} email={invitation.email} />
        ) : (
          <p className="text-center text-sm text-muted-foreground">
            This invitation link is invalid, already used or expired. Ask your administrator for a new one.{" "}
            <Link href="/login" className="text-primary underline">Sign in</Link>
          </p>
        )}
      </div>
    </main>
  );
}
