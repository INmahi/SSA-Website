import { notFound } from "next/navigation";
import { AdminHead } from "@/components/admin/admin-head";
import { ContentEditor } from "@/components/admin/content-editor";
import { getViewer } from "@/lib/data";
import { HOME_DEFAULTS, mergeContent } from "@/lib/content";

export const metadata = { title: "Homepage text" };

export default async function ContentPage() {
  const { supabase, profile, user } = await getViewer();
  if (profile?.role !== "admin") notFound();
  const { data } = await supabase.from("site_content").select("value").eq("key", "home").maybeSingle();
  const value = mergeContent(HOME_DEFAULTS, data?.value);
  return (
    <>
      <AdminHead title="Homepage text" intro="Change any title, description or button on the homepage. Events, articles and the committee have their own pages." />
      <ContentEditor contentKey="home" initial={JSON.parse(JSON.stringify(value))} defaults={JSON.parse(JSON.stringify(HOME_DEFAULTS))} userId={user!.id} />
    </>
  );
}
