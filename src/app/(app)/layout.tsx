import { requireUser } from "@/lib/session";
import { SidebarLayout } from "@/components/sidebar-layout";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return <SidebarLayout user={{ name: user.name, role: user.role }}>{children}</SidebarLayout>;
}
