"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteArticle } from "@/app/article-actions";
import { buttonClass } from "@/components/ui/button-class";

export function DeleteArticleButton({ id }: { id: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  if (!confirming)
    return (
      <button type="button" onClick={() => setConfirming(true)} className={buttonClass("danger", "h-9 px-4 text-[13px]")}>
        Delete
      </button>
    );
  return (
    <span className="flex items-center gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => {
          await deleteArticle(id);
          router.refresh();
        })}
        className={buttonClass("primary", "h-9 px-4 text-[13px]")}
      >
        {pending && <span className="spinner" />} Confirm delete
      </button>
      <button type="button" onClick={() => setConfirming(false)} className="text-[13px] underline">Cancel</button>
    </span>
  );
}
