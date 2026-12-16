/**
 * Media storage adapter.
 *
 * The rest of the app only ever calls `mediaUrl()` and `uploadMedia()`.
 * Today files live in Supabase Storage (bucket "media"). To move to
 * Cloudflare R2 later: set NEXT_PUBLIC_MEDIA_DRIVER=r2 and
 * NEXT_PUBLIC_MEDIA_BASE_URL to the R2 public URL, then implement the
 * `r2` driver's upload (a signed PUT from a route handler). Stored keys
 * stay the same, so existing rows keep working after copying the bucket.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./supabase/env";

export const MEDIA_BUCKET = "media";
const DRIVER = (process.env.NEXT_PUBLIC_MEDIA_DRIVER ?? "supabase") as "supabase" | "r2";
const BASE_URL =
  process.env.NEXT_PUBLIC_MEDIA_BASE_URL ||
  `${SUPABASE_URL}/storage/v1/object/public/${MEDIA_BUCKET}`;

/** Turns a stored key ("fb-import/events/1.jpg") or a full URL into a URL. */
export function mediaUrl(keyOrUrl: string | null | undefined): string | null {
  if (!keyOrUrl) return null;
  if (/^https?:\/\//.test(keyOrUrl)) {
    // Rewrite old Supabase URLs if media has moved to another host.
    if (DRIVER !== "supabase") {
      const marker = `/storage/v1/object/public/${MEDIA_BUCKET}/`;
      const i = keyOrUrl.indexOf(marker);
      if (i !== -1) return `${BASE_URL}/${keyOrUrl.slice(i + marker.length)}`;
    }
    return keyOrUrl;
  }
  return `${BASE_URL}/${keyOrUrl.replace(/^\/+/, "")}`;
}

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export function validateImage(file: { type: string; size: number }) {
  if (!ALLOWED.includes(file.type)) return "Use a JPG, PNG, WebP, GIF or AVIF image.";
  if (file.size > MAX_UPLOAD_BYTES) return "Images must be 5 MB or smaller.";
  return null;
}

/**
 * Uploads a file under `<userId>/<folder>/` and returns its public URL.
 * Works with either the browser or the server Supabase client.
 */
export async function uploadMedia(
  supabase: SupabaseClient,
  userId: string,
  file: File | Blob,
  folder = "uploads",
): Promise<{ key: string; url: string }> {
  if (DRIVER === "r2") {
    throw new Error("R2 upload driver is not configured yet.");
  }
  const type = (file as File).type || "image/jpeg";
  const ext = type.split("/")[1]?.replace("jpeg", "jpg") ?? "bin";
  const key = `${userId}/${folder}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(key, file, { contentType: type, cacheControl: "31536000", upsert: false });
  if (error) throw new Error(error.message);
  return { key, url: mediaUrl(key)! };
}
