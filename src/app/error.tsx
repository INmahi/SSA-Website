"use client";
import { buttonClass } from "@/components/ui/button-class";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[80svh] max-w-[1440px] flex-col justify-center px-5 md:px-10">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="display mt-4 text-6xl md:text-8xl">Experiment failed.</h1>
      <p className="mt-6 max-w-md text-lg text-ink-2">We couldn&apos;t load this page. Try again in a moment.</p>
      <button onClick={reset} className={`${buttonClass("ink")} mt-8 self-start`}>
        Try again
      </button>
    </main>
  );
}
