import { requireUser } from "@/lib/session";

export default async function BatchesPage() {
  const user = await requireUser();

  return (
    <>
      <h1 className="text-2xl font-bold">{user.role === "admin" ? "Batches" : "My Batches"}</h1>
      <p className="mt-2 text-muted-foreground">No batches yet.</p>
    </>
  );
}
