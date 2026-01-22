import Link from "next/link";

import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/inbox", label: "Inbox" },
  { href: "/search", label: "Search" },
  { href: "/ask", label: "Ask", prominent: true },
  { href: "/settings", label: "Settings" }
];

export function SiteNav() {
  return (
    <nav className="flex flex-wrap items-center gap-3 text-sm font-medium text-muted">
      {navItems.map((item) =>
        item.prominent ? (
          <Button key={item.href} asChild size="sm" variant="accent">
            <Link href={item.href}>{item.label}</Link>
          </Button>
        ) : (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-full border border-transparent px-3 py-1.5 transition hover:border-line hover:bg-paper"
          >
            {item.label}
          </Link>
        )
      )}
    </nav>
  );
}
