import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/admin-nav";
import { AtomMark } from "@/components/brand/marks";
import { getViewer, isReviewer } from "@/lib/data";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · SSA Admin" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await getViewer();
  if (!user) redirect("/auth/login?next=/admin");
  if (!isReviewer(profile)) notFound();
  return (
    <div className="min-h-svh">
      <header className="sticky top-0 z-40 border-b border-ink bg-paper/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between px-5">
          <Link href="/admin" className="flex items-center gap-2.5">
            <AtomMark className="h-7 w-7" />
            <span className="text-[15px] font-bold">SSA Admin</span>
          </Link>
          <span className="text-[13px] text-mute">
            {profile?.full_name} · {profile?.role}
          </span>
        </div>
      </header>
      <div className="mx-auto grid max-w-[1400px] gap-6 px-5 py-6 md:grid-cols-[200px_1fr] md:gap-10 md:py-10">
        <aside className="md:sticky md:top-20 md:self-start">
          <AdminNav isAdmin={profile?.role === "admin"} />
        </aside>
        <main className="min-w-0 pb-24">{children}</main>
      </div>
    </div>
  );
}
