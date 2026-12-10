"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Field } from "@/components/form";
import { Avatar, ErrorMsg, PageHeader, Panel, SubmitButton, bdt } from "@/components/ui-bits";
import { Input } from "@/components/ui/input";
import { api, useMe } from "@/lib/client";
import { batchForm } from "@/lib/forms";
import { UNIT_PAISA } from "@/lib/money";

type Values = z.infer<typeof batchForm>;
type Member = { id: string; name: string; email: string };

export default function NewBatch() {
  const me = useMe();
  const router = useRouter();
  const [members, setMembers] = useState<Member[]>([]);
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(batchForm),
    defaultValues: { name: "", startDate: new Date().toISOString().slice(0, 10), members: [] },
  });
  const { fields, replace } = useFieldArray({ control, name: "members" });

  useEffect(() => {
    if (me.role !== "admin") return router.replace("/batches");
    api<Member[]>("/api/members").then((ms) => {
      setMembers(ms);
      replace(ms.map((m) => ({ userId: m.id, units: "" })));
    });
  }, [me.role, router, replace]);

  const watched = watch("members");
  const totalUnits = (watched ?? []).reduce((a, m) => a + (/^[1-9]\d*$/.test(m.units ?? "") ? Number(m.units) : 0), 0);

  async function onSubmit(v: Values) {
    setServerError("");
    try {
      const r = await api("/api/batches", {
        body: {
          name: v.name,
          startDate: v.startDate,
          members: v.members.filter((m) => m.units.trim() !== "").map((m) => ({ userId: m.userId, unitCount: Number(m.units) })),
        },
      });
      toast.success("Batch created");
      router.push(`/batches/${r.id}`);
    } catch (e) {
      setServerError((e as Error).message);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="New batch" subtitle="Set up a monthly batch and assign member units." />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Panel title="Batch details" description="The 3-month period is calculated automatically. The batch stays open until you close it.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Batch name" error={errors.name?.message}>
              <Input placeholder="December 2026" aria-invalid={!!errors.name} {...register("name")} />
            </Field>
            <Field label="Start date" error={errors.startDate?.message}>
              <Input type="date" aria-invalid={!!errors.startDate} {...register("startDate")} />
            </Field>
          </div>
        </Panel>

        <Panel title="Members & units" description={`1 unit = ${bdt(UNIT_PAISA)}. Leave blank to skip a member — you can add more later.`}>
          {members.length === 0 ? (
            <p className="text-sm text-muted-foreground">No registered members yet. Invite members from the Members page first.</p>
          ) : (
            <div className="space-y-2.5">
              {fields.map((f, i) => {
                const m = members.find((x) => x.id === f.userId)!;
                const u = watched?.[i]?.units ?? "";
                const ok = /^[1-9]\d*$/.test(u);
                return (
                  <div key={f.id} className="flex flex-wrap items-center gap-3 rounded-xl border bg-muted/30 p-3">
                    <Avatar name={m.name} />
                    <div className="min-w-0 flex-1 text-sm">
                      <div className="font-medium">{m.name}</div>
                      <div className="truncate text-xs text-muted-foreground">{m.email}</div>
                    </div>
                    <div className="w-28">
                      <Input inputMode="numeric" placeholder="Units" aria-invalid={!!errors.members?.[i]?.units} {...register(`members.${i}.units` as const)} />
                      {errors.members?.[i]?.units && <p className="mt-1 text-xs font-medium text-destructive">{errors.members[i]!.units!.message}</p>}
                    </div>
                    <div className="w-32 text-right text-sm font-medium">{ok ? bdt(Number(u) * UNIT_PAISA) : "—"}</div>
                  </div>
                );
              })}
            </div>
          )}
          <div className="mt-4 flex items-center justify-between rounded-xl bg-accent px-4 py-3 text-sm font-medium text-accent-foreground">
            <span>Total</span>
            <span>
              {totalUnits} units · {bdt(totalUnits * UNIT_PAISA)}
            </span>
          </div>
        </Panel>

        <ErrorMsg msg={serverError} />
        <SubmitButton loading={isSubmitting} size="lg">
          Create batch
        </SubmitButton>
      </form>
    </div>
  );
}
