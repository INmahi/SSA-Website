"use client";
import Image from "next/image";
import { useState } from "react";
import { mediaUrl } from "@/lib/storage";
import { TopicIcon } from "./topic-icon";

type Item = { img?: string; icon?: string; t: string; d: string; more?: string };

/**
 * "What we do" cards. Closed, a card shows an icon, title and line of text.
 * Hover (desktop) or tap (touch) opens it: it grows within its row, its photo
 * slides in and a longer description opens. Only one card is open at a time on touch.
 */
export function ExpandingCards({ items }: { items: Item[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const rows: { a: Item; idx: number }[][] = [];
  items.forEach((a, idx) => {
    if (idx % 3 === 0) rows.push([]);
    rows[rows.length - 1].push({ a, idx });
  });
  return (
    <div className="mt-10 border-l border-t border-line">
      {rows.map((row, r) => (
        <div key={r} className="flex flex-col lg:flex-row">
          {row.map(({ a, idx }, i) => {
            const src = mediaUrl(a.img);
            const isOpen = open === idx;
            return (
              <button
                type="button"
                key={a.t + idx}
                aria-expanded={isOpen}
                onClick={() => {
                  // Hover opens cards on desktop; taps toggle them on touch screens.
                  if (window.matchMedia("(hover: none)").matches) setOpen(isOpen ? null : idx);
                }}
                data-reveal={i === 0 ? "left" : i === row.length - 1 ? "right" : undefined}
                style={{ "--reveal-i": i } as React.CSSProperties}
                className={`xcard group relative cursor-pointer overflow-hidden border-b border-r border-line bg-paper/80 p-6 text-left outline-none backdrop-blur-[2px] md:p-7 ${isOpen ? "is-open" : ""}`}
              >
                <span className="xcard-img relative block overflow-hidden bg-paper-2">
                  {src && (
                    <Image
                      src={src}
                      alt=""
                      fill
                      sizes="(min-width:1024px) 40vw, 100vw"
                      className="object-cover grayscale-[30%] transition duration-700 group-hover:grayscale-0"
                    />
                  )}
                </span>
                <span className="xcard-body block">
                  <span className="flex items-center gap-3">
                    <span className="xcard-icon text-signal">
                      <TopicIcon name={a.icon} className="h-7 w-7" />
                    </span>
                    <span className="headline block text-xl lg:text-2xl">{a.t}</span>
                  </span>
                  <span className="mt-2 block text-[15px] leading-relaxed text-ink-2">{a.d}</span>
                  {a.more && (
                    <span className="xcard-more grid">
                      <span className="overflow-hidden">
                        <span className="block border-t border-line pt-3 text-[14.5px] leading-relaxed text-ink-2">{a.more}</span>
                      </span>
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
