import { AdminHead } from "@/components/admin/admin-head";
import { TeamManager } from "@/components/admin/team-manager";
import { getViewer } from "@/lib/data";

export const metadata = { title: "Committee" };

export default async function AdminTeam() {
  const { user, supabase } = await getViewer();
  const { data } = await supabase.from("team_members").select("*").order("sort");
  const members = (data ?? []).map((m) => ({
    id: m.id, name: m.name, role: m.role, team_group: m.team_group, department: m.department ?? "", session: m.session ?? "",
    photo_url: m.photo_url, sort: m.sort, active: m.active,
  }));
  return (
    <>
      <AdminHead title="Committee" intro="The people shown on the Team page. When a new committee takes over, hide or remove the old members and add the new ones." />
      <TeamManager userId={user!.id} members={members} />
    </>
  );
}
