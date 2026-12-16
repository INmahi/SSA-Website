import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ArticleEditor } from "@/components/magazine/editor";
import { getFields, getViewer } from "@/lib/data";

export const metadata: Metadata = { title: "Edit article", robots: { index: false } };

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, supabase } = await getViewer();
  if (!user) redirect(`/auth/login?next=/magazine/write/${id}`);
  const [{ data: a }, fields] = await Promise.all([
    supabase.from("articles").select("*").eq("id", id).eq("author_id", user.id).maybeSingle(),
    getFields(),
  ]);
  if (!a) notFound();
  return (
    <ArticleEditor
      userId={user.id}
      fields={fields.map(({ id, name }) => ({ id, name }))}
      initial={{
        id: a.id,
        title: a.title,
        dek: a.dek ?? "",
        field_id: a.field_id,
        language: a.language,
        tags: a.tags ?? [],
        cover_url: a.cover_url,
        cover_alt: a.cover_alt ?? "",
        content_html: a.content_html,
        status: a.status,
        review_note: a.review_note,
      }}
    />
  );
}
