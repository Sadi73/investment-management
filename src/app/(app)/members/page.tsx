import { requireAdmin } from "@/lib/session";

export default async function MembersPage() {
  await requireAdmin();

  return (
    <>
      <h1 className="text-2xl font-bold">Members</h1>
      <p className="mt-2 text-muted-foreground">No members yet.</p>
    </>
  );
}
