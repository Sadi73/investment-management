"use client";

import { Layers, LayoutDashboard, Menu, PanelLeft, TrendingUp, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LogoutButton } from "@/components/logout-button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = { user: { name: string; role: string }; children: React.ReactNode };

export function SidebarLayout({ user, children }: Props) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false); // desktop: icons only
  const [mobileOpen, setMobileOpen] = useState(false); // mobile: slide-in panel
  const isAdmin = user.role === "admin";
  const links = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    isAdmin ? { href: "/batches", label: "Batches", icon: Layers } : { href: "/my-batches", label: "My Batches", icon: Layers },
    ...(isAdmin ? [{ href: "/members", label: "Members", icon: Users }] : []),
  ];
  const hideWhenCollapsed = collapsed ? "md:sr-only" : "";

  return (
    <div className="flex min-h-screen">
      {mobileOpen && <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setMobileOpen(false)} />}

      <aside
        id="sidebar"
        className={cn(
          "brand-gradient fixed inset-y-0 left-0 z-40 w-60 shrink-0 p-3 text-white transition-all md:sticky md:top-0 md:h-screen",
          !mobileOpen && "max-md:invisible max-md:-translate-x-full",
          collapsed && "md:w-16",
        )}
      >
        <div className="mb-4 flex items-center gap-2.5 px-2 py-1 text-lg font-bold whitespace-nowrap">
          <TrendingUp className="size-6 shrink-0" />
          <span className={hideWhenCollapsed}>Investment Club</span>
          <button type="button" aria-label="Close menu" className="ml-auto cursor-pointer md:hidden" onClick={() => setMobileOpen(false)}>
            <X className="size-5" />
          </button>
        </div>

        <nav className="flex flex-col gap-1">
          {links.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                title={collapsed ? label : undefined}
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg p-3 text-sm font-medium whitespace-nowrap",
                  active ? "bg-white/20" : "text-white/75 hover:bg-white/10 hover:text-white",
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span className={hideWhenCollapsed}>{label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex items-center gap-4 border-b bg-card px-4 py-3 md:px-6">
          <Button variant="ghost" size="icon" className="cursor-pointer md:hidden" aria-label="Open menu" aria-controls="sidebar" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}>
            <Menu />
          </Button>
          <Button variant="ghost" size="icon" className="cursor-pointer max-md:hidden" aria-label="Toggle sidebar" aria-controls="sidebar" aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>
            <PanelLeft />
          </Button>
          <div className="ml-auto min-w-0 text-right">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
          </div>
          <LogoutButton />
        </header>
        <main className="p-4 md:p-8">
          <div className="mx-auto w-full max-w-screen-2xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
