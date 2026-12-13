import { LogoutButton } from "@/components/logout-button";
import { requireUser } from "@/lib/session";

export default async function Home() {
  const user = await requireUser();

  return (
    <main className="p-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Investment Management</h1>
        <LogoutButton />
      </header>
      <p className="mt-2">Signed in as {user.name} ({user.email})</p>
    </main>
  );
}
