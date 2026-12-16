import { notFound } from "next/navigation";
import { AdminHead } from "@/components/admin/admin-head";
import { SignupToggle } from "@/components/admin/signup-toggle";
import { getSettings, getViewer } from "@/lib/data";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { profile } = await getViewer();
  if (profile?.role !== "admin") notFound();
  const settings = await getSettings();
  return (
    <>
      <AdminHead title="Settings" intro="Site-wide switches." />
      <SignupToggle initial={settings} />
    </>
  );
}
