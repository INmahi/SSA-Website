"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PendingLink } from "@/components/ui/pending-link";

const ITEMS = [
  { href: "/admin", label: "Overview", admin: false },
  { href: "/admin/content", label: "Homepage text", admin: true },
  { href: "/admin/events", label: "Events", admin: false },
  { href: "/admin/team", label: "Committee", admin: false },
  { href: "/admin/alumni", label: "Alumni", admin: true },
  { href: "/magazine/review", label: "Magazine reviews", admin: false },
  { href: "/admin/messages", label: "Messages", admin: true },
  { href: "/admin/users", label: "People & roles", admin: true },
  { href: "/admin/settings", label: "Settings", admin: true },
];

export function AdminNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
      {ITEMS.filter((i) => isAdmin || !i.admin).map((i) => {
        const active = i.href === "/admin" ? pathname === "/admin" : pathname.startsWith(i.href);
        return (
          <PendingLink
            key={i.href}
            href={i.href}
            className={`block whitespace-nowrap px-3 py-2 text-[14px] ${active ? "bg-ink text-paper" : "hover:bg-paper-2"}`}
          >
            {i.label}
          </PendingLink>
        );
      })}
      <Link href="/" className="mt-4 hidden px-3 py-2 text-[13px] text-mute hover:text-signal md:block">
        ← Back to the site
      </Link>
    </nav>
  );
}
