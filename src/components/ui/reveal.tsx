"use client";
import { useEffect } from "react";

/**
 * Marks every [data-reveal] element with data-in once it scrolls into view.
 * Also watches the DOM, so content that streams in after navigation (pages
 * with a loading state) is picked up too.
 */
export function RevealObserver() {
  useEffect(() => {
    // A data attribute, not a class: React rewrites className on re-render, which would hide the element again.
    const reveal = (el: Element) => el.setAttribute("data-in", "");
    if (!("IntersectionObserver" in window)) {
      const all = () => document.querySelectorAll("[data-reveal]:not([data-in])").forEach(reveal);
      all();
      const mo = new MutationObserver(all);
      mo.observe(document.body, { childList: true, subtree: true });
      return () => mo.disconnect();
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            reveal(e.target);
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    const seen = new WeakSet<Element>();
    const scan = () => {
      document.querySelectorAll("[data-reveal]:not([data-in])").forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        io.observe(el);
      });
    };
    scan();
    let queued = false;
    const mo = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        scan();
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      io.disconnect();
    };
  }, []);
  return null;
}
