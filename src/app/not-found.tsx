import Link from "next/link";
import { buttonClass } from "@/components/ui/button-class";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[80svh] max-w-[1440px] flex-col justify-center px-5 md:px-10">
      <p className="eyebrow">Error 404</p>
      <h1 className="display mt-4 text-[18vw] md:text-[12rem]">Not found.</h1>
      <p className="mt-6 max-w-md text-lg text-ink-2">This page drifted out of orbit. It may have moved, or it never existed.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className={buttonClass("ink")}>Back to home</Link>
        <Link href="/magazine" className={buttonClass("ghost")}>Read the magazine</Link>
      </div>
    </main>
  );
}
