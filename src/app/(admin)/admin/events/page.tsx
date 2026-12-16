import Link from "next/link";
import { AdminHead } from "@/components/admin/admin-head";
import { buttonClass } from "@/components/ui/button-class";
import { getViewer } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { EVENT_CATEGORIES } from "@/lib/types";

export const metadata = { title: "Events" };

export default async function AdminEvents() {
  const { supabase } = await getViewer();
  const { data } = await supabase.from("events").select("id, title, category, starts_at, published, reg_mode").order("starts_at", { ascending: false, nullsFirst: true });
  return (
    <>
      <AdminHead title="Events" intro="Add new events, fix details, change photos, or hide old ones." action={<Link href="/admin/events/new" className={buttonClass("primary", "h-10")}>+ New event</Link>} />
      <ul className="border-t border-line">
        {(data ?? []).map((e) => (
          <li key={e.id}>
            <Link href={`/admin/events/${e.id}`} className="flex items-center justify-between gap-4 border-b border-line px-1 py-4 hover:bg-paper-2">
              <span>
                <span className="block font-semibold">{e.title}</span>
                <span className="text-[13px] text-mute">{EVENT_CATEGORIES[e.category] ?? "Event"} · {formatDate(e.starts_at) || "No date"}</span>
              </span>
              <span className="flex gap-2">
                {e.reg_mode && e.reg_mode !== "off" && <span className="bg-signal px-2 py-0.5 text-[12px] text-paper">Registration on</span>}
                {!e.published && <span className="bg-paper-2 px-2 py-0.5 text-[12px]">Hidden</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
