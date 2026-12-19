import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RegistrationForm } from "@/components/events/registration-form";
import { getEvent, getViewer, isHiddenEvent } from "@/lib/data";
import { formatDate, formatDateRange } from "@/lib/format";
import { regState } from "@/lib/registration";
import Image from "next/image";
import { PlateLayer } from "@/components/home/science-plates";
import { mediaUrl } from "@/lib/storage";
import { RegSolar } from "@/components/events/reg-solar";
import { CopyNumber } from "@/components/events/copy-number";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const e = await getEvent((await params).slug);
  if (!e) return {};
  return {
    title: `Register: ${e.title}`,
    description: e.summary ?? undefined,
    // Hidden test events (daily site check) must not show up in Google.
    ...(isHiddenEvent(e.slug) ? { robots: { index: false, follow: false } } : {}),
  };
}

export default async function RegisterPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [e, viewer] = await Promise.all([getEvent(slug), getViewer()]);
  if (!e) notFound();
  const state = regState({ reg_mode: e.reg_mode ?? "off", reg_opens_at: e.reg_opens_at ?? null, reg_closes_at: e.reg_closes_at ?? null });
  const membersOnly = e.reg_mode === "members";

  const banner = e.reg_banner || e.cover_url;
  const when = e.starts_at ? formatDateRange(e.starts_at, e.ends_at) : null;
  const specs: { k: string; v: string; icon: keyof typeof ICONS }[] = [];
  if (when) specs.push({ k: "Date", v: when, icon: "date" });
  if (e.location) specs.push({ k: "Venue", v: e.location, icon: "pin" });
  if (e.reg_closes_at && state === "open") specs.push({ k: "Closes", v: formatDate(e.reg_closes_at), icon: "clock" });
  specs.push({ k: "Open to", v: membersOnly ? "SSA members" : "Everyone", icon: "people" });

  const intro = e.reg_intro ?? "";
  const bkash = intro.match(/\b01[\dX]{2}[\s-]?[\dX]{3}[\s-]?[\dX]{3,4}\b/i)?.[0] ?? null;
  const fee = intro.match(/(?:৳|tk\.?|bdt)\s*[\d,]+|[\d,]+\s*(?:৳|tk\b|taka|bdt)/i)?.[0] ?? null;
  const showSlip = !!e.reg_payment && state === "open" && (bkash || fee);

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
      <ul className="spec-grid mt-6">
        {specs.map((x, i) => (
          <li key={x.k} className="spec-tile" style={{ ["--i" as string]: i }}>
            <span className="spec-icon" aria-hidden>{ICONS[x.icon]}</span>
            <span className="min-w-0">
              <span className="block font-mono text-[10.5px] uppercase tracking-[0.16em] text-mute">{x.k}</span>
              <span className="mt-0.5 block text-[15px] font-semibold leading-snug text-ink">{x.v}</span>
            </span>
          </li>
        ))}
      </ul>
      {showSlip && (
        <div className="slip mt-4">
          <div className="flex items-center justify-between font-mono text-[10.5px] uppercase tracking-[0.18em] text-white/70">
            <span>Pay with bKash · Send Money</span>
            <span className="slip-dot" aria-hidden />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-[auto_1fr] sm:items-end">
            {fee && (
              <div>
                <span className="block font-mono text-[10.5px] uppercase tracking-[0.16em] text-white/60">Fee</span>
                <span className="slip-fee">{fee}</span>
              </div>
            )}
            {bkash && (
              <div className="sm:justify-self-end sm:text-right">
                <span className="block font-mono text-[10.5px] uppercase tracking-[0.16em] text-white/60">bKash number</span>
                <CopyNumber value={bkash} />
              </div>
            )}
          </div>
        </div>
      )}
      {intro && state === "open" && <div className="lab-intro mt-5 whitespace-pre-line text-[15px] leading-relaxed text-ink-2">{highlight(intro)}</div>}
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
        <RegSolar />
        <PlateLayer kind="stars" color="var(--color-cobalt)" className="absolute inset-0 opacity-[0.06]" />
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

/** Marks money amounts and phone-style numbers inside the organiser's note. */
function highlight(text: string) {
  const re = /((?:৳|tk\.?|bdt)\s*[\d,]+|[\d,]+\s*(?:৳|tk\b|taka|bdt)|\b01[\dX]{2}[\s-]?[\dX]{3}[\s-]?[\dX]{3,4}\b|\bTrxID\b)/gi;
  const parts = text.split(re);
  return parts.map((p, i) => (i % 2 === 1 ? <mark key={i} className="lab-mark">{p}</mark> : p));
}

const ICONS = {
  date: (
    <svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="1.5" /><path d="M3.5 9.5h17M8 3v4M16 3v4" /></svg>
  ),
  pin: (
    <svg viewBox="0 0 24 24"><path d="M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21z" /><circle cx="12" cy="9.8" r="2.3" /></svg>
  ),
  clock: (
    <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>
  ),
  people: (
    <svg viewBox="0 0 24 24"><circle cx="9" cy="8.5" r="3" /><path d="M3.5 19c.6-3 2.8-4.7 5.5-4.7s4.9 1.7 5.5 4.7" /><circle cx="16.5" cy="9.5" r="2.4" /><path d="M15.5 14.4c2.6-.3 4.5 1.3 5 4.1" /></svg>
  ),
};
