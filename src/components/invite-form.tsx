"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Copy, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { inviteSchema, type InviteInput } from "@/lib/validations/member";
import { inviteMember } from "@/actions/members";

export function InviteForm() {
  const [isPending, startTransition] = useTransition();
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<InviteInput>({ resolver: zodResolver(inviteSchema), defaultValues: { email: "" } });

  const onSubmit = handleSubmit((values) => {
    setLink("");
    setCopied(false);
    startTransition(async () => {
      const result = await inviteMember(values);
      if ("error" in result) return setError("root", { message: result.error });
      setLink(result.link);
      reset();
    });
  });

  const error = errors.email?.message ?? errors.root?.message;

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      <form onSubmit={onSubmit} noValidate className="space-y-2">
        <Label htmlFor="invite-email">Invite a member</Label>
        <div className="flex flex-wrap gap-2">
          <Input id="invite-email" type="email" placeholder="member@example.com" className="h-10 min-w-0 flex-1 basis-60" aria-invalid={!!error} {...register("email")} />
          <Button type="submit" disabled={isPending} className="h-10 cursor-pointer px-4">
            {isPending && <Loader2 className="animate-spin" />}
            Create invitation
          </Button>
        </div>
        {error && <p role="alert" className="text-xs font-medium text-destructive">{error}</p>}
      </form>

      {link && (
        <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
          <p className="text-sm font-medium text-emerald-800">Send this link to the member. It is shown only once and works for 7 days.</p>
          <div className="flex gap-2">
            <Input id="invite-link" readOnly value={link} className="h-10 bg-white" onFocus={(e) => e.target.select()} />
            <Button
              type="button"
              variant="outline"
              className="h-10 cursor-pointer px-3"
              onClick={async () => {
                await navigator.clipboard.writeText(link);
                setCopied(true);
              }}
            >
              <Copy />
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
