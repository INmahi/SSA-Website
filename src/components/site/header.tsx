"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { PendingLink } from "@/components/ui/pending-link";
import { MagazineMark, SiteWordmark } from "@/components/brand/marks";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/events", label: "Events" },
  { href: "/team", label: "Team" },
  { href: "/alumni", label: "Alumni" },
  { href: "/contact", label: "Contact" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <>
    <header
      className={`fixed inset-x-0 top-0 z-50 h-[var(--header-h)] transition-[background,border-color,backdrop-filter] duration-300 ${
        scrolled || open ? "border-b border-line bg-paper/85 backdrop-blur-md" : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-5 md:px-10">
        <Link href="/" aria-label="SUST Science Arena home" className="shrink-0">
          <SiteWordmark />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <PendingLink
              key={n.href}
              href={n.href}
              aria-current={isActive(pathname, n.href) ? "page" : undefined}
              className={`relative px-2 py-2 text-[14px] font-medium lg:px-3 transition-colors hover:text-signal ${
                isActive(pathname, n.href) ? "text-ink after:absolute after:inset-x-2 after:-bottom-px lg:after:inset-x-3 after:h-[2px] after:bg-ink" : "text-ink-2"
              }`}
            >
              {n.label}
            </PendingLink>
          ))}
          <PendingLink
            href="/magazine"
            className={`group ml-2 flex shrink-0 items-center gap-2 whitespace-nowrap border-2 border-ink px-3 py-1.5 text-[13px] font-semibold transition-colors hover:bg-ink hover:text-paper ${
              pathname.startsWith("/magazine") ? "bg-ink text-paper" : ""
            }`}
          >
            <span className="h-2 w-2 bg-signal" aria-hidden />
            SSA Magazine
          </PendingLink>
        </nav>

        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="relative block h-3 w-6">
            <span className={`absolute left-0 top-0 h-[2px] w-6 bg-ink transition-transform duration-300 ${open ? "translate-y-[5px] rotate-45" : ""}`} />
            <span className={`absolute bottom-0 left-0 h-[2px] w-6 bg-ink transition-transform duration-300 ${open ? "-translate-y-[5px] -rotate-45" : ""}`} />
          </span>
        </button>
      </div>

    </header>
      <div
        id="mobile-nav"
        style={{ backgroundColor: "var(--color-paper)" }}
        className={`fixed inset-x-0 bottom-0 top-[var(--header-h)] z-[49] transition-[opacity,visibility] duration-300 md:hidden ${
          open ? "visible opacity-100" : "invisible opacity-0"
        }`}
      >
        <nav aria-label="Mobile" className="flex h-full flex-col px-5 pb-10 pt-6">
          {NAV.map((n) => (
            <PendingLink
              key={n.href}
              href={n.href}
              className="flex items-baseline justify-between border-b border-line py-4 text-4xl font-semibold tracking-tight"
              style={{ fontStretch: "110%" }}
            >
              {n.label}
            </PendingLink>
          ))}
          <PendingLink href="/magazine" className="mt-8 self-start">
            <MagazineMark />
          </PendingLink>
        </nav>
      </div>
    </>
  );
}
