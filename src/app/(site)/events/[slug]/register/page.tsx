import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RegistrationForm } from "@/components/events/registration-form";
import { getEvent, getViewer } from "@/lib/data";
import { formatDate, formatDateRange } from "@/lib/format";
import { regState } from "@/lib/registration";
import Image from "next/image";
import { PlateLayer } from "@/components/home/science-plates";
import { mediaUrl } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const e = await getEvent((await params).slug);
  return e ? { title: `Register: ${e.title}`, description: e.summary ?? undefined } : {};
}

export default async function RegisterPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [e, viewer] = await Promise.all([getEvent(slug), getViewer()]);
  if (!e) notFound();
  const state = regState({ reg_mode: e.reg_mode ?? "off", reg_opens_at: e.reg_opens_at ?? null, reg_closes_at: e.reg_closes_at ?? null });
  const membersOnly = e.reg_mode === "members";

  let body: React.ReactNode;
  if (state === "off") body = <Notice title="Registration isn't available for this event." />;
  else if (state === "upcoming") body = <Notice title={`Registration opens on ${formatDate(e.reg_opens_at!)}.`} text="Come back then to register." />;
  else if (state === "closed") body = <Notice title="Registration for this event has closed." />;
  else if (membersOnly && !viewer.user)
    body = (
      <Notice
        title="This event is for SSA members."
        text="Please sign in with your SSA account to register."
        action={<Link href={`/auth/login?next=/events/${slug}/register`} className="font-semibold underline underline-offset-4 hover:text-signal">Sign in</Link>}
      />
    );
  else
    body = (
      <RegistrationForm
        eventId={e.id}
        fields={e.reg_fields ?? []}
        payment={!!e.reg_payment}
        member={membersOnly && viewer.user ? { name: viewer.profile?.full_name ?? "", email: viewer.user.email ?? "" } : null}
      />
    );

  const banner = e.reg_banner || e.cover_url;
  return (
    <main className="reg-page relative pb-24">
      <div className="reg-bg" aria-hidden>
        <PlateLayer kind="orbit" color="var(--color-signal)" className="absolute inset-0 opacity-[0.10]" />
        <div className="reg-grid" />
        <div className="reg-glow" />
      </div>
      <div className="relative z-10 mx-auto max-w-[820px] px-4 pt-[calc(var(--header-h)+2rem)] md:px-8 md:pt-[calc(var(--header-h)+3.5rem)]">
        <Link href={`/events/${slug}`} className="eyebrow hover:text-signal">← {e.title}</Link>
        <div className="reg-card mt-5 overflow-hidden rounded-lg border border-line bg-paper/90 shadow-[0_30px_80px_-40px_rgba(11,47,102,0.45)] backdrop-blur-md">
          {banner && (
            <div className="relative aspect-[21/8] bg-paper-2">
              <Image src={mediaUrl(banner)!} alt="" fill priority sizes="(min-width: 820px) 820px, 100vw" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[rgba(11,47,102,0.55)] to-transparent" />
            </div>
          )}
          <div className="relative border-b border-line px-5 py-6 md:px-9 md:py-8">
            <div className="reg-orbit" aria-hidden><span /></div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-signal">Registration</p>
            <h1 className="display mt-2 text-3xl leading-[1.05] md:text-5xl">{e.title}</h1>
            <p className="mt-3 text-[14.5px] text-ink-2">
              {[e.starts_at ? formatDateRange(e.starts_at, e.ends_at) : null, e.location].filter(Boolean).join(" · ")}
            </p>
            {e.reg_closes_at && state === "open" && <p className="mt-1 text-[13px] text-mute">Registration closes on {formatDate(e.reg_closes_at)}.</p>}
          </div>
          {e.reg_intro && state === "open" && (
            <div className="whitespace-pre-line border-b border-line bg-[color-mix(in_srgb,var(--color-signal)_6%,transparent)] px-5 py-5 text-[15px] leading-relaxed md:px-9">{e.reg_intro}</div>
          )}
          <div className="px-5 py-7 md:px-9 md:py-9">{body}</div>
        </div>
        <p className="mt-6 text-center text-[12.5px] text-mute">SUST Science Arena · Shahjalal University of Science and Technology</p>
      </div>
    </main>
  );
}

function Notice({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-md border border-line bg-card p-6">
      <p className="headline text-xl">{title}</p>
      {text && <p className="mt-2 text-ink-2">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
