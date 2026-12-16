import { notFound } from "next/navigation";
import { AdminHead } from "@/components/admin/admin-head";
import { RoleSelect } from "@/components/admin/small-actions";
import { getViewer } from "@/lib/data";
import { formatDate } from "@/lib/format";
import type { Profile } from "@/lib/types";

export const metadata = { title: "People & roles" };

export default async function Users({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const { supabase, profile, user } = await getViewer();
  if (profile?.role !== "admin") notFound();
  let req = supabase.from("profiles").select("*").order("role").order("created_at", { ascending: false }).limit(200);
  if (q) req = req.ilike("full_name", `%${q.replace(/[%,]/g, " ")}%`);
  const { data } = await req;
  const people = (data ?? []) as Profile[];
  return (
    <>
      <AdminHead title="People & roles" intro="Members can write. Reviewers can also approve articles and edit events and the committee. Admins can do everything, including this page." />
      <form className="mb-6 flex gap-2">
        <input name="q" defaultValue={q} placeholder="Search by name" className="h-10 w-72 max-w-full border border-line bg-card px-3 text-[14px]" />
        <button className="h-10 border border-ink px-4 text-[14px] hover:bg-ink hover:text-paper">Search</button>
      </form>
      <ul className="border-t border-line">
        {people.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-3">
            <span>
              <span className="block font-semibold">{p.full_name || "Unnamed"}</span>
              <span className="text-[13px] text-mute">
                {[p.institution, p.district].filter(Boolean).join(" · ")} · joined {formatDate(p.created_at)}
              </span>
            </span>
            <RoleSelect id={p.id} role={p.role} disabled={p.id === user!.id} />
          </li>
        ))}
      </ul>
    </>
  );
}
