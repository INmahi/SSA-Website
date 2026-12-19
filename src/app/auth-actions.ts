"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { BD_DIVISIONS, isValidLocation } from "@/lib/bd-geo";
import type { FormState } from "./actions";
import { getSettings } from "@/lib/data";

/** Where a new account lands: the magazine account page with a welcome note. */
const WELCOME = "/magazine/me?welcome=1";

const AFF = ["student", "faculty", "researcher", "alumni", "other"];

function safeNext(v: FormDataEntryValue | null) {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") ? s : "/magazine";
}

export async function signIn(_prev: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (/confirm/i.test(error.message)) return { error: "Please confirm your email first. Check your inbox for the link." };
    return { error: "That email and password don't match." };
  }
  redirect(safeNext(form.get("next")));
}

export async function signUp(_prev: FormState, form: FormData): Promise<FormState & { confirm?: boolean }> {
  if (!(await getSettings()).signupsOpen) return { error: "New accounts are paused for now. Please check back later." };
  const v = (k: string) => String(form.get(k) ?? "").trim();
  const full_name = v("full_name");
  const email = v("email").toLowerCase();
  const password = String(form.get("password") ?? "");
  const affiliation = v("affiliation");
  const institution = v("institution");
  const department = v("department");
  const division = v("division");
  const district = v("district");

  const fe: Record<string, string> = {};
  if (full_name.length < 2) fe.full_name = "Please enter your full name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fe.email = "Please enter a valid email.";
  if (password.length < 8) fe.password = "Use at least 8 characters.";
  if (!AFF.includes(affiliation)) fe.affiliation = "Choose your affiliation.";
  if (institution.length < 2) fe.institution = "Enter your institution.";
  if (!BD_DIVISIONS[division]) fe.division = "Choose a division.";
  else if (!isValidLocation(division, district)) fe.district = "Choose a district in that division.";
  if (Object.keys(fe).length) return { fieldErrors: fe };

  const h = await headers();
  const origin = process.env.NEXT_PUBLIC_SITE_URL || `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(WELCOME)}`,
      data: { full_name, affiliation, institution, department, division, district },
    },
  });
  if (error) {
    if (/registered|exists/i.test(error.message)) return { fieldErrors: { email: "An account with this email already exists. Try signing in." } };
    if (/rate/i.test(error.message)) return { error: "Too many sign-ups right now. Please try again in a few minutes." };
    // Supabase's own "Allow new users to sign up" switch (Auth settings) is off.
    if (error.code === "signup_disabled" || /signups? not allowed/i.test(error.message)) {
      console.error("[signup] Supabase Auth has sign-ups disabled: turn on 'Allow new users to sign up' in the Supabase dashboard.");
      return { error: "New accounts can't be created right now. Please try again later or contact us." };
    }
    return { error: error.message };
  }
  // Email confirmation off: we already have a session. Go to the new account's
  // page (or where they were heading), never back to the signup form.
  if (data.session) redirect(safeNext(form.get("next")) === "/magazine" ? WELCOME : safeNext(form.get("next")));
  return { ok: true, confirm: true };
}
