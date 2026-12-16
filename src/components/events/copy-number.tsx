"use client";
import { useState } from "react";

/** A number you can tap to copy (bKash number, amount). */
export function CopyNumber({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(value.replace(/[\s-]/g, "")).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        });
      }}
      className="slip-copy"
      aria-label={`Copy ${value}`}
    >
      <span className="slip-num">{value}</span>
      <span className="slip-copy-tag" data-copied={copied || undefined}>
        {copied ? "Copied" : "Copy"}
      </span>
    </button>
  );
}
