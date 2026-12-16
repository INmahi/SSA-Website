"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { initials } from "@/lib/format";
import { startProgress } from "@/components/ui/progress";

type Me = { id: string; name: string; role: string } | null;

export function UserMenu() {
  const [me, setMe] = useState<Me | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const supabase = createClient();
    const load = async (uid: string | undefined) => {
      if (!uid) return setMe(null);
      const { data } = await supabase.from("profiles").select("id, full_name, role").eq("id", uid).maybeSingle();
      setMe(data ? { id: data.id, name: data.full_name || "Writer", role: data.role } : null);
    };
    supabase.auth.getSession().then(({ data }) => load(data.session?.user.id));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => load(s?.user.id));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [open]);

  if (me === undefined) return <span className="skeleton block h-9 w-24" aria-hidden />;
  if (!me)
    return (
      <div className="flex items-center gap-2">
        <Link href="/auth/login" className="px-2 py-2 text-[14px] font-medium hover:text-signal">
          Sign in
        </Link>
        <Link href="/auth/signup" className="hidden bg-ink px-3 py-2 text-[13px] font-semibold text-paper hover:bg-ink-2 sm:block">
          Join to write
        </Link>
      </div>
    );

  const signOut = async () => {
    setSigningOut(true);
    startProgress();
    await createClient().auth.signOut();
    setOpen(false);
    setSigningOut(false);
    router.push("/magazine");
    router.refresh();
  };

  const reviewer = me.role === "reviewer" || me.role === "admin";
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex h-9 w-9 items-center justify-center bg-ink font-mono text-[12px] text-paper hover:bg-signal"
        title={me.name}
      >
        {initials(me.name) || "•"}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-11 z-50 w-56 border border-ink bg-card shadow-[6px_6px_0_0_var(--color-ink)]">
          <p className="border-b border-line px-4 py-3 text-[13px]">
            <span className="block font-semibold">{me.name}</span>
            <span className="eyebrow">{me.role}</span>
          </p>
          <MenuLink href="/magazine/write" onClick={() => setOpen(false)}>New article</MenuLink>
          <MenuLink href="/dashboard" onClick={() => setOpen(false)}>My events</MenuLink>
          <MenuLink href="/magazine/me" onClick={() => setOpen(false)}>My articles</MenuLink>
          {reviewer && <MenuLink href="/magazine/review" onClick={() => setOpen(false)}>Review queue</MenuLink>}
          {reviewer && <MenuLink href="/admin" onClick={() => setOpen(false)}>Admin panel</MenuLink>}
          <MenuLink href={`/magazine/writers/${me.id}`} onClick={() => setOpen(false)}>Public profile</MenuLink>
          <button
            role="menuitem"
            onClick={signOut}
            disabled={signingOut}
            className="flex w-full items-center gap-2 border-t border-line px-4 py-3 text-left text-[14px] hover:bg-paper-2"
          >
            {signingOut && <span className="spinner" />} Sign out
          </button>
        </div>
      )}
    </div>
  );
}

function MenuLink({ href, children, onClick }: { href: string; children: React.ReactNode; onClick: () => void }) {
  return (
    <Link role="menuitem" href={href} onClick={onClick} className="block px-4 py-2.5 text-[14px] hover:bg-paper-2">
      {children}
    </Link>
  );
}
