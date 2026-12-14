"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { PasswordInput } from "@/components/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { registerSchema, type RegisterInput } from "@/lib/validations/member";
import { registerMember } from "@/actions/auth";

const inputClass = "h-10 bg-card px-3 shadow-xs";

export function RegisterForm({ token, email }: { token: string; email: string }) {
  const [isPending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", password: "", confirm: "" },
  });

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const result = await registerMember(token, values); // redirects on success
      if (result?.error) setError("root", { message: result.error });
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" value={email} readOnly autoComplete="username" className={`${inputClass} text-muted-foreground`} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="name">Full name</Label>
        <Input id="name" autoComplete="name" className={inputClass} aria-invalid={!!errors.name} {...register("name")} />
        {errors.name && <p className="text-xs font-medium text-destructive">{errors.name.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="password">Password</Label>
        <PasswordInput id="password" autoComplete="new-password" className={inputClass} aria-invalid={!!errors.password} {...register("password")} />
        {errors.password && <p className="text-xs font-medium text-destructive">{errors.password.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="confirm">Confirm password</Label>
        <PasswordInput id="confirm" autoComplete="new-password" className={inputClass} aria-invalid={!!errors.confirm} {...register("confirm")} />
        {errors.confirm && <p className="text-xs font-medium text-destructive">{errors.confirm.message}</p>}
      </div>

      {errors.root && <p role="alert" className="text-sm font-medium text-destructive">{errors.root.message}</p>}

      <Button type="submit" disabled={isPending} className="h-11 w-full cursor-pointer">
        {isPending && <Loader2 className="animate-spin" />}
        {isPending ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );
}
