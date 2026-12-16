import Link from "next/link";
import { AdminHead } from "@/components/admin/admin-head";
import { getViewer } from "@/lib/data";

export default async function AdminHome() {
  const { supabase, profile } = await getViewer();
  const count = async (table: string, f?: (q: ReturnType<typeof supabase.from>) => unknown) => {
    let q = supabase.from(table).select("*", { count: "exact", head: true });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (f) q = f(q as any) as typeof q;
    const { count } = await q;
    return count ?? 0;
  };
  const isAdmin = profile?.role === "admin";
  const [pending, events, team, messages] = await Promise.all([
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    count("articles", (q: any) => q.eq("status", "pending")),
    count("events"),
    count("team_members"),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    isAdmin ? count("contact_messages", (q: any) => q.eq("handled", false)) : Promise.resolve(0),
  ]);
  const cards = [
    { href: "/magazine/review", n: pending, label: "articles waiting for review", show: true },
    { href: "/admin/events", n: events, label: "events", show: true },
    { href: "/admin/team", n: team, label: "committee members", show: true },
    { href: "/admin/messages", n: messages, label: "unread messages", show: isAdmin },
  ];
  return (
    <>
      <AdminHead title={`Hello, ${profile?.full_name?.split(" ")[0] || "there"}.`} intro="Everything on the public site can be changed from here. Changes appear on the site within a minute." />
      <div className="grid gap-px border border-line bg-line sm:grid-cols-2 xl:grid-cols-4">
        {cards.filter((c) => c.show).map((c) => (
          <Link key={c.href} href={c.href} className="group bg-card p-6 hover:bg-ink hover:text-paper">
            <p className="display text-5xl">{c.n}</p>
            <p className="mt-2 text-[14px] text-mute group-hover:text-paper/70">{c.label}</p>
          </Link>
        ))}
      </div>
      {isAdmin && (
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <Link href="/admin/content" className="border border-ink p-6 hover:bg-paper-2">
            <p className="headline text-xl">Edit homepage text →</p>
            <p className="mt-1 text-[14px] text-ink-2">Hero title, section titles and descriptions, activity cards, buttons.</p>
          </Link>
          <Link href="/admin/users" className="border border-ink p-6 hover:bg-paper-2">
            <p className="headline text-xl">People & roles →</p>
            <p className="mt-1 text-[14px] text-ink-2">Make a member a reviewer so they can approve articles.</p>
          </Link>
        </div>
      )}
    </>
  );
}
