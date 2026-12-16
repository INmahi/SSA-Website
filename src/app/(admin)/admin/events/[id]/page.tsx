import { notFound } from "next/navigation";
import { AdminHead } from "@/components/admin/admin-head";
import { EventForm } from "@/components/admin/event-form";
import { getViewer } from "@/lib/data";

export const metadata = { title: "Edit event" };

export default async function EditEvent({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const [{ id }, { created }] = await Promise.all([params, searchParams]);
  const { user, supabase } = await getViewer();
  if (id === "new") return (<><AdminHead title="New event" /><EventForm userId={user!.id} /></>);
  const { data: e } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
  if (!e) notFound();
  return (
    <>
      <AdminHead title={e.title} intro={created ? "Event created. It's on the site now." : undefined} />
      <EventForm
        userId={user!.id}
        initial={{
          id: e.id, title: e.title, summary: e.summary ?? "", body: e.body ?? "", category: e.category, starts_at: e.starts_at, ends_at: e.ends_at,
          location: e.location ?? "", cover_url: e.cover_url, gallery: e.gallery ?? [], source_url: e.source_url ?? "", published: e.published,
        }}
      />
    </>
  );
}
