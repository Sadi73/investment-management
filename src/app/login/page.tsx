"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AuthShell } from "@/components/auth-shell";
import { Field } from "@/components/form";
import { ErrorMsg, SubmitButton } from "@/components/ui-bits";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/client";
import { loginForm } from "@/lib/forms";

type Values = z.infer<typeof loginForm>;

export default function LoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(loginForm), defaultValues: { email: "", password: "" } });

  async function onSubmit(values: Values) {
    setServerError("");
    try {
      await api("/api/auth/login", { body: values });
      router.replace("/");
    } catch (e) {
      setServerError((e as Error).message);
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to manage your investment batches.">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <Field label="Email" error={errors.email?.message}>
          <Input type="email" autoComplete="username" placeholder="you@example.com" aria-invalid={!!errors.email} {...register("email")} />
        </Field>
        <Field label="Password" error={errors.password?.message}>
          <Input type="password" autoComplete="current-password" placeholder="••••••••" aria-invalid={!!errors.password} {...register("password")} />
        </Field>
        <ErrorMsg msg={serverError} />
        <SubmitButton loading={isSubmitting} size="lg" className="w-full">
          {isSubmitting ? "Signing in…" : "Sign in"}
        </SubmitButton>
        <p className="pt-2 text-center text-xs text-muted-foreground">Access is by invitation only. Contact your admin for an invite link.</p>
      </form>
    </AuthShell>
  );
}
