import { BatchTable } from "@/components/batch-table";
import { listMemberBatches } from "@/lib/batches";
import { requireMember } from "@/lib/session";

export default async function MyBatchesPage() {
  const user = await requireMember();
  const batches = await listMemberBatches(user.id);

  return (
    <div className="max-w-5xl space-y-6">
      <h1 className="text-2xl font-bold">My Batches</h1>
      <BatchTable batches={batches} basePath="/my-batches" />
    </div>
  );
}
