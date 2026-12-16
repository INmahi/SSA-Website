import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHead } from "@/components/admin/admin-head";
import { RegistrationBuilder } from "@/components/admin/registration-builder";
import { RegistrationTable, type RegRow } from "@/components/admin/registration-table";
import { getViewer } from "@/lib/data";
import type { RegField, RegMode } from "@/lib/registration";

export const metadata = { title: "Registration" };

export default async function RegistrationAdmin({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getViewer();
  const { data: e } = await supabase
    .from("events")
    .select("id, slug, title, reg_mode, reg_opens_at, reg_closes_at, reg_capacity, reg_intro, reg_fields, reg_payment, reg_banner, cover_url, team_mode, team_min, team_max, guest_access_days, guest_delete_at, starts_at, ends_at")
    .eq("id", id)
    .maybeSingle();
  if (!e) notFound();
  const { data: rows } = await supabase
    .from("event_registrations")
    .select("id, name, email, answers, txid, status, created_at, event_teams!event_registrations_team_id_fkey(name, code)")
    .eq("event_id", id)
    .order("created_at", { ascending: false });
  const fields = (e.reg_fields ?? []) as RegField[];
  return (
    <>
      <AdminHead
        title={`Registration: ${e.title}`}
        intro="Turn registration on, build the form, and see who registered."
        action={<Link href={`/admin/events/${id}`} className="text-[14px] underline underline-offset-4 hover:text-signal">← Event details</Link>}
      />
      <RegistrationBuilder
        eventId={e.id}
        slug={e.slug}
        userId={user!.id}
        coverUrl={e.cover_url}
        eventEnd={e.ends_at ?? (e.starts_at ? new Date(new Date(e.starts_at).getTime() + 86400e3).toISOString() : null)}
        initial={{
          reg_mode: (e.reg_mode ?? "off") as RegMode,
          reg_opens_at: e.reg_opens_at,
          reg_closes_at: e.reg_closes_at,
          reg_capacity: e.reg_capacity,
          reg_intro: e.reg_intro ?? "",
          reg_fields: fields,
          reg_payment: !!e.reg_payment,
          reg_banner: e.reg_banner,
          team_mode: !!e.team_mode,
          team_min: e.team_min ?? 2,
          team_max: e.team_max ?? 4,
          guest_access_days: e.guest_access_days ?? 7,
          guest_delete_at: e.guest_delete_at ?? null,
        }}
      />
      <RegistrationTable eventId={e.id} fields={fields} payment={!!e.reg_payment} rows={(rows ?? []) as unknown as RegRow[]} />
    </>
  );
}
