import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArticleEditor } from "@/components/magazine/editor";
import { getFields, getViewer } from "@/lib/data";

export const metadata: Metadata = { title: "Write", robots: { index: false } };

export default async function WritePage() {
  const { user } = await getViewer();
  if (!user) redirect("/auth/login?next=/magazine/write");
  const fields = await getFields();
  return <ArticleEditor userId={user.id} fields={fields.map(({ id, name }) => ({ id, name }))} />;
}
