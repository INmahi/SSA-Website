"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AtomMark, MagazineMark } from "@/components/brand/marks";
import { PendingLink } from "@/components/ui/pending-link";
import { UserMenu } from "./user-menu";

export function MagazineHeader() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-50 border-b border-ink bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-[var(--header-h)] max-w-[1440px] items-center justify-between gap-4 px-5 md:px-10">
        <div className="flex items-center gap-4">
          <Link href="/" aria-label="SUST Science Arena home" className="hidden items-center gap-2 border-r border-line pr-4 sm:flex" title="SUST Science Arena">
            <AtomMark className="h-7 w-7" />
          </Link>
          <Link href="/magazine" aria-label="SSA Magazine home">
            <MagazineMark />
          </Link>
        </div>
        <nav aria-label="Magazine" className="flex items-center gap-1 md:gap-3">
          <PendingLink
            href="/magazine"
            className={`hidden px-2 py-2 text-[14px] font-medium hover:text-signal md:block ${pathname === "/magazine" ? "text-signal" : ""}`}
          >
            Latest
          </PendingLink>
          <PendingLink
            href="/magazine/write"
            className={`hidden px-2 py-2 text-[14px] font-medium hover:text-signal md:block ${pathname.startsWith("/magazine/write") ? "text-signal" : ""}`}
          >
            Write
          </PendingLink>
          <PendingLink href="/" className="hidden px-2 py-2 text-[14px] font-medium text-mute hover:text-signal lg:block">
            Club site ↗
          </PendingLink>
          <UserMenu />
        </nav>
      </div>
    </header>
  );
}
