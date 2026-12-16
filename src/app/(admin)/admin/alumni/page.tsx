import { notFound } from "next/navigation";
import { AdminHead } from "@/components/admin/admin-head";
import { ContentEditor } from "@/components/admin/content-editor";
import { getViewer } from "@/lib/data";
import { mergeContent } from "@/lib/content";
import { ALUMNI_DEFAULTS } from "@/lib/alumni-data";

export const metadata = { title: "Alumni" };

export default async function AlumniAdminPage() {
  const { supabase, profile, user } = await getViewer();
  if (profile?.role !== "admin") notFound();
  const { data } = await supabase.from("site_content").select("value").eq("key", "alumni").maybeSingle();
  const value = mergeContent(ALUMNI_DEFAULTS, data?.value);
  return (
    <>
      <AdminHead
        title="Alumni"
        intro="Past executive committees shown on the Alumni page. Add a committee with “+ Add another”, then list its members one per line as Role: Name (DEPT). The department is optional. Keep the newest at the top."
      />
      <ContentEditor contentKey="alumni" initial={JSON.parse(JSON.stringify(value))} defaults={JSON.parse(JSON.stringify(ALUMNI_DEFAULTS))} userId={user!.id} />
    </>
  );
}
