"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export const ADMIN_TABS = [
  { href: "", label: "Overview" },
  { href: "/members", label: "Members" },
  { href: "/transactions", label: "Transactions" },
  { href: "/trades", label: "Trades" },
];

type Tab = { href: string; label: string };

/** `base` is the batch's own path, e.g. /batches/123. A tab with href "" is the batch's first page. */
export function BatchTabs({ base, tabs }: { base: string; tabs: Tab[] }) {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 overflow-x-auto overflow-y-hidden border-b" aria-label="Batch sections">
      {tabs.map((tab) => {
        const href = base + tab.href;
        const active = tab.href === "" ? pathname === base : pathname.startsWith(href);
        return (
          <Link
            key={tab.label}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-4 py-2 text-sm font-medium whitespace-nowrap",
              active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
