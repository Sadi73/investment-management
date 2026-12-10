"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Copy, MailPlus, Users } from "lucide-react";
import { Field } from "@/components/form";
import { Avatar, EmptyState, ErrorMsg, PageHeader, Panel, StatusBadge, SubmitButton, TableShell, bdt } from "@/components/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api, fmtDate, useMe } from "@/lib/client";
import { inviteForm } from "@/lib/forms";

type Values = z.infer<typeof inviteForm>;

export default function MembersPage() {
  const me = useMe();
  const router = useRouter();
  const [members, setMembers] = useState<any[]>([]);
  const [invites, setInvites] = useState<any[]>([]);
  const [link, setLink] = useState("");
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(inviteForm), defaultValues: { email: "" } });

  const load = useCallback(() => {
    api("/api/members").then(setMembers);
    api("/api/invitations").then(setInvites);
  }, []);
  useEffect(() => {
    if (me.role !== "admin") return router.replace("/");
    load();
  }, [me.role, router, load]);

  async function onSubmit(v: Values) {
    setServerError("");
    setLink("");
    try {
      const r = await api("/api/invitations", { body: v });
      setLink(r.link);
      reset();
      toast.success("Invitation created");
      load();
    } catch (e) {
      setServerError((e as Error).message);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Members" subtitle="Invite people and see their batch participation." />

      <Panel title="Invite a member" description="Creates a one-time registration link (valid 7 days). Send it to the invitee.">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-wrap items-start gap-3">
          <Field label="Email address" error={errors.email?.message} className="min-w-64 flex-1">
            <Input type="email" placeholder="member@email.com" aria-invalid={!!errors.email} {...register("email")} />
          </Field>
          <div className="pt-[26px]">
            <SubmitButton loading={isSubmitting}>
              <MailPlus /> Create invitation
            </SubmitButton>
          </div>
        </form>
        <div className="mt-3 space-y-3">
          <ErrorMsg msg={serverError} />
          {link && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <div className="mb-2 text-sm font-medium text-emerald-800">Invitation link — shown only once:</div>
              <div className="flex gap-2">
                <Input readOnly value={link} onFocus={(e) => e.target.select()} />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard.writeText(link);
                    toast.success("Link copied");
                  }}
                >
                  <Copy /> Copy
                </Button>
              </div>
            </div>
          )}
        </div>
      </Panel>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Registered members</h2>
        {members.length === 0 ? (
          <div className="soft-shadow rounded-2xl bg-card ring-1 ring-border">
            <EmptyState icon={Users} title="No members yet" text="Invite someone above — they will appear here once registered." />
          </div>
        ) : (
          <TableShell>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">Member</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="pr-5">Batches (units · contribution)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="pl-5">
                      <div className="flex items-center gap-3">
                        <Avatar name={m.name} />
                        <div>
                          <div className="font-medium">{m.name}</div>
                          <div className="text-xs text-muted-foreground">{m.email}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{fmtDate(m.createdAt)}</TableCell>
                    <TableCell className="space-y-1 pr-5">
                      {m.memberships.length === 0 && <span className="text-muted-foreground">Not in any batch</span>}
                      {m.memberships.map((b: any) => (
                        <div key={b.batchId} className="text-xs">
                          <span className="font-medium">{b.batchName}</span> — {b.unitCount} units · {bdt(b.contributionAmount)}
                        </div>
                      ))}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableShell>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Invitations</h2>
        <TableShell>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-5">Expires</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invites.map((i) => (
                <TableRow key={i.id}>
                  <TableCell className="pl-5">{i.email}</TableCell>
                  <TableCell>
                    <StatusBadge status={i.status} />
                  </TableCell>
                  <TableCell className="pr-5 text-muted-foreground">{fmtDate(i.expiresAt)}</TableCell>
                </TableRow>
              ))}
              {invites.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="py-6 text-center text-muted-foreground">
                    No invitations yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableShell>
      </section>
    </div>
  );
}
