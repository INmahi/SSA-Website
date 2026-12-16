import { notFound } from "next/navigation";
import { AdminHead } from "@/components/admin/admin-head";
import { HandledToggle } from "@/components/admin/small-actions";
import { getViewer } from "@/lib/data";
import { formatDate, formatTime } from "@/lib/format";

export const metadata = { title: "Messages" };

export default async function Messages() {
  const { supabase, profile } = await getViewer();
  if (profile?.role !== "admin") notFound();
  const { data } = await supabase.from("contact_messages").select("*").order("handled").order("created_at", { ascending: false }).limit(200);
  return (
    <>
      <AdminHead title="Messages" intro="Everything sent through the Contact page. Reply by email, then mark it done." />
      {!data?.length ? (
        <p className="text-ink-2">No messages yet.</p>
      ) : (
        <ul className="space-y-3">
          {data.map((m) => (
            <li key={m.id} className={`border p-5 ${m.handled ? "border-line opacity-60" : "border-ink bg-card"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{m.subject || "General question"}</p>
                  <p className="text-[13px] text-mute">
                    {m.name} · <a className="underline" href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || "Your message to SUST Science Arena"}`)}`}>{m.email}</a> · {formatDate(m.created_at)} {formatTime(m.created_at)}
                  </p>
                </div>
                <HandledToggle id={m.id} handled={m.handled} />
              </div>
              <p className="mt-3 whitespace-pre-wrap text-[15px]">{m.message}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
