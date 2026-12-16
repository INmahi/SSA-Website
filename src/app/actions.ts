"use server";
import { createClient } from "@/lib/supabase/server";

export type FormState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> } | null;

export async function sendContact(_prev: FormState, form: FormData): Promise<FormState> {
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const subject = String(form.get("subject") ?? "").trim();
  const message = String(form.get("message") ?? "").trim();
  // Honeypot: real people never fill this.
  if (form.get("website")) return { ok: true };

  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "Please enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fieldErrors.email = "Please enter a valid email.";
  if (message.length < 5) fieldErrors.message = "Message is too short.";
  if (message.length > 5000) fieldErrors.message = "Please keep it under 5000 characters.";
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  const supabase = await createClient();
  const { error } = await supabase.from("contact_messages").insert({ name, email, subject: subject || null, message });
  if (error) return { error: "We couldn't send that. Please try again in a minute." };
  return { ok: true };
}
