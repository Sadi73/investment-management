"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AuthShell } from "@/components/auth-shell";
import { Field } from "@/components/form";
import { ErrorMsg, SubmitButton } from "@/components/ui-bits";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/client";
import { registerForm } from "@/lib/forms";

type Values = z.infer<typeof registerForm>;

function Form() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [email, setEmail] = useState<string | null>(null);
  const [bad, setBad] = useState(false);
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(registerForm), defaultValues: { name: "", password: "", confirm: "" } });

  useEffect(() => {
    api<{ email: string }>(`/api/auth/invite-info?token=${encodeURIComponent(token)}`)
      .then((r) => setEmail(r.email))
      .catch(() => setBad(true));
  }, [token]);

  async function onSubmit(v: Values) {
    setServerError("");
    try {
      await api("/api/auth/register", { body: { token, name: v.name, password: v.password } });
      router.replace("/");
    } catch (e) {
      setServerError((e as Error).message);
    }
  }

  if (bad)
    return (
      <ErrorMsg msg="This invitation is invalid, already used, or expired. Ask your admin for a new invite link." />
    );
  if (!email) return <p className="text-sm text-muted-foreground">Checking your invitation…</p>;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Field label="Email">
        <Input value={email} disabled />
      </Field>
      <Field label="Full name" error={errors.name?.message}>
        <Input autoComplete="name" aria-invalid={!!errors.name} {...register("name")} />
      </Field>
      <Field label="Password" error={errors.password?.message} hint="At least 8 characters">
        <Input type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...register("password")} />
      </Field>
      <Field label="Confirm password" error={errors.confirm?.message}>
        <Input type="password" autoComplete="new-password" aria-invalid={!!errors.confirm} {...register("confirm")} />
      </Field>
      <ErrorMsg msg={serverError} />
      <SubmitButton loading={isSubmitting} size="lg" className="w-full">
        Create account
      </SubmitButton>
    </form>
  );
}

export default function RegisterPage() {
  return (
    <AuthShell title="Create your account" subtitle="You've been invited — set up your login to get started.">
      <Suspense>
        <Form />
      </Suspense>
    </AuthShell>
  );
}
