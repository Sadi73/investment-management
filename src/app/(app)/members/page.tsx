import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listMembers, listPendingInvitations } from "@/lib/members";
import { requireAdmin } from "@/lib/session";
import { setMemberStatus } from "@/actions/members";
import { InviteForm } from "@/components/invite-form";

export default async function MembersPage() {
  await requireAdmin();
  const [members, invitations] = await Promise.all([listMembers(), listPendingInvitations()]);

  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="text-2xl font-bold">Members</h1>
      <InviteForm />

      <section className="space-y-2">
        <h2 className="font-semibold">Registered members</h2>
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow key={member.id}>
                  <TableCell className="font-medium">{member.name}</TableCell>
                  <TableCell>{member.email}</TableCell>
                  <TableCell>{member.joined}</TableCell>
                  <TableCell className="capitalize">{member.status}</TableCell>
                  <TableCell className="text-right">
                    <form action={setMemberStatus.bind(null, member.id, member.status === "active" ? "disabled" : "active")}>
                      <Button type="submit" variant="outline" size="sm" className="cursor-pointer">
                        {member.status === "active" ? "Disable" : "Enable"}
                      </Button>
                    </form>
                  </TableCell>
                </TableRow>
              ))}
              {members.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-6 text-center text-muted-foreground">No members yet.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      {invitations.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-semibold">Pending invitations</h2>
          <div className="rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Expires</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invitations.map((invitation) => (
                  <TableRow key={invitation.id}>
                    <TableCell>{invitation.email}</TableCell>
                    <TableCell>{invitation.expired ? "Expired" : "Pending"}</TableCell>
                    <TableCell>{invitation.expires}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      )}
    </div>
  );
}
