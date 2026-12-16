"use client";
import Link, { useLinkStatus } from "next/link";
import type { ComponentProps, ReactNode } from "react";

function Indicator({ children }: { children: ReactNode }) {
  const { pending } = useLinkStatus();
  return (
    <span className={pending ? "link-pending" : undefined} aria-busy={pending || undefined}>
      {children}
    </span>
  );
}

/** A Link whose label pulses while its route loads. */
export function PendingLink({ children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link {...props}>
      <Indicator>{children as ReactNode}</Indicator>
    </Link>
  );
}
