"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true; code?: string } | { ok: false; error: string };

const TEAM_ERRORS: Record<string, string> = {
  TEAM_SIGNIN: "Please sign in first.",
  TEAM_OFF: "This event doesn't use teams.",
  TEAM_NOT_CONFIRMED: "Your registration needs to be confirmed before you can join a team.",
  TEAM_ALREADY: "You're already in a team for this event.",
  TEAM_NAME: "Give your team a name (at least 2 characters).",
  TEAM_CODE: "No team has that code. Check it with your team leader.",
  TEAM_FULL: "That team is full.",
  TEAM_LEADER: "You lead this team. Remove your teammates first, or ask them to leave.",
  TEAM_NOT_LEADER: "Only the team leader can do that.",
};
const teamError = (msg: string) => {
  const key = Object.keys(TEAM_ERRORS).find((k) => msg.includes(k));
  return key ? TEAM_ERRORS[key] : "Something went wrong. Please try again.";
};

async function run(fn: string, args: Record<string, unknown>): Promise<Result> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, error: teamError(error.message) };
  revalidatePath("/dashboard");
  return { ok: true, code: typeof data === "string" ? data : undefined };
}

export async function createTeam(eventId: string, name: string) {
  return run("create_team", { p_event_id: eventId, p_name: name });
}
export async function joinTeam(code: string) {
  return run("join_team", { p_code: code.replace(/[^a-z0-9]/gi, "").toUpperCase() });
}
export async function leaveTeam(eventId: string) {
  return run("leave_team", { p_event_id: eventId });
}
export async function removeTeamMember(regId: string) {
  return run("remove_team_member", { p_reg_id: regId });
}
