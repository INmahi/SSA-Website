import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/magazine/auth-forms";
import { PlateLayer } from "@/components/home/science-plates";
import Link from "next/link";
import { getSettings, getViewer } from "@/lib/data";

export const metadata: Metadata = { title: "Create account" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  // Already signed in: go to the account (or where they were heading), not a second sign-up.
  const { user } = await getViewer();
  if (user) redirect(next && next.startsWith("/") && !next.startsWith("//") ? next : "/magazine/me");
  const { signupsOpen } = await getSettings();
  return (
    <main className="mx-auto grid min-h-[calc(100svh-var(--header-h))] max-w-[1440px] md:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-ink text-paper md:block">
        <PlateLayer kind="contour" color="rgba(244,242,236,.25)" className="absolute inset-0" />
        <div className="relative flex h-full flex-col justify-end p-10">
          <p className="eyebrow !text-paper/60">SSA Magazine</p>
          <p className="display mt-4 text-6xl">Write what you know well.</p>
        </div>
      </div>
      <div className="flex items-center px-5 py-12 md:px-16">
        <div className="w-full max-w-lg">
          <h1 className="display text-5xl md:text-6xl">Join the magazine.</h1>
          <p className="mt-4 text-ink-2">Anyone in Bangladesh can write for SSA Magazine: students, faculty, researchers. Your details appear on your byline.</p>
          <div className="mt-10">
            {signupsOpen ? (
              <SignupForm next={next} />
            ) : (
              <div className="rounded-md border border-line bg-card p-6">
                <p className="headline text-xl">New accounts are paused for now.</p>
                <p className="mt-2 text-ink-2">We&apos;ll open sign-ups again soon. Already have an account?</p>
                <Link href={`/auth/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="mt-4 inline-block font-semibold underline underline-offset-4 hover:text-signal">
                  Sign in
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
