"use server";
import { revalidatePath } from "next/cache";
import { getViewer, isReviewer } from "@/lib/data";
import { slugify } from "@/lib/format";
import { EVENT_CATEGORIES, type Role } from "@/lib/types";

type Result = { ok: true; id?: string } | { ok: false; error: string };

async function staff(adminOnly = false) {
  const v = await getViewer();
  if (!v.user) throw new Error("Please sign in again.");
  if (adminOnly ? v.profile?.role !== "admin" : !isReviewer(v.profile)) throw new Error("You don't have permission to do that.");
  return v;
}

function fail(e: unknown): Result {
  return { ok: false, error: e instanceof Error ? e.message : "Something went wrong." };
}

export async function saveSiteContent(key: string, value: unknown): Promise<Result> {
  try {
    const { supabase, user } = await staff(true);
    const { error } = await supabase.from("site_content").upsert({ key, value, updated_at: new Date().toISOString(), updated_by: user!.id });
    if (error) throw new Error(error.message);
    revalidatePath("/");
    if (key === "alumni") revalidatePath("/alumni");
    if (key === "settings") revalidatePath("/auth/signup");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export type EventInput = {
  id?: string;
  title: string;
  summary: string;
  body: string;
  category: string;
  starts_at: string | null;
  ends_at: string | null;
  location: string;
  cover_url: string | null;
  gallery: string[];
  source_url: string;
  published: boolean;
};

export async function saveEvent(input: EventInput): Promise<Result> {
  try {
    const { supabase } = await staff();
    const title = input.title.trim();
    if (title.length < 3) return { ok: false, error: "Give the event a title." };
    if (!EVENT_CATEGORIES[input.category]) return { ok: false, error: "Choose a category." };
    const row = {
      title,
      summary: input.summary.trim() || null,
      body: input.body.trim() || null,
      category: input.category,
      starts_at: input.starts_at || null,
      ends_at: input.ends_at || null,
      location: input.location.trim() || null,
      cover_url: input.cover_url,
      gallery: input.gallery,
      source_url: input.source_url.trim() || null,
      published: input.published,
    };
    let id = input.id;
    let slug: string;
    if (id) {
      const { data, error } = await supabase.from("events").update(row).eq("id", id).select("slug").single();
      if (error) throw new Error(error.message);
      slug = data.slug;
    } else {
      slug = `${slugify(title)}-${(input.starts_at ?? new Date().toISOString()).slice(0, 4)}-${Math.random().toString(36).slice(2, 5)}`;
      const { data, error } = await supabase.from("events").insert({ ...row, slug }).select("id").single();
      if (error) throw new Error(error.message);
      id = data.id;
    }
    revalidatePath("/");
    revalidatePath("/events");
    revalidatePath(`/events/${slug}`);
    revalidatePath("/admin/events");
    return { ok: true, id };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteEvent(id: string): Promise<Result> {
  try {
    const { supabase } = await staff();
    const { error } = await supabase.from("events").delete().eq("id", id);
    if (error) throw new Error(error.message);
    revalidatePath("/");
    revalidatePath("/events");
    revalidatePath("/admin/events");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export type MemberInput = {
  id?: string;
  name: string;
  role: string;
  team_group: string;
  department: string;
  session: string;
  photo_url: string | null;
  sort: number;
  active: boolean;
};

export async function saveMember(input: MemberInput): Promise<Result> {
  try {
    const { supabase } = await staff();
    if (input.name.trim().length < 2 || input.role.trim().length < 2) return { ok: false, error: "Name and role are required." };
    const row = {
      name: input.name.trim(),
      role: input.role.trim(),
      team_group: ["advisor", "executive", "member"].includes(input.team_group) ? input.team_group : "member",
      department: input.department.trim() || null,
      session: input.session.trim() || null,
      photo_url: input.photo_url,
      sort: Number.isFinite(input.sort) ? input.sort : 100,
      active: input.active,
    };
    const q = input.id ? supabase.from("team_members").update(row).eq("id", input.id) : supabase.from("team_members").insert(row);
    const { error } = await q;
    if (error) throw new Error(error.message);
    revalidatePath("/team");
    revalidatePath("/admin/team");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteMember(id: string): Promise<Result> {
  try {
    const { supabase } = await staff();
    const { error } = await supabase.from("team_members").delete().eq("id", id);
    if (error) throw new Error(error.message);
    revalidatePath("/team");
    revalidatePath("/admin/team");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function setMessageHandled(id: string, handled: boolean): Promise<Result> {
  try {
    const { supabase } = await staff(true);
    const { error } = await supabase.from("contact_messages").update({ handled }).eq("id", id);
    if (error) throw new Error(error.message);
    revalidatePath("/admin/messages");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function setUserRole(id: string, role: Role): Promise<Result> {
  try {
    const { supabase, user } = await staff(true);
    if (id === user!.id) return { ok: false, error: "You can't change your own role." };
    if (!["member", "reviewer", "admin"].includes(role)) return { ok: false, error: "Unknown role." };
    const { error } = await supabase.from("profiles").update({ role }).eq("id", id);
    if (error) throw new Error(error.message);
    revalidatePath("/admin/users");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
