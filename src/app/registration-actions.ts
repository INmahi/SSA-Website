"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getViewer, isReviewer } from "@/lib/data";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/env";
import { HAS_OPTIONS, regErrorText, type RegField, type RegMode } from "@/lib/registration";

type Result = { ok: true; id?: string } | { ok: false; error: string };

/** Links a confirmed registration to an account, creating a temporary guest account if needed. */
async function provision(registrationId: string) {
  try {
    await fetch(`${SUPABASE_URL}/functions/v1/provision-participant`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
      body: JSON.stringify({ registration_id: registrationId }),
    });
  } catch {
    // Not fatal: confirming again, or the next confirm, retries it.
  }
}

/** Public: submit a registration. All checks run again in the database function. */
export async function submitRegistration(input: { eventId: string; name: string; email: string; answers: Record<string, string | string[]>; txid: string; website?: string }): Promise<Result> {
  if (input.website) return { ok: true }; // honeypot: bots fill hidden fields
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("register_for_event", {
    p_event_id: input.eventId,
    p_name: input.name,
    p_email: input.email,
    p_answers: input.answers,
    p_txid: input.txid,
  });
  if (error) return { ok: false, error: regErrorText(error.message) };
  await provision(data as string); // free events are confirmed at once
  return { ok: true, id: data as string };
}

async function staff() {
  const v = await getViewer();
  if (!v.user || !isReviewer(v.profile)) throw new Error("You don't have permission to do that.");
  return v;
}

export type RegSettingsInput = {
  eventId: string;
  reg_mode: RegMode;
  reg_opens_at: string | null;
  reg_closes_at: string | null;
  reg_capacity: number | null;
  reg_intro: string;
  reg_fields: RegField[];
  reg_payment: boolean;
  reg_banner: string | null;
  team_mode: boolean;
  team_min: number;
  team_max: number;
  guest_access_days: number;
  guest_delete_at: string | null;
};

export async function saveRegistrationSettings(input: RegSettingsInput): Promise<Result> {
  try {
    const { supabase } = await staff();
    if (!["off", "members", "anyone"].includes(input.reg_mode)) return { ok: false, error: "Choose who can register." };
    const fields: RegField[] = [];
    const ids = new Set<string>();
    for (const f of input.reg_fields) {
      const label = f.label.trim();
      if (!label) return { ok: false, error: "Every question needs a label." };
      let id = f.id || Math.random().toString(36).slice(2, 9);
      while (ids.has(id)) id = Math.random().toString(36).slice(2, 9);
      ids.add(id);
      const options = HAS_OPTIONS.includes(f.type) ? (f.options ?? []).map((o) => o.trim()).filter(Boolean) : undefined;
      if (options && options.length < 2) return { ok: false, error: `“${label}” needs at least two options.` };
      fields.push({ id, type: f.type, label, help: f.help?.trim() || undefined, required: !!f.required, ...(options ? { options } : {}) });
    }
    if (input.reg_opens_at && input.reg_closes_at && Date.parse(input.reg_closes_at) <= Date.parse(input.reg_opens_at))
      return { ok: false, error: "Closing time must be after opening time." };
    const tMin = Math.max(1, Math.min(20, Math.floor(input.team_min || 1)));
    const tMax = Math.max(1, Math.min(20, Math.floor(input.team_max || 1)));
    if (input.team_mode && tMax < tMin) return { ok: false, error: "Largest team can't be smaller than the smallest team." };
    const { data, error } = await supabase
      .from("events")
      .update({
        team_mode: input.team_mode,
        team_min: tMin,
        team_max: tMax,
        guest_access_days: Math.max(1, Math.min(365, Math.floor(input.guest_access_days || 7))),
        guest_delete_at: input.guest_delete_at || null,
        reg_mode: input.reg_mode,
        reg_opens_at: input.reg_opens_at,
        reg_closes_at: input.reg_closes_at,
        reg_capacity: input.reg_capacity && input.reg_capacity > 0 ? Math.floor(input.reg_capacity) : null,
        reg_intro: input.reg_intro.trim() || null,
        reg_fields: fields,
        reg_payment: input.reg_payment,
        reg_banner: input.reg_banner || null,
      })
      .eq("id", input.eventId)
      .select("slug")
      .single();
    if (error) throw new Error(error.message);
    revalidatePath("/");
    revalidatePath("/events");
    revalidatePath(`/events/${data.slug}`);
    revalidatePath(`/events/${data.slug}/register`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Something went wrong." };
  }
}

export async function setRegistrationStatus(id: string, status: string): Promise<Result> {
  try {
    const { supabase } = await staff();
    if (!["pending", "confirmed", "attended", "cancelled"].includes(status)) return { ok: false, error: "Unknown status." };
    const { error } = await supabase.from("event_registrations").update({ status }).eq("id", id);
    if (error) throw new Error(error.message);
    if (status === "confirmed" || status === "attended") await provision(id);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Something went wrong." };
  }
}

export async function deleteRegistration(id: string): Promise<Result> {
  try {
    const { supabase } = await staff();
    const { error } = await supabase.from("event_registrations").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Something went wrong." };
  }
}
