"use client";
import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { mediaUrl, uploadMedia, validateImage } from "@/lib/storage";

/** Pick an image, upload it to media storage, and hand back its URL. */
export function ImageUpload({
  value,
  onChange,
  userId,
  aspect = "aspect-[3/2]",
  label = "Upload image",
}: {
  value: string | null;
  onChange: (url: string | null) => void;
  userId: string;
  aspect?: string;
  label?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const pick = async (f: File) => {
    const problem = validateImage(f);
    if (problem) return setErr(problem);
    setBusy(true);
    setErr(null);
    try {
      const { url } = await uploadMedia(createClient(), userId, f, "cms");
      onChange(url);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {value ? (
        <div className={`relative ${aspect} overflow-hidden bg-paper-2`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mediaUrl(value)!} alt="" className="h-full w-full object-cover" />
          <div className="absolute right-2 top-2 flex gap-1">
            <button type="button" onClick={() => input.current?.click()} className="bg-paper px-2 py-1 text-[12px] font-medium hover:bg-ink hover:text-paper">
              {busy ? "Uploading…" : "Replace"}
            </button>
            <button type="button" onClick={() => onChange(null)} className="bg-paper px-2 py-1 text-[12px] font-medium hover:bg-signal hover:text-white">
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => input.current?.click()}
          className={`flex ${aspect} w-full flex-col items-center justify-center gap-1 border border-dashed border-ink/40 text-[13px] text-mute hover:border-ink hover:text-ink`}
        >
          {busy ? <><span className="spinner" /> Uploading…</> : <>+ {label}<span className="text-[11px]">JPG, PNG or WebP, up to 5 MB</span></>}
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void pick(f);
        }}
      />
      {err && <p className="mt-1 text-[13px] text-signal">{err}</p>}
    </div>
  );
}
