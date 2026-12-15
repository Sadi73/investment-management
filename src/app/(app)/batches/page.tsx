import { BatchTable } from "@/components/batch-table";
import { NewBatchDialog } from "@/components/new-batch-dialog";
import { listAllBatches } from "@/lib/batches";
import { requireAdmin } from "@/lib/session";

export default async function BatchesPage() {
  await requireAdmin();
  const batches = await listAllBatches();

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Batches</h1>
        <NewBatchDialog />
      </div>
      <BatchTable batches={batches} basePath="/batches" />
    </div>
  );
}
