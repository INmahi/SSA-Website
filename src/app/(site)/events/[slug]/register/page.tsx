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

  const banner = e.reg_banner || e.cover_url;
  const when = e.starts_at ? formatDateRange(e.starts_at, e.ends_at) : null;
  const specs: [string, string][] = [];
  if (when) specs.push(["Date", when]);
  if (e.location) specs.push(["Venue", e.location]);
  if (e.reg_closes_at && state === "open") specs.push(["Closes", formatDate(e.reg_closes_at)]);
  specs.push(["Open to", membersOnly ? "SSA members" : "Everyone"]);

  const aside = (
    <div>
      <Link href={`/events/${slug}`} className="lab-back eyebrow hover:text-signal">
        ← Event details
      </Link>
      {banner && (
        <div className="lab-plate relative mt-5 aspect-[4/3] overflow-hidden bg-paper-2 lg:aspect-[5/4]">
          <Image src={mediaUrl(banner)!} alt="" fill priority sizes="(min-width: 1024px) 480px, 100vw" className="object-cover" />
          <span className="lab-corner tl" aria-hidden />
          <span className="lab-corner tr" aria-hidden />
          <span className="lab-corner bl" aria-hidden />
          <span className="lab-corner br" aria-hidden />
        </div>
      )}
      <p className="mt-7 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-signal">
        <span className="lab-pulse" aria-hidden />
        {state === "open" ? "Registration open" : "Registration"}
      </p>
      <h1 className="display mt-2 text-[2.1rem] leading-[1.02] md:text-5xl">{e.title}</h1>
      <dl className="mt-6 border-t border-ink/80 font-mono text-[12.5px]">
        {specs.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-6 border-b border-line py-2.5">
            <dt className="uppercase tracking-[0.14em] text-mute">{k}</dt>
            <dd className="text-right text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      {e.reg_intro && state === "open" && <div className="lab-intro mt-6 whitespace-pre-line text-[15px] leading-relaxed text-ink-2">{e.reg_intro}</div>}
    </div>
  );

  let notice: React.ReactNode = null;
  if (state === "off") notice = <Notice title="Registration isn't available for this event." />;
  else if (state === "upcoming") notice = <Notice title={`Registration opens on ${formatDate(e.reg_opens_at!)}.`} text="Come back then to register." />;
  else if (state === "closed") notice = <Notice title="Registration for this event has closed." />;
  else if (membersOnly && !viewer.user)
    notice = (
      <Notice
        title="This event is for SSA members."
        text="Please sign in with your SSA account to register."
        action={<Link href={`/auth/login?next=/events/${slug}/register`} className="lab-submit inline-flex">Sign in</Link>}
      />
    );

  return (
    <main className="reg-page relative pb-24">
      <div className="reg-bg" aria-hidden>
        <PlateLayer kind="orbit" color="var(--color-signal)" className="absolute inset-0 opacity-[0.08]" />
        <div className="reg-grid" />
        <div className="reg-glow" />
      </div>
      <div className="relative z-10 mx-auto max-w-[1180px] px-5 pt-[calc(var(--header-h)+2rem)] md:px-8 md:pt-[calc(var(--header-h)+3rem)]">
        {notice ? (
          <div className="lab grid gap-10 lg:grid-cols-12 lg:gap-14">
            <aside className="lg:col-span-5">{aside}</aside>
            <div className="lg:col-span-7 lg:pt-12">{notice}</div>
          </div>
        ) : (
          <RegistrationForm
            eventId={e.id}
            fields={e.reg_fields ?? []}
            payment={!!e.reg_payment}
            member={membersOnly && viewer.user ? { name: viewer.profile?.full_name ?? "", email: viewer.user.email ?? "" } : null}
            aside={aside}
          />
        )}
      </div>
    </main>
  );
}

function Notice({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="border-t border-ink/80 pt-6">
      <p className="headline text-2xl">{title}</p>
      {text && <p className="mt-2 text-ink-2">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
