"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "cn";
import { Layers, LayoutDashboard, LogOut, TrendingUp, Users } from "lucide-react";
import { Avatar } from "@/components/ui-bits";
import { api, Me, MeContext } from "@/lib/client";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    api<Me>("/api/auth/me")
      .then(setMe)
      .catch(() => router.replace("/login"));
  }, [router]);

  if (!me)
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
        <div className="mr-3 size-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        Loading…
      </div>
    );

  const links = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/batches", label: "Batches", icon: Layers },
    ...(me.role === "admin" ? [{ href: "/members", label: "Members", icon: Users }] : []),
  ];
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  async function signOut() {
    await api("/api/auth/logout", { method: "POST", body: {} });
    router.replace("/login");
  }

  return (
    <MeContext.Provider value={me}>
      <div className="flex min-h-screen flex-1">
        {/* Desktop sidebar */}
        <aside className="brand-gradient sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between p-4 text-white md:flex">
          <div>
            <div className="flex items-center gap-2.5 px-2 py-3 text-lg font-semibold">
              <span className="flex size-9 items-center justify-center rounded-xl bg-white/20">
                <TrendingUp className="size-5" />
              </span>
              Batch Invest
            </div>
            <nav className="mt-6 space-y-1">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive(l.href) ? "bg-white text-primary shadow-sm" : "text-white/80 hover:bg-white/15 hover:text-white",
                  )}
                >
                  <l.icon className="size-[18px]" />
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="rounded-xl bg-white/10 p-3">
            <div className="flex items-center gap-3">
              <Avatar name={me.name} className="size-9 from-white/30 to-white/10 ring-1 ring-white/30" />
              <div className="min-w-0 text-sm">
                <div className="truncate font-medium">{me.name}</div>
                <div className="text-xs capitalize text-white/70">{me.role}</div>
              </div>
            </div>
            <button
              onClick={signOut}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-white/15 py-2 text-sm font-medium transition hover:bg-white/25"
            >
              <LogOut className="size-4" /> Sign out
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile top bar */}
          <header className="brand-gradient sticky top-0 z-20 flex items-center justify-between gap-3 px-4 py-3 text-white md:hidden">
            <span className="flex items-center gap-2 font-semibold">
              <TrendingUp className="size-5" /> Batch Invest
            </span>
            <button onClick={signOut} className="flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-medium">
              <LogOut className="size-3.5" /> Sign out
            </button>
          </header>
          <nav className="sticky top-[52px] z-10 flex gap-1 overflow-x-auto border-b bg-card px-3 py-2 md:hidden">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium",
                  isActive(l.href) ? "bg-accent text-primary" : "text-muted-foreground",
                )}
              >
                <l.icon className="size-4" />
                {l.label}
              </Link>
            ))}
          </nav>
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
        </div>
      </div>
    </MeContext.Provider>
  );
}
