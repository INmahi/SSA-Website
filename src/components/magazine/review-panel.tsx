"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { reviewArticle, type ReviewDecision } from "@/app/article-actions";
import { buttonClass } from "@/components/ui/button-class";
import { inputClass } from "@/components/ui/field";

export function ReviewPanel({ id, status, note: initialNote, featured: initialFeatured, slug }: { id: string; status: string; note: string; featured: boolean; slug: string }) {
  const [note, setNote] = useState(initialNote);
  const [featured, setFeatured] = useState(initialFeatured);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [which, setWhich] = useState<ReviewDecision | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  const act = (d: ReviewDecision) => {
    setWhich(d);
    setError(null);
    start(async () => {
      const res = await reviewArticle(id, d, note, featured);
      if (!res.ok) setError(res.error ?? "Something went wrong.");
      else {
        setDone({ publish: "Published.", changes: "Sent back with your note.", reject: "Marked as not accepted.", unpublish: "Unpublished." }[d]);
        router.refresh();
      }
    });
  };

  const Btn = ({ d, variant, children }: { d: ReviewDecision; variant: "primary" | "ink" | "ghost" | "danger"; children: React.ReactNode }) => (
    <button type="button" disabled={pending} onClick={() => act(d)} className={buttonClass(variant, "w-full")}>
      {pending && which === d && <span className="spinner" />} {children}
    </button>
  );

  return (
    <div className="space-y-4">
      <p className="eyebrow">Status: <span className="!text-ink">{status.replace("_", " ")}</span></p>
      {done && (
        <p className="border-l-4 border-ok bg-paper p-3 text-[14px]" role="status">
          {done}{" "}
          {status === "published" && <Link href={`/magazine/${slug}`} className="underline">View article</Link>}
        </p>
      )}
      <label className="block">
        <span className="eyebrow mb-1.5 block !text-ink">Note to the writer</span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={5} className={`${inputClass} h-auto py-2.5 text-[14px]`} placeholder="Required when asking for changes or declining." />
      </label>
      <label className="flex items-center gap-2 text-[14px]">
        <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="h-4 w-4 accent-[var(--color-signal)]" />
        Feature on homepage and magazine front
      </label>
      {error && <p className="text-[13px] text-signal" role="alert">{error}</p>}
      <div className="grid gap-2">
        <Btn d="publish" variant="primary">{status === "published" ? "Update" : "Approve and publish"}</Btn>
        {status !== "published" && <Btn d="changes" variant="ghost">Request changes</Btn>}
        {status !== "published" && <Btn d="reject" variant="danger">Decline</Btn>}
        {status === "published" && <Btn d="unpublish" variant="danger">Unpublish</Btn>}
      </div>
    </div>
  );
}
