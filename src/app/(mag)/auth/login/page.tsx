import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/data";
import { LoginForm } from "@/components/magazine/auth-forms";
import { CodeLogin } from "@/components/auth/code-login";
import { PlateLayer } from "@/components/home/science-plates";

export const metadata: Metadata = { title: "Sign in" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; mode?: string }> }) {
  const { next, mode } = await searchParams;
  // Already signed in: go to the account (or where they were heading), not a second sign-up.
  const { user } = await getViewer();
  if (user) redirect(next && next.startsWith("/") && !next.startsWith("//") ? next : "/magazine/me");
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
          <h1 className="display text-5xl md:text-6xl">Sign in.</h1>
          <p className="mt-4 text-ink-2">Sign in to write, track your submissions, and like articles.</p>
          <div className="mt-10">
            <LoginForm next={next} />
          </div>
          <div className="my-6 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.16em] text-mute">
            <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
          </div>
          <CodeLogin next={next || "/dashboard"} open={mode === "code"} />
        </div>
      </div>
    </main>
  );
}
